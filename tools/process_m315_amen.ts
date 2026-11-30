import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface Img {
  w: number;
  h: number;
  data: Uint8Array;
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface AmenSpec {
  readonly slug: string;
  readonly portraitKey: string;
  readonly source: string;
  readonly tallHat?: boolean;
}

const POSES = [
  "rise_0", "rise_1", "rise_2", "fall_0",
  "fall_1", "land", "dbl_0", "dbl_1",
  "dbl_2", "hurt", "dead",
] as const;

const SHEETS: readonly AmenSpec[] = [
  { slug: "base", portraitKey: "base", source: "art/source/amen_base.jpg" },
  { slug: "rainbow", portraitKey: "skin-amen-rainbow", source: "art/source/amen_rainbow.jpg", tallHat: true },
  { slug: "storm", portraitKey: "skin-amen-storm", source: "art/source/amen_storm.jpg", tallHat: true },
  { slug: "crown", portraitKey: "crown_4", source: "art/source/amen_crown.jpg", tallHat: true },
];

function probeSize(path: string): [number, number] {
  const out = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=s=x:p=0", path,
  ], { encoding: "utf8" }).trim();
  const [w, h] = out.split("x").map(Number);
  return [w, h];
}

function loadRgba(path: string): Img {
  const [w, h] = probeSize(path);
  const raw = execFileSync("ffmpeg", [
    "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "-",
  ], { maxBuffer: 64 * 1024 * 1024 });
  return { w, h, data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength) };
}

function savePng(img: Img, outPath: string, quantize = true) {
  const tmpRaw = join(tmpdir(), `m315_${process.pid}_${Math.random().toString(36).slice(2)}.png`);
  execFileSync("ffmpeg", [
    "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba",
    "-s", `${img.w}x${img.h}`, "-i", "-", tmpRaw,
  ], { input: Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength), maxBuffer: 32 * 1024 * 1024 });
  if (quantize) {
    try {
      execFileSync("pngquant", ["--force", "--strip", "--speed", "1", "--quality=72-94", "--output", outPath, tmpRaw]);
      unlinkSync(tmpRaw);
      return;
    } catch {
      // Fallback to raw PNG if pngquant fails.
    }
  }
  writeFileSync(outPath, readFileSync(tmpRaw));
  unlinkSync(tmpRaw);
}

function isBgGreen(r: number, g: number, b: number, strict: boolean): boolean {
  const excess = g - Math.max(r, b);
  return strict ? (g > 135 && excess > 55) : (g > 95 && excess > 22);
}

function chromaKeyFloodFill(img: Img) {
  const { w, h, data } = img;
  const total = w * h;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (bg[idx]) return;
    const p = idx * 4;
    if (isBgGreen(data[p], data[p + 1], data[p + 2], true)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < w; x++) { trySeed(x, 0); trySeed(x, h - 1); }
  for (let y = 0; y < h; y++) { trySeed(0, y); trySeed(w - 1, y); }

  const dirs = [-1, 1, -w, w];
  const drain = () => {
    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      for (const d of dirs) {
        if ((d === -1 && cx === 0) || (d === 1 && cx === w - 1)) continue;
        const nxt = cur + d;
        if (nxt < 0 || nxt >= total || bg[nxt]) continue;
        const p = nxt * 4;
        if (isBgGreen(data[p], data[p + 1], data[p + 2], false)) {
          bg[nxt] = 1;
          queue[tail++] = nxt;
        }
      }
    }
  };
  drain();

  // Clear unmistakable pure #00FF00 interior pockets (e.g. inside rainbow arch) without touching pastel mint stripes.
  for (let i = 0; i < total; i++) {
    if (bg[i]) continue;
    const p = i * 4;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    if (g > 185 && g - Math.max(r, b) > 105) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  }
  drain();

  for (let i = 0; i < total; i++) {
    if (bg[i]) data[i * 4 + 3] = 0;
  }

  // Soft despill & edge feather ONLY within 2px of transparent background.
  const dist = new Uint8Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (bg[idx]) continue;
      if (bg[idx - 1] || bg[idx + 1] || bg[idx - w] || bg[idx + w]) dist[idx] = 1;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (bg[idx] || dist[idx]) continue;
      if (dist[idx - 1] === 1 || dist[idx + 1] === 1 || dist[idx - w] === 1 || dist[idx + w] === 1) dist[idx] = 2;
    }
  }

  for (let i = 0; i < total; i++) {
    const d = dist[i];
    if (!d) continue;
    const p = i * 4;
    const r = data[p], b = data[p + 2];
    let g = data[p + 1];
    const spill = g - Math.max(r, b);
    if (spill > 6) {
      g = Math.max(r, b);
      data[p + 1] = g;
      if (d === 1 && spill > 14) {
        data[p + 3] = Math.max(0, Math.round(255 * Math.max(0, 1 - (spill - 10) / 55)));
      }
    }
  }
}

