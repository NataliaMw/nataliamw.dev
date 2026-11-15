import { PNG } from "pngjs";
import { quantiseHeight } from "./height.mjs";

export const NAMED_RIVER_WIDTH_PX = { "Río Guayas": 36, "Río Daule": 24, "Río Babahoyo": 24 };
export const LINE_WIDTH_PX = { river: 10, canal: 3, stream: 2, tidal_channel: 3, riverbank: 3 };
export const TAPER_RADIUS_PX = {
  river: { head: 2.2, mouth: 9 },
  canal: { head: 1, mouth: 3 },
  stream: { head: 0.8, mouth: 2.6 },
  tidal_channel: { head: 1.2, mouth: 4 },
  riverbank: { head: 1, mouth: 2 },
};
export const TAPER_REACH_PX = 150;
export const WIDTH_WOBBLE = 0.3;
export const MIN_UNTYPED_WATER_AREA_PX = 600;
const KEPT_WATER = new Set([null, "river", "lake", "yes"]);

export function lonToTileX(lon, zoom) {
  return ((lon + 180) / 360) * 2 ** zoom;
}

export function latToTileY(lat, zoom) {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom;
}

export function tileRange(region) {
  return {
    x0: Math.floor(lonToTileX(region.west, region.tileZoom)),
    x1: Math.floor(lonToTileX(region.east, region.tileZoom)),
    y0: Math.floor(latToTileY(region.north, region.tileZoom)),
    y1: Math.floor(latToTileY(region.south, region.tileZoom)),
  };
}

export function decodeTerrarium(buffer) {
  const png = PNG.sync.read(buffer);
  const metres = new Float32Array(png.width * png.height);
  for (let i = 0; i < metres.length; i += 1) {
    metres[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] + png.data[i * 4 + 2] / 256 - 32768;
  }
  return { size: png.width, metres };
}

export function stitchTiles(tiles, range, tileSize = 256) {
  const width = (range.x1 - range.x0 + 1) * tileSize;
  const height = (range.y1 - range.y0 + 1) * tileSize;
  const metres = new Float32Array(width * height);
  for (const tile of tiles) {
    const ox = (tile.x - range.x0) * tileSize;
    const oy = (tile.y - range.y0) * tileSize;
    for (let y = 0; y < tileSize; y += 1) {
      for (let x = 0; x < tileSize; x += 1) metres[(oy + y) * width + ox + x] = tile.metres[y * tileSize + x];
    }
  }
  return { width, height, metres };
}

export function sampleMosaic(mosaic, range, region, lon, lat, tileSize = 256) {
  const fx = (lonToTileX(lon, region.tileZoom) - range.x0) * tileSize - 0.5;
  const fy = (latToTileY(lat, region.tileZoom) - range.y0) * tileSize - 0.5;
  const x0 = Math.max(0, Math.min(mosaic.width - 2, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(mosaic.height - 2, Math.floor(fy)));
  const tx = Math.min(1, Math.max(0, fx - x0));
  const ty = Math.min(1, Math.max(0, fy - y0));
  const at = (x, y) => mosaic.metres[y * mosaic.width + x];
  return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
}

export function projectToWork(lon, lat, region) {
  return [((lon - region.west) / (region.east - region.west)) * region.work, ((region.north - lat) / (region.north - region.south)) * region.work];
}

export function unprojectFromWork(x, y, region) {
  return [region.west + (x / region.work) * (region.east - region.west), region.north - (y / region.work) * (region.north - region.south)];
}

export function metresPerWorkPixel(region) {
  const midLat = ((region.north + region.south) / 2) * (Math.PI / 180);
  return ((region.east - region.west) * 111320 * Math.cos(midLat)) / region.work;
}

function stamp(mask, size, x, y, radius, value) {
  const r = Math.max(0, radius);
  const x0 = Math.max(0, Math.floor(x - r));
  const x1 = Math.min(size - 1, Math.ceil(x + r));
  const y0 = Math.max(0, Math.floor(y - r));
  const y1 = Math.min(size - 1, Math.ceil(y + r));
  for (let yy = y0; yy <= y1; yy += 1) {
    for (let xx = x0; xx <= x1; xx += 1) {
      if ((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 <= (r + 0.5) ** 2) mask[yy * size + xx] = value;
    }
  }
}

export function drawLine(mask, size, a, b, width, value) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= steps; i += 1) {
    stamp(mask, size, a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps, width / 2, value);
  }
}

export function taperedRadius(kind, distanceToOpenPx, wobble) {
  const { head, mouth } = TAPER_RADIUS_PX[kind];
  const base = head + (mouth - head) * Math.exp(-distanceToOpenPx / TAPER_REACH_PX);
  return Math.max(0.6, base * (1 + WIDTH_WOBBLE * wobble));
}

export function drawTaperedLine(mask, size, a, b, radiusAt, value) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= steps; i += 1) {
    const x = a[0] + ((b[0] - a[0]) * i) / steps;
    const y = a[1] + ((b[1] - a[1]) * i) / steps;
    stamp(mask, size, x, y, radiusAt(x, y), value);
  }
}

