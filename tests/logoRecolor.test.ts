import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pngAlpha } from "../tools/png-alpha.ts";

const path = (name: string) => new URL(`../${name}`, import.meta.url);
const facts = JSON.parse(readFileSync(path("tests/fixtures/ui_logo_m28d_baseline.json"), "utf8"));
const atlas = pngAlpha(path("minigame/assets/atlas_ui.png")), rgba = atlas.rgbaBytes();
const original = pngAlpha(path("tests/fixtures/ui_logo_m28d_before.png")).rgbaBytes();
const face = pngAlpha(path("tests/fixtures/ui_logo_m28d_face.png"));
const r = facts.logo as { x: number; y: number; w: number; h: number };
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const currentPixel = (x: number, y: number) => {
  const i = ((r.y + y) * atlas.width + r.x + x) * 4;
  return rgba.subarray(i, i + 4);
};
const isCloud = (x: number, y: number) => facts.cloud_boxes.some(([cx, cy, cw, ch]: number[]) =>
  x >= cx && x < cx + cw && y >= cy && y < cy + ch);

test("M2.8d: every RGBA pixel outside ui_logo and the complete frame table remain unchanged", () => {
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
  assert.deepEqual(JSON.parse(metadata.toString()), JSON.parse(readFileSync(path("tests/fixtures/atlas_ui_m28.json"), "utf8")));
});

test("M2.8d: UI PNG retains RGBA mode, dimensions and every alpha value, within the 30 KB growth budget", () => {
  assert.equal(facts.mode, "RGBA"); assert.equal(atlas.colorType, 6);
  assert.deepEqual([atlas.width, atlas.height], facts.size);
  assert.ok(readFileSync(path("minigame/assets/atlas_ui.png")).length - facts.bytes <= 30_000);
  const alpha = Buffer.alloc(atlas.width * atlas.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
  assert.equal(hash(alpha), facts.alpha_sha256);
  assert.deepEqual([r.w, r.h], [560, 160]);
});

test("M2.8d: only light glyph faces change; indigo, white outer keyline and both clouds keep their pixels", () => {
  assert.equal(hash(original), facts.original_logo_rgba_sha256);
  assert.equal(hash(face.rgbaBytes()), facts.face_mask_rgba_sha256);
  let changed = 0;
  const letters = [0, 0, 0, 0];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const at = (y * r.w + x) * 4, before = original.subarray(at, at + 4), after = currentPixel(x, y);
    const colors = [...before.subarray(0, 3)];
    if (face.at(x, y) === 0 || !before[3] || Math.min(...colors) < 180
      || Math.max(...colors) - Math.min(...colors) > 45 || isCloud(x, y)) {
      assert.ok(before.equals(after), `protected logo pixel ${x},${y}`);
    }
    if (!before.equals(after)) {
      changed++;
      letters[x < 145 ? 0 : x < 280 ? 1 : x < 415 ? 2 : 3]++;
      assert.equal(before[3], after[3]);
    }
  }
  assert.ok(changed > 20_000);
  assert.ok(letters.every(count => count > 1000));
});

test("M2.8d: all four glyphs have a vertical warm gold-to-orange face with a pale upper highlight", () => {
  const bands: number[][][] = [[], [], []], [top, bottom] = [facts.face_bounds[1], facts.face_bounds[3] - 1];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const at = (y * r.w + x) * 4;
    if (face.at(x, y) < 250 || original[at + 3] !== 255 || isCloud(x, y)
      || Math.min(original[at], original[at + 1], original[at + 2]) < 230) continue;
    const t = (y - top) / (bottom - top);
    const band = t >= 0.04 && t <= 0.10 ? 0 : t >= 0.17 && t <= 0.19 ? 1 : t >= 0.90 && t <= 0.98 ? 2 : -1;
    if (band >= 0) bands[band].push([...currentPixel(x, y).subarray(0, 3)]);
  }
  assert.ok(bands.every(band => band.length > 20));
  const average = bands.map(band => [0, 1, 2].map(c => band.reduce((sum, rgb) => sum + rgb[c], 0) / band.length));
  assert.ok(average.every(rgb => rgb[0] > 250));
  assert.ok(average[0][1] > average[2][1] + 40);
  assert.ok(average[0][2] > average[2][2] + 35);
  assert.ok(average[1][2] > average[0][2] + 15);
});
