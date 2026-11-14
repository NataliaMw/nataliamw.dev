import { PALETTE, hexToRgb01, mixRgb } from "./palette.mjs";
import { REGION } from "./region.mjs";

export const SHADING = {
  lampElevationDeg: 45,
  gainLit: 2.6,
  gainShade: 1.5,
  contrastValley: 0.55,
  lightnessWithHeight: 0.2,
  heightVisibleMax: 600,
  normalExaggeration: 7,
  hazeStrength: 0.4,
  hazeNear: 0.3,
  hazeValleyBias: 0.55,
  contourStep: 20,
  indexStep: 100,
  contourMinHeight: 10,
  stripeCount: 230,
  stripeHalfWidth: 0.17,
  wobbleFrequency: 60,
  wobbleMetres: 0.5,
  grainAmount: 0.055,
  edgeFade: 0.018,
  flatDamping: 0.2,
  flatRamp: 30,
  noiseSize: 64,
  noiseSeed: 20010509,
};

export const WATER = { meanMetres: 2.2, swingMetres: 0.9 };

const paper = hexToRgb01(PALETTE.paper);
const ink = hexToRgb01(PALETTE.ink);
const blue = hexToRgb01(PALETTE.blue);
const aqua = hexToRgb01(PALETTE.aqua);
const teal = hexToRgb01(PALETTE.teal);
const ochre = hexToRgb01(PALETTE.ochre);

export const DERIVED = {
  litSlope: mixRgb(ochre, paper, 0.55),
  flatGround: mixRgb(paper, mixRgb(ochre, paper, 0.55), 0.35),
  shadowSlope: mixRgb(blue, teal, 0.4),
  haze: mixRgb(paper, blue, 0.2),
  waterPaper: mixRgb(paper, teal, 0.05),
};

export function lampVector(azimuthDeg) {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (SHADING.lampElevationDeg * Math.PI) / 180;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
}

export function createNoise() {
  const size = SHADING.noiseSize;
  const data = new Uint8Array(size * size);
  let state = SHADING.noiseSeed >>> 0;
  for (let i = 0; i < data.length; i += 1) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    data[i] = ((t ^ (t >>> 14)) >>> 0) & 255;
  }
  return data;
}

export function heightsFromSamples(samples, heightMax = REGION.heightMaxMetres) {
  const heights = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) heights[i] = (samples[i] / 65535) * heightMax;
  return heights;
}

export function sobelSlopes(heights, n = REGION.gridSize) {
  const cellX = (REGION.widthKm * 1000) / n;
  const cellZ = (REGION.depthKm * 1000) / n;
  const out = new Float32Array(n * n * 2);
  const at = (i, j) => heights[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const dx =
        at(i + 1, j - 1) + 2 * at(i + 1, j) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i - 1, j) - at(i - 1, j + 1);
      const dz =
        at(i - 1, j + 1) + 2 * at(i, j + 1) + at(i + 1, j + 1) - at(i - 1, j - 1) - 2 * at(i, j - 1) - at(i + 1, j - 1);
      out[(j * n + i) * 2] = dx / (8 * cellX);
      out[(j * n + i) * 2 + 1] = dz / (8 * cellZ);
    }
  }
  return out;
}

