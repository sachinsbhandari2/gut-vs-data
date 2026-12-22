import Link from "next/link";
import { BacktestBars } from "@/components/BacktestBars";
import { BACKTEST } from "@/lib/backtest";

export default function Scoreboard() {
  return (
    <>
      <div className="jumbo"><h2>Live record: coming soon</h2><p>Each model’s predictions are saved before tipoff and will be tallied here.</p></div>
      <div className="jumbo"><h2>Simple vs. full-data: coming soon</h2><p>How the two models compare on live games.</p></div>
      <h2 className="h">Backtest, not live picks</h2>
      <p className="gap">Share of winners picked right in {BACKTEST.games.toLocaleString("en-US")} past regular season games, {BACKTEST.from} through {BACKTEST.through}. <Link href="/how">How this was tested</Link>.</p>
      <BacktestBars />
    </>
  );
}
