import "server-only";
import { read } from "./db";
import { easternDays } from "./day";
import { SECOND_COLOR } from "./colors";
import type { Game, Prediction, Side, Team } from "./types";

type GameRow = { id: number; day: string; tipoff: string; status: Game["status"]; home_id: number; away_id: number; home_score: number | null; away_score: number | null };
type TeamRow = { id: number; abbreviation: string; name: string; location: string; color: string };
type FactRow = { game_id: number; team_id: number; wins: number; losses: number; last10: string; rating: number; margin10: number; rest_days: number; missed_last_game: { name: string }[] };
type PredRow = { game_id: number; model: "simple" | "full"; kind: "live" | "replay"; home_chance: number; reasons: Record<string, number>; late_data: boolean };

const inList = (ids: number[]) => `in.(${ids.join(",")})`;

const distance = (x: string, y: string) => {
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [p, q] = [rgb(x), rgb(y)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

/**
 * Turns database rows into what the browser gets. This is where the models are hidden:
 * predictions for a game are not even read unless it has started or the visitor is picking it.
 */
async function build(rows: GameRow[], picking: boolean, kind?: "live"): Promise<Game[]> {
  if (!rows.length) return [];
  const ids = inList(rows.map((r) => r.id));
  const [teams, facts] = await Promise.all([
    read<TeamRow>("teams", { select: "*" }),
    read<FactRow>("team_facts", { select: "*", game_id: ids }),
  ]);
  const now = Date.now();
  const started = (r: GameRow) => r.status === "final" || Date.parse(r.tipoff) <= now;
  const allowed = rows.filter((r) => picking || started(r)).map((r) => r.id);
  const preds = allowed.length
    ? await read<PredRow>("predictions", { select: "game_id,model,kind,home_chance,reasons,late_data", game_id: inList(allowed), ...(kind ? { kind: `eq.${kind}` } : {}) })
    : [];

  return rows.map((r) => {
    const revealed = allowed.includes(r.id);
    const colorOf = (id: number) => teams.find((t) => t.id === id)!.color;
    const tooClose = distance(colorOf(r.home_id), colorOf(r.away_id)) < 110;
    const team = (id: number, away: boolean): Team => {
      const t = teams.find((x) => x.id === id)!;
      const second = SECOND_COLOR[id] ?? "#fff8ee";
      const swap = away && tooClose;
      const f = facts.find((x) => x.game_id === r.id && x.team_id === id);
      return {
        id, ab: t.abbreviation, name: t.name, location: t.location,
        kit: swap ? second : t.color, trim: swap ? t.color : second,
        facts: f && {
          wins: f.wins, losses: f.losses, last10: f.last10, margin10: Number(f.margin10), restDays: f.rest_days,
          missed: f.missed_last_game.map((m) => m.name),
          ...(revealed ? { rating: f.rating } : {}), // the rating would give away the simple model's pick
        },
      };
    };
    const prediction = (model: PredRow["model"]): Prediction | undefined => {
      const p = preds.find((x) => x.game_id === r.id && x.model === model);
      return p && { homeChance: Number(p.home_chance), reasons: p.reasons, kind: p.kind, late: p.late_data };
    };
    return {
      id: r.id, day: r.day, tipoff: r.tipoff, status: r.status, h: team(r.home_id, false), a: team(r.away_id, true),
      homeScore: r.home_score, awayScore: r.away_score, started: started(r), revealed,
      simple: prediction("simple"), full: prediction("full"),
    };
  });
}

/** The day the Games page shows. Before 6 AM Eastern it stays on last night, if there were games. */
async function shownDay(): Promise<{ day: string; isLastNight: boolean }> {
  const { today, lastNight } = easternDays(new Date());
  if (lastNight && (await read("games", { select: "id", day: `eq.${lastNight}`, limit: "1" })).length) return { day: lastNight, isLastNight: true };
  return { day: today, isLastNight: false };
}

/** The shown day's games in tipoff order. With none, only the date of the next ones. */
export async function todaysGames(): Promise<{ day: string; isLastNight: boolean; games: Game[]; nextDay: string | null }> {
  const { day, isLastNight } = await shownDay();
  const rows = await read<GameRow>("games", { select: "*", day: `eq.${day}`, order: "tipoff.asc,id.asc" });
  if (rows.length) return { day, isLastNight, games: await build(rows, false, "live"), nextDay: null };
  const next = await read<GameRow>("games", { select: "day", day: `gt.${day}`, status: "neq.off", order: "day.asc", limit: "1" });
  return { day, isLastNight, games: [], nextDay: next[0]?.day ?? null };
}

/**
 * For a visitor who is locking in, or has locked in, a pick on one of the shown games.
 * Only reads. `open` is false once the game can no longer be picked.
 */
export async function gameAfterPick(gameId: number): Promise<{ open: boolean; game: Game | null }> {
  const { day } = await shownDay();
  const rows = await read<GameRow>("games", { select: "*", id: `eq.${gameId}`, day: `eq.${day}` });
  if (!rows.length || rows[0].status !== "scheduled" || Date.parse(rows[0].tipoff) <= Date.now()) return { open: false, game: null };
  const [game] = await build(rows, true, "live");
  return { open: true, game };
}

/** The latest finished day. Everything on it is over, so nothing needs hiding. */
export async function replayNight(): Promise<Game[]> {
  const { day: shown } = await shownDay();
  const rows = await read<GameRow>("games", { select: "*", day: `lt.${shown}`, order: "day.desc,tipoff.asc,id.asc", limit: "300" });
  for (const day of new Set(rows.map((r) => r.day))) {
    const games = rows.filter((r) => r.day === day);
    const finals = games.filter((r) => r.status === "final");
    if (finals.length && !games.some((r) => r.status === "scheduled")) return build(finals, false);
  }
  return [];
}
