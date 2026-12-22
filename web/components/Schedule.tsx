import Link from "next/link";
import { LocalTime } from "./LocalTime";
import type { Picks } from "@/lib/browserPicks";
import type { Game } from "@/lib/types";
import { winner } from "@/lib/words";

/** `mine` is the visitor's own picks, from their browser. */
export function Schedule({ games, current, mine }: { games: Game[]; current: number; mine: Picks }) {
  const note = (g: Game) => {
    if (g.status === "off") return "Off";
    const own = mine[g.id];
    if (own) return winner(g) ? (own === winner(g) ? "You got it" : "You missed") : `You: ${g[own].ab}`;
    if (g.started) return "Closed";
    return <LocalTime iso={g.tipoff} />;
  };
  return (
    <>
      <h2 className="h">Schedule</h2>
      <div className="list">
        {games.map((g) => (
          <Link key={g.id} href={`/?game=${g.id}`} aria-current={g.id === current ? "true" : undefined}>
            <i style={{ background: g.a.kit }} /><i style={{ background: g.h.kit }} />
            <span>{g.a.ab} at {g.h.ab}</span>
            <small>{note(g)}</small>
          </Link>
        ))}
      </div>
    </>
  );
}
