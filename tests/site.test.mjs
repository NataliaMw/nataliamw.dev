import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "./helpers/static-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out");
const slugs = ["brote", "finding-mary", "cold-case", "because-therefore", "aqui-aprenderas", "paso-del-nino", "band-of-agents", "kaggriculture", "aegis"];
const routes = ["/", "/work/", "/cv/", ...slugs.map((s) => `/work/${s}/`)];

const noWebGl = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (type === "webgl2" || type === "webgl" || type === "experimental-webgl") return null;
    return original.call(this, type, ...rest);
  };
};

async function settledLamp(page) {
  let last = "";
  let same = 0;
  for (let i = 0; i < 60 && same < 3; i += 1) {
    await page.waitForTimeout(350);
    const now = await page.locator("[data-lamp-readout]").first().getAttribute("data-deg");
    same = now === last ? same + 1 : 0;
    last = now;
  }
  return last;
}

test("site export", { skip: !existsSync(out) && "run npm run build first" }, async (t) => {
  const server = await serve(out);
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  t.after(async () => {
    await browser.close();
    await server.close();
  });

  await t.test("no horizontal scroll at 390 px on every route, with and without JS", async () => {
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled });
      const page = await context.newPage();
      for (const route of routes) {
        await page.goto(`${server.origin}${route}`);
        await page.waitForTimeout(150);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(overflow <= 0, `${route} overflows by ${overflow}px (js ${javaScriptEnabled})`);
      }
      await context.close();
    }
  });

  await t.test("fonts and every asset load from the same origin", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const foreign = [];
    page.on("request", (request) => {
      if (!request.url().startsWith(server.origin) && !request.url().startsWith("data:") && !request.url().startsWith("blob:")) foreign.push(request.url());
    });
    for (const route of routes) {
      await page.goto(`${server.origin}${route}`);
      await page.waitForTimeout(250);
    }
    assert.deepEqual(foreign, []);
    const fontRequests = server.requests.filter((r) => r.endsWith(".woff2"));
    assert.ok(fontRequests.length >= 2);
    await context.close();
  });

  await t.test("with WebGL off the still frame and the station list carry the page", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    await page.waitForFunction(() => document.querySelector(".relief")?.dataset.mode === "image");
    assert.equal(await page.locator(".stations li").count(), 9);
    assert.equal(await page.locator(".relief canvas").evaluate((c) => getComputedStyle(c).opacity), "0");
    const frame = page.locator(".relief picture img").first();
    assert.ok((await frame.evaluate((img) => img.naturalWidth)) > 0);
    await page.waitForFunction(() => document.querySelectorAll(".relief .frame-layer").length === 2);
    const box = await page.locator(".relief").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 2);
    await page.waitForTimeout(300);
    const opacities = await page.locator(".relief picture img").evaluateAll((imgs) => imgs.map((i) => Number(i.style.opacity)));
    assert.ok(opacities[0] < 1, `nw layer should fade, got ${opacities}`);
    await context.close();
  });

  await t.test("with JS off the sheet still shows the frame, stations and legend", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    assert.equal(await page.locator(".stations a").count(), 9);
    assert.ok(await page.locator("h1").innerText().then((t) => t.includes("Natalia Mawyin")));
    assert.ok((await page.locator(".relief picture img").first().evaluate((img) => img.complete && img.naturalWidth)) > 0);
    await context.close();
  });

  await t.test("WebGL path draws, the lamp turns and stays put, and it works with reduced motion", async () => {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion });
      const page = await context.newPage();
      await page.goto(`${server.origin}/`);
      await page.waitForFunction(() => document.querySelector(".relief")?.dataset.mode === "webgl", null, { timeout: 30000 });
      const before = await page.locator("[data-lamp-readout]").first().getAttribute("data-deg");
      const box = await page.locator(".relief").boundingBox();
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.9);
      const turned = await settledLamp(page);
      assert.notEqual(turned, before);
      await page.mouse.move(box.x - 200, box.y - 200);
      assert.equal(await settledLamp(page), turned);
      await page.locator(".relief").focus();
      await page.keyboard.press("ArrowRight");
      assert.notEqual(await settledLamp(page), turned);
      assert.equal(await page.locator(".stations li[data-lit='true']").count(), 1);
      await context.close();
    }
  });

  await t.test("tab walks the stations in order", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    await page.locator(".relief").focus();
    const order = [];
    for (let i = 0; i < 9; i += 1) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.getAttribute("href")));
    }
    assert.deepEqual(order, slugs.map((s) => `/work/${s}/`));
    await context.close();
  });

  await t.test("the exported page carries no phone number and no emoji icons", async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(`${server.origin}/cv/`);
    const text = await page.locator("body").innerText();
    assert.ok(!/\+?\d[\d\s().-]{8,}\d/.test(text.replace(/20\d\d|\d{4} to \d{4}/g, "")));
    assert.ok(!/\p{Extended_Pictographic}/u.test(text));
    await context.close();
  });
});
