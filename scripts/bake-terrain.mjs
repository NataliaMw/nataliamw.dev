import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION, TERRAIN_SOURCE } from "../src/terrain/region.mjs";
import { bakeHeightmap } from "./bake-core.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = process.argv[2] ?? path.join(root, ".tile-cache");

async function fetchTile(z, x, y) {
  const file = path.join(cacheDir, `${z}-${x}-${y}.png`);
  if (existsSync(file)) return readFile(file);
  const url = TERRAIN_SOURCE.tiles.replace("{z}", z).replace("{x}", x).replace("{y}", y);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`tile ${z}/${x}/${y} failed with ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  await mkdir(cacheDir, { recursive: true });
  await writeFile(file, bytes);
  return bytes;
}

const result = await bakeHeightmap({ region: REGION, fetchTile });
const outDir = path.join(root, "public", "terrain");
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, "heightmap-512.png"), result.png);
const meta = {
  region: REGION,
  source: TERRAIN_SOURCE,
  tiles: result.tiles,
  tileRange: result.range,
  peakMetresInBox: Math.round(result.peakMetres),
  sha256: createHash("sha256").update(result.png).digest("hex"),
};
await writeFile(path.join(outDir, "heightmap-512.meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
console.log(`baked ${result.tiles} tiles, peak ${meta.peakMetresInBox} m, ${result.png.length} bytes`);
