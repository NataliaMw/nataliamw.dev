import test from "node:test";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { bakeHeightmap, latToTileY, lonToTileX, tileRange } from "../scripts/bake-core.mjs";
import { encodeGray16 } from "../scripts/png16-encode.mjs";
import { decodeGray16 } from "../src/terrain/png16.mjs";
import { REGION } from "../src/terrain/region.mjs";
import { CONSTITUENTS, TIDE_EPOCH_MS, tideLevel, tidePercent, waterlineMetres } from "../src/terrain/tide.mjs";
import { azimuthFromPointer, frameWeights, nearestStationToLamp, normaliseAzimuth, stepAzimuth } from "../src/terrain/lamp.mjs";
import { renderFrame } from "../src/terrain/raster.mjs";

function syntheticTile(z, x, y) {
  const png = new PNG({ width: 256, height: 256 });
  for (let j = 0; j < 256; j += 1) {
    for (let i = 0; i < 256; i += 1) {
      const metres = 40 + 30 * Math.sin((x * 256 + i) / 19) + 25 * Math.cos((y * 256 + j) / 23) - (i < 8 ? 60 : 0);
      const encoded = metres + 32768;
      const slot = (j * 256 + i) * 4;
      png.data[slot] = Math.floor(encoded / 256);
      png.data[slot + 1] = Math.floor(encoded % 256);
      png.data[slot + 2] = Math.floor((encoded - Math.floor(encoded)) * 256);
      png.data[slot + 3] = 255;
    }
  }
  return PNG.sync.write(png);
}

const smallRegion = { ...REGION, gridSize: 64 };

test("bake is deterministic and sized to the grid", async () => {
  const fetchTile = async (z, x, y) => syntheticTile(z, x, y);
  const first = await bakeHeightmap({ region: smallRegion, fetchTile });
  const second = await bakeHeightmap({ region: smallRegion, fetchTile });
  assert.equal(Buffer.compare(first.png, second.png), 0);
  assert.equal(first.samples.length, 64 * 64);
  assert.ok(first.tiles >= 4);
  assert.ok(first.peakMetres > 0);
});

test("tile range covers the whole box", () => {
  const range = tileRange(REGION);
  assert.ok(range.x0 <= lonToTileX(REGION.west, REGION.zoom));
  assert.ok(range.x1 + 1 >= lonToTileX(REGION.east, REGION.zoom));
  assert.ok(range.y0 <= latToTileY(REGION.north, REGION.zoom));
  assert.ok(range.y1 + 1 >= latToTileY(REGION.south, REGION.zoom));
});

test("negative elevations are clamped to zero, so no bathymetry is invented", async () => {
  const result = await bakeHeightmap({ region: smallRegion, fetchTile: async (z, x, y) => syntheticTile(z, x, y) });
  assert.ok(result.samples.every((value) => value >= 0));
});

test("16-bit png round trip", async () => {
  const samples = new Uint16Array(6 * 4).map((_, i) => i * 2711);
  const decoded = await decodeGray16(encodeGray16(6, 4, samples));
  assert.equal(decoded.width, 6);
  assert.equal(decoded.height, 4);
  assert.deepEqual(Array.from(decoded.samples), Array.from(samples));
});

test("committed heightmap is 512 by 512 and under 500 KB", async () => {
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(new URL("../public/terrain/heightmap-512.png", import.meta.url));
  assert.ok(bytes.length < 500 * 1024);
  const decoded = await decodeGray16(new Uint8Array(bytes));
  assert.equal(decoded.width, 512);
  assert.equal(decoded.height, 512);
});

test("constituent speeds match the NOAA harmonic constituent table", () => {
  const speeds = Object.fromEntries(CONSTITUENTS.map((c) => [c.name, c.speedDegPerHour]));
  assert.deepEqual(Object.keys(speeds), ["M2", "S2", "N2", "K1", "O1"]);
  assert.ok(Math.abs(speeds.M2 - 28.984104) < 1e-6);
  assert.ok(Math.abs(speeds.S2 - 30) < 1e-9);
  assert.ok(Math.abs(speeds.N2 - 28.43973) < 1e-5);
  assert.ok(Math.abs(speeds.K1 - 15.041069) < 1e-6);
  assert.ok(Math.abs(speeds.O1 - 13.943035) < 1e-6);
});

