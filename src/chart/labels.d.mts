export type LabelItem = { id: string; x: number; y: number; w: number; h: number; priority?: number };
export type LabelPlacement = { x: number; y: number; clear: boolean; leader: { length: number; angle: number } | null };
export function placeLabels(options: { items: LabelItem[]; bounds: { x: number; y: number; w: number; h: number }; markRadius?: number; gap?: number; leaderFrom?: number }): Record<string, LabelPlacement>;
export function estimateLabelSize(title: string, fontPx: number, flagged: boolean): { w: number; h: number };
export function collisions(placements: Record<string, LabelPlacement>, items: LabelItem[]): [string, string][];
