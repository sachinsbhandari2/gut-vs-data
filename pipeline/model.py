"""Two NBA models. Both only use what is known BEFORE tipoff.

simple : one rating per team (Elo style). Nothing else.
full   : the same rating plus rest, form, shooting, turnovers, rebounds and player strength.

The rules in plain English are in docs/LOGIC.md. If you change a rule, change it there first.
"""
from collections import Counter, deque
from pathlib import Path
import argparse, sys
import numpy as np
import pandas as pd
import requests
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DATA = Path(__file__).resolve().parent.parent / "data"
BASE = "https://github.com/sportsdataverse/sportsdataverse-data/releases/download"
FIRST_SEASON = 2019          # a season is named by the year it ends: 2027 = 2026-27

START, K, HOME, CARRY = 1500, 20, 60, 0.75   # rating rules, see LOGIC.md

FEATURES = ["rating", "rest", "home_b2b", "away_b2b", "margin5", "margin10", "margin20", "wins10",
            "shooting", "shooting_allowed", "turnovers", "off_rebounds", "free_throws",
            "games7", "lineup"]

BOX_STATS = ["shooting", "shooting_allowed", "turnovers", "off_rebounds", "free_throws"]

# How the inputs are grouped when the app explains a full-data pick.
REASONS = {"rest": ["rest", "home_b2b", "away_b2b", "games7"], "form": ["margin5", "margin10", "margin20", "wins10"],
           "shooting": ["shooting", "shooting_allowed", "free_throws"], "ball": ["turnovers", "off_rebounds"],
           "lineup": ["lineup"]}


def download(season, refresh=False):
    """Fetch the season's schedule and player box scores. Old seasons are kept; pass refresh for the current one."""
    DATA.mkdir(exist_ok=True)
    for folder, name in [("espn_nba_schedules", "nba_schedule"), ("espn_nba_player_boxscores", "player_box")]:
        out = DATA / f"{name}_{season}.csv"
        if refresh or not out.exists():
            tmp = out.with_suffix(".tmp")
            r = requests.get(f"{BASE}/{folder}/{name}_{season}.csv", timeout=180)
            r.raise_for_status()
            tmp.write_bytes(r.content)
            tmp.replace(out)


def load(last_season):
    seasons = range(FIRST_SEASON, last_season + 1)
    cols = ["game_id", "date", "season", "season_type", "type_abbreviation", "neutral_site", "status_type_completed", "status_type_name",
            "home_id", "home_name", "home_location", "home_abbreviation", "home_color", "home_score",
            "away_id", "away_name", "away_location", "away_abbreviation", "away_color", "away_score"]
    g = pd.concat([pd.read_csv(DATA / f"nba_schedule_{s}.csv", usecols=cols, low_memory=False) for s in seasons])
    g["tipoff"] = pd.to_datetime(g["date"], utc=True)
    g = g.drop_duplicates("game_id", keep="last").sort_values(["tipoff", "game_id"])
    # Keep the 30 real teams. All-Star and exhibition teams only play a handful of games.
    full = g[g.season == last_season - 1]
    counts = pd.concat([full.home_id, full.away_id]).value_counts()
    teams = set(counts[counts > 60].index)
    if len(teams) != 30:
        sys.exit(f"Expected 30 teams, found {len(teams)}. Stop and check the data.")
    g = g[g.home_id.isin(teams) & g.away_id.isin(teams)].copy()
    g["final"] = g.status_type_completed.eq(True) & (g.home_score != g.away_score)
    g["day"] = g.tipoff.dt.tz_convert("America/New_York").dt.strftime("%Y-%m-%d")
    # The NBA Cup final is filed as a regular season game but does not count in the standings.
    g["regular"] = (g.season_type == 2) & (g.type_abbreviation != "CC")

    pc = ["game_id", "athlete_id", "athlete_display_name", "team_id", "minutes", "points", "field_goals_made",
          "field_goals_attempted", "three_point_field_goals_made", "free_throws_made", "free_throws_attempted",
          "offensive_rebounds", "defensive_rebounds", "assists", "steals", "blocks", "turnovers", "fouls"]
    p = pd.concat([pd.read_csv(DATA / f"player_box_{s}.csv", usecols=pc, low_memory=False) for s in seasons])
    p = p[p.game_id.isin(set(g.game_id))].drop_duplicates(["game_id", "athlete_id"])   # drops All-Star games
    num = pc[4:]
    p[num] = p[num].fillna(0)                   # rows with 0 minutes stay: they show which team a player is on
    # Game Score: John Hollinger's one-number summary of a box score line.
    p["gs"] = (p.points + .4 * p.field_goals_made - .7 * p.field_goals_attempted
               - .4 * (p.free_throws_attempted - p.free_throws_made) + .7 * p.offensive_rebounds
               + .3 * p.defensive_rebounds + p.steals + .7 * p.assists + .7 * p.blocks - .4 * p.fouls - p.turnovers)
    return g, p


