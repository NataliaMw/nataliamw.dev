import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "../tests/helpers/static-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs", "review", process.argv[2] ?? "round-2");
await mkdir(outDir, { recursive: true });
const server = await serve(path.join(root, "out"));
const browser = await chromium.launch({ args: CHROMIUM_ARGS });
const shot = (page, name, options = {}) => page.screenshot({ path: path.join(outDir, `${name}.png`), ...options });
const noWebGl = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (type === "webgl2" || type === "webgl" || type === "experimental-webgl") return null;
    return original.call(this, type, ...rest);
  };
};
const live = (page) => page.waitForFunction(() => document.querySelector(".stage")?.dataset.live === "true", null, { timeout: 40000 });

try {
  for (const [label, width, height] of [["1440", 1440, 900], ["390", 390, 844]]) {
    const wide = width > 760;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    if (wide) await live(page);
    await page.waitForTimeout(900);
    await shot(page, `chart-high-${label}`);
    if (wide) {
      await page.goto(`${server.origin}/#low`);
      await page.reload();
      await live(page);
      await page.waitForTimeout(900);
      await shot(page, `chart-low-${label}`);
      await page.goto(`${server.origin}/#2.0m`);
      await page.reload();
      await live(page);
      await page.waitForTimeout(900);
      await shot(page, `3d-frame-mid-${label}`);
      await page.goto(`${server.origin}/#low`);
      await page.reload();
      await live(page);
      await page.locator('[data-feature="kaggriculture"]').hover();
      await page.waitForTimeout(700);
      await shot(page, `chart-fix-bearings-${label}`);
      await page.locator('[data-feature="cold-case"]').focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(700);
      await shot(page, `panel-cold-case-${label}`);
      await page.keyboard.press("Escape");
      await page.goto(`${server.origin}/#high`);
      await page.reload();
      await live(page);
      await page.waitForTimeout(900);
      await shot(page, `3d-frame-high-${label}`);
    } else {
      await page.getByRole("button", { name: "Low water" }).click();
      await page.waitForTimeout(800);
      await shot(page, `chart-low-${label}`);
    }
    await context.close();

    const plain = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    await plain.addInitScript(noWebGl);
    const p2 = await plain.newPage();
    await p2.goto(`${server.origin}/`);
    await p2.waitForTimeout(900);
    await shot(p2, `no-webgl-high-${label}`);
    await p2.goto(`${server.origin}/#low`);
    await p2.reload();
    await p2.waitForTimeout(900);
    await shot(p2, `no-webgl-low-${label}`);
    await plain.close();

    const rm = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    const p3 = await rm.newPage();
    await p3.goto(`${server.origin}/#low`);
    await p3.waitForTimeout(900);
    await shot(p3, `reduced-motion-low-${label}`);
    await rm.close();

    const nojs = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false });
    const p4 = await nojs.newPage();
    await p4.goto(`${server.origin}/`);
    await shot(p4, `no-js-${label}`);
    for (const [name, selector] of [["index-section", "#index"], ["direction-brote-inline", "#brote"], ["direction-cold-case-inline", "#cold-case"], ["notes-section", "#notes"], ["corrections-section", "#corrections"]]) {
      await p4.locator(selector).screenshot({ path: path.join(outDir, `${name}-${label}.png`) });
    }
    await nojs.close();

    const ctx = await browser.newContext({ viewport: { width, height } });
    const pg = await ctx.newPage();
    for (const [name, route] of [["index-to-soundings", "/work/"], ["corrections", "/cv/"], ["resume", "/resume/"], ...["brote", "cold-case", "finding-mary", "aegis", "because-therefore", "kaggriculture", "band-of-agents", "paso-del-nino", "aqui-aprenderas"].map((slug) => [`direction-${slug}`, `/work/${slug}/`])]) {
      await pg.goto(`${server.origin}${route}`);
      await pg.waitForTimeout(300);
      await shot(pg, `${name}-${label}`, { fullPage: true });
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
