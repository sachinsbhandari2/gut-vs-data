import { BACKTEST } from "@/lib/backtest";

export function Bar({ name, right, games }: { name: string; right: number; games: number }) {
  const percent = `${((100 * right) / games).toFixed(1)}%`;
  return <div className="bar"><span>{name}</span><i><b style={{ width: percent }} /></i><span>{percent}</span></div>;
}

export function BacktestBars() {
  return <div>{BACKTEST.methods.map((m) => <Bar key={m.name} name={m.name} right={m.right} games={BACKTEST.games} />)}</div>;
}
