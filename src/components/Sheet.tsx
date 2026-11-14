import Link from "next/link";
import type { CSSProperties } from "react";
import { caseStudies, claimTotals, stationNeedsRing } from "@/content/caseStudies";
import { loadSheetData } from "@/lib/sheet-data";
import { ReliefEnhancer } from "./ReliefEnhancer";

const pad = (n: number) => String(n).padStart(2, "0");
const pct = (value: number) => (value * 100).toFixed(2);

export async function Sheet() {
  const data = await loadSheetData();
  const totals = claimTotals(caseStudies);
  const triStyle = {
    "--xw": pct(data.triangulation.points.wide.x),
    "--yw": pct(data.triangulation.points.wide.y),
    "--xt": pct(data.triangulation.points.tall.x),
    "--yt": pct(data.triangulation.points.tall.y),
  } as CSSProperties;

  return (
    <>
      <section className="sheet" aria-labelledby="sheet-title">
        <div className="neatline">
          <span className="corner corner-nw furniture" aria-hidden="true">
            {data.corners.northWest}
          </span>
          <span className="corner corner-se furniture" aria-hidden="true">
            {data.corners.southEast}
          </span>
          <figure
            className="relief"
            tabIndex={0}
            aria-label="Survey sheet of the Guayaquil region with nine numbered stations. Move the pointer or press the arrow keys to move the lamp."
            data-mode="image"
          >
            <picture>
              <source media="(max-width: 719px)" srcSet="/terrain/frame-tall-nw.jpg" width={860} height={593} />
              <img src="/terrain/frame-wide-nw.jpg" width={1600} height={842} alt="" fetchPriority="high" decoding="async" />
            </picture>
            <ReliefEnhancer />
            <ol className="stations" aria-label="Survey stations">
              {caseStudies.map((study, index) => {
                const point = data.stations[index].points;
                const style = {
                  "--xw": pct(point.wide.x),
                  "--yw": pct(point.wide.y),
                  "--xt": pct(point.tall.x),
                  "--yt": pct(point.tall.y),
                } as CSSProperties;
                return (
                  <li key={study.slug} style={style} data-open={stationNeedsRing(study)} data-lit="false">
                    <Link href={`/work/${study.slug}/`} prefetch={false} aria-label={`Station ${pad(index + 1)}: ${study.title}`}>
                      <span className="mark">{pad(index + 1)}</span>
                      <span className="name">{study.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            <div className="scalebar furniture" style={{ "--sbw-wide": (data.scaleBar.wide * 100).toFixed(2), "--sbw-tall": (data.scaleBar.tall * 100).toFixed(2) } as CSSProperties}>
              <div className="bar" />
              <span>0 to {data.scaleBar.km} km, front edge</span>
            </div>
            <div className="triangulation" style={triStyle} aria-hidden="true">
              <i />
              <span className="furniture">Guayaquil</span>
            </div>
          </figure>
          <div className="cartouche">
            <h1 id="sheet-title">
              Natalia Mawyin. Ingeniera. <span className="gap">Pinta.</span> Guayaquil.
            </h1>
            <p className="sub furniture">Survey sheet · nine stations · relief 3×</p>
            <p className="gapnote">
              [NATALIA: confirm the wording &quot;Pinta.&quot; and which painting or medium, if any, belongs here. A plate beside this title
              stays out until you provide a scan and say which painting.]
            </p>
          </div>
        </div>
      </section>

      <aside className="legend" aria-label="Legend">
        <section>
          <h2 className="furniture">Symbols</h2>
          <ul>
            <li className="key">
              <span className="pillar-sample" aria-hidden="true" />
              <span>Survey station, numbered. Placement is editorial, not geographic.</span>
            </li>
            <li className="key">
              <span className="ring-sample" aria-hidden="true" />
              <span>Hatched ring: outcome of the entry not yet surveyed.</span>
            </li>
            <li className="key">
              <span aria-hidden="true">▲</span>
              <span>Triangle: triangulation point, Guayaquil (Cerro Santa Ana).</span>
            </li>
          </ul>
        </section>
        <section>
          <h2 className="furniture">Claim status</h2>
          <ul>
            <li className="key">
              <span className="line-sample" aria-hidden="true" />
              <span>Surveyed: confirmed by a linked source ({totals.surveyed}).</span>
            </li>
            <li className="key">
              <span className="line-sample line-reported" aria-hidden="true" />
              <span>Reported: taken from my repos and notes, not re-run ({totals.reported}).</span>
            </li>
            <li className="key">
              <span className="line-sample line-unsurveyed" aria-hidden="true" />
              <span>Unsurveyed: a gap, written in the open ({totals.unsurveyed}). Failures are counted as survey data.</span>
            </li>
          </ul>
        </section>
        <section>
          <h2 className="furniture">Relief and water</h2>
          <p>Terrain exaggerated 3×. Contours every 20 m, index lines every 100 m. The lamp starts at the upper left; drag or move the pointer to turn it, arrow keys step it.</p>
          <p>
            Lamp: <b data-lamp-readout>NW 315°</b>
          </p>
          <p>The water level is an illustrative harmonic model, not a tide table.</p>
          <p className="tide-numeral" data-tide-level>
            50 %
          </p>
          <p data-tide-note>mean level, as drawn in the still frame</p>
        </section>
        <section>
          <h2 className="furniture">Sources</h2>
          <p>Terrain: AWS Terrain Tiles. Global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey.</p>
          <p>Shading rules after Eduard Imhof, Cartographic Relief Presentation (1965). Tidal constituent speeds from the NOAA CO-OPS harmonic constituent table.</p>
        </section>
      </aside>
    </>
  );
}
