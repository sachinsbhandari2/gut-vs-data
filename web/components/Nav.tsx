"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/", "Games"], ["/replay", "Replay"], ["/scoreboard", "Scoreboard"], ["/how", "How it works"]];

export function Nav() {
  const path = usePathname();
  return (
    <nav>
      {PAGES.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}
