export const REGION = {
  west: -80.4,
  east: -79.59,
  south: -2.5,
  north: -1.96,
  widthKm: 90,
  depthKm: 60,
  gridSize: 512,
  zoom: 10,
  exaggeration: 3,
  heightMaxMetres: 800,
};

export const TERRAIN_SOURCE = {
  tiles: "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
  format: "Terrarium: metres = R * 256 + G + B / 256 - 32768",
  dataset: "AWS Terrain Tiles (Tilezen Joerd)",
  attribution:
    "Terrain: AWS Terrain Tiles. Global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey.",
  attributionSource: "https://github.com/tilezen/joerd/blob/master/docs/attribution.md",
};

export const STATIONS_ORIGIN = { lon: -79.8896, lat: -2.1894 };

export function lonLatToKm(lon, lat) {
  const midLat = ((REGION.north + REGION.south) / 2) * (Math.PI / 180);
  const kmPerDegLat = 110.574;
  const kmPerDegLon = 111.32 * Math.cos(midLat);
  return {
    x: (lon - (REGION.west + REGION.east) / 2) * kmPerDegLon,
    z: -(lat - (REGION.north + REGION.south) / 2) * kmPerDegLat,
  };
}

export function lonToDms(value, axis) {
  const abs = Math.abs(value);
  const totalSeconds = Math.round(abs * 3600);
  const d = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const hemisphere = axis === "lat" ? (value < 0 ? "S" : "N") : value < 0 ? "W" : "E";
  return `${d}°${String(m).padStart(2, "0")}′${String(s).padStart(2, "0")}″${hemisphere}`;
}
