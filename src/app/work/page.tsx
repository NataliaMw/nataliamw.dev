import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import { IndexToSoundings } from "@/components/IndexToSoundings";
import { buildEntries } from "@/lib/chart-data";

export const metadata: Metadata = { title: "Index to Soundings. Chart No. 1", description: "Nine charted features of Natalia Mawyin's portfolio." };

export default function WorkPage() {
  return (
    <div className="page">
      <Masthead />
      <main className="below"><IndexToSoundings entries={buildEntries()} /></main>
    </div>
  );
}
