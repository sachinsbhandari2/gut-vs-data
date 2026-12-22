# Handoff

**Last updated:** Dec 22, 2026. Written by Claude Code.

## Done
- Problem and logic pages
- Both models, backtest, 18 passing tests
- An independent audit on Dec 21, with every must-fix item fixed
- Database schema with tipoff locks, tested on a local Postgres engine
- Daily job, tested as a dry run
- Clickable prototype with real games

## Checked on Dec 22 on the owner's Mac (BUILD_STEPS step 1)
- `.venv` set up, 18 of 18 tests passed
- Backtest through Dec 21: simple 66.5% (2,741 of 4,124), full 67.5% (2,782 of 4,124)
- Installed Python 3.12.16 with Homebrew and rebuilt `.venv` on it (GitHub also uses 3.12). Same results, no warnings. No code changed
- To run things: `.venv/bin/python -m pytest tests -q` and `.venv/bin/python pipeline/model.py backtest`

## Database loaded on Dec 22 (BUILD_STEPS step 2)
- Schema run in Supabase. Keys are in `.env.local` in the project root (the website will need them in `web/.env.local`)
- Ran `pipeline/sync.py` twice: 30 teams, 1,231 games, 204 predictions, 204 team facts, 0 picks, no duplicates
- 6 live predictions saved for the 3 games on Dec 22. The second run didn't overwrite them
- `sync.py` doesn't read `.env.local` itself, so the two values have to be loaded into the environment first

## Website (`web/`), as of Dec 22
- **For any visitor: your gut vs. two models.** No sign-in, no admin, no owner picks. The website only reads the database
- Pages: today, replay, scoreboard, how it works. Runs with `cd web && npm run dev`, then http://localhost:3000
- Needs two settings in `web/.env.local`: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`. `OWNER_PASSCODE` and `SESSION_SECRET` lines there are unused and can be deleted
- Visitor picks stay in the browser. Rules in docs/LOGIC.md, "Visitor picks"
- 17 website checks passed against a fake database when first built
- Scoreboard shows "coming soon" for the models' live record. It also shows the labeled backtest
- Backtest numbers on the site are typed into `web/lib/backtest.ts` from the Dec 22 run

## Still the owner's to do: the SQL
**`db/02_scoreboard.sql` is written by the owner, by hand, after launch.** Nobody else writes it, and no code does the scoreboard math in its place. Once the view exists, the scoreboard page can read it.

## Database
- The `picks` table and its `guard_pick` rule are no longer used. It was empty on Dec 22
- **Don't just drop it:** the `guard_game` rule reads `picks`, so updating games would fail. Removing it means changing that rule first
- Nothing in the real database was changed

## Pre-launch audit and fixes, Dec 22
- Fixed: results for short nights, "Not ready yet" before the models pick, model picks shown under your pick, replay wording, the no-games screen, the 6 AM switch, "Try again", spaces around keys, and the GitHub add-on versions (now Node 24)
- Private notes moved to CLAUDE.local.md (ignored by Git)
- Passed: 19 Python tests, backtest unchanged (2,741 and 2,782 of 4,124), website build, 6 AM rule including both clock changes, 49 browser checks at desktop and 390px on a fake database. Those website checks are not saved in the repo

## Git, Dec 22
- `git init` done (branch `main`), with the name and GitHub noreply email set for this project only. First commit and upload to the private GitHub repo on Dec 22
- README no longer suggests the owner has written any SQL

## Can wait
- "Page not found" is plain white, and there is no browser tab icon
- Keyboard users lose their place after locking in
- A game called off while someone is picking says it "has already started" (`web/components/TodayBoard.tsx`)
- The second morning run (15:50 UTC) is too late for early games on Jan 17 and Mar 14, 2027, if the first run fails or holds them
- The job will fail from Sept 1 until the next season's file is published (`current_season` in `pipeline/model.py`)
- Replay shows only the latest night, so someone who returns two days later misses their result. It also depends on the daily job running
- README "How it was built" is public. Read it before making the repo public

## Not done
- No deploy and no Vercel project. The code is in the private GitHub repo, which has no secrets yet
- `.github/workflows/daily.yml` has never run, so new predictions only appear when `sync.py` is run by hand
- Not checked on a real phone, only at 390px in Chrome

## Known limits
- GitHub can start scheduled jobs late, and turns them off after 60 days with no activity in a public repo. Check the Actions tab if predictions stop
- A final score that the source later corrects won't update, because finished games are locked
- Without accounts, a visitor can clear their browser and pick again

## Exact next step
Look over the site at http://localhost:3000. Then, only with the owner's yes, BUILD_STEPS.md step 6 (go live):
1. Add SUPABASE_URL and SUPABASE_SECRET_KEY as GitHub Actions secrets and run "Daily predictions" by hand. Until then new games get no predictions.
2. Import the repo in Vercel with root directory `web` and the same two values.
