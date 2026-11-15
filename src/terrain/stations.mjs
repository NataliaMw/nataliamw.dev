const WIDE_SITES = [
  { slug: "brote", u: 0.128, v: 0.164 },
  { slug: "finding-mary", u: 0.296, v: 0.344 },
  { slug: "cold-case", u: 0.136, v: 0.536 },
  { slug: "because-therefore", u: 0.332, v: 0.592 },
  { slug: "aqui-aprenderas", u: 0.436, v: 0.128 },
  { slug: "paso-del-nino", u: 0.516, v: 0.428 },
  { slug: "band-of-agents", u: 0.708, v: 0.104 },
  { slug: "kaggriculture", u: 0.796, v: 0.428 },
  { slug: "aegis", u: 0.58, v: 0.74 },
];

const TALL_SITES = [
  { slug: "brote", u: 0.236, v: 0.04 },
  { slug: "finding-mary", u: 0.488, v: 0.124 },
  { slug: "cold-case", u: 0.24, v: 0.444 },
  { slug: "because-therefore", u: 0.28, v: 0.924 },
  { slug: "aqui-aprenderas", u: 0.432, v: 0.02 },
  { slug: "paso-del-nino", u: 0.512, v: 0.508 },
  { slug: "band-of-agents", u: 0.652, v: 0.28 },
  { slug: "kaggriculture", u: 0.704, v: 0.64 },
  { slug: "aegis", u: 0.512, v: 0.804 },
];

export const STATION_SITES_BY_VIEW = { wide: WIDE_SITES, tall: TALL_SITES };

export function sitesFor(viewName) {
  return STATION_SITES_BY_VIEW[viewName];
}

export const STATION_SITES = WIDE_SITES;


export const TRIANGULATION = { name: "Cerro Santa Ana", u: 0.644, v: 0.411 };

export const PILLAR = {
  profile: [
    [0.0, 0.0],
    [0.62, 0.0],
    [0.62, 0.25],
    [0.34, 0.45],
    [0.3, 1.5],
    [0.46, 1.62],
    [0.46, 1.95],
    [0.0, 1.95],
  ],
  segments: 10,
  heightNorm: 0.7,
  highlightMix: 0.45,
};

export function pillarGeometry() {
  const { profile, segments } = PILLAR;
  const positions = [];
  const normals = [];
  const indices = [];
  const rings = profile.length;
  for (let s = 0; s <= segments; s += 1) {
    const angle = (s / segments) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let r = 0; r < rings; r += 1) {
      const [radius, y] = profile[r];
      positions.push(radius * cos, y, radius * sin);
      const prev = profile[Math.max(0, r - 1)];
      const next = profile[Math.min(rings - 1, r + 1)];
      const dr = next[0] - prev[0];
      const dy = next[1] - prev[1];
      let nr = dy;
      let ny = -dr;
      const length = Math.hypot(nr, ny) || 1;
      nr /= length;
      ny /= length;
      if (nr < 0 && r === rings - 1) {
        nr = 0;
        ny = 1;
      }
      normals.push(nr * cos, ny, nr * sin);
    }
  }
  for (let s = 0; s < segments; s += 1) {
    for (let r = 0; r < rings - 1; r += 1) {
      const a = s * rings + r;
      const b = (s + 1) * rings + r;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices) };
}
