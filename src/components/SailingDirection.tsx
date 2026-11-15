import Image from "next/image";
import type { Claim } from "@/content/caseStudies";
import type { ChartEntry } from "@/lib/chart-data";
import { Inset } from "./Inset";
import { Symbol } from "./Symbol";

const DROPS = [0, 56, 16, 88, 32, 72, 8, 48, 104];

function ClaimRow({ claim, flag }: { claim: Claim; flag: string }) {
  const text = claim.text;
  if (claim.status === "unsurveyed") {
    return (
      <p className="claim claim-open">
        <span className="flag" title={flag === "PD" ? "Position doubtful" : "Existence doubtful"}>{flag}</span>
        {text}
      </p>
    );
  }
  if (claim.status === "surveyed" && claim.evidence) {
    return (
      <p className="claim claim-surveyed">
        {text}{" "}
        <a href={claim.evidence.href} rel="noopener">source: {claim.evidence.label}</a>
      </p>
    );
  }
  return <p className="claim">{text}</p>;
}

function Source({ entry }: { entry: ChartEntry }) {
  const { study } = entry;
  return (
    <>
      <h3>Source</h3>
      {study.links.length > 0 ? (
        <p className="claim">{study.links.map((link) => <a key={link.href} href={link.href} rel="noopener">{link.label}</a>)}</p>
      ) : (
        <p className="claim">No public page is linked to this feature.</p>
      )}
    </>
  );
}

function Plate({ entry }: { entry: ChartEntry }) {
  const { study } = entry;
  return (
    <>
      {study.plate && (
        <figure className="plate">
          <Image src={study.plate.src} alt={study.plate.alt} width={study.plate.width} height={study.plate.height} loading="lazy" />
          <figcaption>{study.plate.caption}</figcaption>
        </figure>
      )}
      <Inset slug={entry.slug} />
    </>
  );
}

function Particulars({ entry, strip = false }: { entry: ChartEntry; strip?: boolean }) {
  const { study } = entry;
  return (
    <dl className={strip ? "soundings strip" : "soundings"}>
      <div><dt>Symbol</dt><dd><Symbol kind={entry.symbol} size={20} /> {entry.symbol}</dd></div>
      <div><dt>Status</dt><dd>{entry.statusLabel}{entry.abbreviations.length > 0 && <> <span className="flag">{entry.abbreviations.join(" ")}</span></>}</dd></div>
      <div><dt>Surveyed</dt><dd>{entry.surveyed.text}</dd></div>
      <div><dt>Period</dt><dd>{study.period}</dd></div>
      <div><dt>Entered</dt><dd>{study.context}</dd></div>
      <div><dt>Charted at</dt><dd>{entry.locality}</dd></div>
      <div><dt>Built with</dt><dd>{study.stack.join(", ")}</dd></div>
    </dl>
  );
}

function standing(claim: Claim): { word: string; link?: Claim["evidence"] } {
  if (claim.status === "surveyed") return { word: "Checked", link: claim.evidence };
  if (claim.status === "unsurveyed") return { word: "Not on record" };
  return { word: "As recorded" };
}

function Ledger({ entry }: { entry: ChartEntry }) {
  const { study } = entry;
  const groups: { head: string; claims: Claim[]; flag: string }[] = [
    { head: "What was built", claims: study.built, flag: "ED" },
    { head: "Result", claims: [...study.result, study.placing], flag: "PD" },
    { head: "What failed", claims: study.errata, flag: "ED" },
  ];
  return (
    <div className="ledger">
      <table>
        <caption className="hide">Every claim on this sheet and how far it has been checked</caption>
        <thead><tr><th scope="col">Claim</th><th scope="col">How it stands</th></tr></thead>
        {groups.map((group) => (
          <tbody key={group.head}>
            <tr className="ledger-head"><th scope="colgroup" colSpan={2}>{group.head}</th></tr>
            {group.claims.map((claim, i) => {
              const how = standing(claim);
              return (
                <tr key={i} data-standing={claim.status}>
                  <td>{claim.text}</td>
                  <td className="ledger-how">
                    {claim.status === "unsurveyed" && <span className="flag">{group.flag}</span>}
                    {how.word}
                    {how.link && <> <a href={how.link.href} rel="noopener">{how.link.label}</a></>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export function SailingDirection({ entry, total, heading = "h2" }: { entry: ChartEntry; total: number; heading?: "h1" | "h2" }) {
  const { study } = entry;
  const Heading = heading;
  const drop = DROPS[(entry.number - 1) % DROPS.length];
  const head = (
    <header className="direction-head">
      <p className="sheetno">Sheet {entry.number} of {total}{entry.status === "failed" ? ", report of loss" : entry.status === "doubtful" ? ", ledger of claims" : ""}</p>
      <Heading className="direction-title">{study.title}</Heading>
      <p className="direction-line">{study.line}</p>
    </header>
  );

  if (entry.status === "failed") {
    return (
      <article className="direction direction-failed" id={entry.slug} data-status={entry.status}>
        {head}
        <Particulars entry={entry} strip />
        <div className="failed-grid">
          <div className="failed-main">
            <h3>What failed</h3>
            <ol className="losses">
              {study.errata.map((claim, i) => <li key={i}><ClaimRow claim={claim} flag="ED" /></li>)}
            </ol>
          </div>
          <aside className="failed-side">
            <h3>What it was</h3>
            {study.built.map((claim, i) => <ClaimRow key={i} claim={claim} flag="ED" />)}
            <h3>Result</h3>
            {study.result.map((claim, i) => <ClaimRow key={i} claim={claim} flag="ED" />)}
            <ClaimRow claim={study.placing} flag="PD" />
            <Plate entry={entry} />
            <Source entry={entry} />
          </aside>
        </div>
      </article>
    );
  }

  if (entry.status === "doubtful") {
    return (
      <article className="direction direction-doubtful" id={entry.slug} data-status={entry.status}>
        {head}
        <div className="ledger-grid">
          <div className="ledger-side">
            <Particulars entry={entry} />
            <Plate entry={entry} />
            <Source entry={entry} />
          </div>
          <Ledger entry={entry} />
        </div>
      </article>
    );
  }

  return (
    <article className="direction" id={entry.slug} data-status={entry.status} style={{ ["--drop" as string]: `${drop}px` }}>
      {head}
      <div className="direction-grid">
        <Particulars entry={entry} />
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
          <Plate entry={entry} />
          <Source entry={entry} />
        </aside>
      </div>
    </article>
  );
}
