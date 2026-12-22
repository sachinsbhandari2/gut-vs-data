import { Replay } from "@/components/Replay";
import { replayNight } from "@/lib/games";

export const dynamic = "force-dynamic";

export default async function ReplayPage() {
  const games = await replayNight();
  if (!games.length) return <div className="jumbo"><h2>No replay night yet</h2><p>No finished games have been loaded.</p></div>;
  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${games[0].day}T12:00:00Z`));
  return (
    <>
      <p className="lead"><strong>Replay.</strong> {day}. These games are finished. Pick a winner, then see who won and what the models picked. Your picks stay in this browser.</p>
      <Replay key={games[0].day} games={games} />
    </>
  );
}
