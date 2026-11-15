import { TIDE } from "./config.mjs";

export const LOW_WATER_METRES = 0.3;
export const HIGH_WATER_METRES = 3.7;
export const STATE_SPLIT_METRES = (LOW_WATER_METRES + HIGH_WATER_METRES) / 2;

export function clampTide(metres) {
  if (!Number.isFinite(metres)) return TIDE.defaultMetres;
  return Math.min(TIDE.maxMetres, Math.max(TIDE.minMetres, metres));
}

export function parseTideHash(hash) {
  const text = String(hash ?? "").replace(/^#/, "").trim().toLowerCase();
  if (text === "low") return LOW_WATER_METRES;
  if (text === "high") return HIGH_WATER_METRES;
  const match = /^(\d+(?:\.\d+)?)m?$/.exec(text);
  if (!match) return null;
  return clampTide(Number(match[1]));
}

export function formatTideHash(metres) {
  const value = clampTide(metres);
  if (Math.abs(value - LOW_WATER_METRES) < 0.05) return "#low";
  if (Math.abs(value - HIGH_WATER_METRES) < 0.05) return "#high";
  return `#${value.toFixed(1)}m`;
}

export function tideState(metres) {
  return metres < STATE_SPLIT_METRES ? "low" : "high";
}

export function stateMetres(state) {
  return state === "low" ? LOW_WATER_METRES : HIGH_WATER_METRES;
}

export function reliefProgress(metres) {
  const t = (HIGH_WATER_METRES - clampTide(metres)) / (HIGH_WATER_METRES - LOW_WATER_METRES);
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function stepTide(metres, direction, step = 0.1) {
  return clampTide(Math.round((metres + direction * step) * 10) / 10);
}

export function tideLabel(metres) {
  return `${clampTide(metres).toFixed(1)} m`;
}
