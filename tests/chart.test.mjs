import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PerspectiveCamera, Vector3 } from "three";
import { REGION, HEIGHT } from "../src/chart/config.mjs";
import { bakeEstero, buildWaterMask, waterDepth, landHeight } from "../src/chart/bake-core.mjs";
import { dequantiseHeight, quantiseHeight } from "../src/chart/height.mjs";
import { decodeGray16 } from "../src/chart/png16.mjs";
import { BAND_EDGES, depthBand, plateCoverage, PLATES } from "../src/chart/bands.mjs";
import { cameraAt, lonLatToWorld, projectPoint, YAW_LIMIT_DEG } from "../src/chart/camera.mjs";
import { FEATURES, symbolFor, statusWord, STATUS, SYMBOLS, WRECK_DRYING_HEIGHT_METRES } from "../src/chart/features.mjs";
import { MARK_PARTS, markTriangles } from "../src/chart/marks.mjs";
import { fragmentShader } from "../src/chart/shader.mjs";
import { clampTide, formatTideHash, HIGH_WATER_METRES, LOW_WATER_METRES, parseTideHash, reliefProgress, stepTide, tideState } from "../src/chart/tide.mjs";
import { caseStudies } from "../src/content/caseStudies.ts";
import { loadSources } from "../scripts/bake-estero.mjs";
import { encodeGray16 } from "../scripts/png16-encode.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const meta = JSON.parse(readFileSync(path.join(root, "public", "chart", "heightmap-256.meta.json"), "utf8"));
const heightmapPng = readFileSync(path.join(root, "public", "chart", "heightmap-256.png"));

const sha = (buffer) => createHash("sha256").update(buffer).digest("hex");

test("the heightmap bake is deterministic and matches the committed file", async () => {
  const { ways, tiles } = await loadSources();
  const first = bakeEstero({ ways, tiles, region: REGION });
  const second = bakeEstero({ ways, tiles, region: REGION });
  const png = encodeGray16(REGION.grid, REGION.grid, first.samples);
  assert.equal(sha(png), sha(encodeGray16(REGION.grid, REGION.grid, second.samples)));
  assert.equal(sha(png), meta.sha256);
  assert.equal(sha(heightmapPng), meta.sha256);
});

test("the heightmap is 256 square, 16 bit, under 150 KB, and has water and land", async () => {
  assert.ok(heightmapPng.length < 150 * 1024, `heightmap is ${heightmapPng.length} bytes`);
  const { width, height, samples } = await decodeGray16(new Uint8Array(heightmapPng));
  assert.equal(width, 256);
  assert.equal(height, 256);
  const metres = Array.from(samples, dequantiseHeight);
  const wet = metres.filter((m) => m < 0).length / metres.length;
  assert.ok(wet > 0.08 && wet < 0.3, `water share ${wet}`);
  assert.ok(Math.min(...metres) > HEIGHT.minMetres && Math.max(...metres) < HEIGHT.maxMetres);
});

test("quantising a height round-trips within a centimetre", () => {
  for (const metres of [-14.9, -3.2, 0, 0.3, 3.8, 22.5]) assert.ok(Math.abs(dequantiseHeight(quantiseHeight(metres)) - metres) < 0.01);
});

test("the water mask separates a small synthetic channel from land", () => {
  const region = { ...REGION, work: 64 };
  const coast = (points) => ({ id: 1, kind: "coast", name: null, water: null, points });
  const x0 = region.west + (region.east - region.west) * 0.25;
  const x1 = region.west + (region.east - region.west) * 0.75;
  const yTop = region.north - (region.north - region.south) * 0.4;
  const yBottom = region.north - (region.north - region.south) * 0.6;
  const ways = [coast([[x0, yTop], [x1, yTop]]), coast([[x1, yTop], [x1, yBottom]]), coast([[x1, yBottom], [x0, yBottom]]), coast([[x0, yBottom], [x0, yTop]])];
  const mask = buildWaterMask(ways, region);
  const at = (fx, fy) => mask[Math.floor(fy * 64) * 64 + Math.floor(fx * 64)];
  assert.equal(at(0.5, 0.5), 1);
  assert.equal(at(0.1, 0.1), 0);
  assert.equal(at(0.9, 0.9), 0);
});

test("depth and land height models are monotone and bounded", () => {
  assert.ok(waterDepth(300, 0) > waterDepth(50, 0));
  assert.ok(waterDepth(0, -1) >= 0.3);
  assert.ok(landHeight(0, 0, 0) < landHeight(150, 0, 0));
  assert.ok(landHeight(500, 0, 0) >= 3.8);
});

test("the depth-band function puts every depth in exactly one band and is monotone", () => {
  assert.equal(depthBand(-1), 0);
  assert.equal(depthBand(0), 0);
  assert.equal(depthBand(0.5), 1);
  let last = 0;
  for (let depth = 0; depth < 20; depth += 0.05) {
    const band = depthBand(depth);
    assert.ok(band >= last);
    last = band;
  }
  assert.equal(depthBand(BAND_EDGES.at(-1) + 0.01), BAND_EDGES.length);
});

test("plate coverage: aqua is the shallowest wash, deep is the deepest, and dry ground has none", () => {
  assert.deepEqual(plateCoverage(-2), { aqua: false, mid: false, deep: false });
  assert.deepEqual(plateCoverage(0.5), { aqua: true, mid: false, deep: false });
  assert.equal(plateCoverage(5).mid, true);
  assert.equal(plateCoverage(5).aqua, false);
  assert.deepEqual(plateCoverage(PLATES.deep.from + 1), { aqua: false, mid: true, deep: true });
});

