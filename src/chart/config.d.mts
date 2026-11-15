export const REGION: { west: number; east: number; south: number; north: number; grid: number; work: number; tileZoom: number };
export const TIDE: { minMetres: number; maxMetres: number; defaultMetres: number };
export const EDITION: { chartNumber: string; title: string; place: string; month: string; author: string; scale: string };
export const COLORS: Record<string, string>;
export const SOURCES: Record<"osm" | "terrain" | "symbols", { label: string; url: string; licence?: string; fetched?: string }>;
