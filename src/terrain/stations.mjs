export const STATION_SITES = [
  { slug: "brote", u: 0.2, v: 0.2 },
  { slug: "finding-mary", u: 0.36, v: 0.401 },
  { slug: "cold-case", u: 0.157, v: 0.597 },
  { slug: "because-therefore", u: 0.257, v: 0.899 },
  { slug: "aqui-aprenderas", u: 0.47, v: 0.206 },
  { slug: "paso-del-nino", u: 0.601, v: 0.501 },
  { slug: "band-of-agents", u: 0.751, v: 0.2 },
  { slug: "kaggriculture", u: 0.792, v: 0.64 },
  { slug: "aegis", u: 0.521, v: 0.749 },
];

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
