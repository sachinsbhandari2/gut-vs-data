"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { checkGame } from "@/app/actions";
import { Jersey } from "./art";
import { Shots, Tape } from "./GameDetails";
import { LocalTime } from "./LocalTime";
import { Schedule } from "./Schedule";
import { loadPicks, savePicks, TONIGHT, type Picks } from "@/lib/browserPicks";
import type { Game, Side } from "@/lib/types";
import { modelLines, teamLabel, verdict, winner } from "@/lib/words";

export function TodayBoard({ games, selected, isLastNight }: { games: Game[]; selected: number; isLastNight: boolean }) {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks | null>(null); // null until the browser's saved picks are read
  const [sel, setSel] = useState<Side | null>(null);
  const [answer, setAnswer] = useState<Game | null>(null); // the game with the models' picks, sent after picking
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [failed, setFailed] = useState(false); // picked, but the models' picks didn't load

  const fromPage = games.find((g) => g.id === selected)!;
  const mine = picks?.[fromPage.id] ?? null;
  // The page itself only holds the models' picks once a game has started.
  const game = !fromPage.revealed && mine && answer?.id === fromPage.id ? answer : fromPage;
  const won = winner(game);
  const open = !game.started && game.status === "scheduled";

  useEffect(() => setPicks(loadPicks(TONIGHT)), []);
  useEffect(() => { setSel(null); setProblem(""); setFailed(false); }, [selected]);

  const load = useCallback(async (id: number) => {
    setFailed(false);
    try {
      const reply = await checkGame(id);
      if (reply.game) setAnswer(reply.game);
      if (!reply.open) router.refresh(); // it started, so the page will now include the models' picks
    } catch {
      setFailed(true);
    }
  }, [router]);
  // Coming back to a game you already picked.
  const needsModels = Boolean(mine) && open && !fromPage.revealed && answer?.id !== fromPage.id;
  useEffect(() => { if (needsModels) load(fromPage.id); }, [needsModels, fromPage.id, load]);

  async function lock() {
    if (!sel) return;
    setBusy(true);
    setProblem("");
    try {
      const reply = await checkGame(game.id); // the server's clock decides whether it is too late
      if (!reply.open) {
        setProblem("Too late: this game has already started, so your pick was not saved.");
        router.refresh();
      } else {
        const next = { ...loadPicks(TONIGHT) };
        next[game.id] ??= sel; // a pick already made in another tab stays
        savePicks(TONIGHT, next);
        setAnswer(reply.game);
        setPicks(next);
      }
    } catch {
      setProblem("Couldn’t reach the server, so your pick was not saved. Try again.");
    }
    setBusy(false);
  }

  const canPick = open && !mine;
  const next = picks && games.find((g) => g.id !== game.id && !g.started && g.status === "scheduled" && !picks[g.id]);
  const head = game.status === "off" ? "Game off"
    : won ? verdict(game, mine)
    : mine ? `You’re locked in on the ${game[mine].name}`
    : game.started ? "This one is closed"
    : "Who wins?";

  const team = (s: Side) => {
    const t = game[s];
    const inside = (
      <>
        <Jersey team={t} />
        <span className="name">{t.name}</span>
        <small>{s === "a" ? "Away" : "Home"}{teamLabel(t) && `, ${teamLabel(t)}`}</small>
      </>
    );
    if (canPick) {
      return <button type="button" className="side" aria-pressed={sel === s} onClick={() => setSel(s)}>{inside}</button>;
    }
    return (
      <div className="side">
        {inside}
        {won && <span className={`score num${s === won ? " win" : ""}`}>{s === "h" ? game.homeScore : game.awayScore}</span>}
      </div>
    );
  };

  return (
    <>
      <div className="jumbo" aria-live="polite">
        <h2>{head}</h2>
        {mine && game.revealed && game.status !== "off" && modelLines(game).map((line) => <p key={line} className="picks">{line}</p>)}
        {mine && !won && game.status !== "off" && <p>Results show in Replay {isLastNight ? "later this morning" : "tomorrow morning"}.</p>}
        {game.status === "off" && <p>It was postponed or canceled.</p>}
        {!game.started && game.status !== "off" && <p>Tipoff <LocalTime iso={game.tipoff} /></p>}
        {won && mine && <p>You picked the {game[mine].name}.</p>}
        {problem && <p className="problem" role="alert">{problem}</p>}
        <div className="duel">{team("a")}<span className="at">at</span>{team("h")}</div>
        <div className="row lock">
          {canPick && (
            <button type="button" className="go" disabled={!sel || !picks || busy} onClick={lock}>
              {busy ? "Saving…" : sel ? `Lock in the ${game[sel].name}` : "Pick a team first"}
            </button>
          )}
          {mine && next && <Link className="button go" href={`/?game=${next.id}`}>Next game</Link>}
          <Link className="button small" href="/replay">Play past games</Link>
        </div>
        <p><small>Your picks are saved on this device only.</small></p>
      </div>
      {game.revealed && game.status !== "off" && <Shots game={game} mine={mine} />}
      {needsModels && !game.revealed && (
        <p className="lead loading" role="status">
          {failed ? <>The models’ picks didn’t load. <button type="button" onClick={() => load(game.id)}>Try again</button></> : "Loading the models’ picks…"}
        </p>
      )}
      {/* Once the pick is made, the stats fold away. */}
      {mine ? (
        <details key={game.id} className="more"><summary className="button">Team stats</summary><Tape game={game} /></details>
      ) : (
        <Tape game={game} />
      )}
      <Schedule games={games} current={game.id} mine={picks ?? {}} />
    </>
  );
}