def win_chance(home, away):
    """Chance the home team wins, from the two ratings."""
    return 1 / (1 + 10 ** (-(home + HOME - away) / 400))


def rating_change(home, away, margin):
    """Points the home team gains (the away team loses the same). Big wins and upsets move it more."""
    home_won = margin > 0
    edge = home + HOME - away
    winner_edge = edge if home_won else -edge
    size = (abs(margin) + 3) ** .8 / (7.5 + .006 * winner_edge)
    return K * size * (home_won - win_chance(home, away))


def build(games, players):
    """Walk through every game in order. Write down what was known that morning.

    Nothing from a day is learned until the whole day is over, so a late game can't use an early game's result.
    """
    listed = {k: list(d.athlete_id) for k, d in players.groupby(["game_id", "team_id"])}
    players = players[players.minutes > 0]
    lines = {k: list(zip(d.athlete_id, d.athlete_display_name, d.minutes, d.gs))
             for k, d in players.groupby(["game_id", "team_id"])}
    stat = ["field_goals_made", "field_goals_attempted", "three_point_field_goals_made", "turnovers",
            "offensive_rebounds", "free_throws_attempted"]
    totals = players.groupby(["game_id", "team_id"])[stat].sum().to_dict("index")
    rating, past, form, club, season, out, waiting = {}, {}, {}, {}, None, [], []

    def shoot(t):
        return (t["field_goals_made"] + .5 * t["three_point_field_goals_made"]) / max(t["field_goals_attempted"], 1)

    def snapshot(team, tip):
        h = past.get(team, [])
        last = h[-10:]
        avg = lambda key, n, default=0.0: float(np.mean([x[key] for x in h[-n:]])) if h else default
        rest = min((pd.Timestamp(tip.day) - pd.Timestamp(h[-1]["day"])).days - 1, 4) if h else 4
        # Usual rotation = averaged 15+ minutes and played in at least 4 of the last 10.
        seen = Counter(a for x in last for a in x["who"])
        latest = set(h[-1]["who"]) if h else set()
        lineup, missed = 0.0, []
        for a, n in seen.items():
            name, mins, gs, _ = form[a]
            if mins < 12:
                continue
            share = n / len(last)
            if a in latest:
                lineup += gs * (1 - share)      # back in the lineup, results do not show it yet
            else:
                lineup -= gs * share            # sat out the last game, results do not show it yet
                if mins >= 15 and n >= 4 and club.get(a) == team:   # leave out players who changed teams
                    missed.append((name, round(mins, 1)))
        w = sum(x["margin"] > 0 for x in h if x["regular"])
        return dict(rest=rest, b2b=int(rest == 0), margin5=avg("margin", 5), margin10=avg("margin", 10),
                    margin20=avg("margin", 20), wins10=float(np.mean([x["margin"] > 0 for x in last])) if h else .5,
                    shooting=avg("shoot", 10), shooting_allowed=avg("shoot_opp", 10), turnovers=avg("tov", 10),
                    off_rebounds=avg("orb", 10), free_throws=avg("ftr", 10),
                    games7=sum((pd.Timestamp(tip.day) - pd.Timestamp(x["day"])).days <= 7 for x in h[-7:]),
                    lineup=lineup, w=w, l=sum(x["regular"] for x in h) - w, last10="".join("W" if x["margin"] > 0 else "L" for x in last),
                    missed=sorted(missed, key=lambda x: -x[1]))

    def learn(g):
        margin = g.home_score - g.away_score
        move = rating_change(rating.get(g.home_id, START), rating.get(g.away_id, START), margin)
        rating[g.home_id] = rating.get(g.home_id, START) + move
        rating[g.away_id] = rating.get(g.away_id, START) - move
        for team, opp, m in [(g.home_id, g.away_id, margin), (g.away_id, g.home_id, -margin)]:
            for a in listed.get((g.game_id, team), []):
                club[a] = team
            who, mine, theirs = lines.get((g.game_id, team)), totals.get((g.game_id, team)), totals.get((g.game_id, opp))
            if not who or not mine or not theirs:
                continue                        # no box score: the rating still learns, form does not
            past.setdefault(team, []).append(dict(
                day=g.day, margin=m, regular=g.regular, who=[a for a, *_ in who], shoot=shoot(mine),
                shoot_opp=shoot(theirs), tov=mine["turnovers"], orb=mine["offensive_rebounds"],
                ftr=mine["free_throws_attempted"] / max(mine["field_goals_attempted"], 1)))
            for a, name, mins, gs in who:
                _, m0, g0, n = form.get(a, (name, mins, gs, 0))
                step = max(.06, 1 / (n + 1))    # recent games count more
                form[a] = (name, m0 + step * (mins - m0), g0 + step * (gs - g0), n + 1)

    for g in games.itertuples():
        if waiting and g.day != waiting[0].day:     # a new day: now learn from the last one
            for old in waiting:
                learn(old)
            waiting = []
        if g.season != season:                  # new season: pull ratings toward average, clear form
            rating = {t: START + CARRY * (r - START) for t, r in rating.items()}
            past, season = {}, g.season
        rh, ra = rating.get(g.home_id, START), rating.get(g.away_id, START)
        H, A = snapshot(g.home_id, g), snapshot(g.away_id, g)
        diff = {f: H[f] - A[f] for f in FEATURES if f in H}
        if not past.get(g.home_id) or not past.get(g.away_id):
            for f in BOX_STATS:                 # a team with no games yet counts as even with its opponent
                diff[f] = 0.0
        out.append(dict(game_id=g.game_id, season=g.season, season_type=g.season_type, regular=g.regular, day=g.day,
                        tipoff=g.tipoff, final=g.final, home_id=g.home_id, away_id=g.away_id, home=g.home_abbreviation,
                        away=g.away_abbreviation, home_score=g.home_score, away_score=g.away_score,
                        home_won=int(g.home_score > g.away_score) if g.final else None,
                        rating_home=rh, rating_away=ra, simple=win_chance(rh, ra),
                        rating=rh + HOME - ra, home_b2b=H["b2b"], away_b2b=A["b2b"], H=H, A=A, **diff))
        if g.final:
            waiting.append(g)
    return pd.DataFrame(out)


