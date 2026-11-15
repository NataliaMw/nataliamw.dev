export type Feature = {
  slug: string;
  number: number;
  flagship: boolean;
  status: "shipped" | "doubtful" | "failed";
  publicSource: boolean;
  locality: string;
  lon: number;
  lat: number;
  surveyed: { iso: string; text: string };
  year: string;
};
export const STATUS: string[];
export const SYMBOLS: string[];
export const FEATURES: Feature[];
export function symbolFor(feature: Feature): "light" | "beacon" | "buoy" | "wreck";
export function statusWord(status: string): string;
export function abbreviationsFor(feature: Feature, placingUnsurveyed: boolean): string[];
export function findFeature(slug: string): Feature | undefined;
