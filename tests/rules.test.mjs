import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, extensions, found = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, extensions, found);
    else if (extensions.some((ext) => name.endsWith(ext))) found.push(full);
  }
  return found;
}

const sourceFiles = [...walk(path.join(root, "src"), [".css", ".ts", ".tsx", ".mjs"]), path.join(root, "scripts", "poster-page.html")];
const text = (file) => readFileSync(file, "utf8");

function hue([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return { h: 0, s: 0 };
  const d = max - min;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(max + min - 1)) };
}

test("the muted red is declared once and used exactly once", () => {
  const declarations = sourceFiles.filter((file) => /#d4574c/i.test(text(file)));
  assert.deepEqual(declarations.map((f) => path.relative(root, f)), [path.join("src", "chart", "config.mjs")]);
  const uses = sourceFiles.flatMap((file) => text(file).match(/COLORS\.red/g) ?? []);
  assert.equal(uses.length, 1);
});

test("no violet anywhere in source colours", () => {
  for (const file of sourceFiles) {
    for (const match of text(file).matchAll(/#([0-9a-f]{6})\b/gi)) {
      const value = Number.parseInt(match[1], 16);
      const { h, s } = hue([(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]);
      assert.ok(!(h >= 255 && h <= 320 && s > 0.1), `${path.relative(root, file)} has violet ${match[0]}`);
    }
  }
});

test("none of the banned looks are in the styles", () => {
  const css = text(path.join(root, "src", "app", "globals.css"));
  for (const banned of [/gradient\(/, /backdrop-filter/, /blur\(/, /box-shadow:[^;]*\brgba?\([^)]*,\s*0\.[2-9]/, /border-radius:\s*(\d{2,}px|999)/]) {
    assert.ok(!banned.test(css), `globals.css matches ${banned}`);
  }
  assert.ok(!/prefers-color-scheme:\s*dark/.test(css));
});

test("no emoji, no Google-hosted fonts, no CDN calls in source", () => {
  for (const file of sourceFiles) {
    const body = text(file);
    assert.ok(!/\p{Extended_Pictographic}/u.test(body), `${path.relative(root, file)} has an emoji`);
    assert.ok(!/fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com/.test(body), `${path.relative(root, file)} calls a CDN`);
  }
});

test("no comments in code", () => {
  for (const file of sourceFiles.filter((f) => !f.endsWith(".html"))) {
    text(file).split("\n").forEach((line, index) => {
      const trimmed = line.trim();
      assert.ok(!(trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*/") || /^\* (?!\{)/.test(trimmed)), `${path.relative(root, file)}:${index + 1} is a comment`);
    });
  }
});

test("fonts are stored locally with their licences and carry tabular figures", () => {
  for (const name of ["fraunces-display.woff2", "fraunces-display-italic.woff2", "newsreader-text.woff2", "newsreader-text-italic.woff2", "newsreader-caption.woff2", "OFL-Fraunces.txt", "OFL-Newsreader.txt"]) {
    assert.ok(existsSync(path.join(root, "public", "fonts", name)), name);
  }
  const charset = JSON.parse(readFileSync(path.join(root, "public", "fonts", "charset.json"), "utf8"));
  assert.ok(charset["newsreader-caption.woff2"].features.includes("tnum"));
  const faces = text(path.join(root, "src", "app", "globals.css")).match(/url\("[^"]+"\)/g);
  assert.ok(faces.every((url) => url.startsWith('url("/fonts/')));
});

test("every character in the shipped copy renders in the subset fonts, Spanish included", () => {
  const out = path.join(root, "out");
  if (!existsSync(out)) return;
  const charset = JSON.parse(readFileSync(path.join(root, "public", "fonts", "charset.json"), "utf8"));
  const covered = new Set(Object.values(charset).flatMap((font) => font.codepoints));
  const missing = new Map();
  for (const file of walk(out, [".html"]).filter((f) => !f.includes(`${path.sep}mercor${path.sep}`))) {
    const body = text(file).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    const decoded = body.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&(amp|quot|lt|gt|nbsp);/g, " ");
    for (const char of decoded) {
      if (/\s/.test(char)) continue;
      if (!covered.has(char.codePointAt(0))) missing.set(char, path.relative(out, file));
    }
  }
  assert.deepEqual([...missing], []);
  const spanish = "Ingeniera de IA, y pintora. De Guayaquil. Aquí Aprenderás. Paso del Niño.";
  for (const char of spanish) assert.ok(char === " " || covered.has(char.codePointAt(0)), char);
});
