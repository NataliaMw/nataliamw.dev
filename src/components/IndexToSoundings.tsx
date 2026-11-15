import Link from "next/link";
import type { ChartEntry } from "@/lib/chart-data";
import { Symbol } from "./Symbol";

export function IndexToSoundings({ entries }: { entries: ChartEntry[] }) {
  return (
    <section id="index" className="index" aria-labelledby="index-h">
      <p className="sheetno">Index to Soundings</p>
      <h2 id="index-h" className="section-title">Nine charted features</h2>
      <table>
        <caption className="hide">Symbol, name, year, status and last-surveyed date of each charted feature</caption>
        <thead>
          <tr><th scope="col">Symbol</th><th scope="col">Feature</th><th scope="col">Year</th><th scope="col">Status</th><th scope="col">Last surveyed</th></tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.slug} data-symbol={entry.symbol} data-status={entry.status}>
              <td><Symbol kind={entry.symbol} /> <span className="hide">{entry.symbol}</span></td>
              <th scope="row"><Link href={`/#${entry.slug}`}>{entry.study.title}</Link></th>
              <td className="num">{entry.year}</td>
              <td>{entry.statusLabel}{entry.abbreviations.length > 0 && <> <span className="flag">{entry.abbreviations.join(" ")}</span></>}</td>
              <td className="num">{entry.surveyed.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Shipped: a working artefact exists in the record. Doubtful: the artefact itself has not been confirmed to work. Failed: the record says the aim was missed. PD marks a result that is not on record. ED marks work whose existence or function is unconfirmed.</p>
    </section>
  );
}
