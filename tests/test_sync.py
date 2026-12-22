"""The morning job, on a pretend morning. Nothing here touches a database."""
import sys
from pathlib import Path
import pandas as pd
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import model as m
import sync

NOW = pd.Timestamp("2026-12-20T13:20:00Z")                    # 5:20 AM Pacific, 10 games that day
S = 2027


@pytest.fixture(scope="module")
def morning():
    games, players = m.load(S)
    games, players = games[games.season >= S - 1].copy(), players
    today = games.day >= "2026-12-20"
    games.loc[today, "final"] = False
    games.loc[today, "status_type_name"] = "STATUS_SCHEDULED"
    return games, players


def run(monkeypatch, games, players, last_run=False, now=NOW):
    monkeypatch.setattr(m, "load", lambda season: (games, players))
    return sync.rows(S, now, 14, last_run)


def live(data):
    return {p["game_id"]: p for p in data["predictions"] if p["kind"] == "live" and p["model"] == "full"}


def test_normal_morning(monkeypatch, morning):
    data, late, skipped = run(monkeypatch, *morning)
    assert (len(live(data)), len(late), skipped) == (10, 0, 0)
    assert not any(p["late_data"] for p in data["predictions"])


def test_missing_result_holds_the_game_then_marks_it(monkeypatch, morning):
    games, players = morning[0].copy(), morning[1]
    night = games[games.day == "2026-12-19"]
    last = night[(night.away_abbreviation == "ORL") & (night.home_abbreviation == "ATL")].iloc[0]   # Atlanta plays again on Dec 20
    games.loc[games.game_id == last.game_id, ["final", "status_type_name"]] = [False, "STATUS_SCHEDULED"]
    todays = games[games.day == "2026-12-20"]
    hit = set(todays[todays.home_id.isin([last.home_id, last.away_id]) | todays.away_id.isin([last.home_id, last.away_id])].game_id)
    assert len(hit) == 1                                      # Oklahoma City at Atlanta
    data, late, skipped = run(monkeypatch, games, players)
    assert len(late) == 1 and skipped == len(hit) and not hit & set(live(data))
    data, late, skipped = run(monkeypatch, games, players, last_run=True)
    assert len(live(data)) == 10 and skipped == 0
    assert {g for g, p in live(data).items() if p["late_data"]} == hit


def test_missing_box_scores_hold_games(monkeypatch, morning):
    games, players = morning
    night = set(games[games.day == "2026-12-19"].game_id)
    playing = games[games.game_id.isin(night)]
    teams = set(playing.home_id) | set(playing.away_id)
    todays = games[games.day == "2026-12-20"]
    hit = todays[todays.home_id.isin(teams) | todays.away_id.isin(teams)]
    _, late, skipped = run(monkeypatch, games, players[~players.game_id.isin(night)])
    assert len(late) == len(night) and skipped == len(hit) > 0


def test_started_games_get_no_prediction(monkeypatch, morning):
    data, *_ = run(monkeypatch, *morning, now=pd.Timestamp("2026-12-20T21:05:00Z"))   # 1:05 PM Pacific
    assert len(live(data)) == 7


class Reply:
    def __init__(self, ok, text=""):
        self.ok, self.status_code, self.text = ok, 201 if ok else 400, text


def fake_send(monkeypatch, answer):
    """Run send() against a pretend database and return every request it made."""
    sent = []

    def post(url, json=None, **kw):
        sent.append((url.rsplit("/", 1)[1], json))
        return answer(url, json)

    monkeypatch.setattr(sync.requests, "post", post)
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "sb_not_a_real_key")
    row = lambda g, kind: [dict(game_id=g, model=x, kind=kind) for x in ("simple", "full")]
    data = dict(teams=[dict(id=1)], games=[dict(id=1)], team_facts=[dict(game_id=1)],
                predictions=row(90, "replay") + row(1, "live") + row(2, "live") + row(3, "live"))
    return sent, data


def test_one_refused_game_does_not_block_the_rest(monkeypatch, capsys):
    bad = lambda url, rows: Reply(not (url.endswith("predictions") and rows[0]["game_id"] == 2), "Too late: this game has started")
    sent, data = fake_send(monkeypatch, bad)
    with pytest.raises(SystemExit) as stop:
        sync.send(data)
    assert stop.value.code not in (0, None)                   # the job shows as failed
    live = [rows for table, rows in sent if table == "predictions" and rows[0]["kind"] == "live"]
    assert [{r["game_id"] for r in rows} for rows in live] == [{1}, {2}, {3}]
    assert all(len(rows) == 2 for rows in live)               # both models travel together
    out = capsys.readouterr().out
    assert "REFUSED game 2" in out and "Too late" in out and "saved 2 of 3" in out


def test_a_dropped_connection_does_not_block_the_rest(monkeypatch, capsys):
    def drop(url, rows):
        if url.endswith("predictions") and rows[0]["game_id"] == 1:
            raise sync.requests.ConnectionError()
        return Reply(True)
    sent, data = fake_send(monkeypatch, drop)
    with pytest.raises(SystemExit):
        sync.send(data)
    assert "saved 2 of 3" in capsys.readouterr().out


def test_clean_send_ends_normally(monkeypatch, capsys):
    sent, data = fake_send(monkeypatch, lambda url, rows: Reply(True))
    sync.send(data)
    out = capsys.readouterr().out
    assert "saved 3 of 3" in out and "sb_not_a_real_key" not in out


def test_stray_spaces_around_the_keys_are_ignored(monkeypatch):
    seen = []
    monkeypatch.setattr(sync.requests, "post", lambda url, headers, **kw: seen.append((url, headers["apikey"])) or Reply(True))
    monkeypatch.setenv("SUPABASE_URL", " https://example.supabase.co/ \n")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", " sb_not_a_real_key\n")
    sync.send(dict(teams=[dict(id=1)], games=[], team_facts=[], predictions=[]))
    assert seen == [("https://example.supabase.co/rest/v1/teams", "sb_not_a_real_key")]
