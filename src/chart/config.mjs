export const REGION = {
  west: -80.06,
  east: -79.86,
  south: -2.34,
  north: -2.14,
  grid: 256,
  work: 1024,
  tileZoom: 11,
};

export const HEIGHT = {
  minMetres: -16,
  maxMetres: 40,
};

export const TIDE = {
  minMetres: 0,
  maxMetres: 4,
  defaultMetres: 3.6,
  lowLabel: "low",
  highLabel: "high",
};

export const EDITION = {
  chartNumber: "1",
  title: "Estero Salado",
  place: "Guayaquil",
  month: "November 2026",
  author: "Natalia Mawyin",
  scale: "about 1:73 000 at the neatline, vertical scale exaggerated about 29 times",
};

export const COLORS = {
  paper: "#f6ecc8",
  paperShade: "#e3ddd2",
  ink: "#2c3150",
  deep: "#464d77",
  mid: "#8e96b8",
  aqua: "#30c5ff",
  red: "#d4574c",
};

export const SOURCES = {
  osm: {
    label: "OpenStreetMap contributors",
    licence: "ODbL 1.0",
    url: "https://www.openstreetmap.org/copyright",
    fetched: "2026-11-14",
    host: "overpass-api.de",
  },
  terrain: {
    label: "AWS Terrain Tiles (Terrarium), SRTM and GMTED2010 data courtesy of the U.S. Geological Survey",
    url: "https://github.com/tilezen/joerd/blob/master/docs/attribution.md",
  },
  symbols: {
    label: "U.S. Chart No. 1, the public-domain edition of IHO INT 1, pages 44, 55, 82, 90 and 99",
    url: "https://nauticalcharts.noaa.gov/publications/us-chart-1.html",
  },
};
