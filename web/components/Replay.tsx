"use client";
import { useEffect, useState } from "react";
import { Jersey } from "./art";
import { Shots, Tape } from "./GameDetails";
import type { Game, Side } from "@/lib/types";
import { loadPicks, REPLAY, savePicks, TONIGHT, type Picks } from "@/lib/browserPicks";
import { modelLines, teamLabel, verdict, winner } from "@/lib/words";

/** Replay picks live only in this browser. Nothing here talks to the database. */
export function Replay({ games }: { games: Game[] }) {
  const [picks, setPicks] = useState<Picks>({});
  const [tonight, setTonight] = useState<Picks>({}); // picked before tipoff, so final
  const [index, setIndex] = useState(0);
  const [sel, setSel] = useState<Side | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPicks(loadPicks(REPLAY));
    setTonight(loadPicks(TONIGHT));
    setReady(true);
  }, []);
  const save = (next: Picks) => {
    setPicks(next);
    savePicks(REPLAY, next);
  };

  const pickOf = (g: Game): Side | null => tonight[g.id] ?? picks[g.id] ?? null;
  const game = games[index];
  const mine = pickOf(game);
  const won = winner(game)!;
  const next = games.findIndex((g) => !pickOf(g));
  const go = (i: number) => { setIndex(i); setSel(null); window.scrollTo(0, 0); };

  const team = (s: Side) => {
    const t = game[s];
    const inside = (
      <>
        <Jersey team={t} />
        <span className="name">{t.name}</span>
        <small>{s === "a" ? "Away" : "Home"}{teamLabel(t) && `, ${teamLabel(t)} before tipoff`}</small>
      </>
    );
    return mine ? (
      <div className="side">{inside}<span className={`score num${s === won ? " win" : ""}`}>{s === "h" ? game.homeScore : game.awayScore}</span></div>
    ) : (
      <button type="button" className="side" aria-pressed={sel === s} onClick={() => setSel(s)}>{inside}</button>
    );
  };

  return (
    <>
      <div className="jumbo" aria-live="polite">
        <h2>{mine ? verdict(game, mine) : "Who wins?"}</h2>
        {mine && modelLines(game).map((line) => <p key={line} className="picks">{line}</p>)}
        <p>{mine ? `You picked the ${game[mine].name}${tonight[game.id] ? " before tipoff" : ""}. The ${game[won].name} won.` : "Tap a jersey, then lock it in. This game is over, so don’t look up the score."}</p>
        <div className="duel">{team("a")}<span className="at">at</span>{team("h")}</div>
        <div className="row lock">
          {!mine && (
            <button type="button" className="go" disabled={!sel || !ready} onClick={() => { save({ ...picks, [game.id]: sel! }); setSel(null); }}>
              {sel ? `Lock in the ${game[sel].name}` : "Pick a team first"}
            </button>
          )}
          {mine && next >= 0 && <button type="button" className="go" onClick={() => go(next)}>Next game</button>}
          {mine && next < 0 && games.some((g) => !tonight[g.id]) && <button type="button" onClick={() => { save({}); go(0); }}>Clear my picks and play again</button>}
        </div>
      </div>
      {mine && <Shots game={game} mine={mine} replay />}
      <h2 className="h">Before tipoff</h2>
      <p>Records and stats are what was known before this game started. They don’t include its result.</p>
      <Tape game={game} replay />
      <h2 className="h">Games that night</h2>
      <div className="list">
        {games.map((g, i) => (
          <button type="button" key={g.id} aria-current={i === index} onClick={() => go(i)}>
            <i style={{ background: g.a.kit }} /><i style={{ background: g.h.kit }} />
            <span>{g.a.ab} at {g.h.ab}</span>
            <small>{!pickOf(g) ? "Not picked" : pickOf(g) === winner(g) ? "You got it" : "You missed"}</small>
          </button>
        ))}
      </div>
    </>
  );
}
