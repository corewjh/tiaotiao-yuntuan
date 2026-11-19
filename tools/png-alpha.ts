import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

// Small PNG reader for inspecting installed sprite alpha in Node's native .ts tests/tools.
// Supports the non-interlaced 8-bit RGBA and palette formats produced by process_assets.
export function pngAlpha(path: URL | string) {
  const bytes = readFileSync(path);
  if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error("Invalid PNG");
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  const color = bytes[25], channels = color === 6 ? 4 : color === 3 ? 1 : 0;
  if (bytes[24] !== 8 || bytes[28] !== 0 || !channels) throw new Error("Unsupported PNG format");
  const data: Buffer[] = [];
  let palette = Buffer.alloc(0);
  let transparency = Buffer.alloc(0);
  for (let at = 8; at < bytes.length;) {
    const length = bytes.readUInt32BE(at), kind = bytes.toString("ascii", at + 4, at + 8);
    const chunk = bytes.subarray(at + 8, at + 8 + length);
    if (kind === "IDAT") data.push(chunk);
    if (kind === "PLTE") palette = chunk;
    if (kind === "tRNS") transparency = chunk;
    at += length + 12;
  }
  const packed = inflateSync(Buffer.concat(data)), stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c, da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c);
    return da <= db && da <= dc ? a : db <= dc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = packed[y * (stride + 1)];
    if (filter > 4) throw new Error("Invalid PNG row filter");
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x;
      const left = x >= channels ? pixels[at - channels] : 0;
      const up = y ? pixels[at - stride] : 0;
      const upperLeft = y && x >= channels ? pixels[at - stride - channels] : 0;
      const predict = filter === 0 ? 0 : filter === 1 ? left : filter === 2 ? up
        : filter === 3 ? Math.floor((left + up) / 2) : paeth(left, up, upperLeft);
      pixels[at] = (packed[y * (stride + 1) + x + 1] + predict) & 255;
    }
  }
  return { width, height, colorType: color, palette, transparency,
    rgbaBytes() {
      if (color === 6) return Buffer.from(pixels);
      const rgba = Buffer.alloc(width * height * 4);
      for (let i = 0; i < pixels.length; i++) {
        const index = pixels[i];
        rgba[i * 4] = palette[index * 3];
        rgba[i * 4 + 1] = palette[index * 3 + 1];
        rgba[i * 4 + 2] = palette[index * 3 + 2];
        rgba[i * 4 + 3] = transparency[index] ?? 255;
      }
      return rgba;
    },
    indexAt(x: number, y: number) {
      if (color !== 3) throw new Error("PNG is not palette indexed");
      return pixels[y * width + x];
    },
    at(x: number, y: number) {
      const offset = (y * width + x) * channels;
      return color === 6 ? pixels[offset + 3] : transparency[pixels[offset]] ?? 255;
    },
  };
}

export function alphaBounds(image: ReturnType<typeof pngAlpha>, rect: { x: number; y: number; w: number; h: number }) {
  let left = rect.w, top = rect.h, right = -1, bottom = -1;
  for (let y = 0; y < rect.h; y++) for (let x = 0; x < rect.w; x++) {
    if (image.at(rect.x + x, rect.y + y) <= 20) continue;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  if (right < left) throw new Error("Empty visible frame");
  return { left, top, right: right + 1, bottom: bottom + 1, width: right - left + 1, height: bottom - top + 1 };
}
