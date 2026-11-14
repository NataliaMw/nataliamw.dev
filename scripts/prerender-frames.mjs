import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import jpeg from "jpeg-js";
import { decodeGray16 } from "../src/terrain/png16.mjs";
import { renderFrame } from "../src/terrain/raster.mjs";
import { waterlineMetres } from "../src/terrain/tide.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "terrain");
const { samples } = await decodeGray16(await readFile(path.join(outDir, "heightmap-512.png")));
const lamps = { nw: 315, n: 0, w: 270 };
const sizes = { wide: 1600, tall: 860 };
const quality = { wide: 78, tall: 74 };
const only = process.argv[2];
await mkdir(outDir, { recursive: true });
for (const [viewName, width] of Object.entries(sizes)) {
  for (const [lampName, azimuthDeg] of Object.entries(lamps)) {
    if (only && only !== `${viewName}-${lampName}`) continue;
    const frame = renderFrame({ samples, azimuthDeg, waterline: waterlineMetres(0), viewName, width, supersample: 2 });
    const rgba = Buffer.alloc(frame.width * frame.height * 4);
    for (let i = 0; i < frame.width * frame.height; i += 1) {
      rgba[i * 4] = frame.rgb[i * 3];
      rgba[i * 4 + 1] = frame.rgb[i * 3 + 1];
      rgba[i * 4 + 2] = frame.rgb[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    }
    const encoded = jpeg.encode({ data: rgba, width: frame.width, height: frame.height }, quality[viewName]);
    const file = path.join(outDir, `frame-${viewName}-${lampName}.jpg`);
    await writeFile(file, encoded.data);
    console.log(file, encoded.data.length);
  }
}
