"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { VERTICAL_EXAGGERATION } from "@/chart/camera.mjs";
import { TIDE } from "@/chart/config.mjs";
import { fixLines, graticule, neatline } from "@/chart/frame.mjs";
import { placeLabels } from "@/chart/labels.mjs";
import type { SceneApi } from "@/chart/scene.mjs";
import { SYMBOL_NAMES } from "@/chart/symbols.mjs";
import {
  clampTide,
  formatTideHash,
  HIGH_WATER_METRES,
  LOW_WATER_METRES,
  parseTideHash,
  reliefProgress,
  stateMetres,
  stepTide,
  tideLabel,
  tideState,
} from "@/chart/tide.mjs";
import type { ClientEntry } from "@/lib/chart-data";
import { asset } from "@/lib/asset";
import { Symbol } from "./Symbol";

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;
const RELIEF_VISIBLE_FROM = 0.2;

function TideStaff({ tide, onChange }: { tide: number; onChange: (metres: number) => void }) {
  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    onChange(clampTide(Math.round((TIDE.maxMetres - fraction * (TIDE.maxMetres - TIDE.minMetres)) * 10) / 10));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 0.5, PageDown: -0.5 };
    if (event.key in keys) {
      event.preventDefault();
      onChange(stepTide(tide, Math.sign(keys[event.key]), Math.abs(keys[event.key])));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(TIDE.minMetres);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(TIDE.maxMetres);
    }
  };
  const span = TIDE.maxMetres - TIDE.minMetres;
  const top = ((TIDE.maxMetres - tide) / span) * 100;
  const bandCount = span * 5;
  return (
    <div className="staff-col">
      <p className="staff-readout num" aria-hidden="true">{tideLabel(tide)}</p>
      <div
        className="staff"
        role="slider"
        tabIndex={0}
        aria-label="Tide staff"
        aria-orientation="vertical"
        aria-valuemin={TIDE.minMetres}
        aria-valuemax={TIDE.maxMetres}
        aria-valuenow={Number(tide.toFixed(1))}
        aria-valuetext={`${tideLabel(tide)} above staff zero, ${tideState(tide)} water`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          fromPointer(event);
        }}
        onPointerMove={(event) => event.buttons === 1 && fromPointer(event)}
      >
        <div className="staff-board" aria-hidden="true">
          {Array.from({ length: bandCount }, (_, i) => (
            <span key={i} className="staff-band" data-ink={i % 2 === 0} style={{ top: `${(i / bandCount) * 100}%`, height: `${100 / bandCount}%` }} />
          ))}
        </div>
        {[0, 1, 2, 3, 4].map((m) => (
          <span key={m} className="staff-num" style={{ top: `${((TIDE.maxMetres - m) / span) * 100}%` }} aria-hidden="true">{m}</span>
        ))}
        <span className="staff-float" style={{ top: `${top}%` }} aria-hidden="true" />
      </div>
      <p className="staff-foot" aria-hidden="true">metres above staff zero</p>
    </div>
  );
}

function panelHtml(slug: string) {
  const article = document.getElementById(slug);
  return article ? article.outerHTML.replace(`id="${slug}"`, "") : "";
}

function viewCaption(live: boolean, relief: number, tide: number) {
  const state = tideState(tide);
  if (live && relief > RELIEF_VISIBLE_FROM) return `Relief at ${tideLabel(tide)}. Vertical scale exaggerated about ${VERTICAL_EXAGGERATION} times.`;
  return state === "low"
    ? `Plan at low water, ${tideLabel(tide)}. Flats that dry are tinted paper; only the channels hold water.`
    : `Plan at high water, ${tideLabel(tide)}. The flats are covered and the channels run full.`;
}