function findSplit(counts: Int32Array, approx: number, searchRadius: number): number {
  const lo = Math.max(1, Math.floor(approx - searchRadius));
  const hi = Math.min(counts.length - 2, Math.ceil(approx + searchRadius));
  let best = Math.round(approx);
  let bestVal = Infinity;
  let runStart = -1, bestRunLen = 0, bestRunMid = -1;
  for (let i = lo; i <= hi; i++) {
    if (counts[i] === 0) {
      if (runStart < 0) runStart = i;
      const len = i - runStart + 1;
      if (len > bestRunLen) {
        bestRunLen = len;
        bestRunMid = Math.round((runStart + i) / 2);
      }
    } else {
      runStart = -1;
    }
    if (counts[i] < bestVal || (counts[i] === bestVal && Math.abs(i - approx) < Math.abs(best - approx))) {
      bestVal = counts[i];
      best = i;
    }
  }
  return bestRunLen > 0 ? bestRunMid : best;
}

function splitGrid4x3(img: Img) {
  const { w, h, data } = img;
  const colCounts = new Int32Array(w);
  const rowCounts = new Int32Array(h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        colCounts[x]++;
        rowCounts[y]++;
      }
    }
  }
  return {
    xSplits: [0, findSplit(colCounts, w * 0.25, w * 0.08), findSplit(colCounts, w * 0.5, w * 0.08), findSplit(colCounts, w * 0.75, w * 0.08), w],
    ySplits: [0, findSplit(rowCounts, h / 3, h * 0.09), findSplit(rowCounts, (h * 2) / 3, h * 0.09), h],
  };
}

function contentBounds(img: Img, box: Box): Box | null {
  const { w, data } = img;
  let x0 = box.x1, y0 = box.y1, x1 = box.x0, y1 = box.y0;
  let found = false;
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        found = true;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (!found) return null;
  return { x0: Math.max(box.x0, x0 - 1), y0: Math.max(box.y0, y0 - 1), x1: Math.min(box.x1, x1 + 2), y1: Math.min(box.y1, y1 + 2) };
}