def add_full_model(t, seasons):
    """For each season, train on earlier seasons only, then predict that season."""
    t = t.copy()
    t["full"], t["reasons"] = np.nan, None
    for s in seasons:
        train = t[(t.season < s) & t.final & t.regular]
        model = make_pipeline(StandardScaler(), LogisticRegression(C=.1, max_iter=2000))
        model.fit(train[FEATURES], train.home_won.astype(int))
        now = t.season == s
        t.loc[now, "full"] = model.predict_proba(t.loc[now, FEATURES])[:, 1]
        # Reasons: weight x how unusual the number is. Above zero favors the home team, below zero the away team.
        scaled = model[0].transform(t.loc[now, FEATURES]) * model[1].coef_[0]
        at = {f: i for i, f in enumerate(FEATURES)}
        t.loc[now, "reasons"] = pd.Series([{name: round(float(sum(row[at[f]] for f in fs)), 3) for name, fs in REASONS.items()}
                                           for row in scaled], index=t.index[now], dtype=object)
    return t


def current_season():
    now = pd.Timestamp.now(tz="America/New_York")
    return now.year + (now.month >= 9)


def picks_home(p):
    return p >= .5                              # an exact tie goes to the home team


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("command", choices=["backtest", "today"])
    ap.add_argument("--season", type=int, default=current_season())
    ap.add_argument("--day", help="YYYY-MM-DD, Eastern time")
    ap.add_argument("--no-refresh", action="store_true")
    a = ap.parse_args()
    for s in range(FIRST_SEASON, a.season + 1):
        download(s, refresh=(s >= a.season - 1 and not a.no_refresh))
    games, players = load(a.season)
    table = build(games, players)
    if a.command == "today":
        day = a.day or pd.Timestamp.now(tz="America/New_York").strftime("%Y-%m-%d")
        t = add_full_model(table, [a.season])
        for r in t[t.day == day].itertuples():
            print(f"{r.away} at {r.home}: home win chance simple {r.simple:.1%}, full {r.full:.1%}")
        return
    test = [a.season - 3, a.season - 2, a.season - 1, a.season]
    t = add_full_model(table, test)
    t = t[t.season.isin(test) & t.final & t.regular].copy()
    won = t.home_won.astype(int)
    t["simple_ok"], t["full_ok"] = picks_home(t.simple) == won, picks_home(t.full) == won
    t["home_ok"] = won == 1
    pct = lambda w: w["w"] / (w["w"] + w["l"]) if w["w"] + w["l"] else .5
    t["record_ok"] = (t.H.map(pct) >= t.A.map(pct)) == won
    print(f"{(players.minutes > 0).sum():,} player games loaded. {len(t):,} regular season test games through {t.day.max()}.\n")
    show = t.groupby("season")[["home_ok", "record_ok", "simple_ok", "full_ok"]].mean()
    show.loc["all"] = t[["home_ok", "record_ok", "simple_ok", "full_ok"]].mean()
    show["games"] = list(t.groupby("season").size()) + [len(t)]
    print((show.round(4)).to_string())
    print(f"\nBrier score (lower is better): simple {((t.simple - won) ** 2).mean():.4f}, full {((t.full - won) ** 2).mean():.4f}")
    split = t[t.simple_ok != t.full_ok]
    print(f"The models disagreed on {len(split)} games ({len(split) / len(t):.1%}). Full was right on {split.full_ok.sum()}.")
    rng = np.random.default_rng(0)
    d = (t.full_ok.astype(int) - t.simple_ok.astype(int)).to_numpy()
    boot = [d[rng.integers(0, len(d), len(d))].mean() for _ in range(4000)]
    print(f"Full minus simple: {d.mean():+.2%}, 95% range {np.quantile(boot, .025):+.2%} to {np.quantile(boot, .975):+.2%}")
    for n in ("simple", "full"):
        print(f"{n} right: {t[n + '_ok'].sum():,} of {len(t):,}")
    print("\nHow sure the full model was, and how often it was right")
    sure = t.full.where(t.full >= .5, 1 - t.full)
    for lo, hi in [(.8, 1.01), (.7, .8), (.6, .7), (.5, .6)]:
        k = (sure >= lo) & (sure < hi)
        print(f"  {lo:.0%} to {min(hi, 1):.0%}: {t.full_ok[k].sum():,} of {k.sum():,} ({t.full_ok[k].mean():.1%})")


if __name__ == "__main__":
    main()
