// All art is drawn here in code. No logos, no photos.
import type { CSSProperties } from "react";
import type { Team } from "@/lib/types";

const light = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
};
export const textOn = (c: string) => (light(c) > 140 ? "#1f0f0a" : "#fff");

export function Jersey({ team }: { team: Pick<Team, "ab" | "kit" | "trim"> }) {
  return (
    <svg viewBox="0 0 120 132" aria-hidden="true">
      <path d="M36 6Q60 34 84 6L99 12Q95 40 113 54L109 126H11L7 54Q25 40 21 12Z" fill={team.kit} stroke="#fff8ee" strokeWidth="3" />
      <path d="M8.5 60L11 126H23L21 56Q14 59 8.5 60M111.5 60L109 126H97L99 56Q106 59 111.5 60" fill={team.trim} />
      <path d="M36 6Q60 34 84 6" fill="none" stroke={team.trim} strokeWidth="7" />
      <path d="M21 12Q25 40 7 54M99 12Q95 40 113 54" fill="none" stroke={team.trim} strokeWidth="5" />
      <text x="60" y="88" textAnchor="middle" style={{ fontFamily: "var(--display)" }} fontSize={team.ab.length > 3 ? 25 : 34} fill={textOn(team.kit)}>{team.ab}</text>
    </svg>
  );
}

function Ball({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="13" fill="#f07a28" stroke="#1f0f0a" strokeWidth="2" />
      <path d="M0 -13V13M-13 0H13M-9 -9Q-2 0 -9 9M9 -9Q2 0 9 9" fill="none" stroke="#1f0f0a" strokeWidth="1.6" />
    </g>
  );
}

/** shot: "in" for a make, "out" for a miss, nothing before the game is over. */
export function Hoop({ shot }: { shot?: "in" | "out" }) {
  return (
    <svg className="hoop" viewBox="0 0 120 106" role="img" aria-label={shot === "in" ? "Make" : shot === "out" ? "Miss" : "Hoop"}>
      <rect x="22" y="4" width="76" height="50" fill="#fff8ee" stroke="#1f0f0a" strokeWidth="3" />
      <rect x="46" y="22" width="28" height="22" fill="none" stroke="#c2330c" strokeWidth="3" />
      <path d="M42 54L49 88H71L78 54M51 54L56 88M60 54V88M69 54L64 88M44 65H76M47 77H73" fill="none" stroke="#fff8ee" strokeWidth="2.5" />
      {shot && <g className={shot}>{shot === "in" ? <Ball x={60} y={76} /> : <Ball x={104} y={60} />}</g>}
      <ellipse cx="60" cy="54" rx="20" ry="4.5" fill="none" stroke="#c2330c" strokeWidth="5" />
    </svg>
  );
}

/** 100 basketballs: the away team's share first, then the home team's. */
export function Balls({ away, home, homeChance }: { away: Team; home: Team; homeChance: number }) {
  const awayCount = 100 - Math.round(homeChance * 100);
  return (
    <svg className="dots" viewBox="0 0 313 80" role="img" aria-label={`${away.name} win ${awayCount} of 100, ${home.name} win ${100 - awayCount} of 100`}>
      {Array.from({ length: 100 }, (_, i) => {
        const color = (i < awayCount ? away : home).kit;
        return (
          <circle key={i} style={{ "--i": i } as CSSProperties} cx={9 + Math.floor(i / 5) * 15.5} cy={9 + (i % 5) * 15.5} r="6.5"
            fill={color} stroke={light(color) > 200 ? "#1f0f0a" : "#fff8ee"} strokeWidth="1.5" />
        );
      })}
    </svg>
  );
}

export function Logo() {
  return (
    <svg viewBox="0 0 46 46" aria-hidden="true">
      <circle cx="23" cy="23" r="21" fill="#f07a28" stroke="#1f0f0a" strokeWidth="2.5" />
      <path d="M23 2V44M2 23H44M8 8C18 17 18 29 8 38M38 8C28 17 28 29 38 38" fill="none" stroke="#1f0f0a" strokeWidth="2.4" />
    </svg>
  );
}
