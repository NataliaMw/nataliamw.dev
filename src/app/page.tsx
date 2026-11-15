import { Masthead } from "@/components/Masthead";
import { ChartSheet } from "@/components/ChartSheet";
import { IndexToSoundings } from "@/components/IndexToSoundings";
import { SailingDirection } from "@/components/SailingDirection";
import { Notes } from "@/components/Notes";
import { Corrections } from "@/components/Corrections";
import { assertCaseStudies } from "@/content/caseStudies";
import { buildEntries, toClientEntry } from "@/lib/chart-data";

assertCaseStudies();

export default function Home() {
  const entries = buildEntries();
  return (
    <div className="page">
      <Masthead />
      <main>
        <ChartSheet entries={entries.map(toClientEntry)} />
        <div className="below">
          <IndexToSoundings entries={entries} />
          <section id="directions" aria-labelledby="directions-h">
            <p className="sheetno">Sailing Directions</p>
            <h2 id="directions-h" className="section-title">What each feature is, what came of it, and what failed</h2>
            {entries.map((entry) => (
              <SailingDirection key={entry.slug} entry={entry} total={entries.length} />
            ))}
          </section>
          <Notes />
          <Corrections />
        </div>
      </main>
      <footer className="site-foot">
        <p>Chart No. 1, Estero Salado, Guayaquil. Edition of November 2026. Natalia Mawyin. Not for navigation.</p>
        <p>
          <a href="https://github.com/NataliaMw" rel="noopener">github.com/NataliaMw</a>, <a href="https://www.linkedin.com/in/nmawyin" rel="noopener">linkedin.com/in/nmawyin</a>.
          Water and banks from OpenStreetMap contributors (ODbL). Land from AWS Terrain Tiles, SRTM and GMTED2010 courtesy of the U.S. Geological Survey.
        </p>
      </footer>
    </div>
  );
}
