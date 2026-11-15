import { ABBREVIATIONS } from "@/chart/symbols.mjs";
import { EDITION, SOURCES } from "@/chart/config.mjs";

export function Notes() {
  return (
    <section id="notes" className="notes" aria-labelledby="notes-h">
      <p className="sheetno">Notes and Cautions</p>
      <h2 id="notes-h" className="section-title">Before you rely on any of this</h2>
      <div className="notes-grid">
        <ol className="cautions">
          <li>
            <h3>Not for navigation</h3>
            <p>It is a portfolio drawn as a chart. Nothing on the Estero Salado should be steered by it.</p>
          </li>
          <li>
            <h3>The depths are modelled</h3>
            <p>
              Nobody sounded these channels. Each depth comes from the distance to the bank, and the staff reads 0 to 4 metres above a zero I assumed.
              There is no tide table behind it.
            </p>
          </li>
          <li>
            <h3>The positions are my pick</h3>
            <p>Each project sits on a real estero, chosen by hand. The work did not happen there.</p>
          </li>
          <li>
            <h3>The red light</h3>
            <p>Brote carries it because it has the newest date in my records, 13 Nov 2026. It is the one red mark on the sheet.</p>
          </li>
        </ol>
        <div className="credit">
          <h3>Who drew what</h3>
          <p>
            After the first version of this site I said it looked pure AI and not something I would show. Claude Code has redrawn it since, from that sentence and from
            reviewers looking only at screenshots. It wrote this page, including the words you are reading, from my repositories and notes. Codex wrote Cold Case,
            Because, Therefore and Aquí Aprenderás, one session each, and their READMEs say so.
          </p>
          <p>
            What I checked is marked on each sheet: some claims are run or linked, most are reported from the repository, and the sheets say which. I have not read
            every sheet back in my own words yet.
          </p>
          <h3>Small print</h3>
          <p className="small-print">
            Symbols follow {SOURCES.symbols.label}; the Ecuadorian INOCAR sheet was not consulted. {Object.entries(ABBREVIATIONS).slice(0, 2).map(([key, text]) => `${key}: ${text.replace(/ \(.*$/, "").toLowerCase()}`).join("; ")}.
            Water and banks are from {SOURCES.osm.label} ({SOURCES.osm.licence}, fetched {SOURCES.osm.fetched}); land is from AWS Terrain Tiles. No INOCAR or
            Admiralty chart was traced. Titles are set in IM Fell English and text in Newsreader, both under the SIL Open Font License.
          </p>
          <p className="edition-line">Chart No. {EDITION.chartNumber}. {EDITION.title}, {EDITION.place}. Edition of {EDITION.month}. {EDITION.author}.</p>
        </div>
      </div>
    </section>
  );
}
