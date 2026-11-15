import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "../tests/helpers/static-server.mjs";
import { HIGH_WATER_METRES, LOW_WATER_METRES } from "../src/chart/tide.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "chart");

export const POSTERS = [
  { name: "desktop-high", mode: "desktop", tide: HIGH_WATER_METRES, width: 1500, height: 1293 },
  { name: "desktop-low", mode: "desktop", tide: LOW_WATER_METRES, width: 1500, height: 1293 },
  { name: "phone-high", mode: "phone", tide: HIGH_WATER_METRES, width: 1000, height: 1000 },
  { name: "phone-low", mode: "phone", tide: LOW_WATER_METRES, width: 1000, height: 1000 },
];

const only = process.argv[2];
await mkdir(path.join(root, ".scratch"), { recursive: true });
const server = await serve(root);
const browser = await chromium.launch({ args: CHROMIUM_ARGS });
try {
  await mkdir(outDir, { recursive: true });
  const marks = {};
  for (const poster of POSTERS.filter((p) => !only || p.name === only)) {
    const page = await browser.newPage({ viewport: { width: poster.width, height: poster.height } });
    page.on("console", (message) => message.type() === "error" && console.error(message.text()));
    page.on("pageerror", (error) => console.error(error.message));
    await page.goto(`${server.origin}/scripts/poster-page.html`);
    await page.waitForFunction(() => window.posterReady === true, null, { timeout: 60000 });
    const result = await page.evaluate((p) => window.renderPoster({ mode: p.mode, tide: p.tide, width: p.width, height: p.height, dpr: 1, plan: true }), poster);
    const png = Buffer.from(result.url.split(",")[1], "base64");
    await writeFile(path.join(root, ".scratch", `${poster.name}.png`), png);
    const webp = await page.evaluate(async (dataUrl) => {
      const image = new Image();
      image.src = dataUrl;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", 0.62);
    }, result.url);
    await writeFile(path.join(outDir, `poster-${poster.name}.webp`), Buffer.from(webp.split(",")[1], "base64"));
    marks[poster.name] = Object.fromEntries(Object.entries(result.marks).map(([slug, p]) => [slug, { x: Number(p.x.toFixed(4)), y: Number(p.y.toFixed(4)) }]));
    await page.close();
    console.log(`rendered ${poster.name}`);
  }
  if (!only) await writeFile(path.join(outDir, "poster-marks.json"), `${JSON.stringify(marks, null, 1)}\n`);
} finally {
  await browser.close();
  await server.close();
}
