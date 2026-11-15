import { ABBREVIATIONS, SYMBOL_NAMES } from "@/chart/symbols.mjs";
import { EDITION, SOURCES } from "@/chart/config.mjs";

export function Notes() {
  return (
    <section id="notes" className="notes" aria-labelledby="notes-h">
      <p className="sheetno">Notes and Cautions</p>
      <h2 id="notes-h" className="section-title">Read these before relying on the sheet</h2>
      <div className="notes-grid">
        <div>
          <h3>Not for navigation</h3>
          <p>This sheet is a portfolio, not a nautical chart. Do not use it to steer anything on the Estero Salado.</p>
          <h3>Depths are modelled</h3>
          <p>
            There are no survey soundings on this sheet. Each depth is computed from the distance to the charted bank, with a little noise, and channels
            narrower than the 256-cell grid are deepened so they stay visible. Rivers that OpenStreetMap carries only as a centreline are given an
            assumed width. Shrimp ponds are left out. The tide staff reads 0 to 4 m above an assumed zero, with no tide table behind it.
            [NATALIA: say whether you want a real INOCAR tide range printed here.]
          </p>
          <h3>Positions are editorial</h3>
          <p>
            Each feature sits on a real, named estero, chosen by hand. The place does not mean the project happened there. The Estero Salado is an
            assumption. [NATALIA: confirm the Estero Salado is the place you want as the home chart.]
          </p>
          <h3>One light</h3>
          <p>
            The red light marks the feature with the newest dated record, which is Brote on 13 Nov 2026. It is the only red on the page.
            [NATALIA: confirm which project is your current flagship.]
          </p>
        </div>
        <div>
          <h3>What an agent wrote, and what was checked</h3>
          <p>
            Cold Case, Because, Therefore and Aquí Aprenderás were written by Codex in one session each, and their READMEs say so. This chart was built
            by Claude Code from a written direction. The case-study text comes from repositories, notes and a memory file, not from Natalia&apos;s head.
            [NATALIA: read every Sailing Direction once and cut what is not how you remember it.] Nothing here was rerun on the day of writing: Brote,
            Finding Mary and the Kaggle arena are as their notes record them.
          </p>
          <h3>Kaggriculture</h3>
          <p>
            The Kaggle farming-sim competition had a submission date of 30 Sep 2026. This sheet records the project from its notes only and states no
            final standing. [NATALIA: give the result, or tell me to leave it as unconfirmed.]
          </p>
          <h3>Painting</h3>
          <p>
            The cartouche says painter. No painting appears, because none was supplied, and none will be faked with a generated wash.
            [NATALIA: send 3 to 5 photos with title, year and size, or leave painting out.]
          </p>
          <h3>Language</h3>
          <p>[NATALIA: confirm bilingual or English-only for the committee. The cartouche is set in two lines, Spanish then English.]</p>
        </div>
        <div>
          <h3>Symbols</h3>
          <ul>{Object.entries(SYMBOL_NAMES).map(([key, text]) => <li key={key}>{text}</li>)}</ul>
          <p>
            Drawn after {SOURCES.symbols.label}. The Ecuadorian INOCAR 5011 sheet was not read, so [NATALIA: check the symbols against INOCAR 5011 if a
            committee will compare them].
          </p>
          <h3>Abbreviations</h3>
          <ul>{Object.entries(ABBREVIATIONS).map(([key, text]) => <li key={key}><b className="plain-b">{key}</b> {text}</li>)}</ul>
          <h3>Sources</h3>
          <ul>
            <li>Water and banks: {SOURCES.osm.label}, {SOURCES.osm.licence}, fetched {SOURCES.osm.fetched}. <a href={SOURCES.osm.url} rel="noopener">openstreetmap.org/copyright</a></li>
            <li>Land: {SOURCES.terrain.label}. <a href={SOURCES.terrain.url} rel="noopener">Attribution</a></li>
            <li>No INOCAR or Admiralty chart was traced. Fraunces and Newsreader, SIL Open Font License 1.1, are stored in /fonts with their licences.</li>
          </ul>
          <p className="edition-line">Chart No. {EDITION.chartNumber}. {EDITION.title}, {EDITION.place}. Edition of {EDITION.month}. {EDITION.author}.</p>
        </div>
      </div>
    </section>
  );
}
