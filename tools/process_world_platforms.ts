#!/usr/bin/env node
/**
 * M3.10 Block 80: Post-process raw ImageGen world platform sheets (art/source/world_plat_w1..w8.jpg)
 * into 8 per-world sprite atlases in minigame/subpkg_worlds/atlas_world_{1..8}.{png,json}
 * plus a composite review sheet at art/world_platforms_preview.png.
 *
 * Pure Node + ffmpeg (JPEG decode) + pngquant (palette quantization). Zero Python deps.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SOURCE_DIR = join(ROOT, "art", "source");
const OUT_DIR = join(ROOT, "minigame", "subpkg_worlds");
const PREVIEW_PATH = join(ROOT, "art", "world_platforms_preview.png");

const FRAME_W = 144;
const FRAME_H = 48;
const PAD = 2;
const COLS = 3;
const ROWS = 4;
const ATLAS_W = COLS * FRAME_W + (COLS + 1) * PAD; // 440
const ATLAS_H = ROWS * FRAME_H + (ROWS + 1) * PAD; // 202

const FRAME_SPECS: readonly { name: string; anchorY: number }[] = [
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

interface Img {
  w: number;
  h: number;
  data: Uint8Array;
}

function makeImg(w: number, h: number): Img {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function probeDimensions(path: string): { w: number; h: number } {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=s=x:p=0", path,
  ], { encoding: "utf8" }).trim();
  const [w, h] = out.split("x").map(Number);
  if (!w || !h) throw new Error(`Cannot probe image dimensions for ${path}: ${out}`);
  return { w, h };
}

function decodeRgba(path: string): Img {
  const { w, h } = probeDimensions(path);
  const raw = execFileSync("ffmpeg", [
    "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "-",
  ], { maxBuffer: 64 * 1024 * 1024 });
  return { w, h, data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength) };
}

// --- Minimal PNG encoder (RGBA color type 6) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

function encodePng(img: Img): Buffer {
  const stride = img.w * 4;
  const raw = new Uint8Array((stride + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(img.data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, img.w);
  v.setUint32(4, img.h);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

function writeQuantizedPng(img: Img, outPath: string, quality = "70-92") {
  const tmpPath = `${outPath}.raw.png`;
  writeFileSync(tmpPath, encodePng(img));
  try {
    execFileSync("pngquant", ["--quality", quality, "--speed", "1", "--strip", "--force", "--output", outPath, tmpPath], {
      stdio: "pipe",
    });
  } finally {
    try { unlinkSync(tmpPath); } catch { /* ignore */ }
  }
}

// --- Chroma-key magenta #FF00FF via border flood-fill + interior pure-magenta hole removal + despill ---
function isBorderMagenta(r: number, g: number, b: number): boolean {
  const mag = (r + b) * 0.5 - g;
  return r > 150 && b > 150 && g < 135 && mag > 82 && Math.abs(r - b) < 75;
}

function isPureMagentaHole(r: number, g: number, b: number): boolean {
  const mag = (r + b) * 0.5 - g;
  return r > 200 && b > 200 && g < 80 && mag > 135 && Math.abs(r - b) < 55;
}

