import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { StationTally } from "@/components/StationTally";
import { assertCaseStudies, caseStudies } from "@/content/caseStudies";

assertCaseStudies();

export const metadata: Metadata = {
  title: "Stations. Hoja Guayaquil",
  description: "Nine case studies as numbered survey stations. Each claim is marked surveyed, reported or unsurveyed.",
};

export default function Stations() {
  return (
    <div className="index-page">
      <div className="ruler" aria-hidden="true" />
      <Masthead current="stations" />
      <header className="station-head">
        <p className="furniture">Index of stations</p>
        <h1>Nine stations, failures included</h1>
        <p className="line">Each entry says what was built, what came out of it, and what went wrong. A gap is written down as a gap.</p>
      </header>
      <main className="index-body">
        <ol className="station-list" style={{ maxWidth: "none" }}>
          {caseStudies.map((study, index) => (
            <li key={study.slug}>
              <span className="number furniture">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>
                  <Link href={`/work/${study.slug}/`} prefetch={false}>{study.title}</Link>
                </h3>
                <p>{study.line}</p>
                <p className="furniture">
                  {study.context} · {study.period}
                </p>
                <StationTally study={study} />
              </div>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
