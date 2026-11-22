/** Pack M3.3 Nano Banana Ring Beast sheet, ring shot, reused Boss HP HUD, and BGM into subpkg_side3. */
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { deflateSync, inflateSync } from "node:zlib";

interface Rgba {
  width: number;
  height: number;
  data: Uint8Array;
}

function readPng(path: URL | string): Rgba {
  const bytes = readFileSync(path);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const color = bytes[25];
  const channels = color === 6 ? 4 : color === 2 ? 3 : color === 3 ? 1 : 0;
  if (!channels) throw new Error(`Unsupported PNG colorType ${color}`);
  const idat: Buffer[] = [];
  let palette = Buffer.alloc(0);
  let trns = Buffer.alloc(0);
  for (let at = 8; at < bytes.length;) {
    const len = bytes.readUInt32BE(at);
    const kind = bytes.toString("ascii", at + 4, at + 8);
    const chunk = bytes.subarray(at + 8, at + 8 + len);
    if (kind === "IDAT") idat.push(chunk);
    else if (kind === "PLTE") palette = chunk;
    else if (kind === "tRNS") trns = chunk;
    at += len + 12;
  }
  const packed = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const raw = new Uint8Array(stride * height);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c;
    const da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c);
    return da <= db && da <= dc ? a : db <= dc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const f = packed[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x;
      const a = x >= channels ? raw[i - channels] : 0;
      const b = y > 0 ? raw[i - stride] : 0;
      const c = y > 0 && x >= channels ? raw[i - stride - channels] : 0;
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? ((a + b) >> 1) : paeth(a, b, c);
      raw[i] = (packed[y * (stride + 1) + 1 + x] + pred) & 255;
    }
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (color === 6) {
      data[i * 4] = raw[i * 4];
      data[i * 4 + 1] = raw[i * 4 + 1];
      data[i * 4 + 2] = raw[i * 4 + 2];
      data[i * 4 + 3] = raw[i * 4 + 3];
    } else if (color === 2) {
      data[i * 4] = raw[i * 3];
      data[i * 4 + 1] = raw[i * 3 + 1];
      data[i * 4 + 2] = raw[i * 3 + 2];
      data[i * 4 + 3] = 255;
    } else {
      const idx = raw[i];
      data[i * 4] = palette[idx * 3];
      data[i * 4 + 1] = palette[idx * 3 + 1];
      data[i * 4 + 2] = palette[idx * 3 + 2];
      data[i * 4 + 3] = idx < trns.length ? trns[idx] : 255;
    }
  }
  return { width, height, data };
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 4, "ascii");
  const body = Buffer.concat([head.subarray(4), data]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([head, data, tail]);
}

function writePng(path: URL | string, img: Rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.width, 0);
  ihdr.writeUInt32BE(img.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = img.width * 4;
  const raw = Buffer.alloc((stride + 1) * img.height);
  for (let y = 0; y < img.height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(img.data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const out = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(path, out);
}

function crop(img: Rgba, x0: number, y0: number, w: number, h: number): Rgba {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const src = ((y0 + y) * img.width + x0) * 4;
    data.set(img.data.subarray(src, src + w * 4), y * w * 4);
  }
  return { width: w, height: h, data };
}

function removeWhiteBg(img: Rgba): Rgba {
  const { width: w, height: h } = img;
  const data = new Uint8Array(img.data);
  const isWhite = (i: number) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    return r >= 238 && g >= 238 && b >= 238 && Math.max(r, g, b) - Math.min(r, g, b) <= 12;
  };
  const visited = new Uint8Array(w * h);
  const qx = new Int32Array(w * h);
  const qy = new Int32Array(w * h);
  let head = 0, tail = 0;
  const push = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isWhite(idx * 4)) {
      visited[idx] = 1;
      qx[tail] = x;
      qy[tail] = y;
      tail++;
    }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (head < tail) {
    const cx = qx[head], cy = qy[head];
    head++;
    const i = (cy * w + cx) * 4;
    data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
    if (cx > 0) push(cx - 1, cy);
    if (cx + 1 < w) push(cx + 1, cy);
    if (cy > 0) push(cx, cy - 1);
    if (cy + 1 < h) push(cx, cy + 1);
  }

  // Remove enclosed pure-white holes inside portal hoops (area >= 45 px; keeps tiny eye glints & warm-cream belly)
  const seen = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (visited[start] || seen[start] || data[start * 4 + 3] === 0 || !isWhite(start * 4)) continue;
      const comp: number[] = [];
      let h2 = 0, t2 = 0;
      seen[start] = 1;
      qx[t2] = x; qy[t2] = y; t2++;
      while (h2 < t2) {
        const cx = qx[h2], cy = qy[h2];
        h2++;
        const idx = cy * w + cx;
        comp.push(idx);
        for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) {
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const nidx = ny * w + nx;
          if (!visited[nidx] && !seen[nidx] && data[nidx * 4 + 3] > 0 && isWhite(nidx * 4)) {
            seen[nidx] = 1;
            qx[t2] = nx; qy[t2] = ny; t2++;
          }
        }
      }
      if (comp.length >= 45) {
        for (const idx of comp) {
          const i = idx * 4;
          data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
        }
      }
    }
  }

  // Defringe: strip bright neutral anti-aliased halo pixels touching transparency (2 passes)
  for (let pass = 0; pass < 2; pass++) {
    const clear: number[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] === 0) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (r >= 200 && g >= 200 && b >= 200 && Math.max(r, g, b) - Math.min(r, g, b) <= 22) {
          if (data[((y - 1) * w + x) * 4 + 3] === 0 || data[((y + 1) * w + x) * 4 + 3] === 0
            || data[(y * w + x - 1) * 4 + 3] === 0 || data[(y * w + x + 1) * 4 + 3] === 0) {
            clear.push(i);
          }
        }
      }
    }
    for (const i of clear) data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
  }
  return { width: w, height: h, data };
}

