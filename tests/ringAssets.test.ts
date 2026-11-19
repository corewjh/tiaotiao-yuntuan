import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createObject, objectBox } from "../minigame/src/core/objects.ts";
import { createWorld, createEndlessWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { alphaBounds, pngAlpha } from "../tools/png-alpha.ts";

const path = (file: string) => new URL(`../${file}`, import.meta.url);
const atlas = JSON.parse(readFileSync(path("minigame/assets/atlas_main.json"), "utf8"));
const image = pngAlpha(path("minigame/assets/atlas_main.png"));
const rings = ["ring_boost", "ring_score", "ring_score_break_0", "ring_score_break_1", "ring_score_break_2"];

test("main atlas is a transparent palette PNG no larger than 128 KiB", () => {
  assert.equal(image.colorType, 3);
  assert.ok(image.transparency.includes(0));
  assert.ok(readFileSync(path("minigame/assets/atlas_main.png")).length <= 128 * 1024);
});

test("ring alpha>20 visible widths match objectBox times SX and anchors use visible center", () => {
  for (const name of rings) {
    const frame = atlas.frames[name], visible = alphaBounds(image, frame.rect);
    const collision = objectBox(name === "ring_boost" ? 4 : 5);
    assert.equal(visible.width, name === "ring_boost" ? 210 : 222, name);
    assert.equal(visible.height, 64, name);
    assert.ok(Math.abs(visible.width - collision.width * 6) <= 6, name);
    assert.ok(visible.height >= 60 && visible.height <= 70, name);
    assert.equal(frame.anchor.x, (visible.left + visible.right) / 2);
    assert.equal(frame.anchor.y, (visible.top + visible.bottom) / 2);
    const left = frame.anchor.x - collision.width * 6 / 2;
    assert.ok(Math.abs(visible.left - left) <= 6, name);
    assert.ok(Math.abs(visible.right - left - collision.width * 6) <= 6, name);
  }
});

test("fixed-palette ring packing preserves all frame names, rectangles and anchors", () => {
  const previous = JSON.parse(readFileSync(path("tests/fixtures/atlas_main_m28.json"), "utf8"));
  assert.deepEqual(Object.keys(atlas.frames), Object.keys(previous.frames));
  assert.deepEqual(atlas, previous);
});

test("all 45 old frames retain main's exact index pixels, palette and transparency table", () => {
  const original = pngAlpha(path("tests/fixtures/atlas_main_m28_palette.png"));
  assert.equal(original.colorType, 3);
  assert.deepEqual(image.palette, original.palette);
  assert.deepEqual(image.transparency, original.transparency);
  const oldFrames = Object.entries(atlas.frames).filter(([name]) => !rings.includes(name));
  assert.equal(oldFrames.length, 45);
  for (const [name, frame] of oldFrames) {
    const r = (frame as { rect: { x: number; y: number; w: number; h: number } }).rect;
    const expected = Buffer.alloc(r.w * r.h), actual = Buffer.alloc(r.w * r.h);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      expected[y * r.w + x] = original.indexAt(r.x + x, r.y + y);
      actual[y * r.w + x] = image.indexAt(r.x + x, r.y + y);
    }
    assert.deepEqual(actual, expected, name);
  }
});

test("campaign, Boss climbs and endless objects use the same updated centered ring frames", async () => {
  Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
  const { drawWorld } = await import("../minigame/src/render/renderer.ts");
  Reflect.deleteProperty(globalThis, "wx");
  const ctx = { save() {}, restore() {}, fillRect() {}, translate() {}, rotate() {}, scale() {},
    fillText() {}, beginPath() {}, rect() {}, clip() {} } as unknown as CanvasRenderingContext2D;
  for (const mode of ["campaign", "boss", "endless"]) {
    const world = mode === "endless" ? createEndlessWorld(20)
      : createWorld([[52, 115, 0, -1]], undefined, mode === "boss" ? "dandelion" : null);
    world.objects = [createObject(10, world.camera + 40, 4, 0), createObject(60, world.camera + 40, 5, 0)];
    const seen: string[] = [];
    const art = { sprite(_: unknown, name: string, x: number, y: number, width?: number) {
      if (name !== "ring_boost" && name !== "ring_score") return;
      seen.push(name);
      const obj = world.objects[name === "ring_boost" ? 0 : 1], box = objectBox(obj.type);
      assert.equal(x, (obj.x + box.width / 2) * 6);
      assert.equal(y, (obj.y - world.camera + box.height / 2) * 8);
      assert.equal(width, undefined); // draw at the updated atlas frame's native size
    } } as unknown as Artwork;
    drawWorld(ctx, art, world, 1);
    assert.deepEqual(seen, ["ring_boost", "ring_score"], mode);
  }
});

test("the final score-ring animation frame remains six disconnected visible fragments at game size", () => {
  const r = atlas.frames.ring_score_break_2.rect;
  const seen = new Set<number>();
  let fragments = 0;
  const opaque = (x: number, y: number) => image.at(r.x + x, r.y + y) > 20;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const id = y * r.w + x;
    if (seen.has(id) || !opaque(x, y)) continue;
    const pending = [id]; seen.add(id);
    let area = 0;
    while (pending.length) {
      const pixel = pending.pop()!, px = pixel % r.w, py = Math.floor(pixel / r.w);
      area++;
      for (const [nx, ny] of [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]]) {
        const next = ny * r.w + nx;
        if (nx >= 0 && nx < r.w && ny >= 0 && ny < r.h && !seen.has(next) && opaque(nx, ny)) {
          seen.add(next); pending.push(next);
        }
      }
    }
    if (area > 10) fragments++;
  }
  assert.equal(fragments, 6);
});
