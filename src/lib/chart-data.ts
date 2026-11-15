import { caseStudies, publicStudy, stationNeedsRing, type CaseStudy } from "@/content/caseStudies";
import { abbreviationsFor, FEATURES, symbolFor, statusWord } from "@/chart/features.mjs";
import { estimateLabelSize, placeLabels } from "@/chart/labels.mjs";
import posterMarks from "../../public/chart/poster-marks.json";

export const STAGE_REFERENCE = { width: 930, height: 830, labelPx: 14 };

export type Point = { x: number; y: number };

export type ChartEntry = {
  slug: string;
  number: number;
  study: CaseStudy;
  symbol: "light" | "beacon" | "buoy" | "wreck";
  status: "shipped" | "doubtful" | "failed";
  statusLabel: string;
  abbreviations: string[];
  locality: string;
  surveyed: { iso: string; text: string };
  year: string;
  flagship: boolean;
  publicSource: boolean;
  marks: { desktop: Point; phone: Point };
  label: { x: number; y: number; leader: { length: number; angle: number } | null };
};

type Marks = Record<string, Record<string, Point>>;

export function staticLabelLayout() {
  const marks = posterMarks as Marks;
  const { width, height, labelPx } = STAGE_REFERENCE;
  const items = FEATURES.map((feature) => {
    const study = caseStudies.find((s) => s.slug === feature.slug);
    if (!study) throw new Error(`no case study for ${feature.slug}`);
    const flagged = abbreviationsFor(feature, stationNeedsRing(study)).length > 0;
    const point = marks["desktop-high"][feature.slug];
    return { id: feature.slug, x: point.x * width, y: point.y * height, priority: feature.number, ...estimateLabelSize(study.title, labelPx, flagged) };
  });
  return { items, placements: placeLabels({ items, bounds: { x: 0, y: 0, w: width, h: height } }) };
}

export function buildEntries(): ChartEntry[] {
  const marks = posterMarks as Marks;
  const { placements } = staticLabelLayout();
  const toCq = (px: number) => Number(((px / STAGE_REFERENCE.width) * 100).toFixed(3));
  return FEATURES.map((feature) => {
    const study = caseStudies.find((s) => s.slug === feature.slug);
    if (!study) throw new Error(`no case study for ${feature.slug}`);
    const place = placements[feature.slug];
    return {
      slug: feature.slug,
      number: feature.number,
      study: publicStudy(study),
      symbol: symbolFor(feature),
      status: feature.status,
      statusLabel: statusWord(feature.status),
      abbreviations: abbreviationsFor(feature, stationNeedsRing(study)),
      locality: feature.locality,
      surveyed: feature.surveyed,
      year: feature.year,
      flagship: feature.flagship,
      publicSource: feature.publicSource,
      marks: { desktop: marks["desktop-high"][feature.slug], phone: marks["phone-high"][feature.slug] },
      label: { x: toCq(place.x), y: toCq(place.y), leader: place.leader ? { length: toCq(place.leader.length), angle: place.leader.angle } : null },
    };
  });
}

export type ClientEntry = Omit<ChartEntry, "study"> & { title: string };

export function toClientEntry({ study, ...rest }: ChartEntry): ClientEntry {
  return { ...rest, title: study.title };
}
