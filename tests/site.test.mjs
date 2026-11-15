import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { CHROMIUM_ARGS, serve } from "./helpers/static-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out");
const slugs = ["brote", "cold-case", "finding-mary", "aegis", "because-therefore", "kaggriculture", "band-of-agents", "paso-del-nino", "aqui-aprenderas"];
const routes = ["/", "/work/", "/cv/", "/resume/", ...slugs.map((s) => `/work/${s}/`)];

const noWebGl = () => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (type === "webgl2" || type === "webgl" || type === "experimental-webgl") return null;
    return original.call(this, type, ...rest);
  };
};

test("site export", { skip: !existsSync(out) && "run npm run build first" }, async (t) => {
  const server = await serve(out);
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  t.after(async () => {
    await browser.close();
    await server.close();
  });

  await t.test("every route answers and nothing overflows at 390 px, with and without JS", async () => {
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled });
      const page = await context.newPage();
      for (const route of routes) {
        const response = await page.goto(`${server.origin}${route}`);
        assert.equal(response.status(), 200, route);
        await page.waitForTimeout(120);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(overflow <= 0, `${route} overflows by ${overflow}px (js ${javaScriptEnabled})`);
      }
      await context.close();
    }
  });

  await t.test("tide state is read from the URL hash and written back", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    const staff = page.getByRole("slider", { name: "Tide staff" });
    await page.goto(`${server.origin}/#low`);
    assert.equal(await staff.getAttribute("aria-valuenow"), "0.3");
    await page.goto(`${server.origin}/#2.4m`);
    await page.reload();
    assert.equal(await staff.getAttribute("aria-valuenow"), "2.4");
    await staff.focus();
    await page.keyboard.press("ArrowUp");
    assert.equal(await staff.getAttribute("aria-valuenow"), "2.5");
    assert.equal(new URL(page.url()).hash, "#2.5m");
    await page.getByRole("button", { name: "Low water" }).click();
    assert.equal(new URL(page.url()).hash, "#low");
    assert.equal(await page.locator(".stage").getAttribute("data-state"), "low");
    await page.getByRole("button", { name: "High water" }).click();
    assert.equal(new URL(page.url()).hash, "#high");
    await context.close();
  });

  await t.test("dragging the tide staff moves the tide", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    await page.goto(`${server.origin}/#high`);
    const staff = page.getByRole("slider", { name: "Tide staff" });
    const box = await staff.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.1);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9, { steps: 6 });
    await page.mouse.up();
    assert.ok(Number(await staff.getAttribute("aria-valuenow")) < 1);
    await context.close();
  });

  await t.test("without WebGL the posters carry the page, swap with the tide, and stay honest", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${server.origin}/#low`);
    await page.waitForTimeout(900);
    assert.notEqual(await page.locator(".stage").getAttribute("data-live"), "true");
    const lowOpacity = await page.locator(".poster-low").evaluate((el) => getComputedStyle(el).opacity);
    assert.equal(lowOpacity, "1");
    const lowLoaded = await page.locator(".poster-low img").evaluate((img) => img.complete && img.naturalWidth === 2400);
    assert.ok(lowLoaded);
    await page.goto(`${server.origin}/#high`);
    await page.reload();
    await page.waitForTimeout(500);
    assert.equal(await page.locator(".poster-low").evaluate((el) => getComputedStyle(el).opacity), "0");
    assert.equal(await page.locator("article.direction .marginal h3", { hasText: "What failed" }).count(), 9);
    assert.deepEqual(errors, []);
    await context.close();
  });

  await t.test("with WebGL the live sheet starts, with no console errors", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto(`${server.origin}/#low`);
    await page.waitForFunction(() => document.querySelector(".stage")?.dataset.live === "true", null, { timeout: 40000 });
    assert.deepEqual(errors, []);
    await context.close();
  });

  await t.test("the nine features are a tab-ordered list: arrows move, Enter opens, Escape closes", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    await page.goto(`${server.origin}/#high`);
    const marks = page.locator(".marks [data-feature]");
    assert.equal(await marks.count(), 9);
    assert.equal(await marks.evaluateAll((els) => els.filter((el) => el.tabIndex === 0).length), 1);
    await marks.first().focus();
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("data-feature")), "brote");
    await page.keyboard.press("ArrowDown");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("data-feature")), "cold-case");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("data-feature")), "aqui-aprenderas");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.match(await dialog.getAttribute("aria-label"), /Aquí Aprenderás/);
    assert.ok((await dialog.innerText()).includes("What failed"));
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("data-feature")), "aqui-aprenderas");
    await context.close();
  });

  await t.test("hovering a feature draws two bearings from the neatline", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    await page.goto(`${server.origin}/#high`);
    assert.equal(await page.locator(".bearings line").count(), 0);
    await page.locator('[data-feature="kaggriculture"]').hover();
    assert.equal(await page.locator(".bearings line").count(), 2);
    await context.close();
  });

  await t.test("the JS-off page still carries the poster, the index and every What failed", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    assert.equal(await page.locator("#index tbody tr").count(), 9);
    assert.equal(await page.locator("article.direction .marginal h3", { hasText: "What failed" }).count(), 9);
    assert.ok(await page.locator(".poster-high img").evaluate((img) => img.complete && img.naturalWidth > 0));
    assert.ok((await page.locator("body").innerText()).includes("[NATALIA:"));
    await context.close();
  });

  await t.test("first load stays under 450 KB before the WebGL import", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    const client = await context.newCDPSession(page);
    await client.send("Network.enable");
    let bytes = 0;
    client.on("Network.loadingFinished", (event) => {
      bytes += event.encodedDataLength;
    });
    await page.goto(`${server.origin}/`, { waitUntil: "networkidle" });
    assert.ok(bytes < 450 * 1024, `first load transferred ${Math.round(bytes / 1024)} KB`);
    await context.close();
  });

  await t.test("a phone gets the high-water poster, the list and the two-state button, and no WebGL", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    await page.waitForTimeout(1200);
    assert.notEqual(await page.locator(".stage").getAttribute("data-live"), "true");
    assert.equal(await page.locator(".feature-list.below-stage a").count(), 9);
    assert.equal(await page.locator(".staff").evaluate((el) => getComputedStyle(el).display), "none");
    await page.getByRole("button", { name: "Low water" }).click();
    assert.equal(await page.locator(".stage").getAttribute("data-state"), "low");
    await context.close();
  });
});
