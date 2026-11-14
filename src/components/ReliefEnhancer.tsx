"use client";

import { useEffect, useRef } from "react";
import { azimuthFromPointer, frameWeights, nearestStationToLamp, normaliseAzimuth, stepAzimuth } from "@/terrain/lamp.mjs";
import { tideLevel, tidePercent, waterlineMetres } from "@/terrain/tide.mjs";

const START_AZIMUTH = 315;
const SLOW_FRAME_MS = 50;
const SLOW_FRAME_LIMIT = 30;

type Relief = {
  setLamp: (deg: number) => void;
  setWaterline: (metres: number) => void;
  setHighlight: (index: number) => void;
  setView: (name: string) => void;
  resize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
};

function compassWord(deg: number): string {
  const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return names[Math.round(normaliseAzimuth(deg) / 45) % 8];
}

export function ReliefEnhancer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const figure = canvas?.closest<HTMLElement>(".relief");
    if (!canvas || !figure) return;

    const params = new URLSearchParams(window.location.search);
    const plain = params.get("plain") === "1";
    if (plain) document.documentElement.dataset.plain = "true";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const saveData = Boolean(connection?.saveData);
    const narrow = window.matchMedia("(max-width: 719px)");
    const stationItems = Array.from(figure.querySelectorAll<HTMLElement>(".stations li"));
    const lampReadouts = Array.from(document.querySelectorAll<HTMLElement>("[data-lamp-readout]"));
    const tideReadouts = Array.from(document.querySelectorAll<HTMLElement>("[data-tide-level]"));
    const tideNotes = Array.from(document.querySelectorAll<HTMLElement>("[data-tide-note]"));

    let target = START_AZIMUTH;
    let current = START_AZIMUTH;
    let relief: Relief | null = null;
    let frameLayers: Record<string, HTMLImageElement> = {};
    let visible = true;
    let dirty = true;
    let raf = 0;
    let disposed = false;
    let lastFrameTime = 0;
    let slowFrames = 0;
    let waterline = waterlineMetres(0);

    const highlightStation = (azimuth: number) => {
      const lit = nearestStationToLamp(azimuth);
      stationItems.forEach((item, index) => {
        item.dataset.lit = index === lit ? "true" : "false";
      });
      if (relief) relief.setHighlight(lit);
    };

    const applyLamp = () => {
      lampReadouts.forEach((node) => {
        node.textContent = `${compassWord(current)} ${Math.round(current)}°`;
      });
      highlightStation(current);
      if (relief) {
        relief.setLamp(current);
      } else {
        const weights = frameWeights(current);
        for (const [name, layer] of Object.entries(frameLayers)) {
          layer.style.opacity = String(weights[name as "nw" | "n" | "w"] ?? 0);
        }
      }
      dirty = true;
    };

    const tick = (now: number) => {
      raf = 0;
      if (disposed) return;
      const next = stepAzimuth(current, target, !reducedMotion);
      const moved = next !== current;
      current = next;
      if (moved) applyLamp();
      if (relief && dirty && visible) {
        relief.render();
        dirty = false;
        if (moved && lastFrameTime) {
          if (now - lastFrameTime > SLOW_FRAME_MS) slowFrames += 1;
          if (slowFrames >= SLOW_FRAME_LIMIT) {
            fallToImage();
            return;
          }
        }
        lastFrameTime = moved ? now : 0;
      }
      if (current !== target || dirty) schedule();
    };

    const schedule = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(tick);
    };

    const setTarget = (deg: number) => {
      target = normaliseAzimuth(deg);
      schedule();
    };

    const ensureFrameLayers = () => {
      if (Object.keys(frameLayers).length > 0) return;
      const base = figure.querySelector<HTMLImageElement>("picture img");
      if (!base) return;
      const source = base.currentSrc || base.src;
      frameLayers = { nw: base };
      for (const name of ["n", "w"]) {
        const layer = document.createElement("img");
        layer.className = "frame-layer";
        layer.alt = "";
        layer.decoding = "async";
        layer.src = source.replace(/frame-(wide|tall)-nw/, `frame-$1-${name}`);
        figure.querySelector("picture")?.appendChild(layer);
        frameLayers[name] = layer;
      }
      Object.values(frameLayers).forEach((layer) => {
        layer.style.opacity = layer === base ? "1" : "0";
      });
    };

    function fallToImage() {
      relief?.dispose();
      relief = null;
      figure!.dataset.mode = "image";
      ensureFrameLayers();
      applyLamp();
    }

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.buttons === 0) return;
      const box = figure.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      setTarget(azimuthFromPointer(dx, dy));
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        event.preventDefault();
        setTarget(target - 8);
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        event.preventDefault();
        setTarget(target + 8);
      }
    };

    figure.addEventListener("pointermove", onPointer);
    figure.addEventListener("pointerdown", onPointer);
    figure.addEventListener("keydown", onKey);

    const updateTide = () => {
      const level = tideLevel(new Date());
      const metres = waterlineMetres(level);
      const live = Boolean(relief);
      tideReadouts.forEach((node) => {
        node.textContent = live ? `${tidePercent(level)} %` : "50 %";
      });
      tideNotes.forEach((node) => {
        node.textContent = live ? "of modelled range, at your clock" : "mean level, as drawn in the still frame";
      });
      if (relief && Math.abs(metres - waterline) > 0.004) {
        waterline = metres;
        relief.setWaterline(metres);
        dirty = true;
        schedule();
      }
    };
    const tideTimer = window.setInterval(updateTide, 250);

    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) {
        dirty = true;
        schedule();
      }
    });
    observer.observe(figure);

    const resize = () => {
      if (!relief) return;
      const box = figure.getBoundingClientRect();
      relief.setView(narrow.matches ? "tall" : "wide");
      relief.resize(Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height)));
      dirty = true;
      schedule();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(figure);

    const afterFirstPaint = () =>
      new Promise<void>((resolve) => {
        const idle = () => window.setTimeout(() => ("requestIdleCallback" in window ? window.requestIdleCallback(() => resolve(), { timeout: 3000 }) : resolve()), 900);
        if (document.readyState === "complete") idle();
        else window.addEventListener("load", idle, { once: true });
      });

    const start = async () => {
      if (plain || saveData) {
        fallToImage();
        updateTide();
        return;
      }
      const probe = document.createElement("canvas");
      if (!probe.getContext("webgl2")) {
        fallToImage();
        updateTide();
        return;
      }
      try {
        await afterFirstPaint();
        if (disposed) return;
        const [{ createRelief }, { decodeGray16 }] = await Promise.all([
          import("@/terrain/scene.mjs"),
          import("@/terrain/png16.mjs"),
        ]);
        const response = await fetch("/terrain/heightmap-512.png");
        if (!response.ok) throw new Error("heightmap unavailable");
        const { samples } = await decodeGray16(new Uint8Array(await response.arrayBuffer()));
        if (disposed) return;
        waterline = waterlineMetres(tideLevel(new Date()));
        relief = createRelief({
          canvas,
          viewName: narrow.matches ? "tall" : "wide",
          azimuthDeg: current,
          waterline,
          samples,
          grid: narrow.matches ? 160 : 256,
          onContextLost: () => {
            fallToImage();
            updateTide();
          },
        }) as Relief;
        figure.dataset.mode = "webgl";
        resize();
        applyLamp();
        updateTide();
        schedule();
      } catch {
        fallToImage();
        updateTide();
      }
    };

    figure.dataset.mode = "image";
    applyLamp();
    updateTide();
    void start();

    return () => {
      disposed = true;
      window.clearInterval(tideTimer);
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      figure.removeEventListener("pointermove", onPointer);
      figure.removeEventListener("pointerdown", onPointer);
      figure.removeEventListener("keydown", onKey);
      relief?.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" />;
}
