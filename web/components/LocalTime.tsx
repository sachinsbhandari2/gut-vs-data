"use client";
import { useEffect, useState } from "react";

const format = (iso: string, timeZone?: string) =>
  new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone }).format(new Date(iso));

/** Shows Eastern time first, then switches to the viewer's own time zone. */
export function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState(() => format(iso, "America/New_York"));
  useEffect(() => setText(format(iso)), [iso]);
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}
