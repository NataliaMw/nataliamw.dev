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
            <div className="relief-stage">
              <picture>
                <source media="(max-width: 719px)" srcSet="/terrain/frame-tall-nw.jpg" width={860} height={956} />
                <img src="/terrain/frame-wide-nw.jpg" width={1600} height={1067} alt="" fetchPriority="high" decoding="async" />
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
                    <li
                      key={study.slug}
                      style={style}
                      data-open={stationNeedsRing(study)}
                      data-lit="false"
                      data-flip-tall={point.tall.x > 0.62}
                    >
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
                <svg className="pencil" viewBox="0 0 64 64" width="64" height="64" focusable="false">
                  <path d="M33 9c13-2 25 8 23 22-2 13-13 22-27 20C15 49 7 37 10 25c2-9 10-14 20-15 7-1 14 1 19 6" />
                  <path d="M12 41c-4 5-7 8-9 12" />
                </svg>
                <span className="aqui">aquí</span>
              </div>
            </div>
          </figure>
          <div className="cartouche">
            <h1 id="sheet-title">Natalia Mawyin. Ingeniera. Pinta. Guayaquil.</h1>
            <p className="sub furniture">Survey sheet · nine stations · relief 3×</p>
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
              <span>Hatched ring: the outcome of the entry is not on record.</span>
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
              <span>Unsurveyed: not on record ({totals.unsurveyed}). Failures are counted as survey data.</span>
            </li>
          </ul>
        </section>
        <section>
          <h2 className="furniture">Relief and water</h2>
          <p>Terrain exaggerated 3×. Contours every 20 m, index lines every 100 m. Drag across the sheet to move the lamp, or use the arrow keys.</p>
          <p>
            Light from the <b data-lamp-readout>north-west</b>.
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
