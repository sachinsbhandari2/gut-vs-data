"""Daily job: refresh the data, predict today's games, send everything to the database.

python pipeline/sync.py --dry-run     writes out/seed.json, touches no database
python pipeline/sync.py               needs SUPABASE_URL and SUPABASE_SECRET_KEY
python pipeline/sync.py --last-run    predicts even if last night's results are still missing, and marks it

A saved prediction can never be fixed, so the first run of the morning skips any game where either team is
still missing a result. The last run predicts whatever is left.
"""
import argparse, json, os, sys
from pathlib import Path
import pandas as pd
import requests
import model as m

OUT = Path(__file__).resolve().parent.parent / "out"
OFF = ("POSTPONED", "CANCELED", "CANCELLED", "FORFEIT")


def rows(season, now, replay_days, last_run):
    games, players = m.load(season)
    t = m.add_full_model(m.build(games, players), [season])
    t = t[t.season == season]
    g = games[games.season == season]
    today = now.tz_convert("America/New_York").strftime("%Y-%m-%d")

    teams = {}
    for side in ("home", "away"):
        for r in g[[f"{side}_{k}" for k in ("id", "abbreviation", "name", "location", "color")]].drop_duplicates().itertuples(index=False):
            teams[int(r[0])] = dict(id=int(r[0]), abbreviation=r[1], name=r[2], location=r[3], color=f"#{r[4]}")

    def status(r):
        if r.final:
            return "final"
        return "off" if any(w in str(r.status_type_name).upper() for w in OFF) else "scheduled"

    out_games = [dict(id=int(r.game_id), season=int(r.season), season_type=int(r.season_type), day=r.day,
                      tipoff=r.tipoff.isoformat(), home_id=int(r.home_id), away_id=int(r.away_id), status=status(r),
                      home_score=int(r.home_score) if r.final else None,
                      away_score=int(r.away_score) if r.final else None) for r in g.itertuples()]
    state = {x["id"]: x["status"] for x in out_games}

    # Teams whose last results are not in yet: no final score, or a final score with no box score.
    boxes = set(players[players.minutes > 0].game_id)
    recent = (now.tz_convert("America/New_York") - pd.Timedelta(days=10)).strftime("%Y-%m-%d")
    late = [x for x in out_games if x["day"] < today and (x["status"] == "scheduled"
            or (x["status"] == "final" and x["day"] >= recent and x["id"] not in boxes))]
    waiting = {t for x in late for t in (x["home_id"], x["away_id"])}

    days = sorted({x["day"] for x in out_games if x["status"] == "final" and x["day"] < today})[-replay_days:]
    preds, facts, skipped = [], [], 0
    for r in t.itertuples():
        live = r.day == today and r.tipoff > now + pd.Timedelta(minutes=10) and state[r.game_id] == "scheduled"
        behind = live and bool({int(r.home_id), int(r.away_id)} & waiting)
        if behind and not last_run:
            skipped += 1
            continue
        if not live and not (r.day in days and r.final):
            continue
        for name in ("simple", "full"):
            preds.append(dict(game_id=int(r.game_id), model=name, kind="live" if live else "replay",
                              home_chance=round(float(getattr(r, name)), 4), late_data=behind,
                              reasons=r.reasons if name == "full" else {}))
        for team, s, rating in ((r.home_id, r.H, r.rating_home), (r.away_id, r.A, r.rating_away)):
            facts.append(dict(game_id=int(r.game_id), team_id=int(team), wins=s["w"], losses=s["l"],
                              last10=s["last10"], rating=round(rating), margin10=round(s["margin10"], 1),
                              rest_days=int(s["rest"]), missed_last_game=[dict(name=n, minutes=x) for n, x in s["missed"]]))
    return dict(teams=list(teams.values()), games=out_games, predictions=preds, team_facts=facts), late, skipped


def send(data):
    url, key = (os.environ.get(n, "").strip() for n in ("SUPABASE_URL", "SUPABASE_SECRET_KEY"))  # pasted keys often carry spaces
    if not url or not key:
        sys.exit("Set SUPABASE_URL and SUPABASE_SECRET_KEY first.")
    head = {"apikey": key, "Content-Type": "application/json"}
    if not key.startswith("sb_"):
        head["Authorization"] = f"Bearer {key}"          # older style service_role keys
    def post(table, conflict, how, rows):
        return requests.post(f"{url.rstrip('/')}/rest/v1/{table}", params={"on_conflict": conflict}, timeout=60,
                             headers={**head, "Prefer": f"resolution={how}-duplicates,return=minimal"}, json=rows)

    # Predictions are never overwritten: the first one made before tipoff is the one that counts.
    replays = [p for p in data["predictions"] if p["kind"] == "replay"]
    for table, conflict, how, rows in [("teams", "id", "merge", data["teams"]), ("games", "id", "merge", data["games"]),
                                       ("predictions", "game_id,model", "ignore", replays),
                                       ("team_facts", "game_id,team_id", "ignore", data["team_facts"])]:
        for i in range(0, len(rows), 500):
            r = post(table, conflict, how, rows[i:i + 500])
            if not r.ok:
                sys.exit(f"{table} failed: {r.status_code} {r.text[:400]}")
        print(f"{table}: sent {len(rows)}")

    # Live predictions go one game at a time, so one refused game never blocks the others.
    games = {}
    for p in data["predictions"]:
        if p["kind"] == "live":
            games.setdefault(p["game_id"], []).append(p)
    refused = []
    for game_id, pair in games.items():
        try:
            r = post("predictions", "game_id,model", "ignore", pair)
            problem = None if r.ok else f"{r.status_code} {r.text[:200]}"
        except requests.RequestException as e:
            problem = type(e).__name__
        if problem:
            refused.append(game_id)
            print(f"REFUSED game {game_id}: {problem}")
    print(f"live predictions: saved {len(games) - len(refused)} of {len(games)} games")
    if refused:
        sys.exit(f"{len(refused)} live games were refused. See the lines above.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--no-refresh", action="store_true")
    ap.add_argument("--replay-days", type=int, default=14)
    ap.add_argument("--last-run", action="store_true")
    ap.add_argument("--now", help="pretend it is this time, for testing, e.g. 2026-12-20T12:00:00Z")
    a = ap.parse_args()
    if a.now and not a.dry_run:
        sys.exit("--now only works with --dry-run. Never send pretend predictions to the real database.")
    now = pd.Timestamp(a.now) if a.now else pd.Timestamp.now(tz="UTC")
    season = m.current_season()
    for s in range(m.FIRST_SEASON, season + 1):
        m.download(s, refresh=(s >= season - 1 and not a.no_refresh))
    data, late, skipped = rows(season, now, a.replay_days, a.last_run)
    live = sum(p["kind"] == "live" for p in data["predictions"]) // 2
    print(f"{len(data['games'])} games, {live} live games predicted, {len(late)} older games still missing a result, "
          f"{skipped} games held for the next run")
    if a.dry_run:
        OUT.mkdir(exist_ok=True)
        (OUT / "seed.json").write_text(json.dumps(data))
        print("Dry run: wrote out/seed.json")
    else:
        send(data)


if __name__ == "__main__":
    main()
