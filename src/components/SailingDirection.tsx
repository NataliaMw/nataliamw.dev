import Image from "next/image";
import type { Claim } from "@/content/caseStudies";
import type { ChartEntry } from "@/lib/chart-data";
import { Symbol } from "./Symbol";

const DROPS = [0, 56, 16, 88, 32, 72, 8, 48, 104];

function ClaimRow({ claim, flag }: { claim: Claim; flag: string }) {
  if (claim.status === "unsurveyed") {
    return (
      <p className="claim claim-open">
        <span className="flag" title={flag === "PD" ? "Position doubtful" : "Existence doubtful"}>{flag}</span>
        {claim.text}
      </p>
    );
  }
  if (claim.status === "surveyed" && claim.evidence) {
    return (
      <p className="claim claim-surveyed">
        {claim.text}{" "}
        <a href={claim.evidence.href} rel="noopener">source: {claim.evidence.label}</a>
      </p>
    );
  }
  return <p className="claim">{claim.text}</p>;
}

export function SailingDirection({ entry, total, heading = "h2" }: { entry: ChartEntry; total: number; heading?: "h1" | "h2" }) {
  const { study } = entry;
  const Heading = heading;
  const drop = DROPS[(entry.number - 1) % DROPS.length];
  return (
    <article className="direction" id={entry.slug} data-status={entry.status} style={{ ["--drop" as string]: `${drop}px` }}>
      <header className="direction-head">
        <p className="sheetno">Sheet {entry.number} of {total}</p>
        <Heading className="direction-title">{study.title}</Heading>
        <p className="direction-line">{study.line}</p>
      </header>
      <div className="direction-grid">
        <dl className="soundings">
          <div><dt>Symbol</dt><dd><Symbol kind={entry.symbol} size={20} /> {entry.symbol}</dd></div>
          <div><dt>Status</dt><dd>{entry.statusLabel}{entry.abbreviations.length > 0 && <> <span className="flag">{entry.abbreviations.join(" ")}</span></>}</dd></div>
          <div><dt>Surveyed</dt><dd>{entry.surveyed.text}</dd></div>
          <div><dt>Period</dt><dd>{study.period}</dd></div>
          <div><dt>Entered</dt><dd>{study.context}</dd></div>
          <div><dt>Charted at</dt><dd>{entry.locality}</dd></div>
          <div><dt>Built with</dt><dd>{study.stack.join(", ")}</dd></div>
        </dl>
        <div className="wide">
          <h3>What was built</h3>
          {study.built.map((claim, i) => <ClaimRow key={i} claim={claim} flag="ED" />)}
          <h3>Result</h3>
          {study.result.map((claim, i) => <ClaimRow key={i} claim={claim} flag="ED" />)}
          <ClaimRow claim={study.placing} flag="PD" />
        </div>
        <aside className="marginal">
          <h3>What failed</h3>
          {study.errata.map((claim, i) => <ClaimRow key={i} claim={claim} flag="ED" />)}
          {study.plate && (
            <figure className="plate">
              <Image src={study.plate.src} alt={study.plate.alt} width={study.plate.width} height={study.plate.height} loading="lazy" />
              <figcaption>{study.plate.caption}</figcaption>
            </figure>
          )}
          <h3>Source</h3>
          {study.links.length > 0 ? (
            <p className="claim">{study.links.map((link) => <a key={link.href} href={link.href} rel="noopener">{link.label}</a>)}</p>
          ) : (
            <p className="claim claim-open"><span className="flag">ED</span>No public source. [NATALIA: link a public page for this feature, or leave it unlinked]</p>
          )}
        </aside>
      </div>
    </article>
  );
}