function resizeBilinear(src: Rgba, dstW: number, dstH: number): Rgba {
  const data = new Uint8Array(dstW * dstH * 4);
  for (let y = 0; y < dstH; y++) {
    const sy = ((y + 0.5) * src.height) / dstH - 0.5;
    const y0 = Math.max(0, Math.min(src.height - 1, Math.floor(sy)));
    const y1 = Math.min(src.height - 1, y0 + 1);
    const fy = Math.max(0, Math.min(1, sy - y0));
    for (let x = 0; x < dstW; x++) {
      const sx = ((x + 0.5) * src.width) / dstW - 0.5;
      const x0 = Math.max(0, Math.min(src.width - 1, Math.floor(sx)));
      const x1 = Math.min(src.width - 1, x0 + 1);
      const fx = Math.max(0, Math.min(1, sx - x0));
      const i00 = (y0 * src.width + x0) * 4;
      const i10 = (y0 * src.width + x1) * 4;
      const i01 = (y1 * src.width + x0) * 4;
      const i11 = (y1 * src.width + x1) * 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const a = src.data[i00 + 3] * w00 + src.data[i10 + 3] * w10 + src.data[i01 + 3] * w01 + src.data[i11 + 3] * w11;
      const di = (y * dstW + x) * 4;
      if (a < 8) continue;
      for (let c = 0; c < 3; c++) {
        const premul = src.data[i00 + c] * src.data[i00 + 3] * w00
          + src.data[i10 + c] * src.data[i10 + 3] * w10
          + src.data[i01 + c] * src.data[i01 + 3] * w01
          + src.data[i11 + c] * src.data[i11 + 3] * w11;
        data[di + c] = Math.min(255, Math.round(premul / a));
      }
      data[di + 3] = Math.min(255, Math.round(a));
    }
  }
  return { width: dstW, height: dstH, data };
}

function fitSprite(cell: Rgba, size: [number, number], visible: [number, number]): Rgba {
  const clean = removeWhiteBg(cell);
  let minX = clean.width, minY = clean.height, maxX = -1, maxY = -1;
  for (let y = 0; y < clean.height; y++) {
    for (let x = 0; x < clean.width; x++) {
      if (clean.data[(y * clean.width + x) * 4 + 3] > 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) throw new Error("Empty sprite cell");
  const trimmed = crop(clean, minX, minY, maxX - minX + 1, maxY - minY + 1);
  const scale = Math.min(visible[0] / trimmed.width, visible[1] / trimmed.height);
  const rw = Math.max(1, Math.round(trimmed.width * scale));
  const rh = Math.max(1, Math.round(trimmed.height * scale));
  const resized = resizeBilinear(trimmed, rw, rh);
  const out: Rgba = { width: size[0], height: size[1], data: new Uint8Array(size[0] * size[1] * 4) };
  paste(out, resized, Math.floor((size[0] - rw) / 2), Math.floor((size[1] - rh) / 2));
  return out;
}

function paste(dst: Rgba, src: Rgba, dx: number, dy: number) {
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      const si = (y * src.width + x) * 4;
      if (src.data[si + 3] === 0) continue;
      const di = ((dy + y) * dst.width + (dx + x)) * 4;
      dst.data[di] = src.data[si];
      dst.data[di + 1] = src.data[si + 1];
      dst.data[di + 2] = src.data[si + 2];
      dst.data[di + 3] = src.data[si + 3];
    }
  }
}

