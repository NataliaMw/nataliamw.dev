import Image from "next/image";
import type { Claim } from "@/content/caseStudies";
import type { ChartEntry } from "@/lib/chart-data";
import { asset } from "@/lib/asset";
import { Inset } from "./Inset";
import { Symbol } from "./Symbol";

export type SheetForm = "ledger" | "loss" | "plate" | "notebook" | "facing";

const NOTEBOOK = new Set(["band-of-agents", "because-therefore"]);

export function formFor(entry: ChartEntry): SheetForm {
  if (entry.status === "failed") return "loss";
  if (entry.status === "doubtful") return "ledger";
  if (entry.study.plate) return "plate";
  return NOTEBOOK.has(entry.slug) ? "notebook" : "facing";
}

const DROPS = { facing: 72, notebook: 0 };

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
        <a href={claim.evidence.href} rel="noopener">{claim.evidence.label}</a>
      </p>
    );
  }
  return <p className="claim">{claim.text}</p>;
}

function Claims({ claims, flag }: { claims: Claim[]; flag: string }) {
  return <>{claims.map((claim, i) => <ClaimRow key={i} claim={claim} flag={flag} />)}</>;
}

function Source({ entry }: { entry: ChartEntry }) {
  const { study } = entry;
  const shown = new Set([...study.built, ...study.result, ...study.errata].flatMap((claim) => (claim.evidence ? [claim.evidence.href] : [])));
  const links = study.links.filter((link) => !shown.has(link.href));
  if (links.length === 0) return null;
  return (
    <div className="source">
      <h3>Source</h3>
      <p className="claim">{links.map((link) => <a key={link.href} href={link.href} rel="noopener">{link.label}</a>)}</p>
    </div>
  );
}

function Plate({ entry }: { entry: ChartEntry }) {
  const { plate } = entry.study;
  if (!plate) return null;
  return (
    <figure className="plate" data-shape={plate.height > plate.width ? "tall" : "wide"}>
      <Image src={asset(plate.src)} alt={plate.alt} width={plate.width} height={plate.height} loading="lazy" />
      <figcaption>{plate.caption}</figcaption>
    </figure>
  );
}

function Rail({ entry }: { entry: ChartEntry }) {
  const { study } = entry;
  return (
    <div className="rail">
      <dl className="soundings">
        <div><dt>Symbol</dt><dd><Symbol kind={entry.symbol} size={20} /> {entry.symbol}</dd></div>
        <div><dt>Status</dt><dd>{entry.statusLabel}{entry.abbreviations.length > 0 && <> <span className="flag">{entry.abbreviations.join(" ")}</span></>}</dd></div>
        <div><dt>Surveyed</dt><dd>{entry.surveyed.text}</dd></div>
        <div><dt>Period</dt><dd>{study.period}</dd></div>
        <div><dt>Entered</dt><dd>{study.context}</dd></div>
        <div><dt>Charted at</dt><dd>{entry.locality}</dd></div>
        <div><dt>Built with</dt><dd>{study.stack.join(", ")}</dd></div>
      </dl>
      {!study.plate && <Inset slug={entry.slug} />}
    </div>
  );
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
        <caption className="hide">Every claim on this sheet, with what has been run or checked</caption>
        <thead><tr><th scope="col">Claim</th><th scope="col">Run or checked</th></tr></thead>
        {groups.map((group) => (
          <tbody key={group.head}>
            <tr className="ledger-head"><th scope="colgroup" colSpan={2}>{group.head}</th></tr>
            {group.claims.map((claim, i) => (
              <tr key={i} data-standing={claim.status}>
                <td>{claim.text}</td>
                <td className="ledger-how">
                  {claim.status === "unsurveyed" && <><span className="flag">{group.flag}</span>Not on record</>}
                  {claim.status === "surveyed" && claim.evidence && <>Checked <a href={claim.evidence.href} rel="noopener">{claim.evidence.label}</a></>}
                  {claim.status === "reported" && claim.state}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function Body({ entry, form }: { entry: ChartEntry; form: SheetForm }) {
  const { study } = entry;
  if (form === "ledger") {
    return (
      <div className="body">
        <Ledger entry={entry} />
        <Source entry={entry} />
      </div>
    );
  }
  if (form === "loss") {
    return (
      <div className="body loss-grid">
        <div className="loss-main">
          <h3>What failed</h3>
          <ol className="losses">
            {study.errata.map((claim, i) => <li key={i}><ClaimRow claim={claim} flag="ED" /></li>)}
          </ol>
        </div>
        <aside className="loss-side">
          <h3>What it was</h3>
          <Claims claims={study.built} flag="ED" />
          <h3>Result</h3>
          <Claims claims={[...study.result, study.placing]} flag="PD" />
          <Source entry={entry} />
        </aside>
      </div>
    );
  }
  if (form === "plate") {
    return (
      <div className="body plate-body" data-shape={study.plate && study.plate.height > study.plate.width ? "tall" : "wide"}>
        <Plate entry={entry} />
        <div className="plate-cols">
          <section><h3>What was built</h3><Claims claims={study.built} flag="ED" /></section>
          <section><h3>Result</h3><Claims claims={[...study.result, study.placing]} flag="PD" /><Source entry={entry} /></section>
          <section><h3>What failed</h3><Claims claims={study.errata} flag="ED" /></section>
        </div>
      </div>
    );
  }
  if (form === "notebook") {
    const rows = [
      { label: "Built", head: "What was built", claims: study.built, flag: "ED" },
      { label: "Result", head: "Result", claims: [...study.result, study.placing], flag: "PD" },
      { label: "Failed", head: "What failed", claims: study.errata, flag: "ED" },
    ];
    return (
      <div className="body notebook">
        {rows.map((row) => (
          <section key={row.label} className="notebook-row">
            <h3><span aria-hidden="true">{row.label}</span><span className="hide">{row.head}</span></h3>
            <div><Claims claims={row.claims} flag={row.flag} /></div>
          </section>
        ))}
        <Source entry={entry} />
      </div>
    );
  }
  return (
    <div className="body facing" style={{ ["--drop" as string]: `${DROPS.facing}px` }}>
      <div className="facing-wide">
        <h3>What was built</h3>
        <Claims claims={study.built} flag="ED" />
        <h3>Result</h3>
        <Claims claims={[...study.result, study.placing]} flag="PD" />
      </div>
      <aside className="facing-side">
        <h3>What failed</h3>
        <Claims claims={study.errata} flag="ED" />
        <Source entry={entry} />
      </aside>
    </div>
  );
}

const FORM_NAME: Record<SheetForm, string> = {
  ledger: "ledger of claims",
  loss: "report of loss",
  plate: "with plate",
  notebook: "notebook",
  facing: "facing pages",
};

export function SailingDirection({ entry, total, heading = "h2" }: { entry: ChartEntry; total: number; heading?: "h1" | "h2" }) {
  const { study } = entry;
  const Heading = heading;
  const form = formFor(entry);
  return (
    <article className={`direction form-${form}`} id={entry.slug} data-status={entry.status} data-form={form}>
      <header className="direction-head">
        <p className="sheetno">Sheet {entry.number} of {total}, {FORM_NAME[form]}</p>
        <Heading className="direction-title">{study.title}</Heading>
        <p className="direction-line">{study.line}</p>
      </header>
      <div className="frame">
        <Rail entry={entry} />
        <Body entry={entry} form={form} />
      </div>
    </article>
  );
}