test("tide function gives known values at fixed instants", () => {
  assert.ok(Math.abs(tideLevel(new Date(TIDE_EPOCH_MS)) - 1) < 1e-12);
  const hours = 6.2;
  const speeds = [28.984104, 30, 28.43973, 15.041069, 13.943035];
  const amplitudes = [1, 0.34, 0.2, 0.18, 0.1];
  const expected = speeds.reduce((sum, speed, i) => sum + amplitudes[i] * Math.cos((speed * hours * Math.PI) / 180), 0) / 1.82;
  assert.ok(Math.abs(tideLevel(new Date(TIDE_EPOCH_MS + hours * 3600000)) - expected) < 1e-9);
  assert.ok(Math.abs(expected - -0.8471) < 0.001);
  assert.equal(tidePercent(1), 100);
  assert.equal(tidePercent(-1), 0);
  assert.equal(tidePercent(0), 50);
});

test("tide stays inside its range and the waterline follows it", () => {
  let low = Infinity;
  let high = -Infinity;
  for (let h = 0; h < 24 * 30; h += 0.5) {
    const level = tideLevel(new Date(TIDE_EPOCH_MS + h * 3600000));
    low = Math.min(low, level);
    high = Math.max(high, level);
  }
  assert.ok(low >= -1 && high <= 1);
  assert.ok(high - low > 1.4);
  assert.ok(waterlineMetres(1) > waterlineMetres(0));
  assert.ok(waterlineMetres(0) > waterlineMetres(-1));
});

test("lamp helpers", () => {
  assert.equal(normaliseAzimuth(-45), 315);
  assert.equal(Math.round(azimuthFromPointer(0, -10)), 0);
  assert.equal(Math.round(azimuthFromPointer(10, 0)), 90);
  assert.equal(Math.round(azimuthFromPointer(-10, 0)), 270);
  const sum = (w) => w.w + w.nw + w.n;
  for (const az of [0, 45, 100, 200, 270, 290, 315, 340, 359]) assert.ok(Math.abs(sum(frameWeights(az)) - 1) < 1e-9);
  assert.equal(frameWeights(315).nw, 1);
  assert.equal(frameWeights(270).w, 1);
  assert.equal(frameWeights(0).n, 1);
  assert.equal(stepAzimuth(10, 350, false), 350);
  assert.ok(stepAzimuth(10, 350, true) < 10);
  assert.ok(Number.isInteger(nearestStationToLamp(315)));
  assert.notEqual(nearestStationToLamp(315), nearestStationToLamp(135));
});

test("prerender is deterministic", async () => {
  const { readFile } = await import("node:fs/promises");
  const { samples } = await decodeGray16(new Uint8Array(await readFile(new URL("../public/terrain/heightmap-512.png", import.meta.url))));
  const options = { samples, azimuthDeg: 315, waterline: waterlineMetres(0), viewName: "wide", width: 96, supersample: 1, grid: 48 };
  const a = renderFrame(options);
  const b = renderFrame(options);
  assert.equal(Buffer.compare(Buffer.from(a.rgb), Buffer.from(b.rgb)), 0);
  assert.equal(a.width, 96);
  const lit = renderFrame({ ...options, azimuthDeg: 135 });
  assert.notEqual(Buffer.compare(Buffer.from(a.rgb), Buffer.from(lit.rgb)), 0);
});

test("committed frames exist for both views and all three lamps", async () => {
  const { stat } = await import("node:fs/promises");
  for (const view of ["wide", "tall"]) {
    for (const lamp of ["nw", "n", "w"]) {
      const info = await stat(new URL(`../public/terrain/frame-${view}-${lamp}.jpg`, import.meta.url));
      assert.ok(info.size > 50 * 1024 && info.size < 600 * 1024);
    }
  }
});
