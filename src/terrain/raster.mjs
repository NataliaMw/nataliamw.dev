import { REGION } from "./region.mjs";
import { PALETTE, hexToRgb01, mixRgb } from "./palette.mjs";
import { PILLAR, STATION_SITES, pillarGeometry } from "./stations.mjs";
import {
  bilinear,
  createNoise,
  createTerrainContext,
  heightsFromSamples,
  lampVector,
  reliefColour,
  shadeTerrain,
  sobelSlopes,
} from "./shading.mjs";
import { cameraFor, clipPoint, depthToHaze, multiply, projectionMatrix, uvToWorld, viewMatrix } from "./view.mjs";

export function buildContext(samples, azimuthDeg, waterline) {
  const heights = heightsFromSamples(samples);
  return createTerrainContext({
    heights,
    slopes: sobelSlopes(heights),
    noise: createNoise(),
    lamp: lampVector(azimuthDeg),
    waterline,
  });
}

function terrainMesh(ctx, grid) {
  const vertices = new Array(grid * grid);
  for (let j = 0; j < grid; j += 1) {
    for (let i = 0; i < grid; i += 1) {
      const u = i / (grid - 1);
      const v = j / (grid - 1);
      const h = Math.max(bilinear(ctx.heights, 1, 0, ctx.n, u, v), ctx.waterline);
      vertices[j * grid + i] = { u, v, world: uvToWorld(u, v, h) };
    }
  }
  const triangles = [];
  for (let j = 0; j < grid - 1; j += 1) {
    for (let i = 0; i < grid - 1; i += 1) {
      const a = j * grid + i;
      const b = a + 1;
      const c = a + grid;
      const d = c + 1;
      triangles.push([a, c, b], [b, c, d]);
    }
  }
  return { vertices, triangles };
}

function rasterTriangle(buffer, width, height, tri, shadeAt) {
  const xs = tri.map((p) => p.sx);
  const ys = tri.map((p) => p.sy);
  const minX = Math.max(0, Math.floor(Math.min(...xs)));
  const maxX = Math.min(width - 1, Math.ceil(Math.max(...xs)));
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...ys)));
  const [p0, p1, p2] = tri;
  const area = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p2.sx - p0.sx) * (p1.sy - p0.sy);
  if (area === 0) return;
  const bary = (x, y) => {
    const w0 = ((p1.sx - x) * (p2.sy - y) - (p2.sx - x) * (p1.sy - y)) / area;
    const w1 = ((p2.sx - x) * (p0.sy - y) - (p0.sx - x) * (p2.sy - y)) / area;
    return [w0, w1, 1 - w0 - w1];
  };
  const attrs = (b) => {
    const k0 = b[0] * p0.invW;
    const k1 = b[1] * p1.invW;
    const k2 = b[2] * p2.invW;
    const sum = k0 + k1 + k2;
    return { weights: [k0 / sum, k1 / sum, k2 / sum], depth: 1 / sum };
  };
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const b = bary(x + 0.5, y + 0.5);
      if (b[0] < -1e-9 || b[1] < -1e-9 || b[2] < -1e-9) continue;
      const here = attrs(b);
      const slot = y * width + x;
      if (here.depth >= buffer.depth[slot]) continue;
      const right = attrs(bary(x + 1.5, y + 0.5));
      const below = attrs(bary(x + 0.5, y + 1.5));
      const colour = shadeAt(here, right, below, x, y);
      buffer.depth[slot] = here.depth;
      buffer.rgb[slot * 3] = colour[0];
      buffer.rgb[slot * 3 + 1] = colour[1];
      buffer.rgb[slot * 3 + 2] = colour[2];
    }
  }
}

function toScreen(matrix, point, width, height) {
  const [cx, cy, , cw] = clipPoint(matrix, point);
  return { sx: (cx / cw * 0.5 + 0.5) * width, sy: (0.5 - cy / cw * 0.5) * height, invW: 1 / cw, w: cw };
}

