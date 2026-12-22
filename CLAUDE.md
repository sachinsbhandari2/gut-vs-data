# Gut vs. Data

NBA site: your gut vs. two models. Any visitor picks winners, then sees what the two models picked. A scoreboard tracks the models' live record. The question it answers is "how much does more data really help?"

Read in this order at the start of every session: this file, MEMORY.md, handoff.md, docs/LOGIC.md. docs/prototype.html is the look and the flow.

If CLAUDE.local.md exists, read it too. It holds private notes and is never committed.

## Rules that don't bend
1. docs/LOGIC.md is the source of truth. Don't change a rule in code without changing it there first, with the owner's OK.
2. **Never write the SQL in db/02_scoreboard.sql.** The owner writes it by hand. You can explain an error or a concept, but don't show the finished query.
3. No made-up numbers, ever. If data is missing, the screen says so.
4. Live, replay and backtest results are always labeled and never mixed.
5. Models only use what was known before tipoff. If you touch pipeline/model.py, run `python -m pytest tests -q` and the backtest, and report both.
6. Secrets stay in .env.local, GitHub secrets and Vercel settings. Never in code, never sent to the browser, never committed. Before every push, check `git status` and `git diff --staged` for keys.
7. Ask before pushing, deploying, or adding a package or paid service.
8. No betting odds, gambling language, logos or player photos.

## What exists and is tested
- `pipeline/model.py`: both models and the backtest. `python pipeline/model.py backtest`
- `pipeline/sync.py`: the daily job. `--dry-run` writes out/seed.json and touches no database
- `tests/`: 19 tests. They cover the rules by hand, peeking at results, and mornings when results are late. About 1 to 2 minutes to run
- `db/01_schema.sql`: tables, locks and permissions, tested on a local Postgres engine

Not tested yet: sending to a real Supabase project, and the GitHub workflow.

## What to build
A Next.js app (TypeScript, App Router) in `web/`. Hosted on Vercel with the root directory set to `web`.

| Page | What it does |
|---|---|
| `/` | Today's games in tipoff order (last night's until 6 AM Eastern). Anyone can pick. Right after picking, they see both models' picks and win chances |
| `/replay` | Anyone can play the latest finished day. A pick made on game night is already filled in |
| `/scoreboard` | The two models: live record and how they compare ("coming soon" until the SQL is written). Backtest in its own labeled section |
| `/how` | How both models work, what they don't know, the backtest table, data credit |

No accounts, sign-in or admin.

### How data moves
- Only server code talks to Supabase, using the secret key. The browser never gets a key.
- The website only reads. Only the daily job writes.
- Always read fresh data. Tipoff locks can't come from a cached page.
- **Hide the models:** a page must not contain predictions for a game that hasn't started. The server sends them only when a visitor locks in a pick. Hiding it with CSS doesn't count.
- Visitor picks stay in the browser. They are final there and close at tipoff, checked against the server's clock.
- Store times in UTC. Show them in the viewer's time zone. `games.day` is the Eastern date.

### Look
Follow docs/prototype.html closely: hardwood floor background, dark arena header, black jumbotron, jerseys drawn in team colors, a hoop that shows a make or a miss, and 100 basketballs for each win chance. Fonts are Anton and Barlow. All art is drawn in code. If two teams' colors are too close, the away team uses its second color. One look for everyone, no separate dark mode. The owner's name appears only in the footer line "Built by ...", linked to LinkedIn. Must work on a 390px phone and with a keyboard.

## Not in v1
AI-written explanations (first thing after launch), other players' accounts, NFL, MVP, season simulator, live scores, injury feed, notifications.

## At the end of every session
Update handoff.md: what got done, what's broken, the exact next step. Add any decision to MEMORY.md with the date and the reason.
