import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTE, contrastRatio } from "../src/terrain/palette.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function walk(dir, skip = []) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (skip.some((s) => full.includes(s))) continue;
    if (entry.isDirectory()) out.push(...(await walk(full, skip)));
    else out.push(full);
  }
  return out;
}

const TEXT = /\.(css|js|mjs|ts|tsx|svg|html|glsl)$/;

test("the muted red appears exactly once in CSS, JS, SVG and shader code", async () => {
  const files = [
    ...(await walk(path.join(root, "src"))),
    ...(await walk(path.join(root, "scripts"))),
    ...(await walk(path.join(root, "public"), [path.join("public", "mercor")])),
  ].filter((f) => TEXT.test(f));
  let hits = 0;
  const where = [];
  for (const file of files) {
    const text = (await readFile(file, "utf8")).toLowerCase();
    const found = text.split("d4574c").length - 1 + text.split("0xd4574c").length - 1 + text.split("212, 87, 76").length - 1;
    const dashed = (text.match(/0\.831\d*,\s*0\.341\d*,\s*0\.298\d*/g) ?? []).length;
    if (found + dashed > 0) where.push(path.relative(root, file));
    hits += found + dashed;
  }
  assert.equal(hits, 1, `found in ${where.join(", ")}`);
  assert.deepEqual(where, ["src/app/globals.css"]);
});

test("the red is only used by the triangulation marker", async () => {
  const css = await readFile(path.join(root, "src/app/globals.css"), "utf8");
  const uses = css.split("var(--red)").length - 1;
  assert.equal(uses, 1);
  assert.match(css, /\.triangulation i \{[^}]*var\(--red\)/);
});

test("palette is not purple and has no UI gradients except the physical shader light and print ticks", async () => {
  const css = await readFile(path.join(root, "src/app/globals.css"), "utf8");
  assert.ok(!/blur\(/.test(css));
  assert.ok(!/box-shadow:\s*0\s+\d+px\s+\d+px/.test(css));
  assert.ok(!/border-radius:\s*(8|10|12|16|20|999)px/.test(css));
  assert.ok(!/prefers-color-scheme:\s*dark/.test(css));
  for (const hex of Object.values(PALETTE)) {
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    assert.ok(!(b > r + 40 && r > g + 20 && b > 150), `${hex} reads as violet`);
  }
});

test("contrast ratios", () => {
  assert.ok(contrastRatio(PALETTE.ink, PALETTE.paper) > 10, `ink ${contrastRatio(PALETTE.ink, PALETTE.paper)}`);
  assert.ok(contrastRatio(PALETTE.blue, PALETTE.paper) > 6, `blue ${contrastRatio(PALETTE.blue, PALETTE.paper)}`);
});

test("fonts are self-hosted with a licence beside each family", async () => {
  const dir = path.join(root, "public", "fonts");
  const names = await readdir(dir);
  assert.ok(names.includes("OFL-Newsreader.txt"));
  assert.ok(names.includes("OFL-IBMPlexSansCondensed.txt"));
  const woff2 = names.filter((n) => n.endsWith(".woff2"));
  assert.equal(woff2.length, 4);
  for (const name of woff2) assert.ok((await stat(path.join(dir, name))).size < 120 * 1024);
  const ofl = await readFile(path.join(dir, "OFL-Newsreader.txt"), "utf8");
  assert.match(ofl, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(ofl, /Newsreader Project Authors/);
  const plex = await readFile(path.join(dir, "OFL-IBMPlexSansCondensed.txt"), "utf8");
  assert.match(plex, /Reserved Font Name "Plex"/);
});

test("no source file requests a third-party font or script", async () => {
  const files = (await walk(path.join(root, "src"))).filter((f) => TEXT.test(f));
  for (const file of files) {
    const text = await readFile(file, "utf8");
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|next\/font\/google/.test(text), file);
  }
});

test("no comments in authored code", async () => {
  const files = [...(await walk(path.join(root, "src"))), ...(await walk(path.join(root, "scripts"))), ...(await walk(path.join(root, "tests")))]
    .filter((f) => /\.(mjs|ts|tsx)$/.test(f));
  for (const file of files) {
    const text = await readFile(file, "utf8");
    const stripped = text.replace(/https?:\/\/\S+/g, "");
    assert.ok(!/(^|\s)\/\/\s/.test(stripped) && !/\/\*[\s\S]*?\*\//.test(stripped.replace(/`[\s\S]*?`/g, "")), `comment in ${path.relative(root, file)}`);
  }
});
