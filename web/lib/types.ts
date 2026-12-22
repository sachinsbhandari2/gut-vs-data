export type Side = "h" | "a";

export type Facts = {
  wins: number; losses: number; last10: string; margin10: number; restDays: number; missed: string[];
  rating?: number; // only sent once the models are allowed to be seen
};

export type Team = {
  id: number; ab: string; name: string; location: string;
  kit: string; trim: string; // jersey colors for this matchup
  facts?: Facts;
};

export type Prediction = { homeChance: number; reasons: Record<string, number>; kind: "live" | "replay"; late: boolean };

export type Game = {
  id: number; day: string; tipoff: string; status: "scheduled" | "final" | "off";
  h: Team; a: Team; homeScore: number | null; awayScore: number | null;
  started: boolean; // tipoff has passed or the game is over
  revealed: boolean; // the server was allowed to send the models' picks
  simple?: Prediction; full?: Prediction;
};
