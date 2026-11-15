import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import jpeg from "jpeg-js";
import { PALETTE } from "../src/terrain/palette.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imgDir = path.join(root, "public", "img");

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const hex = (value) => [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));

export function duotone({ data, width, height }, { shadow, light, crop = { x: 0, y: 0, width, height }, dither = 0.05 }) {
  const out = Buffer.alloc(crop.width * crop.height * 4);
  for (let y = 0; y < crop.height; y += 1) {
    for (let x = 0; x < crop.width; x += 1) {
      const from = ((y + crop.y) * width + (x + crop.x)) * 4;
      const luma = (0.2126 * data[from] + 0.7152 * data[from + 1] + 0.0722 * data[from + 2]) / 255;
      const bayer = (BAYER[(y % 4) * 4 + (x % 4)] / 15 - 0.5) * dither;
      const t = Math.pow(Math.min(1, Math.max(0, luma + bayer)), 0.7);
      const to = (y * crop.width + x) * 4;
      for (let c = 0; c < 3; c += 1) out[to + c] = Math.round(shadow[c] + (light[c] - shadow[c]) * t);
      out[to + 3] = 255;
    }
  }
  return { data: out, width: crop.width, height: crop.height };
}

export function paintOut({ data, width }, rect) {
  for (let y = rect.y; y < rect.y + rect.height; y += 1) {
    const from = (y * width + rect.sampleX) * 4;
    for (let x = rect.x; x < rect.x + rect.width; x += 1) {
      const to = (y * width + x) * 4;
      data[to] = data[from];
      data[to + 1] = data[from + 1];
      data[to + 2] = data[from + 2];
    }
  }
}

export const PLATES = [
  { source: "cold-case.jpg", target: "cold-case-plate.jpg" },
  { source: "aegis.jpg", target: "aegis-plate.jpg", paint: { x: 6, y: 652, width: 42, height: 86, sampleX: 3 } },
];

async function main() {
  const shadow = hex(PALETTE.ink);
  const light = hex(PALETTE.paper);
  for (const plate of PLATES) {
    const source = jpeg.decode(await readFile(path.join(imgDir, "original", plate.source)), { useTArray: true });
    if (plate.paint) paintOut(source, plate.paint);
    const result = duotone(source, { shadow, light, crop: plate.crop });
    const encoded = jpeg.encode(result, 88);
    await writeFile(path.join(imgDir, plate.target), encoded.data);
    console.log(plate.target, result.width, result.height, encoded.data.length);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