export function renderFrame({ samples, azimuthDeg, waterline, viewName, width, supersample = 2, grid = 256, highlight = null }) {
  const camera = cameraFor(viewName);
  const ctx = buildContext(samples, azimuthDeg, waterline);
  const W = width * supersample;
  const H = Math.round((width / camera.aspect) * supersample);
  const matrix = multiply(projectionMatrix(camera), viewMatrix(camera));
  const paper = hexToRgb01(PALETTE.paper);
  const buffer = { depth: new Float64Array(W * H).fill(Infinity), rgb: new Float32Array(W * H * 3) };
  for (let i = 0; i < W * H; i += 1) buffer.rgb.set(paper, i * 3);

  const mesh = terrainMesh(ctx, grid);
  const screen = mesh.vertices.map((vertex) => ({ ...toScreen(matrix, vertex.world, W, H), u: vertex.u, v: vertex.v }));
  for (const [ia, ib, ic] of mesh.triangles) {
    const tri = [screen[ia], screen[ib], screen[ic]];
    rasterTriangle(buffer, W, H, tri, (here, right, below, x, y) => {
      const interp = (weights, key) => weights[0] * tri[0][key] + weights[1] * tri[1][key] + weights[2] * tri[2][key];
      const uv = (att) => [interp(att.weights, "u"), interp(att.weights, "v")];
      const [u, v] = uv(here);
      const [uDx, vDx] = uv(right);
      const [uDy, vDy] = uv(below);
      return shadeTerrain(
        ctx,
        { u, v, uDx, vDx, uDy, vDy, px: x / supersample, py: y / supersample, dist: depthToHaze(camera, here.depth) },
        { grain: false },
      );
    });
  }

  const pillar = pillarGeometry();
  STATION_SITES.forEach((site, index) => {
    const baseHeight = Math.max(bilinear(ctx.heights, 1, 0, ctx.n, site.u, site.v), ctx.waterline);
    const base = uvToWorld(site.u, site.v, baseHeight);
    const lifted = highlight === index;
    for (let t = 0; t < pillar.indices.length; t += 3) {
      const verts = [0, 1, 2].map((k) => {
        const vi = pillar.indices[t + k];
        const world = [base[0] + pillar.positions[vi * 3], base[1] + pillar.positions[vi * 3 + 1], base[2] + pillar.positions[vi * 3 + 2]];
        return {
          ...toScreen(matrix, world, W, H),
          nx: pillar.normals[vi * 3],
          ny: pillar.normals[vi * 3 + 1],
          nz: pillar.normals[vi * 3 + 2],
        };
      });
      if (verts.some((vert) => vert.w <= 0)) continue;
      rasterTriangle(buffer, W, H, verts, (here) => {
        const mixed = (key) => here.weights[0] * verts[0][key] + here.weights[1] * verts[1][key] + here.weights[2] * verts[2][key];
        const len = Math.hypot(mixed("nx"), mixed("ny"), mixed("nz")) || 1;
        let colour = reliefColour([mixed("nx") / len, mixed("ny") / len, mixed("nz") / len], PILLAR.heightNorm, depthToHaze(camera, here.depth), ctx.lamp);
        if (lifted) colour = mixRgb(colour, paper, PILLAR.highlightMix);
        return colour;
      });
    }
  });

  const out = new Uint8Array(width * (H / supersample) * 3);
  const outH = H / supersample;
  const noise = ctx.noise;
  const size = 64;
  for (let y = 0; y < outH; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < supersample; sy += 1) {
        for (let sx = 0; sx < supersample; sx += 1) {
          const slot = ((y * supersample + sy) * W + x * supersample + sx) * 3;
          acc[0] += buffer.rgb[slot];
          acc[1] += buffer.rgb[slot + 1];
          acc[2] += buffer.rgb[slot + 2];
        }
      }
      const grain = noise[(y % size) * size + (x % size)] / 255;
      const factor = (1 + (grain - 0.5) * 0.04) / (supersample * supersample);
      for (let c = 0; c < 3; c += 1) {
        out[(y * width + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(acc[c] * factor * 255)));
      }
    }
  }
  return { width, height: outH, rgb: out };
}

export { REGION };
