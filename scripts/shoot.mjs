import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "../tests/helpers/static-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "review", process.argv[2] ?? "round-1");
await mkdir(outDir, { recursive: true });
const server = await serve(path.join(root, "out"));
const browser = await chromium.launch({ args: CHROMIUM_ARGS });
const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

async function settle(page, mode) {
  if (mode) await page.waitForFunction((m) => document.querySelector(".relief")?.dataset.mode === m, mode, { timeout: 30000 });
  await page.waitForTimeout(700);
}

for (const size of sizes) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(`${server.origin}/`);
  await settle(page, "webgl");
  await page.screenshot({ path: path.join(outDir, `sheet-webgl-${size.name}.png`) });
  await page.screenshot({ path: path.join(outDir, `home-full-${size.name}.png`), fullPage: true });

  const relief = page.locator(".relief");
  const box = await relief.boundingBox();
  const spots = { nw: [0.12, 0.1], n: [0.5, 0.0], w: [0.0, 0.5], se: [0.95, 0.95] };
  for (const [name, [fx, fy]] of Object.entries(spots)) {
    await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(900);
    await relief.screenshot({ path: path.join(outDir, `lamp-${name}-${size.name}.png`) });
  }
  await page.locator(".stations a").first().focus();
  await relief.screenshot({ path: path.join(outDir, `station-focus-${size.name}.png`) });
  await context.close();

  const noGl = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  await noGl.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (type === "webgl2" || type === "webgl" || type === "experimental-webgl") return null;
      return original.call(this, type, ...rest);
    };
  });
  const p2 = await noGl.newPage();
  await p2.goto(`${server.origin}/`);
  await settle(p2, "image");
  await p2.screenshot({ path: path.join(outDir, `sheet-no-webgl-${size.name}.png`) });
  const b2 = await p2.locator(".relief").boundingBox();
  await p2.mouse.move(b2.x + b2.width * 0.5, b2.y);
  await p2.waitForTimeout(500);
  await p2.locator(".relief").screenshot({ path: path.join(outDir, `fallback-crossfade-n-${size.name}.png`) });
  await noGl.close();

  const noJs = await browser.newContext({ viewport: { width: size.width, height: size.height }, javaScriptEnabled: false });
  const p3 = await noJs.newPage();
  await p3.goto(`${server.origin}/`);
  await p3.waitForTimeout(500);
  await p3.screenshot({ path: path.join(outDir, `sheet-no-js-${size.name}.png`) });
  await noJs.close();

  const reduced = await browser.newContext({ viewport: { width: size.width, height: size.height }, reducedMotion: "reduce" });
  const p4 = await reduced.newPage();
  await p4.goto(`${server.origin}/`);
  await settle(p4, "webgl");
  await p4.screenshot({ path: path.join(outDir, `sheet-reduced-motion-${size.name}.png`) });
  await reduced.close();

  const plainCtx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  const p5 = await plainCtx.newPage();
  await p5.goto(`${server.origin}/?plain=1`);
  await p5.waitForTimeout(800);
  await p5.screenshot({ path: path.join(outDir, `plain-${size.name}.png`), fullPage: true });
  await plainCtx.close();

  const routes = [
    ["work", "/work/"],
    ["station-cold-case", "/work/cold-case/"],
    ["station-aegis", "/work/aegis/"],
    ["station-finding-mary", "/work/finding-mary/"],
    ["cv", "/cv/"],
  ];
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
  const rp = await ctx.newPage();
  for (const [name, route] of routes) {
    await rp.goto(`${server.origin}${route}`);
    await rp.waitForTimeout(400);
    await rp.screenshot({ path: path.join(outDir, `${name}-${size.name}.png`), fullPage: true });
  }
  await ctx.close();
}
await browser.close();
await server.close();
console.log("shots in", outDir);
