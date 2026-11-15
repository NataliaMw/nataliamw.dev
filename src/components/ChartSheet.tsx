"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { TIDE } from "@/chart/config.mjs";
import { fixLines, graticule, neatline } from "@/chart/frame.mjs";
import type { SceneApi } from "@/chart/scene.mjs";
import { SYMBOL_NAMES } from "@/chart/symbols.mjs";
import {
  clampTide,
  formatTideHash,
  HIGH_WATER_METRES,
  LOW_WATER_METRES,
  parseTideHash,
  stateMetres,
  stepTide,
  tideLabel,
  tideState,
} from "@/chart/tide.mjs";
import type { ChartEntry } from "@/lib/chart-data";
import { SailingDirection } from "./SailingDirection";
import { Symbol } from "./Symbol";

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;
const FRAME = neatline();
const GRATICULE = graticule();
const MAJOR_TICKS = Array.from({ length: 41 }, (_, i) => i / 10);

function TideStaff({ tide, onChange }: { tide: number; onChange: (metres: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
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
  const top = ((TIDE.maxMetres - tide) / (TIDE.maxMetres - TIDE.minMetres)) * 100;
  return (
    <div
      ref={ref}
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
      <svg className="staff-scale" viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
        {MAJOR_TICKS.map((m) => {
          const y = ((TIDE.maxMetres - m) / (TIDE.maxMetres - TIDE.minMetres)) * 400;
          const whole = Number.isInteger(m);
          const half = Math.abs(m * 2 - Math.round(m * 2)) < 1e-9;
          return <line key={m} x1={40} x2={whole ? 12 : half ? 22 : 30} y1={y} y2={y} vectorEffect="non-scaling-stroke" />;
        })}
        <line x1={40} x2={40} y1={0} y2={400} vectorEffect="non-scaling-stroke" />
      </svg>
      {[0, 1, 2, 3, 4].map((m) => (
        <span key={m} className="staff-num" style={{ top: `${((TIDE.maxMetres - m) / (TIDE.maxMetres - TIDE.minMetres)) * 100}%` }} aria-hidden="true">{m}</span>
      ))}
      <span className="staff-float" style={{ top: `${top}%` }} aria-hidden="true"><span>{tideLabel(tide)}</span></span>
    </div>
  );
}

export function ChartSheet({ entries }: { entries: ChartEntry[] }) {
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
  const labelRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const total = entries.length;
  const state = tideState(tide);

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
        const heights = await loadHeights("/chart/heightmap-256.png");
        if (cancelled) return;
        const scene = createChartScene({ canvas, heights, mode: "desktop", fontFamily: '"Newsreader Caption", serif' });
        sceneRef.current = scene;
        const size = () => {
          const box = stage.getBoundingClientRect();
          scene.setSize(box.width, box.height, Math.min(2, window.devicePixelRatio || 1));
          scene.render();
          paintLabels();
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
    const paintLabels = () => {
      const scene = sceneRef.current;
      if (!scene) return;
      const all = scene.projectAll();
      for (const [slug, point] of Object.entries(all)) {
        const el = labelRefs.current[slug];
        if (el) {
          el.style.setProperty("--lx", pct(point.x));
          el.style.setProperty("--ly", pct(point.y));
        }
      }
    };
    (window as unknown as { __paintLabels: () => void }).__paintLabels = paintLabels;
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const handle = idle ? idle(start) : window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      observer?.disconnect();
      if (!idle) window.clearTimeout(handle);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !live) return;
    scene.setTide(tide);
    scene.setHover(active);
    const frame = requestAnimationFrame(() => {
      scene.render();
      (window as unknown as { __paintLabels?: () => void }).__paintLabels?.();
    });
    return () => cancelAnimationFrame(frame);
  }, [tide, active, live]);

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
  const fix = activeEntry ? fixLines(activeEntry.marks["desktop-high"]) : null;
  const markNow = activeEntry
    ? live && sceneRef.current
      ? sceneRef.current.project(activeEntry.slug)
      : activeEntry.marks[`desktop-${state}`]
    : null;
  const featureList = (where: string) => (
    <ol className={`feature-list ${where}`}>
      {entries.map((entry) => (
        <li key={entry.slug}>
          <a href={`#${entry.slug}`} tabIndex={where === "in-stage" ? -1 : 0} onClick={(event) => { event.preventDefault(); opener.current = event.currentTarget; setOpen(entry.slug); }}>
            <span className="num">{entry.number}</span>
            <Symbol kind={entry.symbol} size={18} />
            <span className="feature-name">{entry.study.title}</span>
            <span className="feature-status">{entry.statusLabel}{entry.abbreviations.length > 0 && <> <b className="flag">{entry.abbreviations.join(" ")}</b></>}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  const openEntry = entries.find((e) => e.slug === open);

  return (
    <section ref={wrapRef} className="chart-wrap" aria-label="Chart No. 1, Estero Salado" data-live={live}>
      <div className="chart-sticky">
        <div className="chart-bar">
          <div className="tide-buttons" role="group" aria-label="Water level">
            <button type="button" aria-pressed={state === "high"} onClick={() => setTide(stateMetres("high"), true)}>High water</button>
            <button type="button" aria-pressed={state === "low"} onClick={() => setTide(stateMetres("low"), true)}>Low water</button>
          </div>
          <p className="tide-readout num" aria-live="polite">{tideLabel(tide)} on the staff</p>
        </div>
        <div ref={stageRef} className="stage" data-state={state} data-live={live}>
          <picture className="poster poster-high">
            <source media="(max-width: 760px)" srcSet="/chart/poster-phone-high.webp" type="image/webp" />
            <img src="/chart/poster-desktop-high.webp" width={2400} height={1500} alt="Chart of the Estero Salado at high water, channels flooded in aqua and blue washes." fetchPriority="high" />
          </picture>
          <picture className="poster poster-low">
            <source media="(max-width: 760px)" srcSet="/chart/poster-phone-low.webp" type="image/webp" />
            <img src={state === "low" || tide < HIGH_WATER_METRES - 0.3 ? "/chart/poster-desktop-low.webp" : undefined} width={2400} height={1500} alt="Relief of the Estero Salado at low water, channels cut below the flats." loading="lazy" />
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

          <div className="cartouche">
            <p className="cartouche-chart">Chart No. 1</p>
            <p className="cartouche-title"><i>Estero Salado</i>, Guayaquil</p>
            <h1 className="cartouche-name">Natalia Mawyin</h1>
            <p className="cartouche-line" lang="es">Ingeniera de IA, y pintora. De Guayaquil.</p>
            <p className="cartouche-line" lang="en">AI engineer, and painter. From Guayaquil.</p>
            <p className="cartouche-edition">Edition of November 2026</p>
          </div>

          <div className="legend">
            <p className="legend-head">Charted features</p>
            <ul>
              {(["light", "beacon", "buoy", "wreck"] as const).map((kind) => (
                <li key={kind}><Symbol kind={kind} size={18} /><span>{SYMBOL_NAMES[kind].replace(/ \(.*$/, "")}</span></li>
              ))}
            </ul>
            <p className="legend-abbr"><b className="plain-b">PD</b> position doubtful. <b className="plain-b">ED</b> existence doubtful.</p>
            <p className="legend-warn">Not for navigation. Depths are modelled, not surveyed.</p>
            <p className="legend-scale">Heights and depths in metres above an assumed staff zero. Vertical scale exaggerated about 45 times.</p>
          </div>

          {featureList("in-stage")}

          <ol className="marks" onKeyDown={(event) => {
            const target = (event.target as HTMLElement).closest("[data-feature]");
            if (target) moveFocus(event, target.getAttribute("data-feature") ?? "");
          }}>
            {entries.map((entry) => (
              <li
                key={entry.slug}
                ref={(el) => { labelRefs.current[entry.slug] = el; }}
                className="mark"
                data-side={entry.label.side}
                data-active={active === entry.slug}
                data-status={entry.status}
                style={{
                  ["--xd" as string]: pct(entry.marks["desktop-high"].x),
                  ["--yd" as string]: pct(entry.marks["desktop-high"].y),
                  ["--xdl" as string]: pct(entry.marks["desktop-low"].x),
                  ["--ydl" as string]: pct(entry.marks["desktop-low"].y),
                  ["--xp" as string]: pct(entry.marks["phone-high"].x),
                  ["--yp" as string]: pct(entry.marks["phone-high"].y),
                  ["--xpl" as string]: pct(entry.marks["phone-low"].x),
                  ["--ypl" as string]: pct(entry.marks["phone-low"].y),
                  ["--dy" as string]: `${entry.label.dy}px`,
                }}
              >
                <a
                  href={`#${entry.slug}`}
                  data-feature={entry.slug}
                  tabIndex={(roving ?? entries[0].slug) === entry.slug ? 0 : -1}
                  aria-haspopup="dialog"
                  aria-label={`${entry.study.title}. ${entry.symbol}, ${entry.statusLabel.toLowerCase()}${entry.abbreviations.length ? `, ${entry.abbreviations.join(" and ")}` : ""}. Sheet ${entry.number} of ${total}.`}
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
                  <span className="mark-label"><i>{entry.study.title}</i>{entry.abbreviations.length > 0 && <small>{entry.abbreviations.join(" ")}</small>}</span>
                  <span className="mark-num num">{entry.number}</span>
                </a>
              </li>
            ))}
          </ol>

          <TideStaff tide={tide} onChange={(m) => setTide(m, true)} />
        </div>
        {featureList("below-stage")}

      </div>

      {openEntry && (
        <>
          <div className="scrim" onClick={closePanel} aria-hidden="true" />
          <aside ref={panelRef} className="panel" role="dialog" aria-modal="false" aria-label={`Sailing Direction: ${openEntry.study.title}`} tabIndex={-1}>
            <div className="panel-bar">
              <a href={`/work/${openEntry.slug}/`}>Open as a page</a>
              <button type="button" onClick={closePanel}>Close (Esc)</button>
            </div>
            <SailingDirection entry={openEntry} total={total} />
          </aside>
        </>
      )}
    </section>
  );
}
