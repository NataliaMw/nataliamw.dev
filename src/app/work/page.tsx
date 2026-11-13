import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { caseStudies } from "@/content/caseStudies";

export const metadata: Metadata = {
  title: "Case studies | Natalia Mawyin",
  description: "What I built, what came out of it and what failed.",
};

export default function WorkIndex() {
  return (
    <main className="page">
      <SiteNav />
      <h1 className="page-title">What I built, and what broke</h1>
      <p className="lede">
        Each case study says what I made, what the result was and what failed. Where I have no result, I say so.
      </p>
      <ul className="study-list">
        {caseStudies.map((study) => (
          <li key={study.slug}>
            <Link href={`/work/${study.slug}/`}>
              <span className="study-context">{study.context}</span>
              <b>{study.title}</b>
              <span>{study.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