export function ringArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i += 1) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(sum) / 2;
}

export function fillRing(mask, size, ring, value) {
  const ys = ring.map((p) => p[1]);
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const bottom = Math.min(size - 1, Math.ceil(Math.max(...ys)));
  for (let y = top; y <= bottom; y += 1) {
    const cross = [];
    for (let i = 0; i < ring.length - 1; i += 1) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[i + 1];
      if ((y0 <= y + 0.5 && y1 > y + 0.5) || (y1 <= y + 0.5 && y0 > y + 0.5)) {
        cross.push(x0 + ((y + 0.5 - y0) / (y1 - y0)) * (x1 - x0));
      }
    }
    cross.sort((p, q) => p - q);
    for (let k = 0; k + 1 < cross.length; k += 2) {
      const from = Math.max(0, Math.round(cross[k]));
      const to = Math.min(size - 1, Math.round(cross[k + 1]));
      for (let x = from; x <= to; x += 1) mask[y * size + x] = value;
    }
  }
}

function labelRegions(barrier, size) {
  const label = new Int32Array(size * size);
  let count = 0;
  const stack = [];
  for (let start = 0; start < label.length; start += 1) {
    if (barrier[start] || label[start]) continue;
    count += 1;
    label[start] = count;
    stack.push(start);
    while (stack.length > 0) {
      const index = stack.pop();
      const x = index % size;
      const y = (index - x) / size;
      const next = [x > 0 ? index - 1 : -1, x < size - 1 ? index + 1 : -1, y > 0 ? index - size : -1, y < size - 1 ? index + size : -1];
      for (const n of next) {
        if (n >= 0 && !barrier[n] && !label[n]) {
          label[n] = count;
          stack.push(n);
        }
      }
    }
  }
  return { label, count };
}

function regionAt(label, size, x, y) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= size || iy >= size) return 0;
  return label[iy * size + ix];
}

export function buildWaterMask(ways, region) {
  const size = region.work;
  const barrier = new Uint8Array(size * size);
  const coasts = ways
    .filter((w) => w.kind === "coast")
    .map((way) => way.points.map(([lon, lat]) => projectToWork(lon, lat, region)));
  for (const pts of coasts) {
    for (let i = 1; i < pts.length; i += 1) drawLine(barrier, size, pts[i - 1], pts[i], 2, 1);
  }
  const { label, count } = labelRegions(barrier, size);
  const votes = new Int32Array(count + 1);
  for (const pts of coasts) {
    for (let i = 1; i < pts.length; i += 1) {
      const hx = pts[i][0] - pts[i - 1][0];
      const hy = pts[i][1] - pts[i - 1][1];
      const length = Math.hypot(hx, hy);
      if (length < 1e-6) continue;
      const mx = (pts[i][0] + pts[i - 1][0]) / 2;
      const my = (pts[i][1] + pts[i - 1][1]) / 2;
      const right = regionAt(label, size, mx + (-hy / length) * 3, my + (hx / length) * 3);
      const left = regionAt(label, size, mx + (hy / length) * 3, my + (-hx / length) * 3);
      if (right) votes[right] += 1;
      if (left) votes[left] -= 1;
    }
  }
  const water = new Uint8Array(size * size);
  for (let i = 0; i < water.length; i += 1) if (label[i] && votes[label[i]] > 0) water[i] = 1;
  for (const way of ways.filter((w) => w.kind === "water" && KEPT_WATER.has(w.water))) {
    const ring = way.points.map(([lon, lat]) => projectToWork(lon, lat, region));
    if (ring.length <= 3) continue;
    const named = way.water === "river" || way.water === "lake" || Boolean(way.name);
    if (!named && ringArea(ring) < MIN_UNTYPED_WATER_AREA_PX) continue;
    fillRing(water, size, ring, 1);
  }
  const toOpen = chamferDistance(water, size);
  const wobbleField = makeValueNoise(4401, 96);
  const sample = (x, y) => {
    const ix = Math.min(size - 1, Math.max(0, Math.round(x)));
    const iy = Math.min(size - 1, Math.max(0, Math.round(y)));
    return { d: toOpen[iy * size + ix], wobble: wobbleField(ix / size, iy / size) };
  };
  const lines = ways.filter((w) => w.kind in LINE_WIDTH_PX);
  lines.sort((p, q) => (NAMED_RIVER_WIDTH_PX[q.name] ?? 0) - (NAMED_RIVER_WIDTH_PX[p.name] ?? 0));
  for (const way of lines) {
    const pts = way.points.map(([lon, lat]) => projectToWork(lon, lat, region));
    const fixed = NAMED_RIVER_WIDTH_PX[way.name];
    const radiusAt = fixed
      ? () => fixed / 2
      : (x, y) => {
          const { d, wobble } = sample(x, y);
          return taperedRadius(way.kind, d, wobble);
        };
    for (let i = 1; i < pts.length; i += 1) drawTaperedLine(water, size, pts[i - 1], pts[i], radiusAt, 1);
  }
  return water;
}

