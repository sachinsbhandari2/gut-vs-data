# Gut vs. Data

Your gut vs. two prediction models. Pick NBA winners, then see what the models picked, and how much more data really helps.

- **Your gut:** you pick first, before you see either model. No account, and your picks stay on your device.
- **Simple model:** one rating per team, built only from past scores.
- **Full-data model:** adds rest, form, shooting, turnovers, rebounds and who has been missing.

## What the backtest showed

| Who picks | Winners picked right |
|---|---|
| Home team every time | 54.3% |
| Better record | 64.6% |
| Simple model | 66.5% |
| Full-data model | 67.5% |

4,124 regular season games, 2023-24 through December 21, 2026. Each game was predicted using only what was known before tipoff. All that extra data was worth about 1 point, and that gap is small enough that it could be close to zero.

## What it doesn't do
The models don't see tonight's injury report, and they aren't betting advice.

## Run it
```
pip install -r requirements.txt
python pipeline/model.py backtest
python -m pytest tests -q
cd web && npm install && npm run dev   # needs web/.env.local, see .env.example
```

## How it was built
I chose the question, tested the prototype and decided what to cut. Claude wrote the models, the tests, the daily job and the website. Claude also wrote the database setup SQL. The scoreboard query isn't written yet.

## Data
Game data from [SportsDataverse](https://github.com/sportsdataverse/sportsdataverse-data), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project calculates ratings, averages and predictions from it.
