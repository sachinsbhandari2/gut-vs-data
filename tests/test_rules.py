"""Run: python -m pytest tests -q   (run the backtest once first, so the data files exist)"""
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import model as m

S = m.current_season()
STATS = ["points", "field_goals_made", "field_goals_attempted", "three_point_field_goals_made", "free_throws_made",
         "free_throws_attempted", "offensive_rebounds", "defensive_rebounds", "assists", "steals", "blocks",
         "turnovers", "fouls"]


@pytest.fixture(scope="module")
def data():
    games, players = m.load(S)
    return games, players, m.build(games, players)


# ---------- the simple model, by hand ----------

def test_equal_teams_home_edge():
    assert m.win_chance(1500, 1500) == pytest.approx(0.5855, abs=1e-4)      # 1 / (1 + 10^(-60/400))


def test_rating_change_by_hand():
    # Equal teams, home wins by 10: 20 x (13^0.8 / (7.5 + 0.36)) x (1 - 0.5855)
    assert m.rating_change(1500, 1500, 10) == pytest.approx(8.21, abs=.01)


def test_upset_moves_more_than_expected_win():
    assert -m.rating_change(1700, 1400, -5) > m.rating_change(1700, 1400, 5)


def test_fifty_fifty_goes_home():
    assert m.picks_home(.5) and m.picks_home(.51) and not m.picks_home(.4999)


# ---------- a tiny made-up league with known answers ----------

def tiny(rows, box):
    g = pd.DataFrame(rows, columns=["game_id", "season", "day", "home_id", "away_id", "home_score", "away_score"])
    g["tipoff"] = pd.to_datetime(g.day + " 20:00").dt.tz_localize("America/New_York")
    g["final"], g["season_type"], g["regular"] = g.home_score.notna(), 2, True
    g["home_abbreviation"], g["away_abbreviation"] = g.home_id.astype(str), g.away_id.astype(str)
    p = pd.DataFrame(box, columns=["game_id", "team_id", "athlete_id", "minutes", "gs"])
    p["athlete_display_name"] = "P" + p.athlete_id.astype(str)
    for c in STATS:
        p[c] = 5
    return m.build(g, p)


def test_rest_back_to_backs_and_season_reset():
    t = tiny([(1, 2026, "2026-01-01", 1, 2, 110, 100), (2, 2026, "2026-01-02", 1, 3, 100, 90),
              (3, 2026, "2026-01-04", 2, 1, None, None), (4, 2027, "2026-10-20", 1, 2, None, None)],
             [(1, 1, 11, 30, 10), (1, 2, 21, 30, 10), (2, 1, 11, 30, 10), (2, 3, 31, 30, 10)]).set_index("game_id")
    g2 = t.loc[2]                                             # team 1 at home the night after playing, team 3 fresh
    assert (g2.H["rest"], g2.A["rest"], g2.home_b2b, g2.away_b2b) == (0, 4, 1, 0)
    g3 = t.loc[3]                                             # team 2 last played Jan 1, team 1 on Jan 2
    assert (g3.H["rest"], g3.A["rest"], g3.home_b2b, g3.away_b2b) == (2, 1, 0, 0)
    before, after = t.loc[3].rating_away, t.loc[4].rating_home
    assert after == pytest.approx(1500 + .75 * (before - 1500))
    assert (t.loc[4].H["w"], t.loc[4].H["l"], t.loc[4].H["last10"]) == (0, 0, "")


def test_opener_counts_as_even():
    t = tiny([(1, 2026, "2026-01-01", 1, 2, 110, 100), (2, 2026, "2026-01-03", 1, 3, None, None)],
             [(1, 1, 11, 30, 10), (1, 2, 21, 30, 10)]).set_index("game_id")
    assert all(t.loc[2][f] == 0 for f in m.BOX_STATS)         # team 3 has not played yet


def test_traded_player_is_not_listed_as_sitting_out():
    rows, box = [], []
    for i in range(1, 6):
        rows.append((i, 2026, f"2026-01-{2 * i:02d}", 1, 2, 110, 100))
        box += [(i, 1, 11, 30, 10), (i, 1, 12, 30, 10), (i, 1, 13, 30, 10), (i, 2, 21, 30, 10)]
    rows += [(6, 2026, "2026-01-12", 1, 2, 110, 100), (7, 2026, "2026-01-14", 1, 2, None, None)]
    box += [(6, 1, 11, 30, 10), (6, 2, 12, 0, 0), (6, 2, 21, 30, 10)]     # 12 is now listed on team 2, 13 sat out
    t = tiny(rows, box).set_index("game_id")
    assert [n for n, _ in t.loc[7].H["missed"]] == ["P13"]
    assert t.loc[7].H["lineup"] < 0                           # the model still counts losing both


# ---------- no peeking ----------

def same(a, b):
    cols = m.FEATURES + ["simple", "rating_home", "rating_away"]
    np.testing.assert_allclose(a[cols].to_numpy(float), b[cols].to_numpy(float))
    assert a.H.tolist() == b.H.tolist() and a.A.tolist() == b.A.tolist()


def test_no_peeking(data):
    """Erase everything from a day on, the way it looks that morning. That day's numbers must be identical."""
    games = data[0][data[0].season >= S - 1]                  # two seasons is enough, and much faster
    players = data[1][data[1].game_id.isin(set(games.game_id))]
    table = m.build(games, players)
    days = sorted(games[games.final & (games.season == S)].day.unique())
    for day in [days[0], days[1], days[5]] + days[10::9] + [days[-1]]:
        g = games[games.day <= day].copy()
        today = g.day == day
        g.loc[today, "final"] = False
        g.loc[today, ["home_score", "away_score"]] = 0
        p = players[players.game_id.isin(set(g[~today].game_id))]
        same(table[table.day == day], m.build(g, p).query("day == @day"))


def test_full_model_never_trains_on_the_season_it_predicts(data):
    table = data[2]
    a = m.add_full_model(table, [S])
    flipped = table.copy()
    now = (flipped.season == S) & flipped.final
    flipped.loc[now, "home_won"] = 1 - flipped.loc[now, "home_won"].astype(int)
    b = m.add_full_model(flipped, [S])
    np.testing.assert_allclose(a[a.season == S].full, b[b.season == S].full)


# ---------- the real data ----------

def test_reasons_and_streaks(data):
    t = m.add_full_model(data[2], [S])
    now = t[t.season == S]
    assert now.reasons.map(set).eq(set(m.REASONS)).all()
    assert all(set(h["last10"]) <= {"W", "L"} and len(h["last10"]) <= 10 for h in now[now.final].H)


def test_clean_games(data):
    games = data[0]
    assert games.game_id.is_unique
    assert len(set(games.home_id)) == 30
    f = games[games.final]
    assert (f.home_score != f.away_score).all() and f.home_score.min() > 50
    cup = games[(games.season_type == 2) & ~games.regular]
    assert cup.groupby("season").size().max() == 1            # at most one Cup final a season
