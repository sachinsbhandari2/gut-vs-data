// Which calendar day it is for the site. The league runs on Eastern time.
const NEW_DAY_HOUR = 6; // until 6 AM Eastern, last night's games stay up

export function easternDays(now: Date): { today: string; lastNight: string | null } {
  const part = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now).map((p) => [p.type, p.value]),
  );
  const today = `${part.year}-${part.month}-${part.day}`;
  const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
  return { today, lastNight: Number(part.hour) < NEW_DAY_HOUR ? yesterday : null };
}
