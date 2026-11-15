import type { ReactElement } from "react";

function AlertStaff() {
  const hours = [24, 3, 1, 0];
  const left = 18;
  const right = 282;
  const x = (h: number) => right - ((right - left) * h) / 24;
  return (
    <svg viewBox="0 0 300 96" role="img" aria-labelledby="inset-brote-t" className="inset-svg">
      <title id="inset-brote-t">Brote alert schedule drawn to scale: alerts at 24 hours, 3 hours, 1 hour and at the due time.</title>
      <line x1={left} x2={right} y1={46} y2={46} />
      {Array.from({ length: 25 }, (_, h) => (
        <line key={h} x1={x(h)} x2={x(h)} y1={46} y2={h % 6 === 0 ? 36 : 41} />
      ))}
      {hours.map((h) => (
        <g key={h}>
          <line x1={x(h)} x2={x(h)} y1={46} y2={22} className="inset-strong" />
          <circle cx={x(h)} cy={18} r={3.2} className="inset-dot" />
          <text x={h === 0 ? right + 14 : h === 3 ? x(h) + 3 : x(h)} y={h === 1 ? 84 : 66} textAnchor={h === 0 ? "end" : h === 3 ? "end" : "middle"} className="inset-num">{h === 0 ? "due" : `${h} h`}</text>
          {h === 1 && <line x1={x(h)} x2={x(h)} y1={46} y2={73} className="inset-hair" />}
        </g>
      ))}
    </svg>
  );
}

function GameTally() {
  const row = (won: number, lost: number, y: number) => {
    const ticks = Array.from({ length: won + lost }, (_, i) => {
      const group = Math.floor(i / 5);
      const inGroup = i % 5;
      const x = 12 + group * 27 + inGroup * 5;
      return <line key={i} x1={x} x2={x} y1={y} y2={y + 14} className={i < won ? "inset-strong" : "inset-lost"} />;
    });
    return ticks;
  };
  return (
    <svg viewBox="0 0 300 92" role="img" aria-labelledby="inset-kag-t" className="inset-svg">
      <title id="inset-kag-t">Tally of two Kaggriculture arena results: version 5 against version 2, 32 won and 8 lost; and a version that won 46 and lost 4 while earning less than its parent.</title>
      {row(32, 8, 12)}
      <text x={12} y={46} className="inset-num">v5 against v2, 32 to 8</text>
      {row(46, 4, 56)}
      <text x={12} y={90} className="inset-num">the 46 to 4 that earned less: three bugs</text>
    </svg>
  );
}

const INSETS: Record<string, { render: () => ReactElement; caption: string }> = {
  brote: { render: AlertStaff, caption: "Alert schedule, from the Brote record. Hours before the deadline, to scale." },
  kaggriculture: { render: GameTally, caption: "Arena results quoted in the text, one tick per game. Dashed ticks are lost games." },
};

export function hasInset(slug: string) {
  return slug in INSETS;
}

export function Inset({ slug }: { slug: string }) {
  const inset = INSETS[slug];
  if (!inset) return null;
  const Draw = inset.render;
  return (
    <figure className="inset">
      <Draw />
      <figcaption>{inset.caption}</figcaption>
    </figure>
  );
}
