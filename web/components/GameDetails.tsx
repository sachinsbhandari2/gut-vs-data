// The three shots (gut and two models) and the stat comparison. Used by today's games and the replay.
import { Balls, Hoop, Jersey, textOn } from "./art";
import type { Game, Prediction, Side, Team } from "@/lib/types";
import { outOf100, picked, restWords, scoreGap, whyFull, whySimple, winner } from "@/lib/words";

function ModelBox({ name, game, prediction, why }: { name: string; game: Game; prediction?: Prediction; why: string }) {
  if (!prediction) {
    const waiting = !game.started && game.status === "scheduled";
    return (
      <div>
        <h3>{name}</h3>
        <Hoop />
        <strong>{waiting ? "Not ready yet" : "No prediction"}</strong>
        <span>{waiting ? "The models pick each morning." : "None was saved before tipoff for this game."}</span>
      </div>
    );
  }
  const side = picked(prediction), won = winner(game), chance = outOf100(prediction);
  return (
    <div>
      <h3>{name}</h3>
      <Hoop shot={won ? (side === won ? "in" : "out") : undefined} />
      <strong>{game[side].name}, {chance} out of 100{chance < 55 ? ". Close to a coin flip" : ""}</strong>
      <Balls away={game.a} home={game.h} homeChance={prediction.homeChance} />
      <span>{why}</span>
      <small className="tag">
        {prediction.kind === "live" ? "Live pick, saved before tipoff." : "Replay pick, worked out later from that morning’s data. Not part of the live record."}
        {prediction.late ? " Made while some earlier results were still missing." : ""}
      </small>
    </div>
  );
}

// `mine` is the visitor's own pick.
export function Shots({ game, mine, replay }: { game: Game; mine: Side | null; replay?: boolean }) {
  const won = winner(game);
  return (
    <div className="shots">
      <div className="you">
        <h3>Your gut</h3>
        <Hoop shot={won && mine ? (mine === won ? "in" : "out") : undefined} />
        <strong>{mine ? game[mine].name : "No pick"}</strong>
        <span>{!mine ? "Not picked before tipoff." : won ? (mine === won ? "Good call." : "Not this time.") : "Your pick is final."}</span>
      </div>
      <ModelBox name="Simple model" game={game} prediction={game.simple} why={whySimple(game)} />
      <ModelBox name="Full-data model" game={game} prediction={game.full} why={whyFull(game, replay)} />
    </div>
  );
}

function Form({ last10 }: { last10: string }) {
  if (!last10) return <>No games yet</>;
  return (
    <span className="wl" role="img" aria-label={[...last10].map((c) => (c === "W" ? "win" : "loss")).join(", ")}>
      {[...last10].map((c, i) => <i key={i} className={c}>{c}</i>)}
    </span>
  );
}

export function Tape({ game, replay }: { game: Game; replay?: boolean }) {
  const teams: Team[] = [game.a, game.h];
  const row = (title: string, cell: (t: Team) => React.ReactNode) => (
    <>
      <h3>{title}</h3>
      {teams.map((t) => <p key={t.id}>{t.facts ? cell(t) : "Not loaded"}</p>)}
    </>
  );
  return (
    <div className="tape">
      {(["a", "h"] as Side[]).map((s) => (
        <h2 key={s} style={{ background: game[s].kit, color: textOn(game[s].kit) }}><Jersey team={game[s]} />{game[s].name}</h2>
      ))}
      {row("Last 10 games, oldest to newest", (t) => <Form last10={t.facts!.last10} />)}
      {row("Average score gap, last 10 games", (t) => (t.facts!.last10 ? scoreGap(t.facts!.margin10) : "No games yet"))}
      {row("Rest", (t) => restWords(t.facts!.restDays))}
      {row(replay ? "Sat out the game before this one" : "Sat out the last game (may play in this one)", (t) => t.facts!.missed.join(", ") || "Nobody")}
    </div>
  );
}
