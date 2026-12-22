"use server";
import { gameAfterPick } from "@/lib/games";

/**
 * Called when a visitor locks in a pick. The pick stays in their browser, so it isn't sent here.
 * The answer says whether the game is still open and, if it is, includes both models' picks.
 */
export async function checkGame(gameId: number) {
  if (!Number.isSafeInteger(gameId)) return { open: false, game: null };
  return gameAfterPick(gameId);
}
