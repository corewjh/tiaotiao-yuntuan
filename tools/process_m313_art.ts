#!/usr/bin/env node
/**
 * M3.13: Post-process raw ImageGen sheets into quantized atlases:
 *   1. Mainline W1-W8 themed enemies -> minigame/subpkg_worlds/atlas_enemy_w{1..8}.{png,json}
 *      (3 frames: enemy_0, enemy_1, enemy_hit; 72x80, anchor (36, 40))
 *   2. Side 1-3 combined platform + enemy skins -> minigame/subpkg_side{1..3}/atlas_side{1..3}_skin.{png,json}
 *      (11 platform frames 144x48 matching atlas_main + 3 enemy frames 72x80)
 *   3. Review contact sheets: art/m313_enemies_preview.png & art/m313_side_platforms_preview.png
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC_DIR = join(ROOT, "art", "source");
const WORLDS_DIR = join(ROOT, "minigame", "subpkg_worlds");

const ENEMY_W = 72;
const ENEMY_H = 80;
const PLAT_W = 144;
const PLAT_H = 48;
const PAD = 2;

const PLAT_SPECS: readonly { name: string; anchorY: number }[] = [
  { name: "plat_normal", anchorY: 0 },
  { name: "plat_move", anchorY: 0 },
  { name: "plat_vanish", anchorY: 0 },
  { name: "plat_vanish_0", anchorY: 0 },
  { name: "plat_vanish_1", anchorY: 0 },
  { name: "plat_vanish_2", anchorY: 0 },
  { name: "plat_spike", anchorY: 0 },
  { name: "plat_spring_0", anchorY: 9 },
  { name: "plat_spring_1", anchorY: 9 },
  { name: "plat_spring_2", anchorY: 9 },
  { name: "plat_goal", anchorY: 0 },
];

interface Img { w: number; h: number; data: Uint8Array }
interface Box { x0: number; y0: number; x1: number; y1: number }

function makeImg(w: number, h: number): Img {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function probeDimensions(path: string): { w: number; h: number } {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=s=x:p=0", path,
  ], { encoding: "utf8" }).trim();
  const [w, h] = out.split("x").map(Number);
  if (!w || !h) throw new Error(`Cannot probe dimensions for ${path}`);
  return { w, h };
}

function decodeRgba(path: string): Img {
  const { w, h } = probeDimensions(path);
  const raw = execFileSync("ffmpeg", [
    "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "-",
  ], { maxBuffer: 64 * 1024 * 1024 });
  return { w, h, data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength) };
}

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(img: Img): Uint8Array {
  const stride = img.w * 4 + 1;
  const raw = new Uint8Array(stride * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * stride] = 0;
    raw.set(img.data.subarray(y * img.w * 4, (y + 1) * img.w * 4), y * stride + 1);
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, img.w);
  dv.setUint32(4, img.h);
  ihdr[8] = 8; ihdr[9] = 6;
  const chunks = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", new Uint8Array(0)),
  ];
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

function writeQuantizedPng(img: Img, outPath: string, quality = "68-90"): void {
  const tmp = `${outPath}.raw.png`;
  writeFileSync(tmp, encodePng(img));
  try {
    execFileSync("pngquant", ["--force", "--speed", "1", "--quality", quality, "--output", outPath, tmp], { stdio: "pipe" });
    unlinkSync(tmp);
  } catch {
    writeFileSync(outPath, encodePng(img));
    try { unlinkSync(tmp); } catch {}
  }
}

/** Border flood-fill removal of solid white (#FFFFFF) background, preserving interior white highlights & dark outlines. */
function keyWhiteBorder(img: Img): void {
  const { w, h, data } = img;
  const n = w * h;
  const visited = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;

  const isBg = (idx: number) => {
    const o = idx * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 224 && (maxC - minC) <= 28;
  };

  const push = (idx: number) => {
    if (!visited[idx] && isBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w, y = (cur - x) / w;
    data[cur * 4 + 3] = 0;
    if (x > 0) push(cur - 1);
    if (x < w - 1) push(cur + 1);
    if (y > 0) push(cur - w);
    if (y < h - 1) push(cur + w);
  }

  // Soft 1-pixel fringe cleanup on border-adjacent near-white halo pixels
  const fringe = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (data[idx * 4 + 3] === 0) continue;
      if (data[(idx - 1) * 4 + 3] === 0 || data[(idx + 1) * 4 + 3] === 0 ||
          data[(idx - w) * 4 + 3] === 0 || data[(idx + w) * 4 + 3] === 0) {
        const o = idx * 4;
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        const sat = Math.max(data[o], data[o + 1], data[o + 2]) - Math.min(data[o], data[o + 1], data[o + 2]);
        if (lum >= 205 && sat <= 32) fringe[idx] = 1;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (fringe[i]) {
      const o = i * 4;
      const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
      data[o + 3] = lum >= 232 ? 0 : Math.round((235 - lum) / 30 * 160);
    }
  }
}

/** Chroma-key magenta (#FF00FF) background for platform sheets (same pipeline as process_world_platforms.ts). */
function keyMagenta(img: Img): void {
  const { w, h, data } = img;
  const n = w * h;
  const visited = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;

  const isMagenta = (idx: number) => {
    const o = idx * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    return r >= 170 && b >= 170 && g <= 115 && (r - g) >= 85 && (b - g) >= 85;
  };
  const push = (idx: number) => {
    if (!visited[idx] && isMagenta(idx)) { visited[idx] = 1; queue[tail++] = idx; }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }
  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w, y = (cur - x) / w;
    data[cur * 4 + 3] = 0;
    if (x > 0) push(cur - 1);
    if (x < w - 1) push(cur + 1);
    if (y > 0) push(cur - w);
    if (y < h - 1) push(cur + w);
  }
  // Remove interior enclosed magenta pockets (e.g. inside spring coils) and despill fringes
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    if (r >= 190 && b >= 190 && g <= 95 && (r - g) >= 110 && (b - g) >= 110) {
      data[o + 3] = 0;
    } else if (r > g + 45 && b > g + 45) {
      // Despill magenta edge tint
      const m = Math.min(r, b);
      const excess = m - g;
      if (excess > 50) {
        data[o] = Math.max(g, Math.round(r - excess * 0.65));
        data[o + 2] = Math.max(g, Math.round(b - excess * 0.65));
        if (excess > 110) data[o + 3] = Math.max(0, Math.round(255 - (excess - 110) * 2.4));
      }
    }
  }
}