function keyMagenta(img: Img): void {
  const { w, h, data } = img;
  const total = w * h;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const push = (idx: number) => {
    if (bg[idx]) return;
    const o = idx * 4;
    if (!isBorderMagenta(data[o], data[o + 1], data[o + 2])) return;
    bg[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) push(idx - 1);
    if (x + 1 < w) push(idx + 1);
    if (y > 0) push(idx - w);
    if (y + 1 < h) push(idx + w);
  }

  // Also flood-fill enclosed pure-magenta holes (e.g., gaps between spring coils & cracks)
  const holeQueue = new Int32Array(total);
  for (let i = 0; i < total; i++) {
    if (bg[i]) continue;
    const o = i * 4;
    if (!isPureMagentaHole(data[o], data[o + 1], data[o + 2])) continue;
    let qh = 0, qt = 0;
    bg[i] = 1;
    holeQueue[qt++] = i;
    while (qh < qt) {
      const idx = holeQueue[qh++];
      const x = idx % w;
      const y = (idx - x) / w;
      const neighbors = [
        x > 0 ? idx - 1 : -1,
        x + 1 < w ? idx + 1 : -1,
        y > 0 ? idx - w : -1,
        y + 1 < h ? idx + w : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || bg[n]) continue;
        const no = n * 4;
        if (isBorderMagenta(data[no], data[no + 1], data[no + 2])) {
          bg[n] = 1;
          holeQueue[qt++] = n;
        }
      }
    }
  }

  // Clear background pixels
  for (let i = 0; i < total; i++) {
    if (bg[i]) {
      const o = i * 4;
      data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0;
    }
  }

  // 2-pass outer-fringe magenta despill (pulls pink/magenta JPEG halo pixels cleanly into #1d234a or transparent)
  const dist = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (bg[i]) continue;
    const x = i % w, y = (i - x) / w;
    let adj = false;
    for (let dy = -1; dy <= 1 && !adj; dy++) {
      for (let dx = -1; dx <= 1 && !adj; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && bg[ny * w + nx]) adj = true;
      }
    }
    if (adj) dist[i] = 1;
  }
  for (let i = 0; i < total; i++) {
    if (bg[i] || dist[i]) continue;
    const x = i % w, y = (i - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < w && ny >= 0 && ny < h && dist[ny * w + nx] === 1) { dist[i] = 2; break; }
      }
      if (dist[i]) break;
    }
  }

  for (let i = 0; i < total; i++) {
    if (dist[i] === 0) continue;
    const o = i * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const mag = (r + b) * 0.5 - g;
    if (dist[i] === 1 && mag > 55 && r > 120 && b > 120) {
      // Strong magenta fringe pixel right on boundary -> dissolve cleanly
      data[o + 3] = 0;
      data[o] = data[o + 1] = data[o + 2] = 0;
    } else if (mag > 22 && r > g + 18 && b > g + 18) {
      // Soft anti-aliased fringe blending magenta + navy outline -> despill toward dark outline
      const factor = Math.min(1, (mag - 18) / 80);
      if (dist[i] === 1) {
        data[o + 3] = Math.round(255 * Math.max(0.25, 1 - factor * 0.75));
      }
      data[o] = Math.round(r * (1 - factor) + 29 * factor);
      data[o + 1] = Math.round(g * (1 - factor) + 35 * factor);
      data[o + 2] = Math.round(b * (1 - factor) + 74 * factor);
    }
  }
}

interface Box { x0: number; y0: number; x1: number; y1: number }

/**
 * Segments the 6 platforms via 2D connected components so protruding corner flags
 * (e.g., Row 6 Goal) never bleed into Row 5 Spring even if their y-ranges overlap slightly.
 */