function makeRingShot(): Rgba {
  // Crisp 72x72 portal ring projectile (cyan-pink gradient hoop with #171c44 outline)
  const w = 72, h = 72;
  const data = new Uint8Array(w * h * 4);
  const cx = 35.5, cy = 35.5;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy;
      const r = Math.hypot(dx, dy);
      if (r < 14 || r > 33) continue;
      const di = (y * w + x) * 4;
      let col: [number, number, number];
      let alpha = 255;
      if (r < 17 || r > 29.5) {
        col = [23, 28, 68]; // #171c44 deep navy outline
        if (r < 15) alpha = Math.round(255 * Math.max(0, r - 14));
        else if (r > 32) alpha = Math.round(255 * Math.max(0, 33 - r));
      } else {
        const mix = (Math.sin(Math.atan2(dy, dx)) + 1) / 2;
        col = [
          Math.round(61 + (255 - 61) * mix),
          Math.round(224 + (119 - 224) * mix),
          Math.round(212 + (200 - 212) * mix),
        ];
        // Upper-left glossy highlight
        if (dx < -4 && dy < -4 && r > 22 && r < 26) {
          col = [255, 255, 255];
        }
      }
      data[di] = col[0]; data[di + 1] = col[1]; data[di + 2] = col[2]; data[di + 3] = alpha;
    }
  }
  return { width: w, height: h, data };
}

const root = new URL("../", import.meta.url);
const pkg = new URL("minigame/subpkg_side3/", root);
const sheet = readPng(new URL("art/source/side3_ring_beast.png", root));
const atlas: Rgba = { width: 960, height: 410, data: new Uint8Array(960 * 410 * 4) };
const frames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};

const add = (name: string, img: Rgba, x: number, y: number, anchor: [number, number]) => {
  paste(atlas, img, x, y);
  frames[name] = { rect: { x, y, w: img.width, h: img.height }, anchor: { x: anchor[0], y: anchor[1] } };
};

const halfW = Math.floor(sheet.width / 2);
const halfH = Math.floor(sheet.height / 2);
const poses = ["idle", "attack", "hurt", "defeat"] as const;
for (let i = 0; i < poses.length; i++) {
  const qx = (i % 2) * halfW, qy = Math.floor(i / 2) * halfH;
  const cell = crop(sheet, qx, qy, halfW, halfH);
  const body = fitSprite(cell, [236, 224], [228, 214]);
  add(`boss_ring_beast_${poses[i]}`, body, 2 + i * 239, 2, [118, 112]);
}

add("boss_shot_ring_0", makeRingShot(), 590, 229, [36, 36]);

const sharedJson = JSON.parse(readFileSync(new URL("minigame/subpkg_boss/atlas_boss_shared.json", root), "utf8"));
const sharedPng = readPng(new URL("minigame/subpkg_boss/atlas_boss_shared.png", root));
for (const [key, left, top] of [["track", 2, 229], ["fill", 2, 357], ["icon", 432, 229]] as const) {
  const d = sharedJson.frames[`ui_boss_hp_${key}`];
  const icon = crop(sharedPng, d.rect.x, d.rect.y, d.rect.w, d.rect.h);
  add(`ui_side3_boss_hp_${key}`, icon, left, top, [d.anchor.x, d.anchor.y]);
}

writePng(new URL("atlas_boss_ring_beast.png", pkg), atlas);
writeFileSync(
  new URL("atlas_boss_ring_beast.json", pkg),
  JSON.stringify({ image: "atlas_boss_ring_beast.png", size: [atlas.width, atlas.height], frames }) + "\n",
);
copyFileSync(new URL("minigame/subpkg_bgm/bgm_dusk.mp3", root), new URL("bgm_portal.mp3", pkg));
process.stdout.write("Packed minigame/subpkg_side3/atlas_boss_ring_beast.{png,json} and bgm_portal.mp3\n");