function resampleFit(src: Img, crop: Box, dstW: number, dstH: number, maxW: number, maxH: number, align: "bottom" | "center"): Img {
  const cw = crop.x1 - crop.x0;
  const ch = crop.y1 - crop.y0;
  const scale = Math.min(maxW / cw, maxH / ch);
  const tw = Math.max(1, Math.round(cw * scale));
  const th = Math.max(1, Math.round(ch * scale));
  const ox = Math.floor((dstW - tw) / 2);
  const oy = align === "bottom" ? (dstH - th) : Math.floor((dstH - th) / 2);

  const out: Img = { w: dstW, h: dstH, data: new Uint8Array(dstW * dstH * 4) };
  for (let dy = 0; dy < th; dy++) {
    const sy0 = crop.y0 + (dy / th) * ch;
    const sy1 = crop.y0 + ((dy + 1) / th) * ch;
    const iy0 = Math.max(crop.y0, Math.floor(sy0));
    const iy1 = Math.min(crop.y1 - 1, Math.floor(sy1));
    for (let dx = 0; dx < tw; dx++) {
      const sx0 = crop.x0 + (dx / tw) * cw;
      const sx1 = crop.x0 + ((dx + 1) / tw) * cw;
      const ix0 = Math.max(crop.x0, Math.floor(sx0));
      const ix1 = Math.min(crop.x1 - 1, Math.floor(sx1));
      let rSum = 0, gSum = 0, bSum = 0, aSum = 0, wSum = 0;
      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const weight = wx * wy;
          const p = (sy * src.w + sx) * 4;
          const a = src.data[p + 3] / 255;
          rSum += src.data[p] * a * weight;
          gSum += src.data[p + 1] * a * weight;
          bSum += src.data[p + 2] * a * weight;
          aSum += a * weight;
          wSum += weight;
        }
      }
      const dp = ((oy + dy) * dstW + (ox + dx)) * 4;
      if (aSum > 1e-4 && wSum > 0) {
        out.data[dp] = Math.min(255, Math.round(rSum / aSum));
        out.data[dp + 1] = Math.min(255, Math.round(gSum / aSum));
        out.data[dp + 2] = Math.min(255, Math.round(bSum / aSum));
        out.data[dp + 3] = Math.min(255, Math.round((aSum / wSum) * 255));
      }
    }
  }
  return out;
}

function blit(dst: Img, src: Img, dx: number, dy: number) {
  for (let y = 0; y < src.h; y++) {
    const ty = dy + y;
    if (ty < 0 || ty >= dst.h) continue;
    for (let x = 0; x < src.w; x++) {
      const tx = dx + x;
      if (tx < 0 || tx >= dst.w) continue;
      const sp = (y * src.w + x) * 4;
      const sa = src.data[sp + 3] / 255;
      if (sa <= 0) continue;
      const dp = (ty * dst.w + tx) * 4;
      const da = dst.data[dp + 3] / 255;
      const oa = sa + da * (1 - sa);
      if (oa <= 0) continue;
      dst.data[dp] = Math.round((src.data[sp] * sa + dst.data[dp] * da * (1 - sa)) / oa);
      dst.data[dp + 1] = Math.round((src.data[sp + 1] * sa + dst.data[dp + 1] * da * (1 - sa)) / oa);
      dst.data[dp + 2] = Math.round((src.data[sp + 2] * sa + dst.data[dp + 2] * da * (1 - sa)) / oa);
      dst.data[dp + 3] = Math.round(oa * 255);
    }
  }
}

function fillBg(img: Img, r: number, g: number, b: number) {
  for (let i = 0; i < img.w * img.h; i++) {
    const p = i * 4;
    img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255;
  }
}

const outDir = "minigame/subpkg_amen";
mkdirSync(outDir, { recursive: true });

// Portrait sheet: 4 cols x 1 row of 96x96 with 2px pad -> 394 x 100
const PORT_W = 4 * 96 + 5 * 2;
const PORT_H = 1 * 96 + 2 * 2;
const portraitAtlasImg: Img = { w: PORT_W, h: PORT_H, data: new Uint8Array(PORT_W * PORT_H * 4) };
const portraitFrames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};

// Preview sheet: 4 rows x 7 cols (portrait, rise_0, fall_0, land, dbl_0, dbl_2, hurt)
const PREV_COLS = 7;
const PREV_CELL_W = 104;
const PREV_CELL_H = 120;
const previewImg: Img = { w: PREV_COLS * PREV_CELL_W, h: SHEETS.length * PREV_CELL_H, data: new Uint8Array(PREV_COLS * PREV_CELL_W * SHEETS.length * PREV_CELL_H * 4) };
fillBg(previewImg, 186, 228, 252);

let totalPngBytes = 0;