export function ChartSheet({ entries }: { entries: ClientEntry[] }) {
  const [tide, setTideState] = useState<number>(HIGH_WATER_METRES);
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [roving, setRoving] = useState<string | null>(null);
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SceneApi | null>(null);
  const userSet = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const markRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const total = entries.length;
  const state = tideState(tide);
  const relief = reliefProgress(tide);
  const showsRelief = live && relief > RELIEF_VISIBLE_FROM;
  const shownProgress = live ? Math.round(relief * 50) / 50 : 0;
  const FRAME = useMemo(() => neatline(shownProgress), [shownProgress]);
  const GRATICULE = useMemo(() => graticule(0.05, shownProgress), [shownProgress]);

  const setTide = useCallback((metres: number, fromUser: boolean) => {
    const value = clampTide(metres);
    setTideState(value);
    if (fromUser) {
      userSet.current = true;
      try {
        window.history.replaceState(null, "", formatTideHash(value));
      } catch {}
    }
  }, []);

  useEffect(() => {
    const parsed = parseTideHash(window.location.hash);
    if (parsed !== null) {
      userSet.current = true;
      setTideState(parsed);
    }
    const onHash = () => {
      const next = parseTideHash(window.location.hash);
      if (next !== null) {
        userSet.current = true;
        setTideState(next);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 761px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onScroll = () => {
      if (userSet.current || !wide.matches || calm.matches || !wrapRef.current) return;
      const rect = wrapRef.current.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      if (span <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / (span * 0.8)));
      setTideState(HIGH_WATER_METRES - progress * (HIGH_WATER_METRES - LOW_WATER_METRES));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const layoutLabels = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || !window.matchMedia("(min-width: 761px)").matches) return;
    const box = stage.getBoundingClientRect();
    if (box.width === 0) return;
    const scene = sceneRef.current;
    const items = entries.flatMap((entry) => {
      const el = markRefs.current[entry.slug];
      const label = el?.querySelector<HTMLElement>(".mark-label");
      if (!el || !label) return [];
      const point = scene ? scene.project(entry.slug) : entry.marks.desktop;
      return [{ id: entry.slug, x: point.x * box.width, y: point.y * box.height, w: label.offsetWidth, h: label.offsetHeight, priority: entry.number }];
    });
    const placements = placeLabels({ items, bounds: { x: 0, y: 0, w: box.width, h: box.height } });
    for (const [slug, place] of Object.entries(placements)) {
      const el = markRefs.current[slug];
      if (!el) continue;
      el.style.setProperty("--ox", `${place.x.toFixed(1)}px`);
      el.style.setProperty("--oy", `${place.y.toFixed(1)}px`);
      el.style.setProperty("--lw", place.leader ? `${place.leader.length.toFixed(1)}px` : "0px");
      el.style.setProperty("--la", place.leader ? `${place.leader.angle.toFixed(3)}rad` : "0rad");
    }
  }, [entries]);

  const paintMarks = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    for (const [slug, point] of Object.entries(scene.projectAll())) {
      const el = markRefs.current[slug];
      if (el) {
        el.style.setProperty("--lx", pct(point.x));
        el.style.setProperty("--ly", pct(point.y));
      }
    }
  }, []);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 761px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!wide.matches || calm.matches || connection?.saveData) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    const start = async () => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;
      const probe = document.createElement("canvas");
      if (!probe.getContext("webgl2")) return;
      try {
        const [{ createChartScene, loadHeights }] = await Promise.all([import("@/chart/scene.mjs"), document.fonts.load('64px "Newsreader Caption"')]);
        const heights = await loadHeights(asset("/chart/heightmap-256.png"));
        if (cancelled) return;
        const scene = createChartScene({ canvas, heights, mode: "desktop", fontFamily: '"Newsreader Caption", serif' });
        sceneRef.current = scene;
        const size = () => {
          const box = stage.getBoundingClientRect();
          scene.setSize(box.width, box.height, Math.min(2, window.devicePixelRatio || 1));
          scene.render();
          paintMarks();
          layoutLabels();
        };
        observer = new ResizeObserver(size);
        observer.observe(stage);
        canvas.addEventListener("webglcontextlost", () => {
          setLive(false);
          sceneRef.current = null;
        });
        size();
        setLive(true);
      } catch {
        sceneRef.current = null;
      }
    };
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const handle = idle ? idle(start) : window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      observer?.disconnect();
      if (!idle) window.clearTimeout(handle);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [layoutLabels, paintMarks]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !live) return;
    scene.setTide(tide);
    scene.setHover(active);
    const frame = requestAnimationFrame(() => {
      scene.render();
      paintMarks();
      layoutLabels();
    });
    return () => cancelAnimationFrame(frame);
  }, [tide, active, live, paintMarks, layoutLabels]);

  useEffect(() => {
    const fonts = document.fonts?.ready;
    let cancelled = false;
    (fonts ?? Promise.resolve()).then(() => !cancelled && layoutLabels());
    window.addEventListener("resize", layoutLabels);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", layoutLabels);
    };
  }, [layoutLabels]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    document.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function closePanel() {
    setOpen(null);
    opener.current?.focus();
  }

  function moveFocus(event: KeyboardEvent<HTMLOListElement>, slug: string) {
    const order = entries.map((e) => e.slug);
    const index = order.indexOf(slug);
    const delta = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = order[(index + delta + order.length) % order.length];
    (document.querySelector(`[data-feature="${next}"]`) as HTMLElement | null)?.focus();
  }

  const activeEntry = entries.find((e) => e.slug === active);
  const fix = activeEntry ? fixLines(activeEntry.marks.desktop, shownProgress) : null;
  const markNow = activeEntry ? (live && sceneRef.current ? sceneRef.current.project(activeEntry.slug) : activeEntry.marks.desktop) : null;

  const openEntry = entries.find((e) => e.slug === open);

  return (
    <section ref={wrapRef} className="chart-wrap" aria-label="Chart No. 1, Estero Salado" data-live={live}>
      <div className="chart-sticky">
        <div className="chart-left">
          <div className="cartouche">
            <p className="cartouche-chart">Chart No. 1</p>
            <p className="cartouche-title"><i>Estero Salado</i>, Guayaquil</p>
            <p className="cartouche-by"><span lang="es">Levantó</span> / <i lang="en">Surveyed by</i></p>
            <h1 className="cartouche-name">Natalia Mawyin</h1>
            <p className="cartouche-edition"><span lang="es">Edición de noviembre de 2026</span><i lang="en">Edition of November 2026</i></p>
            <p className="cartouche-edition"><span lang="es">No apta para la navegación</span><i lang="en">Not for navigation</i></p>
          </div>

          <div className="chart-bar">
            <div className="tide-buttons" role="group" aria-label="Water level">
              <button type="button" aria-pressed={state === "high"} onClick={() => setTide(stateMetres("high"), true)}>High water</button>
              <button type="button" aria-pressed={state === "low"} onClick={() => setTide(stateMetres("low"), true)}>Low water</button>
            </div>
            <p className="tide-readout num" aria-live="polite">{tideLabel(tide)} on the staff</p>
          </div>

          <ol className="feature-list">
            {entries.map((entry) => (
              <li key={entry.slug}>
                <a href={`#${entry.slug}`} onClick={(event) => { event.preventDefault(); opener.current = event.currentTarget; setOpen(entry.slug); }}>
                  <span className="num">{entry.number}</span>
                  <Symbol kind={entry.symbol} size={18} />
                  <span className="feature-name">{entry.title}</span>
                  <span className="feature-status">{entry.statusLabel}{entry.abbreviations.length > 0 && <> <b className="flag">{entry.abbreviations.join(" ")}</b></>}</span>
                </a>
              </li>
            ))}
          </ol>

          <div className="legend">
            <ul>
              {(["light", "beacon", "buoy", "wreck"] as const).map((kind) => (
                <li key={kind}><Symbol kind={kind} size={18} /><span>{SYMBOL_NAMES[kind].replace(/ \(.*$/, "")}</span></li>
              ))}
            </ul>
            <p className="legend-abbr"><b className="plain-b">PD</b> position doubtful. <b className="plain-b">ED</b> existence doubtful.</p>
          </div>
        </div>

        <div ref={stageRef} className="stage" data-state={state} data-live={live} data-relief={showsRelief}>
          <picture className="poster poster-high">
            <source media="(max-width: 760px)" srcSet={asset("/chart/poster-phone-high.webp")} type="image/webp" />
            <img src={asset("/chart/poster-desktop-high.webp")} width={1500} height={1293} alt="Plan of the Estero Salado at high water: channels flooded in aqua and blue washes, soundings in small figures." fetchPriority="high" />
          </picture>
          <picture className="poster poster-low">
            <source media="(max-width: 760px)" srcSet={asset("/chart/poster-phone-low.webp")} type="image/webp" />
            <img src={state === "low" || tide < HIGH_WATER_METRES - 0.3 ? asset("/chart/poster-desktop-low.webp") : undefined} width={1500} height={1293} alt="Plan of the Estero Salado at low water: the flats stand dry and only the channels hold water." loading="lazy" />
          </picture>
          <canvas ref={canvasRef} className="live" aria-hidden="true" />

          <svg className="furniture" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
              <polygon className="neatline" vectorEffect="non-scaling-stroke" points={[FRAME.tl, FRAME.tr, FRAME.br, FRAME.bl].map((p) => `${(p.x * 100).toFixed(2)},${(p.y * 100).toFixed(2)}`).join(" ")} />
            </svg>
            {GRATICULE.top.map((t) => (
              <svg key={`t${t.label}`} x={pct(t.x)} y={pct(t.y)} overflow="visible">
                <line x1={0} x2={0} y1={0} y2={-7} />
                <text x={0} y={-11} textAnchor="middle" className="tick-label">{t.label}</text>
              </svg>
            ))}
            {GRATICULE.left.map((t) => (
              <svg key={`l${t.label}`} x={pct(t.x)} y={pct(t.y)} overflow="visible">
                <line x1={0} x2={-7} y1={0} y2={0} />
                <text x={-11} y={0} textAnchor="end" dominantBaseline="middle" className="tick-label">{t.label}</text>
              </svg>
            ))}
            {GRATICULE.bottom.map((t) => (
              <svg key={`b${t.label}`} x={pct(t.x)} y={pct(t.y)} overflow="visible"><line x1={0} x2={0} y1={0} y2={7} /></svg>
            ))}
            {GRATICULE.right.map((t) => (
              <svg key={`r${t.label}`} x={pct(t.x)} y={pct(t.y)} overflow="visible"><line x1={0} x2={7} y1={0} y2={0} /></svg>
            ))}
            {fix && markNow && (
              <g className="bearings">
                <line x1={pct(fix.top.x)} y1={pct(fix.top.y)} x2={pct(markNow.x)} y2={pct(markNow.y)} />
                <line x1={pct(fix.left.x)} y1={pct(fix.left.y)} x2={pct(markNow.x)} y2={pct(markNow.y)} />
              </g>
            )}
          </svg>

          <ol className="marks" onKeyDown={(event) => {
            const target = (event.target as HTMLElement).closest("[data-feature]");
            if (target) moveFocus(event, target.getAttribute("data-feature") ?? "");
          }}>
            {entries.map((entry) => (
              <li
                key={entry.slug}
                ref={(el) => { markRefs.current[entry.slug] = el; }}
                className="mark"
                data-active={active === entry.slug}
                data-status={entry.status}
                style={{
                  ["--xd" as string]: pct(entry.marks.desktop.x),
                  ["--yd" as string]: pct(entry.marks.desktop.y),
                  ["--xp" as string]: pct(entry.marks.phone.x),
                  ["--yp" as string]: pct(entry.marks.phone.y),
                  ["--ox" as string]: `${entry.label.x}cqw`,
                  ["--oy" as string]: `${entry.label.y}cqw`,
                  ["--lw" as string]: entry.label.leader ? `${entry.label.leader.length}cqw` : "0px",
                  ["--la" as string]: `${entry.label.leader?.angle ?? 0}rad`,
                }}
              >
                <a
                  href={`#${entry.slug}`}
                  data-feature={entry.slug}
                  tabIndex={(roving ?? entries[0].slug) === entry.slug ? 0 : -1}
                  aria-haspopup="dialog"
                  aria-label={`${entry.title}. ${entry.symbol}, ${entry.statusLabel.toLowerCase()}${entry.abbreviations.length ? `, ${entry.abbreviations.join(" and ")}` : ""}. Sheet ${entry.number} of ${total}.`}
                  onMouseEnter={() => setActive(entry.slug)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => { setActive(entry.slug); setRoving(entry.slug); }}
                  onBlur={() => setActive(null)}
                  onClick={(event) => {
                    event.preventDefault();
                    opener.current = event.currentTarget;
                    setOpen(entry.slug);
                  }}
                >
                  <span className={`ring${entry.abbreviations.length ? " ring-doubtful" : ""}`} />
                  <span className="mark-symbol"><Symbol kind={entry.symbol} size={20} /></span>
                  <span className="mark-num num">{entry.number}</span>
                  <span className="leader" />
                  <span className="mark-label"><i>{entry.title}</i>{entry.abbreviations.length > 0 && <small>{entry.abbreviations.join(" ")}</small>}</span>
                </a>
              </li>
            ))}
          </ol>

          <p className="view-caption">{viewCaption(live, relief, tide)}</p>
        </div>

        <TideStaff tide={tide} onChange={(m) => setTide(m, true)} />
      </div>

      {openEntry && (
        <>
          <div className="scrim" onClick={closePanel} aria-hidden="true" />
          <aside ref={panelRef} className="panel" role="dialog" aria-modal="false" aria-label={`Sailing Direction: ${openEntry.title}`} tabIndex={-1}>
            <div className="panel-bar">
              <a href={asset(`/work/${openEntry.slug}/`)}>Open as a page</a>
              <button type="button" onClick={closePanel}>Close (Esc)</button>
            </div>
            <div dangerouslySetInnerHTML={{ __html: panelHtml(openEntry.slug) }} />
          </aside>
        </>
      )}
    </section>
  );
}
