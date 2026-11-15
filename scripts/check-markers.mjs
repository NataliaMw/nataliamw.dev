import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)])));
  return nested.flat().filter((f) => /\.(html|txt|js|json)$/.test(f));
}

const offenders = [];
for (const file of await files(out)) {
  if ((await readFile(file, "utf8")).includes("[NATALIA")) offenders.push(path.relative(out, file));
}
if (offenders.length > 0) {
  console.error(`Open [NATALIA markers reached the export:\n${offenders.join("\n")}`);
  process.exit(1);
}
console.log("no [NATALIA markers in the export");
