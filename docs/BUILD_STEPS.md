# Build steps

One step at a time. Don't start the next one until the check passes. Use Sonnet for steps 1 to 7, and Opus if you hit a bug Sonnet can't fix.

## Step 0. You, about 15 minutes, no AI
1. Read docs/PROBLEM.md and docs/LOGIC.md. Change anything you don't agree with.
2. Done: the empty GitHub repo `gut-vs-data`.
3. Done: the empty Supabase project `gut-vs-data`.
4. Unzip this folder somewhere you'll find it, open it in Cursor, and start Claude Code in the terminal. You need Python 3.10 or newer. Claude Code can check and help you install it.

Never paste a key or password into a chat. Keys go in files and dashboards only.

## Step 1. Check the starter kit
> Read CLAUDE.md, MEMORY.md, handoff.md and docs/LOGIC.md. Then set up a Python virtual environment, install requirements.txt, run the backtest and run the tests. Explain the results to me in plain English. Don't change any code.

**Check:** 18 tests pass. The backtest shows about 66.5% and 67.5%. It can move slightly as new games are added.

## Step 2. Database
You: paste db/01_schema.sql into the Supabase SQL editor and run it. Set SUPABASE_URL and SUPABASE_SECRET_KEY in your own terminal.
> The schema is in Supabase and my two keys are set in this terminal. Run pipeline/sync.py and explain what it sent. If it fails, explain why before fixing anything.

**Check:** in Supabase, `teams` has 30 rows and `games` has about 1,231. Running it twice doesn't create duplicates.

## Step 3. Your SQL, by hand (moved to after launch)
Open db/02_scoreboard.sql and write the query yourself. Compare it with docs/SQL_CHECK.md.

**Check:** your numbers match, and you can explain the JOIN and GROUP BY out loud.

## Step 4. Pages (done)
The four pages in web/, reading from Supabase on the server only.

## Step 5. Visitor picks (done)
Anyone can pick. Proven: a pick closes at tipoff and is final, the page doesn't contain the models' picks before picking, and the website never writes to the database.

## Step 6. Go live
> We're about to push for the first time. Check every file that would be committed for keys, passwords and .env files, and show me the list before pushing.

You: import the repo in Vercel, set the root directory to `web`, and add the 2 values from .env.example. In GitHub, add SUPABASE_URL and SUPABASE_SECRET_KEY as Actions secrets, then run "Daily predictions" by hand once.

**Check:** the link opens on someone else's phone, signed out. The workflow run is green. The next morning, new predictions appeared on their own.

## Step 7. Finish
> Update README.md with the live link and a screenshot, and update handoff.md. Only claim what's true today.

**Check:** one person tries the replay while you watch and say nothing. Write down where they get stuck, then fix the biggest one.

## If you run out of time
Cut in this order: animations, the "why" lines. Don't cut the tipoff lock, the hidden model picks or the labels on backtest numbers.

## After launch
1. AI explanation of each model's pick, using only numbers from the database. The API is billed separately from your Claude plan, so set a spending cap first.
2. Ask someone else to play.
