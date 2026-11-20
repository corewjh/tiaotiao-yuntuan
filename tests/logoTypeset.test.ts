import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pngAlpha } from "../tools/png-alpha.ts";

// M2.8f L1 (authorized rewrite of the M2.8d logoRecolor tests): the logo is re-typeset by
// tools/fonts/render_logo.py. Everything outside ui_logo and the frame table must stay byte-identical.
const path = (name: string) => new URL(`../${name}`, import.meta.url);
const facts = JSON.parse(readFileSync(path("tests/fixtures/ui_logo_m28d_baseline.json"), "utf8"));
const atlas = pngAlpha(path("minigame/assets/atlas_ui.png")), rgba = atlas.rgbaBytes();
const previous = pngAlpha(path("tests/fixtures/ui_logo_m28d_before.png")).rgbaBytes();
const r = facts.logo as { x: number; y: number; w: number; h: number };
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const pixel = (x: number, y: number) => { const i = ((r.y + y) * atlas.width + r.x + x) * 4; return rgba.subarray(i, i + 4); };
const ATLAS_UI_BEFORE_M28F = 514_705;

test("M2.8f: only the ui_logo rectangle changes; frame table, size and mode are untouched", () => {
  const outside = createHash("sha256"), stride = atlas.width * 4;
  for (let y = 0; y < atlas.height; y++) {
    const row = y * stride;
    if (y < r.y || y >= r.y + r.h) outside.update(rgba.subarray(row, row + stride));
    else {
      outside.update(rgba.subarray(row, row + r.x * 4));
      outside.update(rgba.subarray(row + (r.x + r.w) * 4, row + stride));
    }
  }
  assert.equal(outside.digest("hex"), facts.outside_logo_rgba_sha256);
  const metadata = readFileSync(path("minigame/assets/atlas_ui.json"));
  assert.equal(hash(metadata), facts.frame_table_sha256);
  assert.equal(atlas.colorType, 6);
  assert.deepEqual([atlas.width, atlas.height], facts.size);
  assert.deepEqual([r.w, r.h], [560, 160]);
  const bytes = readFileSync(path("minigame/assets/atlas_ui.png")).length;
  assert.ok(bytes - ATLAS_UI_BEFORE_M28F <= 16_384, `atlas_ui grew by ${bytes - ATLAS_UI_BEFORE_M28F} B`);
});

test("M2.8f: the new wordmark replaces the old one with an indigo outline and a gold-to-orange face", () => {
  let changed = 0;
  const faceRows: number[][] = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const now = pixel(x, y), at = (y * r.w + x) * 4;
    if (!now.equals(previous.subarray(at, at + 4))) changed++;
    // Saturated warm face pixels: red ~255 with a clearly lower blue channel.
    if (now[3] === 255 && now[0] > 245 && now[2] < 150) (faceRows[y] ??= []).push(now[1]);
  }
  assert.ok(changed > 10_000);
  const rows = faceRows.flatMap((greens, y) => greens ? [{ y, green: greens.reduce((a, b) => a + b, 0) / greens.length }] : []);
  const top = rows.slice(0, 8), bottom = rows.slice(-8);
  const mean = (list: { green: number }[]) => list.reduce((sum, row) => sum + row.green, 0) / list.length;
  assert.ok(mean(top) > mean(bottom) + 40, "gold (#FFE27A) at the top fading to orange (#FF9F43) at the bottom");
  let indigo = 0;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const p = pixel(x, y);
    if (p[3] === 255 && Math.abs(p[0] - 23) < 6 && Math.abs(p[1] - 28) < 6 && Math.abs(p[2] - 68) < 6) indigo++;
  }
  assert.ok(indigo > 6_000, "deep indigo #171c44 outline");
});

test("logo bounce: the four glyphs are staggered up and down, not on one baseline", () => {
  // Lowest saturated face pixel per quarter of the frame; neighbours alternate high and low.
  const lowest = [0, 0, 0, 0];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const p = pixel(x, y);
    if (p[3] === 255 && p[0] > 245 && p[2] < 150) lowest[Math.min(3, Math.floor(x / 140))] = Math.max(lowest[Math.min(3, Math.floor(x / 140))], y);
  }
  assert.ok(lowest[1] > lowest[0] && lowest[1] > lowest[2] && lowest[3] > lowest[2] && Math.max(...lowest) - Math.min(...lowest) >= 10, `baselines ${lowest}`);
});
