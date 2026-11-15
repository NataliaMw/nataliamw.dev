import { caseStudies, stationNeedsRing, type CaseStudy } from "@/content/caseStudies";
import { abbreviationsFor, FEATURES, symbolFor, statusWord } from "@/chart/features.mjs";
import posterMarks from "../../public/chart/poster-marks.json";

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
  label: { side: "left" | "right"; dy: number };
  marks: Record<"desktop-high" | "desktop-low" | "phone-high" | "phone-low", { x: number; y: number }>;
};

type Marks = Record<string, Record<string, { x: number; y: number }>>;

export function buildEntries(): ChartEntry[] {
  return FEATURES.map((feature) => {
    const study = caseStudies.find((s) => s.slug === feature.slug);
    if (!study) throw new Error(`no case study for ${feature.slug}`);
    const marks = posterMarks as Marks;
    return {
      slug: feature.slug,
      number: feature.number,
      study,
      symbol: symbolFor(feature),
      status: feature.status,
      statusLabel: statusWord(feature.status),
      abbreviations: abbreviationsFor(feature, stationNeedsRing(study)),
      locality: feature.locality,
      surveyed: feature.surveyed,
      year: feature.year,
      flagship: feature.flagship,
      publicSource: feature.publicSource,
      label: feature.label,
      marks: {
        "desktop-high": marks["desktop-high"][feature.slug],
        "desktop-low": marks["desktop-low"][feature.slug],
        "phone-high": marks["phone-high"][feature.slug],
        "phone-low": marks["phone-low"][feature.slug],
      },
    };
  });
}
