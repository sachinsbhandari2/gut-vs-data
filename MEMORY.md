# Memory: decisions and why

Newest first. Don't reopen these without a new reason.

## Dec 22, 2026
- **Replay shows the latest finished night, however many games it had** (was 5 or more). Otherwise picks made on a short night never showed a result. The owner's call.
- **The Games page keeps a night's games until 6 AM Eastern.** At midnight, late games vanished while still being played. Picks still close at tipoff.
- **A day with no games shows only the next date and a button to the replay.** Listing games nobody could pick was confusing.
- **Both models' picks are summed up right under your pick,** because the boxes below were easy to miss.
- **Private notes live in CLAUDE.local.md,** which Git ignores, so they are never uploaded.
- **The site is for any visitor: your gut vs. two models.** The owner's picks, sign-in and database picks are removed. This replaces the older decisions below about the owner picking. The owner's name appears only in the footer credit.
- **The replay says “Sat out the game before this one”.** “May play in this one” made no sense for a finished game.
- **The scoreboard SQL moves to after launch.** The owner's call. The owner still writes it by hand, so the scoreboard shows "coming soon" and nothing else counts wins in its place, including the replay.
- **Second jersey colors live in `web/lib/colors.ts`,** copied from the source data, so the database didn't change.

## Dec 21, 2026, after an independent audit
- **The morning job holds back** a game if either team is still missing a result, because a saved prediction can never be fixed. The last run predicts it anyway and marks it `late_data`.
- **Finished games can't be reopened** in the database. Before game day, the league can still move a game. From game day on, or once a pick or prediction is saved, the day and teams are locked.
- **Live predictions are sent one game at a time.** A refused game is printed and the rest still save. The job then ends with an error so it shows as failed on GitHub.
- **How the settings were picked, honestly.**
  - K = 20 and home bonus = 60: Claude tried three pairs (20 and 60, 20 and 80, 15 and 60) and saw their results for 2023-24 through 2026-27 before keeping 20 and 60. So yes, later seasons were looked at.
  - C = 0.1: set once and not compared with other values at the time. The full model's results on those seasons were seen before it was kept.
  - The 15 inputs: chosen up front, but several groups of inputs were compared on those same seasons.
  - Checked afterward: choosing K and the home bonus using only 2019-20 to 2022-23 gives 20 and 40, which scores 66.4% on later seasons, against 66.5% for ours. C = 0.1 was also the best of 8 values on 2020-21 to 2022-23. So the choices don't seem to have inflated the results, but the backtest isn't a perfectly untouched test. The live record is.
- **Nothing from a day is learned until the day is over.** Before, a late game could use an early game's box score. It never changed a pick.
- **Traded players aren't listed as sitting out,** but the full model still counts losing them, because that is real.
- **The NBA Cup final** isn't in team records or the backtest. It still moves ratings and form.
- **Say "the app can't change a pick," not "nobody can."** The database owner can always turn the rules off.

## Dec 21, 2026
- **Arena look (prototype version 3).** The owner said version 2 didn't look like a basketball app. No logos or player photos, because we don't have the rights.
- **Plain stat labels.** Shorthand like “margin, last 10” was unclear, and “missed the last game” sounded like the player was out tonight. Wording is now in docs/LOGIC.md.
- **Project locked:** The owner's gut vs. a simple model vs. a full-data model. NBA only, winners only.
- **Name:** Gut vs. Data is a working title. The owner can change it before launch.
- **You pick before you see the models,** so they don't sway you. For the same reason, a pick is final once you lock it in.
- **Cut the "why did you overrule it" list.** In the prototype it added little.
- **No NBA injury report in the app.** NBA.com's terms don't allow republishing it. We show regulars who missed the last game instead, from open data.
- **Logistic regression, not something fancier.** In an early test, a boosted tree model with more inputs did about the same (67.2% vs 67.3%), and this one is easier to explain. Those early numbers used lineup information only known after the game, so never quote them.
- **67.5% is the real full-data number** (2,776 of 4,114). It uses only what was known that morning. It was 67.4% before the audit fixes.
- **226,320 player games** is the honest size of the data, without All-Star games or players who didn't play.
- **Predictions are never overwritten.** The first one saved before tipoff counts.
- **Visitors get the replay,** so anyone can try the app without an account.
- **Separate Supabase project** for this app. Supabase's free plan allows 2 active projects and pauses quiet ones after about a week. The daily job should keep this one awake.