test("the shader carries the same plate edges the band module exports", () => {
  assert.match(fragmentShader, new RegExp(`#define MID_FROM ${PLATES.mid.from.toFixed(1)}`));
  assert.match(fragmentShader, new RegExp(`#define DEEP_FROM ${PLATES.deep.from.toFixed(1)}`));
  assert.match(fragmentShader, new RegExp(`#define AQUA_TO ${PLATES.aqua.to}`));
  assert.ok(!/MeshStandardMaterial/.test(fragmentShader));
});

test("every feature has a symbol and a status, none undefined, and the mapping is consistent", () => {
  assert.equal(FEATURES.length, 9);
  for (const feature of FEATURES) {
    const symbol = symbolFor(feature);
    assert.ok(SYMBOLS.includes(symbol), `${feature.slug} symbol ${symbol}`);
    assert.ok(STATUS.includes(feature.status), `${feature.slug} status ${feature.status}`);
    assert.ok(statusWord(feature.status));
    assert.equal(symbol === "wreck", feature.status === "failed");
    assert.equal(symbol === "light", feature.flagship && feature.status !== "failed");
    assert.match(feature.surveyed.iso, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(FEATURES.filter((f) => f.flagship).length, 1);
  assert.equal(FEATURES.filter((f) => symbolFor(f) === "light").length, 1);
});

test("features line up one to one with the case studies and with their public sources", () => {
  assert.deepEqual(FEATURES.map((f) => f.slug).sort(), caseStudies.map((s) => s.slug).sort());
  for (const feature of FEATURES) {
    const study = caseStudies.find((s) => s.slug === feature.slug);
    assert.equal(feature.publicSource, study.links.length > 0, `${feature.slug} publicSource`);
  }
});

test("the newest dated record carries the single light", () => {
  const newest = [...FEATURES].sort((a, b) => b.surveyed.iso.localeCompare(a.surveyed.iso))[0];
  assert.equal(newest.flagship, true);
});

test("each mark sits on charted water, and the wreck sits on a flat that dries", async () => {
  const { samples } = await decodeGray16(new Uint8Array(heightmapPng));
  const z = (lon, lat) => {
    const x = Math.floor(((lon - REGION.west) / (REGION.east - REGION.west)) * 256);
    const y = Math.floor(((REGION.north - lat) / (REGION.north - REGION.south)) * 256);
    return dequantiseHeight(samples[y * 256 + x]);
  };
  for (const feature of FEATURES) {
    const height = z(feature.lon, feature.lat);
    if (symbolFor(feature) === "wreck") assert.ok(Math.abs(height - WRECK_DRYING_HEIGHT_METRES) < 0.6, `${feature.slug} ${height}`);
    else assert.ok(height < 0, `${feature.slug} is on land at ${height}`);
  }
});

test("each mark is built from fewer than 300 triangles", () => {
  for (const kind of Object.keys(MARK_PARTS)) assert.ok(markTriangles(kind) < 300, `${kind} has ${markTriangles(kind)}`);
});

test("tide hash: low, high and metre values parse and format", () => {
  assert.equal(parseTideHash("#low"), LOW_WATER_METRES);
  assert.equal(parseTideHash("#high"), HIGH_WATER_METRES);
  assert.equal(parseTideHash("#2.4m"), 2.4);
  assert.equal(parseTideHash("#1.5"), 1.5);
  assert.equal(parseTideHash("#9"), 4);
  assert.equal(parseTideHash("#sheet-3"), null);
  assert.equal(parseTideHash(""), null);
  assert.equal(formatTideHash(LOW_WATER_METRES), "#low");
  assert.equal(formatTideHash(HIGH_WATER_METRES), "#high");
  assert.equal(formatTideHash(2.43), "#2.4m");
  for (const metres of [0, 0.7, 1.9, 3.1, 4]) assert.equal(parseTideHash(formatTideHash(metres)), clampTide(Math.round(metres * 10) / 10));
});

test("tide state, stepping and relief progress", () => {
  assert.equal(tideState(0.4), "low");
  assert.equal(tideState(3.5), "high");
  assert.equal(stepTide(2, 1), 2.1);
  assert.equal(stepTide(0, -1), 0);
  assert.equal(reliefProgress(HIGH_WATER_METRES), 0);
  assert.equal(reliefProgress(LOW_WATER_METRES), 1);
  assert.ok(reliefProgress(2) > 0.3 && reliefProgress(2) < 0.7);
});

test("the camera path never yaws past 18 degrees and our projection matches three.js", () => {
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    const cam = cameraAt(p, "desktop");
    const yaw = Math.abs((Math.atan2(cam.position[0] - cam.target[0], cam.position[2] - cam.target[2]) * 180) / Math.PI);
    assert.ok(yaw <= YAW_LIMIT_DEG, `yaw ${yaw} at ${p}`);
    const reference = new PerspectiveCamera(cam.fov, cam.aspect, cam.near, cam.far);
    reference.position.set(...cam.position);
    reference.up.set(...cam.up);
    reference.lookAt(...cam.target);
    reference.updateMatrixWorld();
    const noShift = { ...cam, shiftX: 0, shiftY: 0 };
    for (const world of [[0, 0, 0], [30, 1, -20], [-40, 2, 35]]) {
      const ours = projectPoint(noShift, world);
      const ndc = new Vector3(...world).project(reference);
      assert.ok(Math.abs(ours.x - (ndc.x + 1) / 2) < 1e-6 && Math.abs(ours.y - (1 - ndc.y) / 2) < 1e-6);
    }
  }
});

test("the neatline corner of the region projects inside the stage at high water", () => {
  const cam = cameraAt(0, "desktop");
  for (const [lon, lat] of [[REGION.west, REGION.north], [REGION.east, REGION.south]]) {
    const p = projectPoint(cam, lonLatToWorld(lon, lat, REGION, 0, 0));
    assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1);
  }
});
