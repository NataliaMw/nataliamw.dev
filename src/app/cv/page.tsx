import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import { Corrections } from "@/components/Corrections";

export const metadata: Metadata = { title: "Table of Corrections. Chart No. 1", description: "Work, study and certificates of Natalia Mawyin Cabay." };

export default function CvPage() {
  return (
    <div className="page">
      <Masthead />
      <main className="below"><Corrections heading="h1" /></main>
    </div>
  );
}
