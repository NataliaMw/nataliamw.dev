import { readFileSync } from "node:fs";
import path from "node:path";
import { decodeGray16 } from "@/terrain/png16.mjs";
import { REGION, lonToDms } from "@/terrain/region.mjs";
import { PILLAR, STATION_SITES_BY_VIEW, TRIANGULATION } from "@/terrain/stations.mjs";
import { heightsFromSamples } from "@/terrain/shading.mjs";
import { cameraFor, projectToFrame, uvToWorld } from "@/terrain/view.mjs";

export type FramePoint = { wide: { x: number; y: number }; tall: { x: number; y: number } };

export type SheetData = {
  stations: { slug: string; points: FramePoint }[];
  triangulation: { name: string; points: FramePoint };
  scaleBar: { wide: number; tall: number; km: number };
  corners: { northWest: string; southEast: string };
};

let cache: SheetData | null = null;

function toPoints(world: number[]): FramePoint {
  const wide = projectToFrame(cameraFor("wide"), world);
  const tall = projectToFrame(cameraFor("tall"), world);
  return { wide, tall };
}

export async function loadSheetData(): Promise<SheetData> {
  if (cache) return cache;
  const file = readFileSync(path.join(process.cwd(), "public", "terrain", "heightmap-512.png"));
  const { samples } = await decodeGray16(new Uint8Array(file));
  const heights = heightsFromSamples(samples);
  const n = REGION.gridSize;
  const groundAt = (u: number, v: number) => {
    const i = Math.min(n - 1, Math.floor(u * n));
    const j = Math.min(n - 1, Math.floor(v * n));
    return Math.max(heights[j * n + i], 2.2);
  };
  const pillarTop = PILLAR.profile[PILLAR.profile.length - 1][1];
  const stationPoint = (viewName: "wide" | "tall", index: number) => {
    const site = STATION_SITES_BY_VIEW[viewName][index];
    const base = uvToWorld(site.u, site.v, groundAt(site.u, site.v));
    return projectToFrame(cameraFor(viewName), [base[0], base[1] + pillarTop, base[2]]);
  };
  const stations = STATION_SITES_BY_VIEW.wide.map((site, index) => ({
    slug: site.slug,
    points: { wide: stationPoint("wide", index), tall: stationPoint("tall", index) },
  }));
  const tri = uvToWorld(TRIANGULATION.u, TRIANGULATION.v, groundAt(TRIANGULATION.u, TRIANGULATION.v));
  const km = 20;
  const frontWidth = (name: "wide" | "tall") => {
    const camera = cameraFor(name);
    const left = projectToFrame(camera, uvToWorld(0, 1, 2.2));
    const right = projectToFrame(camera, uvToWorld(1, 1, 2.2));
    return ((right.x - left.x) * km) / REGION.widthKm;
  };
  cache = {
    stations,
    triangulation: { name: TRIANGULATION.name, points: toPoints(tri) },
    scaleBar: { wide: frontWidth("wide"), tall: frontWidth("tall"), km },
    corners: {
      northWest: `${lonToDms(REGION.north, "lat")} ${lonToDms(REGION.west, "lon")}`,
      southEast: `${lonToDms(REGION.south, "lat")} ${lonToDms(REGION.east, "lon")}`,
    },
  };
  return cache;
}
