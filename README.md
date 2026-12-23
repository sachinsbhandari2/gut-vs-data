# Gut vs. Data

Your gut vs. two prediction models. Pick NBA winners, then see what the models picked, and how much more data really helps.

**[Play it live](https://gut-vs-data.vercel.app)**

![A locked-in pick next to the picks from both models](docs/screenshot.jpg)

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
Built in December 2026 with Cursor and Claude Code.

**What I did.** I chose the question, tested the prototype and decided what to cut. I changed it from my picks against the models to any visitor's picks against the models. I ran separate AI audits before launch, then set up the accounts and put it live with step-by-step help.

**What AI did.** Claude wrote the models, the tests, the daily job, the website and the database setup SQL. The must-fix items from the audits were fixed.

**Not written yet.** The scoreboard query. I plan to write that SQL by hand, so the live record shows "coming soon" for now.

## Stack
Python and scikit-learn for the models, Supabase (Postgres) for the data, GitHub Actions for the daily job, and Next.js on Vercel for the site.

## Data
Game data from [SportsDataverse](https://github.com/sportsdataverse/sportsdataverse-data), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project calculates ratings, averages and predictions from it.