export function chamferDistance(source, size) {
  const INF = 1e9;
  const d = new Float32Array(size * size);
  for (let i = 0; i < d.length; i += 1) d[i] = source[i] ? 0 : INF;
  const at = (x, y) => (x < 0 || y < 0 || x >= size || y >= size ? INF : d[y * size + x]);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
    }
  }
  for (let y = size - 1; y >= 0; y -= 1) {
    for (let x = size - 1; x >= 0; x -= 1) {
      const i = y * size + x;
      d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
    }
  }
  for (let i = 0; i < d.length; i += 1) d[i] = d[i] / 3;
  return d;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeValueNoise(seed, cells = 64) {
  const rand = mulberry32(seed);
  const lattice = new Float32Array((cells + 1) * (cells + 1));
  for (let i = 0; i < lattice.length; i += 1) lattice[i] = rand() * 2 - 1;
  return (u, v) => {
    const x = u * cells;
    const y = v * cells;
    const x0 = Math.min(cells - 1, Math.max(0, Math.floor(x)));
    const y0 = Math.min(cells - 1, Math.max(0, Math.floor(y)));
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const at = (i, j) => lattice[j * (cells + 1) + i];
    return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy;
  };
}

export const DEPTH_MODEL = {
  edgeMetres: 0.6,
  reachMetres: 14,
  scaleMetres: 160,
  flatReachMetres: 190,
  flatLowMetres: 0.1,
  flatHighMetres: 3.6,
  landBaseMetres: 3.8,
  landRise: 0.04,
  landRiseCapMetres: 300,
};

export function waterDepth(distanceMetres, noise) {
  const m = DEPTH_MODEL;
  const base = m.edgeMetres + m.reachMetres * (1 - Math.exp(-distanceMetres / m.scaleMetres));
  return Math.max(0.3, base + noise * (0.3 + 0.04 * base));
}

export function landHeight(distanceMetres, srtmMetres, noise) {
  const m = DEPTH_MODEL;
  const hill = m.landBaseMetres + m.landRise * Math.min(m.landRiseCapMetres, Math.max(0, srtmMetres));
  if (distanceMetres >= m.flatReachMetres) return hill;
  const t = distanceMetres / m.flatReachMetres;
  const flat = m.flatLowMetres + (m.flatHighMetres - m.flatLowMetres) * t ** 1.3 + noise * 0.12;
  const blend = Math.min(1, Math.max(0, (t - 0.7) / 0.3));
  const eased = blend * blend * (3 - 2 * blend);
  return flat * (1 - eased) + hill * eased;
}

export function composeHeights({ water, region, srtmAt }) {
  const size = region.work;
  const metresPer = metresPerWorkPixel(region);
  const toLand = chamferDistance(water.map((v) => (v ? 0 : 1)), size);
  const toWater = chamferDistance(water, size);
  const noiseA = makeValueNoise(20261114, 48);
  const noiseB = makeValueNoise(77, 160);
  const z = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const u = x / size;
      const v = y / size;
      const n = noiseA(u, v) * 0.7 + noiseB(u, v) * 0.3;
      if (water[i]) {
        z[i] = -waterDepth(toLand[i] * metresPer, n);
      } else {
        const [lon, lat] = unprojectFromWork(x + 0.5, y + 0.5, region);
        z[i] = landHeight(toWater[i] * metresPer, srtmAt(lon, lat), n);
      }
    }
  }
  return z;
}

export function reduceToGrid(z, region) {
  const factor = region.work / region.grid;
  const out = new Float32Array(region.grid * region.grid);
  for (let gy = 0; gy < region.grid; gy += 1) {
    for (let gx = 0; gx < region.grid; gx += 1) {
      let sum = 0;
      let min = Infinity;
      for (let dy = 0; dy < factor; dy += 1) {
        for (let dx = 0; dx < factor; dx += 1) {
          const value = z[(gy * factor + dy) * region.work + gx * factor + dx];
          sum += value;
          if (value < min) min = value;
        }
      }
      const mean = sum / (factor * factor);
      out[gy * region.grid + gx] = min < 0 ? mean * 0.5 + min * 0.5 : mean;
    }
  }
  return out;
}

export function heightsToSamples(metres) {
  const samples = new Uint16Array(metres.length);
  for (let i = 0; i < metres.length; i += 1) samples[i] = quantiseHeight(metres[i]);
  return samples;
}

export function bakeEstero({ ways, tiles, region }) {
  const range = tileRange(region);
  const mosaic = stitchTiles(
    tiles.map((tile) => ({ x: tile.x, y: tile.y, metres: decodeTerrarium(tile.buffer).metres })),
    range,
  );
  const water = buildWaterMask(ways, region);
  const heights = composeHeights({
    water,
    region,
    srtmAt: (lon, lat) => sampleMosaic(mosaic, range, region, lon, lat),
  });
  const grid = reduceToGrid(heights, region);
  const samples = heightsToSamples(grid);
  let waterCells = 0;
  let deepest = 0;
  for (const value of grid) {
    if (value < 0) waterCells += 1;
    if (-value > deepest) deepest = -value;
  }
  return { samples, grid, stats: { waterFraction: waterCells / grid.length, deepestMetres: deepest } };
}