function cropImg(src: Img, b: Box): Img {
  const w = Math.max(1, b.x1 - b.x0 + 1);
  const h = Math.max(1, b.y1 - b.y0 + 1);
  const out = makeImg(w, h);
  for (let y = 0; y < h; y++) {
    const sy = b.y0 + y;
    out.data.set(src.data.subarray((sy * src.w + b.x0) * 4, (sy * src.w + b.x0 + w) * 4), y * w * 4);
  }
  return out;
}

function tightBounds(img: Img, region?: Box): Box {
  const rx0 = region ? region.x0 : 0;
  const ry0 = region ? region.y0 : 0;
  const rx1 = region ? region.x1 : img.w - 1;
  const ry1 = region ? region.y1 : img.h - 1;
  let x0 = rx1, y0 = ry1, x1 = rx0, y1 = ry0;
  let found = false;
  for (let y = ry0; y <= ry1; y++) {
    for (let x = rx0; x <= rx1; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] > 28) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        found = true;
      }
    }
  }
  return found ? { x0, y0, x1, y1 } : { x0: rx0, y0: ry0, x1: rx1, y1: ry1 };
}

function resizeArea(src: Img, dstW: number, dstH: number): Img {
  const out = makeImg(dstW, dstH);
  const sx = src.w / dstW;
  const sy = src.h / dstH;
  for (let y = 0; y < dstH; y++) {
    const fy0 = y * sy, fy1 = (y + 1) * sy;
    const iy0 = Math.floor(fy0), iy1 = Math.min(src.h - 1, Math.ceil(fy1) - 1);
    for (let x = 0; x < dstW; x++) {
      const fx0 = x * sx, fx1 = (x + 1) * sx;
      const ix0 = Math.floor(fx0), ix1 = Math.min(src.w - 1, Math.ceil(fx1) - 1);
      let r = 0, g = 0, b = 0, a = 0, wSum = 0;
      for (let py = iy0; py <= iy1; py++) {
        const wy = Math.min(py + 1, fy1) - Math.max(py, fy0);
        for (let px = ix0; px <= ix1; px++) {
          const wx = Math.min(px + 1, fx1) - Math.max(px, fx0);
          const wt = wx * wy;
          const o = (py * src.w + px) * 4;
          const pa = src.data[o + 3] / 255;
          r += src.data[o] * pa * wt;
          g += src.data[o + 1] * pa * wt;
          b += src.data[o + 2] * pa * wt;
          a += pa * wt;
          wSum += wt;
        }
      }
      const to = (y * dstW + x) * 4;
      if (a > 1e-5 && wSum > 0) {
        out.data[to] = Math.min(255, Math.round(r / a));
        out.data[to + 1] = Math.min(255, Math.round(g / a));
        out.data[to + 2] = Math.min(255, Math.round(b / a));
        out.data[to + 3] = Math.min(255, Math.round((a / wSum) * 255));
      }
    }
  }
  return out;
}

