import { ABBREVIATIONS } from "@/chart/symbols.mjs";
import { EDITION, SOURCES } from "@/chart/config.mjs";

export function Notes() {
  return (
    <section id="notes" className="notes" aria-labelledby="notes-h">
      <p className="sheetno">Notes and Cautions</p>
      <h2 id="notes-h" className="section-title">Four cautions and one credit</h2>
      <div className="notes-grid">
        <ol className="cautions">
          <li>
            <h3>Not for navigation</h3>
            <p>This is a portfolio drawn as a chart. Do not steer anything on the Estero Salado by it.</p>
          </li>
          <li>
            <h3>Depths are modelled</h3>
            <p>
              No survey took these soundings. Each depth is worked out from the distance to the bank, and the tide staff reads 0 to 4 metres above a zero
              I assumed, with no tide table behind it.
            </p>
          </li>
          <li>
            <h3>Positions are editorial</h3>
            <p>Every project sits on a real, named estero that I picked by hand. The place does not mean the work happened there.</p>
          </li>
          <li>
            <h3>One light</h3>
            <p>The red light marks the project with the newest dated record, Brote on 13 Nov 2026. It is the only red on the sheet.</p>
          </li>
        </ol>
        <div className="credit">
          <h3>Who drew what</h3>
          <p>
            I gave the direction and Claude Code drew this sheet. Codex wrote Cold Case, Because, Therefore and Aquí Aprenderás, one session each, and
            their READMEs say so. The case texts come from repositories and notes, and nothing was rerun when they were written.
          </p>
          <h3>Small print</h3>
          <p className="small-print">
            Symbols follow {SOURCES.symbols.label}; the Ecuadorian INOCAR sheet was not consulted. {Object.entries(ABBREVIATIONS).slice(0, 2).map(([key, text]) => `${key}: ${text.replace(/ \(.*$/, "").toLowerCase()}`).join("; ")}.
            Water and banks are from {SOURCES.osm.label} ({SOURCES.osm.licence}, fetched {SOURCES.osm.fetched}); land is from AWS Terrain Tiles. No INOCAR or
            Admiralty chart was traced. Fraunces and Newsreader are set under the SIL Open Font License.
          </p>
          <p className="edition-line">Chart No. {EDITION.chartNumber}. {EDITION.title}, {EDITION.place}. Edition of {EDITION.month}. {EDITION.author}.</p>
        </div>
      </div>
    </section>
  );
}