function extractSixPlatforms(img: Img): Img[] {
  const { w, h, data } = img;
  const total = w * h;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  interface Comp { id: number; area: number; x0: number; y0: number; x1: number; y1: number; cy: number }
  const comps: Comp[] = [];
  let nextId = 1;

  for (let i = 0; i < total; i++) {
    if (labels[i] || data[i * 4 + 3] <= 25) continue;
    const id = nextId++;
    let head = 0, tail = 0;
    labels[i] = id;
    queue[tail++] = i;
    let area = 0, sumY = 0;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      area++;
      sumY += y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && !labels[idx - 1] && data[(idx - 1) * 4 + 3] > 25) { labels[idx - 1] = id; queue[tail++] = idx - 1; }
      if (x + 1 < w && !labels[idx + 1] && data[(idx + 1) * 4 + 3] > 25) { labels[idx + 1] = id; queue[tail++] = idx + 1; }
      if (y > 0 && !labels[idx - w] && data[(idx - w) * 4 + 3] > 25) { labels[idx - w] = id; queue[tail++] = idx - w; }
      if (y + 1 < h && !labels[idx + w] && data[(idx + w) * 4 + 3] > 25) { labels[idx + w] = id; queue[tail++] = idx + w; }
    }
    if (area >= 20) comps.push({ id, area, x0, y0, x1, y1, cy: sumY / area });
  }

  // Some cracked vanish platforms (e.g., W1/W5) or springs may split into 2-3 chunks separated by thin gaps,
  // so group components whose vertical centers are close (< 7% of sheet height) and horizontally separated/adjacent.
  const yTol = h * 0.07;
  comps.sort((a, b) => b.area - a.area);
  interface Group { ids: Set<number>; area: number; x0: number; y0: number; x1: number; y1: number; cy: number }
  const groups: Group[] = [];
  for (const c of comps) {
    // Only merge into an existing group if its y-range overlaps the group's main vertical band AND cy is close
    let best: Group | null = null;
    let bestDist = Infinity;
    for (const g of groups) {
      const cyDist = Math.abs(c.cy - g.cy);
      const yOverlap = Math.min(c.y1, g.y1) - Math.max(c.y0, g.y0);
      if (cyDist < yTol && (yOverlap > 0 || cyDist < yTol * 0.65)) {
        if (cyDist < bestDist) { bestDist = cyDist; best = g; }
      }
    }
    if (best) {
      best.ids.add(c.id);
      best.cy = (best.cy * best.area + c.cy * c.area) / (best.area + c.area);
      best.area += c.area;
      best.x0 = Math.min(best.x0, c.x0);
      best.y0 = Math.min(best.y0, c.y0);
      best.x1 = Math.max(best.x1, c.x1);
      best.y1 = Math.max(best.y1, c.y1);
    } else {
      groups.push({ ids: new Set([c.id]), area: c.area, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, cy: c.cy });
    }
  }

  groups.sort((a, b) => b.area - a.area);
  if (groups.length < 6) {
    throw new Error(`Expected >= 6 platform groups, found ${groups.length}`);
  }
  const six = groups.slice(0, 6);
  // Attach any remaining small satellite components (floating droplets/sparks) to nearest of the 6 groups
  for (const extra of groups.slice(6)) {
    let best = six[0];
    let bestDist = Infinity;
    for (const g of six) {
      const dx = Math.max(0, Math.max(g.x0 - extra.x1, extra.x0 - g.x1));
      const dy = Math.max(0, Math.max(g.y0 - extra.y1, extra.y0 - g.y1));
      const d = Math.hypot(dx, dy);
      if (d < bestDist) { bestDist = d; best = g; }
    }
    if (bestDist < 65) {
      for (const id of extra.ids) best.ids.add(id);
      best.x0 = Math.min(best.x0, extra.x0);
      best.y0 = Math.min(best.y0, extra.y0);
      best.x1 = Math.max(best.x1, extra.x1);
      best.y1 = Math.max(best.y1, extra.y1);
    }
  }

  six.sort((a, b) => a.cy - b.cy);
  return six.map(g => {
    const cw = g.x1 - g.x0 + 1;
    const ch = g.y1 - g.y0 + 1;
    const out = makeImg(cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const sIdx = (g.y0 + y) * w + (g.x0 + x);
        if (!g.ids.has(labels[sIdx])) continue;
        const so = sIdx * 4;
        const doff = (y * cw + x) * 4;
        out.data[doff] = data[so];
        out.data[doff + 1] = data[so + 1];
        out.data[doff + 2] = data[so + 2];
        out.data[doff + 3] = data[so + 3];
      }
    }
    return out;
  });
}

function cropImg(src: Img, b: Box): Img {
  const cw = b.x1 - b.x0 + 1;
  const ch = b.y1 - b.y0 + 1;
  const out = makeImg(cw, ch);
  for (let y = 0; y < ch; y++) {
    const srcOff = ((b.y0 + y) * src.w + b.x0) * 4;
    out.data.set(src.data.subarray(srcOff, srcOff + cw * 4), y * cw * 4);
  }
  return out;
}

