import type { Metadata } from "next";
import { Hanken_Grotesk, Martian_Mono, Unbounded } from "next/font/google";
import "./globals.css";

const display = Unbounded({ variable: "--font-display", subsets: ["latin"], weight: ["600", "800"] });
const text = Hanken_Grotesk({ variable: "--font-text", subsets: ["latin"] });
const mono = Martian_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Natalia Mawyin",
  description:
    "Case studies and CV of Natalia Mawyin Cabay, Tech Lead at Jelou AI. Agents, workflow engines, games and what failed along the way.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
