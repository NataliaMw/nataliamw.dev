export type SceneApi = {
  setSize(width: number, height: number, dpr: number): void;
  setTide(metres: number): void;
  setHover(slug: string | null): void;
  render(): void;
  project(slug: string): { x: number; y: number; behind: boolean };
  projectAll(): Record<string, { x: number; y: number; behind: boolean }>;
  contextLost(): boolean;
  dispose(): void;
};
export function loadHeights(url: string): Promise<Float32Array>;
export function createChartScene(options: { canvas: HTMLCanvasElement; heights: Float32Array; mode?: "desktop" | "phone"; fontFamily?: string; preserveDrawingBuffer?: boolean; soundings?: boolean }): SceneApi;
