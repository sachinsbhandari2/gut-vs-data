# Problem

**The question:** how much does more data really help?

**Who has it:** NBA fans who pick winners all the time and never keep score, so they don't know how their gut compares with a model, or whether a lot more data makes the model better.

**What they do today:** guess with friends, check highlights after, and forget who was right.

**Why it matters beyond basketball:** companies pay for more data and assume it makes decisions better. This app measures what the extra data was worth, in a place where every prediction gets a clear right or wrong answer.

**What we already know** (backtest, 4,114 regular season games, 2023-24 through Dec 20, 2026):

| Who picks | Right |
|---|---|
| Home team every time | 54.3% |
| Better record | 64.7% |
| Simple model, past scores only | 66.5% |
| Full-data model | 67.5% |

The extra data was worth about 1 point (95% range: 0.1 to 1.9). The two models picked different winners in 332 games, and the full-data model was right in 187.

**Be careful with that 1 point. It is thin.** In 2025-26 the full-data model did slightly worse (68.5% vs 68.8%), and the audit found the edge can disappear with slightly different settings. The sturdier claim is that its win chances are more accurate (Brier score 0.2074 vs 0.2117, lower is better).

**How sure, and how often right** (full-data model, same 4,114 games):

| Win chance it gave its pick | Right |
|---|---|
| 80 or more out of 100 | 84.8% (514 of 606) |
| 70 to 80 | 75.8% (711 of 938) |
| 60 to 70 | 65.6% (765 of 1,166) |
| 50 to 60 | 56.0% (786 of 1,404) |

**What we can't claim:** that this is the best possible model, that anyone's gut beats it, or anything about betting. The models' live records will take hundreds of games to mean something.

**v1 is a success if** the models get live predictions on 5 of the first 7 game days, and one person can pick without help.