/** High-quality box/area downsampler with premultiplied alpha. */
function resizeArea(src: Img, dstW: number, dstH: number): Img {
  const out = makeImg(dstW, dstH);
  const scaleX = src.w / dstW;
  const scaleY = src.h / dstH;
  for (let dy = 0; dy < dstH; dy++) {
    const sy0 = dy * scaleY;
    const sy1 = Math.min(src.h, (dy + 1) * scaleY);
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(src.h - 1, Math.ceil(sy1) - 1);
    for (let dx = 0; dx < dstW; dx++) {
      const sx0 = dx * scaleX;
      const sx1 = Math.min(src.w, (dx + 1) * scaleX);
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(src.w - 1, Math.ceil(sx1) - 1);
      let r = 0, g = 0, b = 0, a = 0, wSum = 0;
      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          const wt = wx * wy;
          const o = (sy * src.w + sx) * 4;
          const sa = src.data[o + 3] / 255;
          r += src.data[o] * sa * wt;
          g += src.data[o + 1] * sa * wt;
          b += src.data[o + 2] * sa * wt;
          a += sa * wt;
          wSum += wt;
        }
      }
      const doff = (dy * dstW + dx) * 4;
      const avgA = wSum > 0 ? a / wSum : 0;
      if (avgA > 0.01) {
        out.data[doff] = Math.min(255, Math.round(r / a));
        out.data[doff + 1] = Math.min(255, Math.round(g / a));
        out.data[doff + 2] = Math.min(255, Math.round(b / a));
        out.data[doff + 3] = Math.min(255, Math.round(avgA * 255));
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

/** Finds median top opaque y across the center [30%..70%] width (the standable deck surface). */
function centerTopY(img: Img): number {
  const tops: number[] = [];
  const x0 = Math.floor(img.w * 0.3);
  const x1 = Math.ceil(img.w * 0.7);
  for (let x = x0; x <= x1; x++) {
    for (let y = 0; y < img.h; y++) {
      if (img.data[(y * img.w + x) * 4 + 3] > 60) { tops.push(y); break; }
    }
  }
  if (!tops.length) return 0;
  tops.sort((a, b) => a - b);
  return tops[Math.floor(tops.length / 2)];
}

/**
 * Fits a platform sprite into 144x48 aligning its standable top edge to targetTopY,
 * filling full width (up to 144) without exceeding maxBottomY.
 */
function fitPlatform(src: Img, targetTopY: number, maxBottomY: number, maxW = FRAME_W, stretchXMax = 1.18): Img {
  const deckTop = centerTopY(src);
  const bodyH = Math.max(1, src.h - deckTop);
  const availH = Math.max(12, maxBottomY - targetTopY);
  const scaleY = availH / bodyH;
  let dstW = Math.round(src.w * scaleY);
  let dstH = Math.round(src.h * scaleY);
  if (dstW > maxW) {
    const s = maxW / src.w;
    dstW = maxW;
    dstH = Math.max(16, Math.round(src.h * s));
  } else if (dstW < Math.round(maxW * 0.88)) {
    // Allow slight horizontal widen so platforms always visually match the 144px hitbox width
    dstW = Math.min(maxW, Math.round(dstW * stretchXMax));
  }
  const scaled = resizeArea(src, Math.max(1, dstW), Math.max(1, dstH));
  const scaledDeckTop = Math.round(deckTop * (dstH / src.h));
  const frame = makeImg(FRAME_W, FRAME_H);
  const dx = Math.round((FRAME_W - scaled.w) / 2);
  let dy = targetTopY - scaledDeckTop;
  // Never clip top details above y=0 unless intentionally minimal; if protruding flags/wings sit above deck,
  // clamp dy >= 0 only for non-goal frames? For move wings (typically <= 3px), dy clamp to 0 keeps deck at y <= 3.
  if (dy < 0) dy = 0;
  blit(frame, scaled, dx, dy);
  return frame;
}

/**
 * Special fitter for plat_goal: keeps the standable center deck flush at y <= 3
 * while tucking the protruding twin checkered corner flags cleanly into y = 0..24 so they never clip or lift the deck!
 */
function fitGoalPlatform(src: Img): Img {
  const deckTop = centerTopY(src);
  if (deckTop <= src.h * 0.1) {
    return fitPlatform(src, 0, 40);
  }
  // Separate upper protruding flag pixels on left (<24% width) and right (>76% width)
  const leftEnd = Math.floor(src.w * 0.24);
  const rightStart = Math.ceil(src.w * 0.76);
  const body = makeImg(src.w, src.h - deckTop);
  for (let y = deckTop; y < src.h; y++) {
    body.data.set(src.data.subarray(y * src.w * 4, (y + 1) * src.w * 4), (y - deckTop) * src.w * 4);
  }
  // Fit the main deck flush at y = 2..40 so player feet sit right on the top surface
  const frame = fitPlatform(body, 2, 42, FRAME_W, 1.15);

  // Extract the left and right flag regions (from y=0 down to deckTop + 18% body height for pole base)
  const flagH = Math.min(src.h, deckTop + Math.round((src.h - deckTop) * 0.35));
  const leftFlag = cropImg(src, { x0: 0, y0: 0, x1: leftEnd, y1: flagH - 1 });
  const rightFlag = cropImg(src, { x0: rightStart, y0: 0, x1: src.w - 1, y1: flagH - 1 });
  const targetFlagH = 26;
  const fScale = targetFlagH / flagH;
  const lf = resizeArea(leftFlag, Math.max(8, Math.round(leftFlag.w * fScale)), targetFlagH);
  const rf = resizeArea(rightFlag, Math.max(8, Math.round(rightFlag.w * fScale)), targetFlagH);
  // Place twin flags cleanly at left & right corners starting at y = 0
  blit(frame, lf, 1, 0);
  blit(frame, rf, FRAME_W - rf.w - 1, 0);
  return frame;
}

/** Builds spring 3 frames (rest y=9..47, compressed y=18..47, rebounded y=1..47) matching anchor.y=9. */
function buildSpringFrames(src: Img): [Img, Img, Img] {
  // Keep spring width consistent across rest/compressed/rebounded so narrower single-coil springs (e.g., W4) never pop wide
  const baseScale = 38 / Math.max(1, src.h);
  const naturalW = Math.round(src.w * baseScale);
  const restW = Math.max(106, Math.min(138, Math.round(naturalW * (naturalW < 100 ? 1.45 : 1.15))));
  const compW = Math.min(FRAME_W, Math.round(restW * 1.06));
  const rebW = Math.max(98, Math.round(restW * 0.96));

  const restScaled = resizeArea(src, restW, 38);
  const rest = makeImg(FRAME_W, FRAME_H);
  blit(rest, restScaled, Math.round((FRAME_W - restW) / 2), 9);

  // Compressed: squish vertically into y=18..47, slightly wider (+6%)
  const compScaled = resizeArea(src, compW, 29);
  const compressed = makeImg(FRAME_W, FRAME_H);
  blit(compressed, compScaled, Math.round((FRAME_W - compW) / 2), 18);

  // Rebounded: stretch vertically into y=1..47 with gentle upward arch (+2 px lift at center)
  const rebScaled = resizeArea(src, rebW, 45);
  const rebounded = makeImg(FRAME_W, FRAME_H);
  const xOff = Math.round((FRAME_W - rebW) / 2);
  for (let x = 0; x < rebW; x++) {
    const nx = (x / (rebW - 1)) * 2 - 1; // -1..1
    const arch = Math.round((1 - nx * nx) * 2.2);
    for (let y = 0; y < rebScaled.h; y++) {
      const ty = 2 + y - arch;
      if (ty < 0 || ty >= FRAME_H) continue;
      const so = (y * rebW + x) * 4;
      const to = (ty * FRAME_W + (xOff + x)) * 4;
      rebounded.data[to] = rebScaled.data[so];
      rebounded.data[to + 1] = rebScaled.data[so + 1];
      rebounded.data[to + 2] = rebScaled.data[so + 2];
      rebounded.data[to + 3] = rebScaled.data[so + 3];
    }
  }
  return [rest, compressed, rebounded];
}

/** Splits plat_vanish into 3 progressive shattering animation frames (vanish_0, vanish_1, vanish_2). */
function buildVanishFrames(vanishBase: Img): [Img, Img, Img] {
  const crack1 = (y: number) => 46 + Math.round(Math.sin(y * 0.25) * 4);
  const crack2 = (y: number) => 97 + Math.round(Math.cos(y * 0.23) * 4);

  function transformPieces(
    shifts: readonly { dx: number; dy: number; rot: number; alpha: number }[],
    gapHalf: number,
    erode: number,
  ): Img {
    const out = makeImg(FRAME_W, FRAME_H);
    const pivots = [23, 72, 120];
    for (let y = 0; y < FRAME_H; y++) {
      const c1 = crack1(y), c2 = crack2(y);
      for (let x = 0; x < FRAME_W; x++) {
        const so = (y * FRAME_W + x) * 4;
        const sa = vanishBase.data[so + 3];
        if (sa < 12) continue;
        if (Math.abs(x - c1) < gapHalf || Math.abs(x - c2) < gapHalf) continue;
        const pIdx = x < c1 ? 0 : x < c2 ? 1 : 2;
        if (erode > 0) {
          // Deterministic speckle erosion near bottom & crack edges
          const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
          const edgeDist = Math.min(Math.abs(x - c1), Math.abs(x - c2), FRAME_H - 1 - y);
          if (edgeDist < erode * 5 && hash < erode * 130) continue;
        }
        const cfg = shifts[pIdx];
        const cx = pivots[pIdx], cy = 16;
        const cos = Math.cos(cfg.rot), sin = Math.sin(cfg.rot);
        const rx = x - cx, ry = y - cy;
        const tx = Math.round(cx + rx * cos - ry * sin + cfg.dx);
        const ty = Math.round(cy + rx * sin + ry * cos + cfg.dy);
        if (tx < 0 || tx >= FRAME_W || ty < 0 || ty >= FRAME_H) continue;
        const to = (ty * FRAME_W + tx) * 4;
        const na = Math.round(sa * cfg.alpha);
        if (na > out.data[to + 3]) {
          out.data[to] = vanishBase.data[so];
          out.data[to + 1] = vanishBase.data[so + 1];
          out.data[to + 2] = vanishBase.data[so + 2];
          out.data[to + 3] = na;
        }
      }
    }
    return out;
  }

  // Frame 0: cracks widen, chunks tilt & drop slightly
  const v0 = transformPieces([
    { dx: -3, dy: 2, rot: -0.07, alpha: 0.94 },
    { dx: 0, dy: 3, rot: 0.02, alpha: 0.94 },
    { dx: 3, dy: 2, rot: 0.07, alpha: 0.94 },
  ], 3, 0);

  // Frame 1: pieces break apart further, fade and crumble
  const v1 = transformPieces([
    { dx: -6, dy: 6, rot: -0.18, alpha: 0.66 },
    { dx: 1, dy: 8, rot: 0.06, alpha: 0.60 },
    { dx: 6, dy: 6, rot: 0.18, alpha: 0.66 },
  ], 6, 1);

  // Frame 2: crisp jagged fading shards/splinters near top edge (matching default plat_vanish_2 silhouette)
  const v2 = makeImg(FRAME_W, FRAME_H);
  const shardCenters = [
    { sx: 20, sy: 10, tx: 16, ty: 8, rx: 11, ry: 5, tilt: -0.25 },
    { sx: 48, sy: 13, tx: 46, ty: 14, rx: 5, ry: 4, tilt: 0.35 },
    { sx: 72, sy: 9, tx: 72, ty: 10, rx: 12, ry: 5, tilt: 0.12 },
    { sx: 101, sy: 12, tx: 103, ty: 13, rx: 5, ry: 4, tilt: -0.3 },
    { sx: 124, sy: 10, tx: 128, ty: 9, rx: 10, ry: 5, tilt: 0.28 },
  ];
  for (const s of shardCenters) {
    const cos = Math.cos(s.tilt), sin = Math.sin(s.tilt);
    for (let dy = -s.ry - 2; dy <= s.ry + 2; dy++) {
      for (let dx = -s.rx - 2; dx <= s.rx + 2; dx++) {
        const u = (dx * cos - dy * sin) / s.rx;
        const v = (dx * sin + dy * cos) / s.ry;
        // Diamond/splinter norm (L1 + L2 blend) for crisp angular shards instead of circles
        const d = Math.abs(u) * 0.65 + Math.abs(v) * 0.65 + Math.hypot(u, v) * 0.35;
        if (d > 1.0) continue;
        const sx = s.sx + dx, sy = s.sy + dy;
        const tx = s.tx + dx, ty = s.ty + dy;
        if (sx < 0 || sx >= FRAME_W || sy < 0 || sy >= FRAME_H) continue;
        if (tx < 0 || tx >= FRAME_W || ty < 0 || ty >= FRAME_H) continue;
        const so = (sy * FRAME_W + sx) * 4;
        const sa = vanishBase.data[so + 3];
        if (sa < 20) continue;
        const fade = 1 - d * 0.55;
        const to = (ty * FRAME_W + tx) * 4;
        v2.data[to] = vanishBase.data[so];
        v2.data[to + 1] = vanishBase.data[so + 1];
        v2.data[to + 2] = vanishBase.data[so + 2];
        v2.data[to + 3] = Math.max(v2.data[to + 3], Math.round(sa * 0.65 * fade));
      }
    }
  }
  return [v0, v1, v2];
}

function processWorld(worldId: number): { frames: Img[]; pngBytes: number; jsonBytes: number } {
  const srcPath = join(SOURCE_DIR, `world_plat_w${worldId}.jpg`);
  const sheet = decodeRgba(srcPath);
  keyMagenta(sheet);
  const [rawNormal, rawMove, rawVanish, rawSpike, rawSpring, rawGoal] = extractSixPlatforms(sheet);

  const platNormal = fitPlatform(rawNormal, 0, 39);
  const platMove = fitPlatform(rawMove, 0, 41);
  const platVanishRaw = fitPlatform(rawVanish, 0, 37);
  // Subtle translucency hint on intact fragile platform so it's extra readable
  const platVanish = makeImg(FRAME_W, FRAME_H);
  blit(platVanish, platVanishRaw, 0, 0, 0.90);
  const [platVanish0, platVanish1, platVanish2] = buildVanishFrames(platVanishRaw);
  const platSpike = fitPlatform(rawSpike, 0, 47);
  const [platSpring0, platSpring1, platSpring2] = buildSpringFrames(rawSpring);
  const platGoal = fitGoalPlatform(rawGoal);

  const frames = [
    platNormal, platMove, platVanish, platVanish0, platVanish1, platVanish2,
    platSpike, platSpring0, platSpring1, platSpring2, platGoal,
  ];

  // Pack 11 frames into 440x202 atlas
  const atlas = makeImg(ATLAS_W, ATLAS_H);
  const frameTable: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};
  for (let i = 0; i < FRAME_SPECS.length; i++) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const x = PAD + col * (FRAME_W + PAD);
    const y = PAD + row * (FRAME_H + PAD);
    blit(atlas, frames[i], x, y);
    frameTable[FRAME_SPECS[i].name] = {
      rect: { x, y, w: FRAME_W, h: FRAME_H },
      anchor: { x: FRAME_W / 2, y: FRAME_SPECS[i].anchorY },
    };
  }

  const pngName = `atlas_world_${worldId}.png`;
  const pngPath = join(OUT_DIR, pngName);
  const jsonPath = join(OUT_DIR, `atlas_world_${worldId}.json`);
  writeQuantizedPng(atlas, pngPath, "68-90");
  writeFileSync(jsonPath, JSON.stringify({ image: pngName, frames: frameTable }) + "\n", "utf8");
  return {
    frames,
    pngBytes: statSync(pngPath).size,
    jsonBytes: statSync(jsonPath).size,
  };
}

