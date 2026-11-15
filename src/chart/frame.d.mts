type P = { x: number; y: number };
export function neatline(): { tl: P; tr: P; bl: P; br: P };
export function formatDegrees(value: number, axis: "lat" | "lon"): string;
export function graticule(step?: number): Record<"top" | "bottom" | "left" | "right", Array<P & { label: string }>>;
export function fixLines(markHigh: P): { top: P; left: P };