function blit(dst: Img, src: Img, dx: number, dy: number, alphaMul = 1): void {
  for (let y = 0; y < src.h; y++) {
    const ty = Math.round(dy + y);
    if (ty < 0 || ty >= dst.h) continue;
    for (let x = 0; x < src.w; x++) {
      const tx = Math.round(dx + x);
      if (tx < 0 || tx >= dst.w) continue;
      const so = (y * src.w + x) * 4;
      const sa = (src.data[so + 3] / 255) * alphaMul;
      if (sa <= 0.004) continue;
      const to = (ty * dst.w + tx) * 4;
      const da = dst.data[to + 3] / 255;
      const outA = sa + da * (1 - sa);
      if (outA <= 0) continue;
      dst.data[to] = Math.round((src.data[so] * sa + dst.data[to] * da * (1 - sa)) / outA);
      dst.data[to + 1] = Math.round((src.data[so + 1] * sa + dst.data[to + 1] * da * (1 - sa)) / outA);
      dst.data[to + 2] = Math.round((src.data[so + 2] * sa + dst.data[to + 2] * da * (1 - sa)) / outA);
      dst.data[to + 3] = Math.min(255, Math.round(outA * 255));
    }
  }
}

/** Finds the column with fewest opaque pixels inside [lo, hi] for a clean gap split between adjacent sprites. */
function findEmptyColumn(img: Img, lo: number, hi: number): number {
  let bestX = Math.floor((lo + hi) / 2);
  let bestCount = Infinity;
  for (let x = lo; x <= hi; x++) {
    let c = 0;
    for (let y = 0; y < img.h; y++) if (img.data[(y * img.w + x) * 4 + 3] > 28) c++;
    if (c < bestCount) { bestCount = c; bestX = x; }
  }
  return bestX;
}