function buildPreview(allWorlds: Img[][]): void {
  const cellW = FRAME_W + 12;
  const cellH = FRAME_H + 14;
  const margin = 16;
  const w = margin * 2 + FRAME_SPECS.length * cellW;
  const h = margin * 2 + allWorlds.length * cellH;
  const preview = makeImg(w, h);

  // Soft sky-slate backdrop so white highlights & dark outlines both pop clearly
  for (let y = 0; y < h; y++) {
    const rowBand = Math.floor((y - margin) / cellH);
    const even = rowBand % 2 === 0;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      preview.data[o] = even ? 214 : 196;
      preview.data[o + 1] = even ? 232 : 218;
      preview.data[o + 2] = even ? 246 : 238;
      preview.data[o + 3] = 255;
    }
  }

  for (let wi = 0; wi < allWorlds.length; wi++) {
    for (let fi = 0; fi < FRAME_SPECS.length; fi++) {
      const dx = margin + fi * cellW + 6;
      const dy = margin + wi * cellH + 7;
      blit(preview, allWorlds[wi][fi], dx, dy);
    }
  }
  writeFileSync(PREVIEW_PATH, encodePng(preview));
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const allWorlds: Img[][] = [];
  let totalBytes = 0;
  for (let worldId = 1; worldId <= 8; worldId++) {
    const res = processWorld(worldId);
    allWorlds.push(res.frames);
    totalBytes += res.pngBytes + res.jsonBytes;
    console.log(`World ${worldId}: PNG=${res.pngBytes.toLocaleString("en-US")} B, JSON=${res.jsonBytes.toLocaleString("en-US")} B`);
  }
  buildPreview(allWorlds);
  console.log(`Total 8 atlases (PNG + JSON): ${totalBytes.toLocaleString("en-US")} B (${(totalBytes / 1024).toFixed(1)} KiB)`);
  console.log(`Composite preview written: ${PREVIEW_PATH}`);
  if (totalBytes > 390_000) {
    throw new Error(`subpkg_worlds atlas payload ${totalBytes} B approaches 400 KB cap!`);
  }
}

main();
