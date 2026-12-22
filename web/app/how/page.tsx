import { Bar, BacktestBars } from "@/components/BacktestBars";
import { BACKTEST as B } from "@/lib/backtest";

export default function How() {
  return (
    <>
      <h2 className="title">How much does more data really help?</h2>
      <p>You pick a winner and lock it in. Then you see what two models picked. The next morning, everyone is marked right or wrong, and you can check in Replay. Your picks stay on your device.</p>

      <h2 className="h">The two models</h2>
      <dl>
        <dt>Simple model</dt><dd>Knows one thing: how strong each team is. Every team has a rating that goes up when it wins and down when it loses. The home team gets a bonus.</dd>
        <dt>Full-data model</dt><dd>Starts with the same rating, then adds rest, recent form, shooting, turnovers, rebounds and who sat out the last game.</dd>
      </dl>

      <h2 className="h">Backtest: all that extra data was worth about 1 point</h2>
      <p className="gap">A backtest replays past seasons. These are {B.games.toLocaleString("en-US")} regular season games, {B.from} through {B.through}. Each was predicted using only what was known before it started. These are not live picks.</p>
      <BacktestBars />
      <p className="gap">The two models picked different winners in {B.disagreed} of those games, and the full-data model was right in {B.fullRightWhenDisagreed}. The real gap could be anywhere from about {B.gapLow} to {B.gapHigh} points, and in the 2025-26 season the full-data model did slightly worse.</p>
      <p className="gap">This isn’t a perfectly untouched test, because some settings and inputs were compared using these same seasons. The live record is the real check.</p>

      <h2 className="h">Can you trust it when it sounds sure?</h2>
      <p className="gap">How often the full-data model was right in the same backtest, grouped by how sure it was.</p>
      {B.confidence.map((c) => <Bar key={c.name} {...c} />)}

      <h2 className="h">What the models don’t know</h2>
      <p>Tonight’s injury report (teams keep updating it after the models have picked), trades until a player appears in a box score, coaching changes and motivation. The simple model ignores injuries completely. The full-data model only knows who sat out the last game. Check the official injury report at <a href="https://www.nba.com">nba.com</a> before tipoff.</p>

      <h2 className="h">What the stats mean</h2>
      <dl>
        <dt>Last 10 games</dt><dd>Each circle is one game, oldest to newest. W is a win and L is a loss. The NBA Cup final is included here, but it doesn’t count in a team’s record.</dd>
        <dt>Average score gap</dt><dd>How much a team wins or loses by, on average, over its last 10 games.</dd>
        <dt>Sat out the last game</dt><dd>Regular players who didn’t play last time. It doesn’t mean they’re out tonight.</dd>
        <dt>Days off</dt><dd>Full days without a game before this one.</dd>
        <dt>The 100 basketballs</dt><dd>Picture the same game played 100 times. “62 out of 100” means the model expects that team to win about 62 of them, so it still loses 38.</dd>
      </dl>
    </>
  );
}