/** Extracts 3 enemy frames (left, center, right) using empty vertical valleys and fits uniformly into 72x80. */
function extractThreeEnemies(srcPath: string): [Img, Img, Img] {
  const sheet = decodeRgba(srcPath);
  keyWhiteBorder(sheet);
  const split1 = findEmptyColumn(sheet, Math.floor(sheet.w * 0.26), Math.floor(sheet.w * 0.40));
  const split2 = findEmptyColumn(sheet, Math.floor(sheet.w * 0.60), Math.floor(sheet.w * 0.74));
  const regions: Box[] = [
    { x0: 0, y0: 0, x1: split1 - 1, y1: sheet.h - 1 },
    { x0: split1, y0: 0, x1: split2 - 1, y1: sheet.h - 1 },
    { x0: split2, y0: 0, x1: sheet.w - 1, y1: sheet.h - 1 },
  ];
  const rawCrops = regions.map(reg => cropImg(sheet, tightBounds(sheet, reg)));
  const maxSrcW = Math.max(...rawCrops.map(c => c.w));
  const maxSrcH = Math.max(...rawCrops.map(c => c.h));
  const scale = Math.min((ENEMY_W - 6) / maxSrcW, (ENEMY_H - 6) / maxSrcH);
  const fitted = rawCrops.map(c => {
    const dw = Math.max(8, Math.min(ENEMY_W - 2, Math.round(c.w * scale)));
    const dh = Math.max(8, Math.min(ENEMY_H - 2, Math.round(c.h * scale)));
    const s = resizeArea(c, dw, dh);
    const frame = makeImg(ENEMY_W, ENEMY_H);
    blit(frame, s, Math.round((ENEMY_W - dw) / 2), Math.round((ENEMY_H - dh) / 2));
    return frame;
  });
  return [fitted[0], fitted[1], fitted[2]];
}

function centerTopY(img: Img): number {
  const tops: number[] = [];
  const x0 = Math.floor(img.w * 0.3), x1 = Math.ceil(img.w * 0.7);
  for (let x = x0; x <= x1; x++) {
    for (let y = 0; y < img.h; y++) {
      if (img.data[(y * img.w + x) * 4 + 3] > 60) { tops.push(y); break; }
    }
  }
  if (!tops.length) return 0;
  tops.sort((a, b) => a - b);
  return tops[Math.floor(tops.length / 2)];
}

function fitPlatform(src: Img, targetTopY: number, maxBottomY: number, stretchXMax = 1.48): Img {
  const deckTop = centerTopY(src);
  const bodyH = Math.max(1, src.h - deckTop);
  const availH = Math.max(12, maxBottomY - targetTopY);
  const scaleY = availH / bodyH;
  let dstW = Math.round(src.w * scaleY);
  let dstH = Math.round(src.h * scaleY);
  if (dstW > PLAT_W) {
    const s = PLAT_W / src.w;
    dstW = PLAT_W;
    dstH = Math.max(16, Math.round(src.h * s));
  } else if (dstW < Math.round(PLAT_W * 0.90)) {
    dstW = Math.min(PLAT_W, Math.round(dstW * stretchXMax));
  }
  const scaled = resizeArea(src, Math.max(1, dstW), Math.max(1, dstH));
  const scaledDeckTop = Math.round(deckTop * (dstH / src.h));
  const frame = makeImg(PLAT_W, PLAT_H);
  const dy = Math.max(0, targetTopY - scaledDeckTop);
  blit(frame, scaled, Math.round((PLAT_W - scaled.w) / 2), dy);
  return frame;
}

function fitGoalPlatform(src: Img): Img {
  // Fit full goal platform cleanly into 144x48 (preserving its original twin flags without duplicating them)
  const scaleY = 46 / Math.max(1, src.h);
  let dstW = Math.round(src.w * scaleY);
  let dstH = Math.round(src.h * scaleY);
  if (dstW > PLAT_W) {
    const s = PLAT_W / src.w;
    dstW = PLAT_W;
    dstH = Math.max(20, Math.round(src.h * s));
  } else if (dstW < Math.round(PLAT_W * 0.88)) {
    dstW = Math.min(PLAT_W, Math.round(dstW * 1.38));
  }
  const frame = makeImg(PLAT_W, PLAT_H);
  blit(frame, resizeArea(src, dstW, dstH), Math.round((PLAT_W - dstW) / 2), Math.max(0, PLAT_H - dstH - 1));
  return frame;
}

