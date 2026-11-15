import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION, HEIGHT, SOURCES } from "../src/chart/config.mjs";
import { bakeEstero, DEPTH_MODEL, NAMED_RIVER_WIDTH_PX, TAPER_RADIUS_PX, TAPER_REACH_PX } from "../src/chart/bake-core.mjs";
import { encodeGray16 } from "./png16-encode.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");
const outDir = path.join(root, "public", "chart");

export async function loadSources() {
  const osm = JSON.parse(await readFile(path.join(dataDir, "osm-estero.json"), "utf8"));
  const files = (await readdir(path.join(dataDir, "tiles"))).filter((f) => f.endsWith(".png")).sort();
  const tiles = [];
  for (const file of files) {
    const [, x, y] = file.replace(".png", "").split("-").map(Number);
    tiles.push({ x, y, buffer: await readFile(path.join(dataDir, "tiles", file)) });
  }
  return { ways: osm.ways, tiles };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { ways, tiles } = await loadSources();
  const result = bakeEstero({ ways, tiles, region: REGION });
  const png = encodeGray16(REGION.grid, REGION.grid, result.samples);
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, "heightmap-256.png"), png);
  const meta = {
    region: REGION,
    height: HEIGHT,
    depthModel: DEPTH_MODEL,
    namedRiverWidthPx: NAMED_RIVER_WIDTH_PX,
    taperRadiusPx: TAPER_RADIUS_PX,
    taperReachPx: TAPER_REACH_PX,
    stats: result.stats,
    sources: { osm: SOURCES.osm, terrain: SOURCES.terrain },
    interpretive: "Channel depths are modelled from distance to the charted bank. Channels narrower than the 256 grid are deepened so they stay visible. Channels drawn from a centreline taper from a wide mouth to a narrow head with a little wobble; their width is interpretive, not surveyed. Named rivers without charted banks are given an assumed width.",
    sha256: createHash("sha256").update(png).digest("hex"),
    bytes: png.length,
  };
  await writeFile(path.join(outDir, "heightmap-256.meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`baked ${png.length} bytes, water ${(result.stats.waterFraction * 100).toFixed(1)} percent, deepest ${result.stats.deepestMetres.toFixed(1)} m, sha ${meta.sha256.slice(0, 12)}`);
}
