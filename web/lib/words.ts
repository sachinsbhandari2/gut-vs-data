// The words on the screen. The rules come from docs/LOGIC.md.
import type { Game, Prediction, Side, Team } from "./types";

export const other = (s: Side): Side => (s === "h" ? "a" : "h");
export const picked = (p: Prediction): Side => (p.homeChance >= 0.5 ? "h" : "a");
/** The pick's win chance out of 100. Uses the same rounding as the 100 basketballs. */
export const outOf100 = (p: Prediction) => {
  const home = Math.round(p.homeChance * 100);
  return p.homeChance >= 0.5 ? home : 100 - home;
};
export const winner = (g: Game): Side | null =>
  g.status === "final" && g.homeScore !== null && g.awayScore !== null ? (g.homeScore > g.awayScore ? "h" : "a") : null;

export const scoreGap = (m: number) =>
  Math.abs(m) < 0.5 ? "About even" : `${m > 0 ? "Winning" : "Losing"} by ${Math.abs(m).toFixed(1)}`;
export const restWords = (d: number) =>
  d === 0 ? "Played last night" : d === 1 ? "1 day off" : d >= 4 ? "4 or more days off" : `${d} days off`;

export function whySimple(g: Game): string {
  if (!g.simple) return "";
  const home = g.h.facts?.rating, away = g.a.facts?.rating;
  if (home === undefined || away === undefined) return "The ratings for this game are not loaded.";
  if (Math.abs(home - away) < 15) return "The two teams rate about the same, so the home bonus decides it.";
  const better: Side = home > away ? "h" : "a";
  const pick = picked(g.simple);
  if (pick !== better) return `The ${g[better].name} rate higher, but the home bonus tips it to the ${g[pick].name}.`;
  return `The ${g[better].name} rate higher${pick === "h" ? ", and they’re at home" : `, even with the home bonus for the ${g.h.name}`}.`;
}

const LABEL: Record<string, string> = {
  rest: "rest", form: "recent form", shooting: "shooting",
  ball: "turnovers and rebounds", lineup: "who sat out the last game",
};
const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export function whyFull(g: Game, replay = false): string {
  if (!g.full) return "";
  const pick = picked(g.full);
  const shown = Object.entries(g.full.reasons)
    .filter(([, v]) => Math.abs(v) >= 0.1)
    .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
    .slice(0, 3);
  if (!shown.length) {
    return g.simple && picked(g.simple) !== pick
      ? `Nothing stood out, but several small things lean toward the ${g[pick].name}.`
      : "Nothing in the extra data stood out.";
  }
  const label = (k: string) => (replay && k === "lineup" ? "who sat out the game before this one" : (LABEL[k] ?? k));
  const names = (s: Side) => shown.filter(([, v]) => (v > 0) === (s === "h")).map(([k]) => label(k));
  const parts = (["h", "a"] as Side[])
    .filter((s) => names(s).length)
    .map((s) => `${list(names(s))} favor${names(s).length > 1 ? "" : "s"} the ${g[s].name}`);
  const text = parts.join(", and ");
  const tail = names(pick).length ? "" : ` Team strength still tips it to the ${g[pick].name}.`;
  return `${text[0].toUpperCase()}${text.slice(1)}.${tail}`;
}

/** Both models' picks in short lines, shown right under the visitor's pick. */
export const modelLines = (g: Game) =>
  ([["Simple model", g.simple], ["Full-data model", g.full]] as const).map(([name, p]) =>
    p ? `${name}, ${p.kind} pick: ${g[picked(p)].name}, ${outOf100(p)} out of 100.` : `${name}: ${g.started ? "no prediction" : "not ready yet"}.`,
  );

/** One finished game, in one line. `mine` is the visitor's pick. */
export function verdict(g: Game, mine: Side | null): string {
  const won = winner(g)!;
  if (!mine || !g.simple || !g.full) return `The ${g[won].name} won`;
  const me = mine === won, s = picked(g.simple) === won, f = picked(g.full) === won;
  const n = Number(me) + Number(s) + Number(f);
  if (n === 3) return "All three got it right";
  if (n === 0) return "All three missed";
  if (me) return n === 1 ? "You beat both models" : `You and the ${s ? "simple" : "full-data"} model got it`;
  return n === 2 ? "Both models beat you" : `Only the ${s ? "simple" : "full-data"} model got it`;
}

export const teamLabel = (t: Team) => (t.facts ? `${t.facts.wins}-${t.facts.losses}` : "");