function buildSpringFrames(src: Img): [Img, Img, Img] {
  const baseScale = 38 / Math.max(1, src.h);
  const naturalW = Math.round(src.w * baseScale);
  const restW = Math.max(106, Math.min(138, Math.round(naturalW * (naturalW < 100 ? 1.45 : 1.15))));
  const compW = Math.min(PLAT_W, Math.round(restW * 1.06));
  const rebW = Math.max(98, Math.round(restW * 0.96));

  const rest = makeImg(PLAT_W, PLAT_H);
  blit(rest, resizeArea(src, restW, 38), Math.round((PLAT_W - restW) / 2), 9);

  const compressed = makeImg(PLAT_W, PLAT_H);
  blit(compressed, resizeArea(src, compW, 29), Math.round((PLAT_W - compW) / 2), 18);

  const rebScaled = resizeArea(src, rebW, 45);
  const rebounded = makeImg(PLAT_W, PLAT_H);
  const xOff = Math.round((PLAT_W - rebW) / 2);
  for (let x = 0; x < rebW; x++) {
    const nx = (x / (rebW - 1)) * 2 - 1;
    const arch = Math.round((1 - nx * nx) * 2.2);
    for (let y = 0; y < rebScaled.h; y++) {
      const ty = 2 + y - arch;
      if (ty < 0 || ty >= PLAT_H) continue;
      const so = (y * rebW + x) * 4, to = (ty * PLAT_W + (xOff + x)) * 4;
      rebounded.data[to] = rebScaled.data[so];
      rebounded.data[to + 1] = rebScaled.data[so + 1];
      rebounded.data[to + 2] = rebScaled.data[so + 2];
      rebounded.data[to + 3] = rebScaled.data[so + 3];
    }
  }
  return [rest, compressed, rebounded];
}

function buildVanishFrames(vanishBase: Img): [Img, Img, Img] {
  const crack1 = (y: number) => 46 + Math.round(Math.sin(y * 0.25) * 4);
  const crack2 = (y: number) => 97 + Math.round(Math.cos(y * 0.23) * 4);

  function split(shifts: readonly { dx: number; dy: number; alpha: number }[], gap: number): Img {
    const out = makeImg(PLAT_W, PLAT_H);
    for (let y = 0; y < PLAT_H; y++) {
      const c1 = crack1(y), c2 = crack2(y);
      for (let x = 0; x < PLAT_W; x++) {
        const so = (y * PLAT_W + x) * 4;
        const sa = vanishBase.data[so + 3];
        if (sa < 12) continue;
        if (Math.abs(x - c1) < gap || Math.abs(x - c2) < gap) continue;
        const p = x < c1 ? 0 : x < c2 ? 1 : 2;
        const sh = shifts[p];
        const tx = Math.round(x + sh.dx), ty = Math.round(y + sh.dy);
        if (tx < 0 || tx >= PLAT_W || ty < 0 || ty >= PLAT_H) continue;
        const to = (ty * PLAT_W + tx) * 4;
        out.data[to] = vanishBase.data[so];
        out.data[to + 1] = vanishBase.data[so + 1];
        out.data[to + 2] = vanishBase.data[so + 2];
        out.data[to + 3] = Math.round(sa * sh.alpha);
      }
    }
    return out;
  }

  const v0 = split([{ dx: -2, dy: 1, alpha: 0.90 }, { dx: 0, dy: -1, alpha: 0.92 }, { dx: 2, dy: 1, alpha: 0.90 }], 2);
  const v1 = split([{ dx: -7, dy: 5, alpha: 0.68 }, { dx: 0, dy: 2, alpha: 0.72 }, { dx: 7, dy: 5, alpha: 0.68 }], 5);
  const v2 = split([{ dx: -13, dy: 11, alpha: 0.40 }, { dx: 1, dy: 8, alpha: 0.44 }, { dx: 13, dy: 11, alpha: 0.40 }], 9);
  return [v0, v1, v2];
}

