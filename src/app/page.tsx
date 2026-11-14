import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { Sheet } from "@/components/Sheet";
import { StationTally } from "@/components/StationTally";
import { assertCaseStudies, caseStudies } from "@/content/caseStudies";

assertCaseStudies();

export default function Home() {
  return (
    <div className="sheet-page">
      <div className="ruler" aria-hidden="true" />
      <Masthead current="sheet" />
      <main style={{ display: "contents" }}>
        <Sheet />
        <div className="body-column">
          <section aria-labelledby="stations-heading">
            <div className="section-head">
              <span className="furniture">Index of stations</span>
              <h2 id="stations-heading">Nine case studies, failures included</h2>
            </div>
            <ol className="station-list">
              {caseStudies.map((study, index) => (
                <li key={study.slug}>
                  <span className="number furniture">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>
                      <Link href={`/work/${study.slug}/`} prefetch={false}>{study.title}</Link>
                    </h3>
                    <p>{study.line}</p>
                    <p className="furniture">{study.context}</p>
                    <StationTally study={study} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="method-heading" style={{ marginTop: 48 }}>
            <div className="section-head">
              <span className="furniture">Note on the sheet</span>
              <h2 id="method-heading">How the sheet is drawn</h2>
            </div>
            <div className="method">
              <p>
                The relief follows the rules Eduard Imhof set down in 1965. The lamp sits at the upper left. Higher ground is brighter.
                Shadows are tinted blue and teal and never black, and sunlit slopes run warm. Contrast is highest at the peaks and lowest in
                the valleys. Each rule is a constant in the shader, and the same constants draw the still frames you see without WebGL.
              </p>
              <p>
                The terrain is a real 90 by 60 km block around Guayaquil, from open elevation tiles, drawn three times taller than it is.
                The estuary waterline moves with a sum of five tidal constituents evaluated at your clock. It is a model for the picture. It
                is not a tide table, and no level is printed in metres.
              </p>
            </div>
          </section>
        </div>
      </main>
      <footer className="site-foot furniture">
        <span>
          <a href="https://github.com/NataliaMw">github.com/NataliaMw</a> ·{" "}
          <a href="https://www.linkedin.com/in/nmawyin">linkedin.com/in/nmawyin</a> · <Link href="/cv/">Index (CV)</Link> ·{" "}
          <Link href="/?plain=1">Plain version</Link>
        </span>
        <span>
          Terrain: AWS Terrain Tiles; SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Type: Newsreader and IBM Plex Sans
          Condensed (renamed Hoja Furniture), SIL Open Font License 1.1.
        </span>
      </footer>
    </div>
  );
}
