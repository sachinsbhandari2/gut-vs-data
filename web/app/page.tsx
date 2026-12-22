import { TodayBoard } from "@/components/TodayBoard";
import Link from "next/link";
import { todaysGames } from "@/lib/games";

export const dynamic = "force-dynamic"; // tipoff locks must never come from a cached page

const longDay = (day: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

export default async function Today({ searchParams }: { searchParams: Promise<{ game?: string }> }) {
  const { day, isLastNight, games, nextDay } = await todaysGames();
  if (!games.length) {
    return (
      <div className="jumbo">
        <h2>No games today</h2>
        <p>{nextDay ? `Next games: ${longDay(nextDay)}.` : "No upcoming games are loaded."}</p>
        <div className="row lock"><Link className="button go" href="/replay">Play past games</Link></div>
      </div>
    );
  }

  const wanted = Number((await searchParams).game);
  const game = games.find((g) => g.id === wanted) ?? games.find((g) => !g.started) ?? games[0];

  return (
    <>
      <p className="lead">
        {isLastNight
          ? `Last night’s games, ${longDay(day)}. Results show in Replay later this morning.`
          : `Today, ${longDay(day)}. Your gut vs. two models. Pick the winners, then see what the models picked.`}
      </p>
      <TodayBoard games={games} selected={game.id} isLastNight={isLastNight} />
    </>
  );
}