export function bilinear(data, stride, channel, n, u, v) {
  const sx = u * n - 0.5;
  const sy = v * n - 0.5;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const fx = sx - ix;
  const fy = sy - iy;
  const at = (i, j) => data[(Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * stride + channel];
  const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
  const bottom = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

function noiseTexel(noise, i, j) {
  const size = SHADING.noiseSize;
  const wi = ((i % size) + size) % size;
  const wj = ((j % size) + size) % size;
  return noise[wj * size + wi] / 255;
}

function wobbleAt(noise, u, v) {
  const sx = u * SHADING.wobbleFrequency - 0.5;
  const sy = v * SHADING.wobbleFrequency - 0.5;
  const ix = Math.floor(sx);
  const iy = Math.floor(sy);
  const fx = sx - ix;
  const fy = sy - iy;
  const top = noiseTexel(noise, ix, iy) * (1 - fx) + noiseTexel(noise, ix + 1, iy) * fx;
  const bottom = noiseTexel(noise, ix, iy + 1) * (1 - fx) + noiseTexel(noise, ix + 1, iy + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}

export function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function reliefColour(normal, heightNorm, dist, lamp) {
  const flatLight = Math.sin((SHADING.lampElevationDeg * Math.PI) / 180);
  const t = normal[0] * lamp[0] + normal[1] * lamp[1] + normal[2] * lamp[2] - flatLight;
  const contrast = SHADING.contrastValley + (1 - SHADING.contrastValley) * heightNorm;
  const gain = t > 0 ? SHADING.gainLit : SHADING.gainShade;
  const d = Math.min(1, Math.max(-1, t * gain * contrast));
  let colour = d > 0 ? mixRgb(DERIVED.flatGround, DERIVED.litSlope, d) : mixRgb(DERIVED.flatGround, DERIVED.shadowSlope, -d * 0.8);
  colour = mixRgb(colour, paper, SHADING.lightnessWithHeight * heightNorm);
  const haze = SHADING.hazeStrength * smoothstep(SHADING.hazeNear, 1, dist) * (1 - SHADING.hazeValleyBias * heightNorm);
  return mixRgb(colour, DERIVED.haze, haze);
}

function contourCoverage(height, widthMetres, step, edgeLow, edgeHigh) {
  const k = height / step;
  const distance = Math.abs(k - Math.floor(k + 0.5)) * step;
  const pixels = distance / Math.max(widthMetres, 0.0001);
  return 1 - smoothstep(edgeLow, edgeHigh, pixels);
}

export function createTerrainContext({ heights, slopes, noise, lamp, waterline }) {
  return { heights, slopes, noise, lamp, waterline, n: REGION.gridSize };
}

export function terrainSample(ctx, u, v) {
  const n = ctx.n;
  return {
    height: bilinear(ctx.heights, 1, 0, n, u, v),
    slopeX: bilinear(ctx.slopes, 2, 0, n, u, v),
    slopeZ: bilinear(ctx.slopes, 2, 1, n, u, v),
  };
}

export function shadeTerrain(ctx, s, options = {}) {
  const grainOn = options.grain !== false;
  const centre = terrainSample(ctx, s.u, s.v);
  const right = bilinear(ctx.heights, 1, 0, ctx.n, s.uDx, s.vDx);
  const down = bilinear(ctx.heights, 1, 0, ctx.n, s.uDy, s.vDy);
  const widthMetres = Math.abs(right - centre.height) + Math.abs(down - centre.height);
  const heightNorm = Math.min(1, Math.max(0, centre.height / SHADING.heightVisibleMax));

  const ex = SHADING.normalExaggeration * (SHADING.flatDamping + (1 - SHADING.flatDamping) * smoothstep(0, SHADING.flatRamp, centre.height));
  const nx = -centre.slopeX * ex;
  const nz = -centre.slopeZ * ex;
  const inv = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
  let colour = reliefColour([nx * inv, inv, nz * inv], heightNorm, s.dist, ctx.lamp);

  const fadeLow = smoothstep(SHADING.contourMinHeight - 2, SHADING.contourMinHeight + 4, centre.height);
  const fine = contourCoverage(centre.height, widthMetres, SHADING.contourStep, 0.4, 1.2) * fadeLow;
  const index = contourCoverage(centre.height, widthMetres, SHADING.indexStep, 0.7, 1.8) * fadeLow;
  const soilToInk = mixRgb(hexToRgb01(PALETTE.soil), ink, heightNorm);
  colour = mixRgb(colour, soilToInk, fine * 0.35);
  colour = mixRgb(colour, blue, index * 0.7);

  const wobble = (wobbleAt(ctx.noise, s.u, s.v) - 0.5) * SHADING.wobbleMetres;
  const above = (centre.height + wobble - ctx.waterline) / Math.max(widthMetres, 0.02);
  const waterCoverage = Math.min(1, Math.max(0, 0.5 - above));
  const stripePhase = s.v * SHADING.stripeCount;
  const stripeNext = s.vDy * SHADING.stripeCount;
  const stripeWidth = Math.max(Math.abs(stripeNext - stripePhase) + Math.abs(s.vDx * SHADING.stripeCount - stripePhase), 0.001);
  const stripe = stripePhase - Math.floor(stripePhase);
  const line = 1 - smoothstep(SHADING.stripeHalfWidth - stripeWidth, SHADING.stripeHalfWidth + stripeWidth, Math.abs(stripe - 0.5));
  const water = mixRgb(DERIVED.waterPaper, aqua, line * 0.85);
  const shore = 1 - smoothstep(0.5, 1.5, Math.abs(above));
  colour = mixRgb(colour, water, waterCoverage);
  colour = mixRgb(colour, ink, shore * 0.45 * (1 - 0.5 * waterCoverage));

  if (grainOn) {
    const size = SHADING.noiseSize;
    const gx = ((Math.floor(s.px) % size) + size) % size;
    const gy = ((Math.floor(s.py) % size) + size) % size;
    const grain = ctx.noise[gy * size + gx] / 255;
    const factor = 1 + (grain - 0.5) * SHADING.grainAmount;
    colour = [colour[0] * factor, colour[1] * factor, colour[2] * factor];
  }

  const edge = Math.min(s.u, 1 - s.u, s.v, 1 - s.v);
  const keep = smoothstep(0, SHADING.edgeFade, edge);
  colour = mixRgb(paper, colour, keep);
  return colour;
}
