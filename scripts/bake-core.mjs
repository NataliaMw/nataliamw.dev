import { PNG } from "pngjs";
import { encodeGray16 } from "./png16-encode.mjs";

export function lonToTileX(lon, zoom) {
  return ((lon + 180) / 360) * 2 ** zoom;
}

export function latToTileY(lat, zoom) {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom;
}

export function tileRange(region) {
  const x0 = Math.floor(lonToTileX(region.west, region.zoom));
  const x1 = Math.floor(lonToTileX(region.east, region.zoom));
  const y0 = Math.floor(latToTileY(region.north, region.zoom));
  const y1 = Math.floor(latToTileY(region.south, region.zoom));
  return { x0, x1, y0, y1 };
}

export function decodeTerrarium(pngBuffer) {
  const png = PNG.sync.read(pngBuffer);
  const metres = new Float32Array(png.width * png.height);
  for (let i = 0; i < metres.length; i += 1) {
    const r = png.data[i * 4];
    const g = png.data[i * 4 + 1];
    const b = png.data[i * 4 + 2];
    metres[i] = r * 256 + g + b / 256 - 32768;
  }
  return { size: png.width, metres };
}

export function stitch(tiles, range, tileSize = 256) {
  const cols = range.x1 - range.x0 + 1;
  const rows = range.y1 - range.y0 + 1;
  const width = cols * tileSize;
  const height = rows * tileSize;
  const metres = new Float32Array(width * height);
  for (const tile of tiles) {
    const ox = (tile.x - range.x0) * tileSize;
    const oy = (tile.y - range.y0) * tileSize;
    for (let y = 0; y < tileSize; y += 1) {
      for (let x = 0; x < tileSize; x += 1) {
        metres[(oy + y) * width + ox + x] = tile.metres[y * tileSize + x];
      }
    }
  }
  return { width, height, metres };
}

export function resample(mosaic, range, region, tileSize = 256) {
  const n = region.gridSize;
  const out = new Float32Array(n * n);
  const px0 = lonToTileX(region.west, region.zoom) - range.x0;
  const px1 = lonToTileX(region.east, region.zoom) - range.x0;
  const py0 = latToTileY(region.north, region.zoom) - range.y0;
  const py1 = latToTileY(region.south, region.zoom) - range.y0;
  for (let j = 0; j < n; j += 1) {
    const fy = (py0 + ((py1 - py0) * (j + 0.5)) / n) * tileSize - 0.5;
    const y0 = Math.max(0, Math.min(mosaic.height - 2, Math.floor(fy)));
    const ty = Math.min(1, Math.max(0, fy - y0));
    for (let i = 0; i < n; i += 1) {
      const fx = (px0 + ((px1 - px0) * (i + 0.5)) / n) * tileSize - 0.5;
      const x0 = Math.max(0, Math.min(mosaic.width - 2, Math.floor(fx)));
      const tx = Math.min(1, Math.max(0, fx - x0));
      const a = mosaic.metres[y0 * mosaic.width + x0];
      const b = mosaic.metres[y0 * mosaic.width + x0 + 1];
      const c = mosaic.metres[(y0 + 1) * mosaic.width + x0];
      const d = mosaic.metres[(y0 + 1) * mosaic.width + x0 + 1];
      out[j * n + i] = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    }
  }
  return out;
}

export function quantise(metres, heightMax) {
  const samples = new Uint16Array(metres.length);
  for (let i = 0; i < metres.length; i += 1) {
    const clamped = Math.min(heightMax, Math.max(0, metres[i]));
    samples[i] = Math.round((clamped / heightMax) * 65535);
  }
  return samples;
}

export async function bakeHeightmap({ region, fetchTile }) {
  const range = tileRange(region);
  const tiles = [];
  for (let y = range.y0; y <= range.y1; y += 1) {
    for (let x = range.x0; x <= range.x1; x += 1) {
      const decoded = decodeTerrarium(await fetchTile(region.zoom, x, y));
      tiles.push({ x, y, metres: decoded.metres });
    }
  }
  const mosaic = stitch(tiles, range);
  const metres = resample(mosaic, range, region);
  const samples = quantise(metres, region.heightMaxMetres);
  const png = encodeGray16(region.gridSize, region.gridSize, samples);
  let peak = 0;
  for (const value of metres) if (value > peak) peak = value;
  return { png, samples, peakMetres: peak, tiles: tiles.length, range };
}
