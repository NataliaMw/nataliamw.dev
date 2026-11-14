const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

function readChunks(bytes) {
  for (let i = 0; i < SIGNATURE.length; i += 1) {
    if (bytes[i] !== SIGNATURE[i]) throw new Error("not a png");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    chunks.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
    offset += 12 + length;
  }
  return chunks;
}

async function inflate(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const joined = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    joined.set(part, cursor);
    cursor += part.length;
  }
  const stream = new Blob([joined]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function unfilter(raw, rowBytes, rows, pixelBytes) {
  const out = new Uint8Array(rowBytes * rows);
  for (let y = 0; y < rows; y += 1) {
    const filter = raw[y * (rowBytes + 1)];
    const src = y * (rowBytes + 1) + 1;
    const dst = y * rowBytes;
    for (let x = 0; x < rowBytes; x += 1) {
      const left = x >= pixelBytes ? out[dst + x - pixelBytes] : 0;
      const up = y > 0 ? out[dst - rowBytes + x] : 0;
      const upLeft = y > 0 && x >= pixelBytes ? out[dst - rowBytes + x - pixelBytes] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) predictor = paeth(left, up, upLeft);
      out[dst + x] = (raw[src + x] + predictor) & 255;
    }
  }
  return out;
}

export async function decodeGray16(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const chunks = readChunks(bytes);
  const header = chunks.find((chunk) => chunk.type === "IHDR").data;
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
  const width = view.getUint32(0);
  const height = view.getUint32(4);
  const bitDepth = header[8];
  const colorType = header[9];
  if (bitDepth !== 16 || colorType !== 0) throw new Error("expected 16-bit grayscale png");
  const raw = await inflate(chunks.filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data));
  const rowBytes = width * 2;
  const pixels = unfilter(raw, rowBytes, height, 2);
  const samples = new Uint16Array(width * height);
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = (pixels[i * 2] << 8) | pixels[i * 2 + 1];
  }
  return { width, height, samples };
}
