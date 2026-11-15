export const STATUS = ["shipped", "doubtful", "failed"];
export const SYMBOLS = ["light", "beacon", "buoy", "wreck"];

export const WRECK_DRYING_HEIGHT_METRES = 1.0;

export const FEATURES = [
  {
    slug: "brote",
    number: 1,
    flagship: true,
    status: "doubtful",
    publicSource: false,
    locality: "Estero Salado, near the city",
    lon: -79.8989,
    lat: -2.1846,
    surveyed: { iso: "2026-11-13", text: "13 Nov 2026" },
    year: "2026",
    label: { side: "left", dy: -6 },
  },
  {
    slug: "cold-case",
    number: 2,
    flagship: false,
    status: "shipped",
    publicSource: true,
    locality: "Estero Salado, north reach",
    lon: -79.90124,
    lat: -2.16528,
    surveyed: { iso: "2026-07-21", text: "21 Jul 2026" },
    year: "2026",
    label: { side: "left", dy: -4 },
  },
  {
    slug: "finding-mary",
    number: 3,
    flagship: false,
    status: "doubtful",
    publicSource: false,
    locality: "Estero Mongon",
    lon: -79.98045,
    lat: -2.22531,
    surveyed: { iso: "2026-11-07", text: "7 Nov 2026" },
    year: "2026",
    label: { side: "right", dy: -8 },
  },
  {
    slug: "aegis",
    number: 4,
    flagship: false,
    status: "shipped",
    publicSource: true,
    locality: "Estero Santa Ana",
    lon: -79.95109,
    lat: -2.23559,
    surveyed: { iso: "2026-03-29", text: "29 Mar 2026" },
    year: "2026",
    label: { side: "right", dy: -10 },
  },
  {
    slug: "because-therefore",
    number: 5,
    flagship: false,
    status: "shipped",
    publicSource: true,
    locality: "Estero Santa Ana, middle reach",
    lon: -79.93155,
    lat: -2.26486,
    surveyed: { iso: "2026-07-21", text: "21 Jul 2026" },
    year: "2026",
    label: { side: "left", dy: 10 },
  },
  {
    slug: "kaggriculture",
    number: 6,
    flagship: false,
    status: "failed",
    publicSource: false,
    locality: "Estero El Salado, west bank",
    lon: -79.96195,
    lat: -2.28336,
    surveyed: { iso: "2026-09-30", text: "30 Sep 2026" },
    year: "2026",
    label: { side: "left", dy: 4 },
  },
  {
    slug: "band-of-agents",
    number: 7,
    flagship: false,
    status: "shipped",
    publicSource: true,
    locality: "Estero del Lagarto",
    lon: -79.87571,
    lat: -2.26572,
    surveyed: { iso: "2026-06-19", text: "19 Jun 2026" },
    year: "2026",
    label: { side: "left", dy: -4 },
  },
  {
    slug: "paso-del-nino",
    number: 8,
    flagship: false,
    status: "shipped",
    publicSource: false,
    locality: "Estero Cobina",
    lon: -79.8764,
    lat: -2.28757,
    surveyed: { iso: "2026-10-27", text: "27 Oct 2026" },
    year: "2026",
    label: { side: "left", dy: 8 },
  },
  {
    slug: "aqui-aprenderas",
    number: 9,
    flagship: false,
    status: "shipped",
    publicSource: true,
    locality: "Estero Santa Ana, south reach",
    lon: -79.92193,
    lat: -2.31025,
    surveyed: { iso: "2026-07-21", text: "21 Jul 2026" },
    year: "2026",
    label: { side: "right", dy: -6 },
  },
];

export function symbolFor(feature) {
  if (feature.status === "failed") return "wreck";
  if (feature.flagship) return "light";
  return feature.publicSource ? "beacon" : "buoy";
}

export function statusWord(status) {
  return { shipped: "Shipped", doubtful: "Doubtful", failed: "Failed" }[status];
}

export function abbreviationsFor(feature, placingUnsurveyed) {
  const marks = [];
  if (feature.status === "doubtful") marks.push("ED");
  if (placingUnsurveyed) marks.push("PD");
  return marks;
}

export function findFeature(slug) {
  return FEATURES.find((feature) => feature.slug === slug);
}
