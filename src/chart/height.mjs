import { HEIGHT } from "./config.mjs";

export function quantiseHeight(metres) {
  const span = HEIGHT.maxMetres - HEIGHT.minMetres;
  const clamped = Math.min(HEIGHT.maxMetres, Math.max(HEIGHT.minMetres, metres));
  return Math.round(((clamped - HEIGHT.minMetres) / span) * 65535);
}

export function dequantiseHeight(sample) {
  return HEIGHT.minMetres + (sample / 65535) * (HEIGHT.maxMetres - HEIGHT.minMetres);
}
