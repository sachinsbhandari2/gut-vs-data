import type { Metadata } from "next";
import { Anton, Barlow } from "next/font/google";
import { Logo } from "@/components/art";
import { Nav } from "@/components/Nav";
import "./globals.css";

const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--anton" });
const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--barlow" });

export const metadata: Metadata = { title: "Gut vs. Data", description: "Your gut vs. two models: pick NBA winners. How much does more data really help?" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${barlow.variable}`}>
      <body>
        <header><div className="wrap"><h1><Logo />Gut vs. Data</h1><Nav /></div></header>
        <main className="wrap">{children}</main>
        <footer className="wrap">
          <p>Game data from <a href="https://github.com/sportsdataverse/sportsdataverse-data">SportsDataverse</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), with our own calculations added. Not affiliated with the NBA.</p>
          <p><a href="https://www.linkedin.com/in/sachin-shankar-bhandari">Built by Sachin Bhandari</a></p>
        </footer>
      </body>
    </html>
  );
}
