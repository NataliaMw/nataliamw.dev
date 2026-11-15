import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION } from "../src/chart/config.mjs";
import { tileRange } from "../src/chart/bake-core.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");
const margin = 0.02;

const query = `[out:json][timeout:90];
(
way["waterway"~"river|stream|canal|tidal_channel|riverbank"](${REGION.south - margin},${REGION.west - margin},${REGION.north + margin},${REGION.east + margin});
way["natural"="water"](${REGION.south - margin},${REGION.west - margin},${REGION.north + margin},${REGION.east + margin});
way["natural"="coastline"](${REGION.south - margin},${REGION.west - margin},${REGION.north + margin},${REGION.east + margin});
);
out geom;`;

function compact(raw) {
  const round = (value) => Math.round(value * 1e5) / 1e5;
  return raw.elements
    .filter((element) => element.type === "way" && element.geometry?.length > 1)
    .map((element) => ({
      id: element.id,
      kind: element.tags.natural === "coastline" ? "coast" : element.tags.natural === "water" ? "water" : element.tags.waterway,
      water: element.tags.water ?? null,
      name: element.tags.name ?? null,
      points: element.geometry.map((point) => [round(point.lon), round(point.lat)]),
    }))
    .sort((a, b) => a.id - b.id);
}

await mkdir(path.join(dataDir, "tiles"), { recursive: true });
const response = await fetch("https://overpass-api.de/api/interpreter", {
  method: "POST",
  headers: { "user-agent": "estero-chart-bake/1.0", accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
  body: `data=${encodeURIComponent(query)}`,
});
if (!response.ok) throw new Error(`overpass answered ${response.status}`);
const ways = compact(await response.json());
await writeFile(path.join(dataDir, "osm-estero.json"), JSON.stringify({ fetched: "2026-11-14", licence: "ODbL 1.0, OpenStreetMap contributors", ways }));

const range = tileRange(REGION);
for (let y = range.y0; y <= range.y1; y += 1) {
  for (let x = range.x0; x <= range.x1; x += 1) {
    const file = path.join(dataDir, "tiles", `${REGION.tileZoom}-${x}-${y}.png`);
    if (existsSync(file)) continue;
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${REGION.tileZoom}/${x}/${y}.png`;
    const tile = await fetch(url);
    if (!tile.ok) throw new Error(`tile ${x}/${y} answered ${tile.status}`);
    await writeFile(file, Buffer.from(await tile.arrayBuffer()));
  }
}
console.log(`ways ${ways.length}, tiles ${(range.x1 - range.x0 + 1) * (range.y1 - range.y0 + 1)}`);
