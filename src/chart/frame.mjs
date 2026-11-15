import { REGION } from "./config.mjs";
import { cameraAt, lonLatToWorld, projectPoint } from "./camera.mjs";

function corner(lon, lat) {
  const camera = cameraAt(0, "desktop");
  const p = projectPoint(camera, lonLatToWorld(lon, lat, REGION, 0, 0));
  return { x: p.x, y: p.y };
}

export function neatline() {
  return {
    tl: corner(REGION.west, REGION.north),
    tr: corner(REGION.east, REGION.north),
    bl: corner(REGION.west, REGION.south),
    br: corner(REGION.east, REGION.south),
  };
}

const lerpPoint = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function formatDegrees(value, axis) {
  const abs = Math.abs(value);
  const degrees = Math.floor(abs + 1e-9);
  const minutes = Math.round((abs - degrees) * 60);
  const hemisphere = axis === "lat" ? (value < 0 ? "S" : "N") : value < 0 ? "W" : "E";
  return `${degrees}°${String(minutes).padStart(2, "0")}′${hemisphere}`;
}

export function graticule(step = 0.05) {
  const frame = neatline();
  const lons = [];
  const lats = [];
  for (let lon = Math.ceil(REGION.west / step) * step; lon < REGION.east - 1e-9; lon += step) lons.push(Number(lon.toFixed(4)));
  for (let lat = Math.ceil(REGION.south / step) * step; lat < REGION.north - 1e-9; lat += step) lats.push(Number(lat.toFixed(4)));
  return {
    top: lons.map((lon) => ({ label: formatDegrees(lon, "lon"), ...lerpPoint(frame.tl, frame.tr, (lon - REGION.west) / (REGION.east - REGION.west)) })),
    bottom: lons.map((lon) => ({ label: formatDegrees(lon, "lon"), ...lerpPoint(frame.bl, frame.br, (lon - REGION.west) / (REGION.east - REGION.west)) })),
    left: lats.map((lat) => ({ label: formatDegrees(lat, "lat"), ...lerpPoint(frame.tl, frame.bl, (REGION.north - lat) / (REGION.north - REGION.south)) })),
    right: lats.map((lat) => ({ label: formatDegrees(lat, "lat"), ...lerpPoint(frame.tr, frame.br, (REGION.north - lat) / (REGION.north - REGION.south)) })),
  };
}

export function fixLines(markHigh) {
  const frame = neatline();
  const top = lerpPoint(frame.tl, frame.tr, (markHigh.x - frame.tl.x) / (frame.tr.x - frame.tl.x));
  const left = lerpPoint(frame.tl, frame.bl, (markHigh.y - frame.tl.y) / (frame.bl.y - frame.tl.y));
  return { top: { x: markHigh.x, y: top.y }, left: { x: left.x, y: markHigh.y } };
}
