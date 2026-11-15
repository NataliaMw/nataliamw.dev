export const PLATES = {
  aqua: { from: 0, to: 1.3 },
  mid: { from: 1.2, to: Infinity },
  deep: { from: 13, to: Infinity },
};

export const BAND_EDGES = [0, 1.2, 1.3, 13];

export const CONTOURS_METRES = [-10, -5, -2, 0, 1, 2, 3];

export function depthBand(depthMetres) {
  if (!(depthMetres > 0)) return 0;
  let band = 0;
  for (const edge of BAND_EDGES) if (depthMetres > edge) band += 1;
  return band;
}

export function plateCoverage(depthMetres) {
  const covers = (plate) => depthMetres > plate.from && depthMetres <= plate.to;
  return { aqua: covers(PLATES.aqua), mid: covers(PLATES.mid), deep: covers(PLATES.deep) };
}

export function glslNumber(value) {
  return Number.isInteger(value) ? `${value}.0` : String(value);
}
