import { SYMBOL_PARTS, SYMBOL_VIEWBOX } from "@/chart/symbols.mjs";

type Part = { tag: string; d?: string; cx?: number; cy?: number; r?: number; dashed?: boolean };

export function Symbol({ kind, size = 22 }: { kind: keyof typeof SYMBOL_PARTS; size?: number }) {
  const parts = SYMBOL_PARTS[kind] as Part[];
  return (
    <svg className="symbol" viewBox={SYMBOL_VIEWBOX} width={size} height={size} aria-hidden="true" focusable="false">
      {parts.map((part, index) =>
        part.tag === "circle" ? (
          <circle key={index} cx={part.cx} cy={part.cy} r={part.r} />
        ) : (
          <path key={index} d={part.d} strokeDasharray={part.dashed ? "2.4 1.8" : undefined} />
        ),
      )}
    </svg>
  );
}
