# SQL check

Run your query with `predictions.kind = 'replay'` and `games.day between '2026-12-16' and '2026-12-20'`. You should get:

| model | games | right_picks |
|---|---|---|
| simple | 42 | 29 |
| full | 42 | 30 |

These days have to be loaded first. The job keeps the last 14 days with games, so do Step 2 by the end of December, or run `python pipeline/sync.py --replay-days 40`.

If a number is off, look at three things first: the join column, whether you filtered to final games, and whether 50% or higher means home.