function extractSixSidePlatforms(srcPath: string, rowCount: 2 | 3): Img[] {
  const sheet = decodeRgba(srcPath);
  keyMagenta(sheet);
  const colW = Math.floor(sheet.w / 3);
  const rowH = Math.floor(sheet.h / rowCount);
  const rowIndices = rowCount === 3 ? [0, 2] : [0, 1];
  const raw: Img[] = [];
  for (const r of rowIndices) {
    for (let c = 0; c < 3; c++) {
      const reg: Box = {
        x0: c * colW,
        y0: r * rowH,
        x1: c === 2 ? sheet.w - 1 : (c + 1) * colW - 1,
        y1: r === rowCount - 1 ? sheet.h - 1 : (r + 1) * rowH - 1,
      };
      raw.push(cropImg(sheet, tightBounds(sheet, reg)));
    }
  }
  const [n, m, v, sp, spr, g] = raw;
  const platNormal = fitPlatform(n, 0, 39);
  const platMove = fitPlatform(m, 0, 41);
  const platVanishRaw = fitPlatform(v, 0, 37);
  const platVanish = makeImg(PLAT_W, PLAT_H);
  blit(platVanish, platVanishRaw, 0, 0, 0.90);
  const [v0, v1, v2] = buildVanishFrames(platVanishRaw);
  const platSpike = fitPlatform(sp, 0, 47);
  const [spr0, spr1, spr2] = buildSpringFrames(spr);
  const platGoal = fitGoalPlatform(g);
  return [platNormal, platMove, platVanish, v0, v1, v2, platSpike, spr0, spr1, spr2, platGoal];
}

function processMainlineEnemies(): Img[][] {
  mkdirSync(WORLDS_DIR, { recursive: true });
  const all: Img[][] = [];
  let totalBytes = 0;
  for (let w = 1; w <= 8; w++) {
    const frames = extractThreeEnemies(join(SRC_DIR, `enemy_w${w}.jpg`));
    all.push(frames);
    const atlasW = 3 * ENEMY_W + 4 * PAD; // 224
    const atlasH = ENEMY_H + 2 * PAD;     // 84
    const atlas = makeImg(atlasW, atlasH);
    const names = ["enemy_0", "enemy_1", "enemy_hit"] as const;
    const table: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};
    for (let i = 0; i < 3; i++) {
      const x = PAD + i * (ENEMY_W + PAD);
      const y = PAD;
      blit(atlas, frames[i], x, y);
      table[names[i]] = { rect: { x, y, w: ENEMY_W, h: ENEMY_H }, anchor: { x: 36, y: 40 } };
    }
    const pngName = `atlas_enemy_w${w}.png`;
    const pngPath = join(WORLDS_DIR, pngName);
    const jsonPath = join(WORLDS_DIR, `atlas_enemy_w${w}.json`);
    writeQuantizedPng(atlas, pngPath, "65-88");
    writeFileSync(jsonPath, JSON.stringify({ image: pngName, frames: table }) + "\n", "utf8");
    const bytes = statSync(pngPath).size + statSync(jsonPath).size;
    totalBytes += bytes;
    console.log(`W${w} enemy atlas: ${bytes} B`);
  }
  console.log(`Mainline W1-W8 enemies subtotal: ${totalBytes} B`);
  return all;
}

