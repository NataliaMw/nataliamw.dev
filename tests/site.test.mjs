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
    const lowLoaded = await page.locator(".poster-low img").evaluate((img) => img.complete && img.naturalWidth === 1500);
    assert.ok(lowLoaded);
    await page.goto(`${server.origin}/#high`);
    await page.reload();
    await page.waitForTimeout(500);
    assert.equal(await page.locator(".poster-low").evaluate((el) => getComputedStyle(el).opacity), "0");
    assert.equal(await page.locator("article.direction").filter({ hasText: "What failed" }).count(), 9);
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
    assert.equal(await page.locator("article.direction").filter({ hasText: "What failed" }).count(), 9);
    assert.ok(await page.locator(".poster-high img").evaluate((img) => img.complete && img.naturalWidth > 0));
    assert.ok(!(await page.locator("body").innerText()).includes("[NATALIA"));
    await context.close();
  });

  await t.test("first load stays under 480 KB before the WebGL import", async () => {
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
    assert.ok(bytes < 480 * 1024, `first load transferred ${Math.round(bytes / 1024)} KB`);
    await context.close();
  });

  await t.test("a phone gets the high-water poster, the list and the two-state button, and no WebGL", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    await page.waitForTimeout(1200);
    assert.notEqual(await page.locator(".stage").getAttribute("data-live"), "true");
    assert.equal(await page.locator(".feature-list a").count(), 9);
    assert.equal(await page.locator(".staff-col").evaluate((el) => getComputedStyle(el).display), "none");
    await page.getByRole("button", { name: "Low water" }).click();
    assert.equal(await page.locator(".stage").getAttribute("data-state"), "low");
    await context.close();
  });

  await t.test("no shipped page carries a [NATALIA marker, in the text or in the page data", async () => {
    for (const route of routes) {
      const response = await fetch(`${server.origin}${route}`);
      const html = await response.text();
      assert.ok(!html.includes("[NATALIA"), `${route} carries a [NATALIA marker`);
    }
  });

  await t.test("the no-WebGL low state is a plan, captioned as one, and differs from high water", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    await page.goto(`${server.origin}/#low`);
    await page.waitForTimeout(700);
    assert.match(await page.locator(".view-caption").innerText(), /^Plan at low water/);
    const sources = await page.evaluate(() => [...document.querySelectorAll(".poster img")].map((img) => img.getAttribute("src")));
    assert.ok(sources.includes("/chart/poster-desktop-low.webp") && sources.includes("/chart/poster-desktop-high.webp"));
    const bytes = await page.evaluate(async () => [(await (await fetch("/chart/poster-desktop-low.webp")).arrayBuffer()).byteLength, (await (await fetch("/chart/poster-desktop-high.webp")).arrayBuffer()).byteLength]);
    assert.notEqual(bytes[0], bytes[1]);
    await context.close();
  });

  const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  await t.test("no two chart labels overlap at 1440, at high water and at low water, without WebGL", async () => {
    for (const hash of ["#high", "#low", "#2.0m"]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.addInitScript(noWebGl);
      const page = await context.newPage();
      await page.goto(`${server.origin}/${hash}`);
      await page.reload();
      await page.waitForTimeout(900);
      const boxes = await page.locator(".mark-label").evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, name: el.textContent }; }));
      assert.equal(boxes.length, 9);
      for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) assert.ok(!overlaps(boxes[i], boxes[j]), `${hash}: ${boxes[i].name} overlaps ${boxes[j].name}`);
      await context.close();
    }
  });

  await t.test("no two chart labels overlap in the live relief view", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/#low`);
    await page.reload();
    await page.waitForFunction(() => document.querySelector(".stage")?.dataset.live === "true", null, { timeout: 40000 });
    await page.waitForTimeout(900);
    const boxes = await page.locator(".mark-label").evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, name: el.textContent }; }));
    for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) assert.ok(!overlaps(boxes[i], boxes[j]), `${boxes[i].name} overlaps ${boxes[j].name}`);
    await context.close();
  });

  await t.test("the tide readout and staff numerals keep to their own gutter at 1440", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(noWebGl);
    const page = await context.newPage();
    for (const hash of ["#high", "#low"]) {
      await page.goto(`${server.origin}/${hash}`);
      await page.reload();
      await page.waitForTimeout(500);
      const rect = (selector) => page.locator(selector).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      const readout = await rect(".staff-readout");
      const staff = await rect(".staff");
      const stage = await rect(".stage");
      const cartouche = await rect(".cartouche");
      const list = await rect(".feature-list");
      assert.ok(!overlaps(readout, staff), `${hash} readout touches the staff`);
      assert.ok(readout.x > stage.x + stage.width, "staff gutter sits right of the map");
      assert.ok(!overlaps(cartouche, list), `${hash} cartouche touches the list`);
      assert.ok(cartouche.y - (list.y + list.height) >= 8, "cartouche has room below the list");
    }
    await context.close();
  });

  await t.test("on a phone the cartouche sits above the map, and the sheet menu lists all five pages", async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    const cartouche = await page.locator(".cartouche").boundingBox();
    const stage = await page.locator(".stage").boundingBox();
    assert.ok(cartouche.y + cartouche.height <= stage.y, "cartouche overlaps the map");
    assert.equal(await page.locator(".masthead .nav-wide").evaluate((el) => getComputedStyle(el).display), "none");
    await page.locator(".nav-menu summary").click();
    assert.equal(await page.locator(".nav-menu nav a:visible").count(), 5);
    assert.equal(await page.locator(".mark-num:visible").count(), 9);
    await context.close();
  });

  await t.test("the Spanish and accented strings render without fallback glyphs", async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${server.origin}/`);
    await page.evaluate(() => document.fonts.ready);
    const missing = await page.evaluate(async () => {
      const text = ["Levantó Edición de noviembre de 2026 No apta para la navegación", "Aquí Aprenderás", "Paso del Niño", "Estero Salado", "pleamar bajamar"].join(" ");
      const bad = [];
      for (const face of ['16px "IM Fell Chart"', '16px "Newsreader Text"']) {
        await document.fonts.load(face, text);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        for (const ch of new Set(text.replace(/\s/g, ""))) {
          ctx.font = `64px ${face.replace("16px ", "")}, monospace`;
          const withFont = ctx.measureText(ch).width;
          ctx.font = "64px monospace";
          const fallback = ctx.measureText(ch).width;
          if (withFont === fallback && !/[a-z]/i.test(ch)) bad.push(`${face} ${ch}`);
        }
      }
      return bad;
    });
    assert.deepEqual(missing, []);
    await context.close();
  });
});
