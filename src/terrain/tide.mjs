import { WATER } from "./shading.mjs";

export const TIDE_EPOCH_MS = Date.UTC(2026, 0, 1, 0, 0, 0);

export const CONSTITUENTS = [
  { name: "M2", speedDegPerHour: 28.984104, amplitude: 1, phaseDeg: 0 },
  { name: "S2", speedDegPerHour: 30.0, amplitude: 0.34, phaseDeg: 0 },
  { name: "N2", speedDegPerHour: 28.43973, amplitude: 0.2, phaseDeg: 0 },
  { name: "K1", speedDegPerHour: 15.041069, amplitude: 0.18, phaseDeg: 0 },
  { name: "O1", speedDegPerHour: 13.943035, amplitude: 0.1, phaseDeg: 0 },
];

const AMPLITUDE_SUM = CONSTITUENTS.reduce((sum, c) => sum + c.amplitude, 0);

export function tideLevel(date) {
  const hours = (date.getTime() - TIDE_EPOCH_MS) / 3600000;
  let total = 0;
  for (const c of CONSTITUENTS) {
    total += c.amplitude * Math.cos(((c.speedDegPerHour * hours + c.phaseDeg) * Math.PI) / 180);
  }
  return total / AMPLITUDE_SUM;
}

export function waterlineMetres(level) {
  return WATER.meanMetres + WATER.swingMetres * level;
}

export function tidePercent(level) {
  return Math.round(((level + 1) / 2) * 100);
}