function processSideSkins(): { enemies: Img[][]; platforms: Img[][] } {
  const enemies: Img[][] = [];
  const platforms: Img[][] = [];
  for (const ch of [1, 2, 3] as const) {
    const outDir = join(ROOT, "minigame", `subpkg_side${ch}`);
    const eFrames = extractThreeEnemies(join(SRC_DIR, `enemy_s${ch}.jpg`));
    const pFrames = extractSixSidePlatforms(join(SRC_DIR, `side_plat_s${ch}.jpg`), ch === 3 ? 3 : 2);
    enemies.push(eFrames);
    platforms.push(pFrames);

    // Pack 11 platforms (4x3 grid = 440x202) + 3 enemies along bottom strip (y=202..286) -> 440x286
    const atlasW = 3 * PLAT_W + 4 * PAD; // 440
    const platH = 4 * PLAT_H + 5 * PAD;  // 202
    const atlasH = platH + ENEMY_H + PAD; // 284
    const atlas = makeImg(atlasW, atlasH);
    const table: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};

    for (let i = 0; i < PLAT_SPECS.length; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const x = PAD + col * (PLAT_W + PAD);
      const y = PAD + row * (PLAT_H + PAD);
      blit(atlas, pFrames[i], x, y);
      table[PLAT_SPECS[i].name] = { rect: { x, y, w: PLAT_W, h: PLAT_H }, anchor: { x: PLAT_W / 2, y: PLAT_SPECS[i].anchorY } };
    }

    const eNames = ["enemy_0", "enemy_1", "enemy_hit"] as const;
    for (let i = 0; i < 3; i++) {
      const x = PAD + i * (ENEMY_W + PAD);
      const y = platH;
      blit(atlas, eFrames[i], x, y);
      table[eNames[i]] = { rect: { x, y, w: ENEMY_W, h: ENEMY_H }, anchor: { x: 36, y: 40 } };
    }

    const pngName = `atlas_side${ch}_skin.png`;
    const pngPath = join(outDir, pngName);
    const jsonPath = join(outDir, `atlas_side${ch}_skin.json`);
    writeQuantizedPng(atlas, pngPath, "68-90");
    writeFileSync(jsonPath, JSON.stringify({ image: pngName, frames: table }) + "\n", "utf8");
    console.log(`Side ${ch} combined skin atlas: ${statSync(pngPath).size + statSync(jsonPath).size} B`);
  }
  return { enemies, platforms };
}

function savePreviews(allEnemies: Img[][], sidePlatforms: Img[][]) {
  // Enemies preview: 11 rows x 3 cols on soft slate-blue checkerboard
  const ew = 3 * (ENEMY_W + 12) + 24;
  const eh = allEnemies.length * (ENEMY_H + 10) + 24;
  const ep = makeImg(ew, eh);
  for (let i = 0; i < ep.w * ep.h; i++) {
    const x = i % ep.w, y = (i - x) / ep.w;
    const dark = ((x >> 4) + (y >> 4)) & 1;
    ep.data[i * 4] = dark ? 210 : 230;
    ep.data[i * 4 + 1] = dark ? 222 : 240;
    ep.data[i * 4 + 2] = dark ? 242 : 252;
    ep.data[i * 4 + 3] = 255;
  }
  for (let r = 0; r < allEnemies.length; r++) {
    for (let c = 0; c < 3; c++) {
      blit(ep, allEnemies[r][c], 12 + c * (ENEMY_W + 12), 12 + r * (ENEMY_H + 10));
    }
  }
  writeFileSync(join(ROOT, "art", "m313_enemies_preview.png"), encodePng(ep));

  // Side platforms preview: 3 rows x 11 cols
  const pw = PLAT_SPECS.length * (PLAT_W + 10) + 24;
  const ph = sidePlatforms.length * (PLAT_H + 14) + 24;
  const pp = makeImg(pw, ph);
  for (let i = 0; i < pp.w * pp.h; i++) {
    pp.data[i * 4] = 198; pp.data[i * 4 + 1] = 220; pp.data[i * 4 + 2] = 248; pp.data[i * 4 + 3] = 255;
  }
  for (let r = 0; r < sidePlatforms.length; r++) {
    for (let c = 0; c < sidePlatforms[r].length; c++) {
      blit(pp, sidePlatforms[r][c], 12 + c * (PLAT_W + 10), 12 + r * (PLAT_H + 14));
    }
  }
  writeFileSync(join(ROOT, "art", "m313_side_platforms_preview.png"), encodePng(pp));
}

const mainEnemies = processMainlineEnemies();
const { enemies: sideEnemies, platforms: sidePlatforms } = processSideSkins();
savePreviews([...mainEnemies, ...sideEnemies], sidePlatforms);
console.log("Previews saved to art/m313_enemies_preview.png and art/m313_side_platforms_preview.png");
