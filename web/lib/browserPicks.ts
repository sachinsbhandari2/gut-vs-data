// Visitor picks live only in the visitor's own browser. Nothing here talks to the database.
import type { Side } from "./types";

export type Picks = Record<string, Side>;
export const TONIGHT = "gvd-tonight-v1"; // made before tipoff: final
export const REPLAY = "gvd-replay-v1"; // made on finished games: can be cleared

export function loadPicks(key: string): Picks {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.fromEntries(Object.entries(saved ?? {}).filter(([, s]) => s === "h" || s === "a")) as Picks;
  } catch {
    return {};
  }
}

export function savePicks(key: string, picks: Picks) {
  try {
    localStorage.setItem(key, JSON.stringify(picks));
  } catch {} // private windows can refuse; the pick still holds until the page is closed
}
