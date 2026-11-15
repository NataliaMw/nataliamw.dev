type P = { x: number; y: number };
export const EDGE_HEIGHT_METRES: number;
export function neatline(progress?: number): { tl: P; tr: P; bl: P; br: P };
export function formatDegrees(value: number, axis: "lat" | "lon"): string;
export function graticule(step?: number, progress?: number): Record<"top" | "bottom" | "left" | "right", Array<P & { label: string }>>;
export function fixLines(markPlan: P, progress?: number): { top: P; left: P };
