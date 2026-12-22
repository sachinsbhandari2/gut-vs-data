# Logic

The rules in plain English. If the code and this page disagree, stop and fix one of them on purpose.

## A day in the app
1. Early each morning, the daily job loads last night's results and predicts today's games. If a team is still missing a result, that game waits for the second run. The second run predicts whatever is left and marks it as made with late data.
2. Anyone can open the site and pick a winner for each of today's games. No account.
3. They tap a team, then "Lock it in". Right away they see both models' picks and win chances. They never see them before picking.
4. A pick is final, and picking closes at tipoff. After tipoff the models' picks show to everyone. Once a pick is in, both models' picks are also summed up right under it.
5. The next morning, finished games show their results.

## Visitor picks
- A pick is saved only in the visitor's own browser. It is never sent to the database or counted in any record, and the page says so.
- The page doesn't contain the models' picks for a game that hasn't started. They're sent only when someone locks in a pick, and the server's clock decides whether the game is still open.
- When that night shows up in the replay, the pick they made is already filled in.
- **Limit:** there are no accounts, so "final" only holds in that browser. Clearing its data allows another pick, and someone technical could ask the server for the models' picks without picking. Neither touches the models' record.

## What shows on each day
- **Today:** that day's real games, loaded automatically every morning. Nothing is typed in by hand.
- **After midnight:** last night's games stay on the Games page until 6 AM Eastern, labeled as last night's. If there were no games last night, the page shows the new day. Picks still close at tipoff.
- **No games today:** say so, show the date of the next games, and make “Play past games” the main button. Future games aren't listed or pickable.
- **Replay:** the latest finished night, however many games it had, so every visitor can check how they did.
- Replay stats and records are as they stood before tipoff: only games from earlier days.
- Scores are not live. Finished games show their result the next morning.

## Words on the screen
| Label | Meaning |
|---|---|
| Last 10 games | A W or L for each game, oldest to newest |
| Average score gap | Average points won or lost by, over the last 10 games. Under half a point is "about even" |
| Sat out the last game (may play in this one) | Players who average 15 or more minutes, played in at least 4 of the last 10, missed the last game and are still on the team. Always say they may play in this one. On the replay, where the game is over, the label is “Sat out the game before this one”, and the model explanations say the same |
| Rest | "Played last night", "1 day off", and so on |
| 62 out of 100 | The win chance, drawn as 100 basketballs. Text and basketballs must use the same rounding |
| Why the simple model picked | Compare the two ratings. Under 15 points apart is "about the same, so the home bonus decides it" |
| Why the full-data model picked | Use `predictions.reasons`. Show up to three groups at 0.1 or more, biggest first. Above zero favors the home team. If none reach 0.1, say nothing stood out. If the models also disagree, say several small things lean that way. If every reason shown points to the other team, add that team strength still tips it |

## The simple model
1. Every team starts at 1500 (first season in the data: 2018-19).
2. Before a game, take home rating + 60 (home court) minus away rating. Call it the gap.
3. Home win chance = 1 / (1 + 10^(-gap / 400)). No gap is 50%. A gap of 60 is 58.5%.
4. After the game, the winner gains points and the loser drops the same amount. Upsets and big wins move more:
   change = 20 x ((margin + 3)^0.8 / (7.5 + 0.006 x the winner's gap)) x (1 minus the winner's chance)
5. When a new season starts, every rating moves 25% of the way back to 1500.

### Check it by hand (Dec 20, 2026)
| Game | Away | Home | Gap | Home win chance | Final |
|---|---|---|---|---|---|
| Wizards at Nets | 1338 | 1366 | 88 | 62.4% | 102-105 |
| Rockets at Raptors | 1646 | 1488 | -98 | 36.3% | 106-108 |
| Suns at Grizzlies | 1507 | 1512 | 65 | 59.2% | 105-96 |

## The full-data model
A logistic regression: it learns how much weight each number deserves. Trained only on regular season games from earlier seasons, never the current one. Every number is home minus away, except the two back-to-back flags:

rating gap, rest days, home on a back-to-back, away on a back-to-back, average margin (last 5, 10, 20), wins in the last 10, shooting and shooting allowed, turnovers, offensive rebounds, free throw rate, games in the last 7 days, and lineup.

Nothing from a day is learned until that whole day is over. A team with no games yet counts as even with its opponent on shooting, turnovers, rebounds and free throws. Rest stops counting at 4 days.

**Lineup** uses Game Score, a one-number summary of a box score. It looks at everyone who averages 12 or more minutes and played in any of the team's last 10 games. If he missed the last game, the team loses his Game Score times the share of those games he played. If he played the last game but missed some before it, the team gains his Game Score times the share he missed. A traded player counts as a loss, because the team really did lose him. It assumes tonight's lineup looks like the last game's.

## Picking and grading
- A model picks the home team at 50% or higher.
- Live records count every NBA game with a live prediction: regular season, Cup final, play-in and playoffs. The backtest counts regular season games only.
- The "better record" comparison goes to the home team when records are equal.
- A pick is right if that team won. No ties exist in the NBA.
- **Only predictions saved before tipoff count.** Backtest and replay numbers are always labeled and never mixed into the live record.
- The scoreboard shows each model's live record and how the two compare. Visitor picks are never on it.
- **The app can't change a prediction or a final score.** The database owner could still turn those rules off, so never claim nobody can.
- A prediction is never changed after it is saved, even if a player gets ruled out later.

## Edge cases
| What happens | What the app does |
|---|---|
| Game postponed or canceled | Status "off". Counts for nobody |
| League moves a future game (same id, new date) | The game moves, because no prediction is saved for it yet. Example: Warriors at Mavericks moved from April 2 to April 5, 2024 |
| Game day arrives, or a prediction is saved | The day and the teams lock |
| Postponed game gets a new date | The source usually gives it a new id, so it's a new game. A visitor's old pick is ignored, and they can pick the new one |
| Game moves after a prediction was saved for it | The database keeps the old day. The new day's prediction may be refused, so the game may not count. The job prints it and keeps going |
| Tipoff moves on the same day | The closing time moves with it. Once a game starts, its tipoff can't change |
| Last night's results are late | The game waits for the second run, then gets predicted and marked |
| Game at a neutral site | The listed home team still gets the home bonus. A known weak spot |
| NBA Cup final | Not in a team's record or the backtest. Still moves ratings and the last 10 |
| The daily job fails or runs late | No live prediction for games that started. Once started, they show "no prediction" and count for nobody |
| No box score for a finished game | Treated as late data. If it never comes, the rating still updates, and form and lineup skip it |
| No games today | Say so, show the date of the next games, and point to the replay |
| A game has no prediction and hasn't started | “Not ready yet. The models pick each morning.” |
| First games of a season | Form is empty and treated as average or even. Rating does most of the work |

## What it doesn't know
Tonight's injury report (teams keep updating it during the day, after the models have already picked), trades until the player appears in a box score, coaching changes, and motivation. The app says this on the How it works page.

## Data
- **Source:** SportsDataverse (sportsdataverse-data on GitHub), schedules and player box scores. Its license is CC BY 4.0, which means credit them with a link and say we changed the data. Put this in the site footer and the README.
- **Honest caveat:** they collect it from ESPN. Their license covers their files, and we haven't cleared anything with ESPN. This is a free, non-commercial project. If anyone objects, take the data down.
- **Not allowed:** copying the NBA's injury report into the app. NBA.com's terms don't allow republishing its content without permission. Say "check the official injury report" and link to nba.com's home page.
- No team logos, player photos, betting odds or gambling language.
