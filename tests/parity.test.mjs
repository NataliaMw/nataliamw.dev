import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "./helpers/static-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const PAGE = `<!doctype html><meta charset="utf-8"><title>parity</title>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>
<canvas id="c" width="640" height="400"></canvas>`;

test("CPU port and GLSL agree on sampled pixels", async (t) => {
  const server = await serve(root);
  const patched = server.origin;
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  t.after(async () => {
    await browser.close();
    await server.close();
  });
  const page = await browser.newPage();
  await page.route("**/parity.html", (route) => route.fulfill({ status: 200, contentType: "text/html", body: PAGE }));
  await page.goto(`${patched}/parity.html`);
  const stats = await page.evaluate(async () => {
    const scene = await import("/src/terrain/scene.mjs");
    const { decodeGray16 } = await import("/src/terrain/png16.mjs");
    const raster = await import("/src/terrain/raster.mjs");
    const shading = await import("/src/terrain/shading.mjs");
    const response = await fetch("/public/terrain/heightmap-512.png");
    const { samples } = await decodeGray16(new Uint8Array(await response.arrayBuffer()));
    const canvas = document.getElementById("c");
    const W = canvas.width;
    const H = canvas.height;
    const waterline = 2.2;
    const out = { checked: 0, within: 0, sumAbs: 0, worst: 0, skippedEdges: 0, sampled: 0 };
    for (const azimuthDeg of [315, 90]) {
      const flat = scene.createFlatRenderer({ canvas, samples, azimuthDeg, waterline });
      flat.render();
      const gl = flat.renderer.getContext();
      const pixels = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const ctx = raster.buildContext(samples, azimuthDeg, waterline);
      for (let py = 3; py < H; py += 5) {
        for (let px = 3; px < W; px += 7) {
          const u = (px + 0.5) / W;
          const v = (py + 0.5) / H;
          out.sampled += 1;
          const here = shading.terrainSample(ctx, u, v).height;
          const right = shading.terrainSample(ctx, u + 1 / W, v).height;
          const below = shading.terrainSample(ctx, u, v + 1 / H).height;
          const fw = Math.abs(right - here) + Math.abs(below - here);
          const nearLine = (step) => Math.abs(here / step - Math.round(here / step)) * step < 3 * fw + 0.5;
          if (here < waterline + 2 * fw + 1.2 || (here > 8 && nearLine(20))) {
            out.skippedEdges += 1;
            continue;
          }
          const rgb = shading.shadeTerrain(
            ctx,
            { u, v, uDx: u + 1 / W, vDx: v, uDy: u, vDy: v + 1 / H, px, py: H - 1 - py, dist: v },
            { grain: true },
          );
          const slot = ((H - 1 - py) * W + px) * 4;
          for (let c = 0; c < 3; c += 1) {
            const diff = Math.abs(Math.round(rgb[c] * 255) - pixels[slot + c]);
            out.checked += 1;
            out.sumAbs += diff;
            out.worst = Math.max(out.worst, diff);
            if (diff <= 6) out.within += 1;
          }
        }
      }
    }
    return out;
  });
  const mean = stats.sumAbs / stats.checked;
  const share = stats.within / stats.checked;
  assert.ok(stats.checked > 4000, `checked ${stats.checked}`);
  assert.ok(stats.skippedEdges < stats.sampled * 0.8, `skipped ${stats.skippedEdges} of ${stats.sampled}`);
  assert.ok(mean < 1.5, `mean abs error ${mean.toFixed(2)} of 255 (worst ${stats.worst})`);
  assert.ok(share > 0.97, `${(share * 100).toFixed(1)} percent of channels within 6/255`);
});