for (let sIdx = 0; sIdx < SHEETS.length; sIdx++) {
  const spec = SHEETS[sIdx];
  const src = loadRgba(spec.source);
  chromaKeyFloodFill(src);
  const { xSplits, ySplits } = splitGrid4x3(src);

  const AW = 4 * 96 + 5 * 2;
  const AH = 3 * 112 + 4 * 2;
  const actionAtlasImg: Img = { w: AW, h: AH, data: new Uint8Array(AW * AH * 4) };
  const actionFrames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }> = {};
  const previewFrames: Record<string, Img> = {};

  for (let i = 0; i < 12; i++) {
    const r = Math.floor(i / 4);
    const c = i % 4;
    const cell: Box = { x0: xSplits[c], y0: ySplits[r], x1: xSplits[c + 1], y1: ySplits[r + 1] };
    const tight = contentBounds(src, cell);
    if (!tight) throw new Error(`Empty cell ${i} in ${spec.source}`);

    if (i < 11) {
      const pose = POSES[i];
      let maxW = 90;
      let maxH = spec.tallHat ? 104 : 94;
      if (pose.startsWith("rise_")) { maxW = 84; maxH = spec.tallHat ? 94 : 84; }
      else if (pose === "land") { maxW = 92; maxH = spec.tallHat ? 72 : 62; }
      const fitted = resampleFit(src, tight, 96, 112, maxW, maxH, "bottom");
      const ax = 2 + c * 98;
      const ay = 2 + r * 114;
      blit(actionAtlasImg, fitted, ax, ay);
      actionFrames[pose] = { rect: { x: ax, y: ay, w: 96, h: 112 }, anchor: { x: 48, y: 112 } };
      previewFrames[pose] = fitted;
    } else {
      const fitted = resampleFit(src, tight, 96, 96, 90, 90, "center");
      const px = 2 + sIdx * 98;
      const py = 2;
      blit(portraitAtlasImg, fitted, px, py);
      portraitFrames[spec.portraitKey] = { rect: { x: px, y: py, w: 96, h: 96 }, anchor: { x: 48, y: 48 } };
      previewFrames.portrait = fitted;
    }
  }

  const pngName = `atlas_amen_${spec.slug}.png`;
  const jsonName = `atlas_amen_${spec.slug}.json`;
  const pngPath = join(outDir, pngName);
  savePng(actionAtlasImg, pngPath, true);
  writeFileSync(join(outDir, jsonName), JSON.stringify({ image: pngName, size: [AW, AH], frames: actionFrames }));
  const sz = statSync(pngPath).size;
  totalPngBytes += sz;
  console.log(`${pngName}: ${(sz / 1024).toFixed(1)} KB`);

  const rowY = sIdx * PREV_CELL_H;
  const pick: readonly string[] = ["portrait", "rise_0", "fall_0", "land", "dbl_0", "dbl_2", "hurt"];
  for (let col = 0; col < pick.length; col++) {
    const f = previewFrames[pick[col]];
    const ox = col * PREV_CELL_W + Math.floor((PREV_CELL_W - f.w) / 2);
    const oy = rowY + Math.floor((PREV_CELL_H - f.h) / 2);
    blit(previewImg, f, ox, oy);
  }
}

const portPngPath = join(outDir, "atlas_amen_portraits.png");
savePng(portraitAtlasImg, portPngPath, true);
writeFileSync(join(outDir, "atlas_amen_portraits.json"), JSON.stringify({
  image: "atlas_amen_portraits.png",
  size: [PORT_W, PORT_H],
  frames: portraitFrames,
}));
const portSz = statSync(portPngPath).size;
totalPngBytes += portSz;
console.log(`atlas_amen_portraits.png: ${(portSz / 1024).toFixed(1)} KB`);
console.log(`Total Amen PNGs: ${(totalPngBytes / 1024).toFixed(1)} KB`);

savePng(previewImg, "art/m315_amen_preview.png", false);
console.log("Saved art/m315_amen_preview.png");
