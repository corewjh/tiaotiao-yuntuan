import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { alphaBounds, pngAlpha } from "../tools/png-alpha.ts";

const asset = (name: string) => new URL(`../minigame/assets/${name}`, import.meta.url);
const atlas = JSON.parse(readFileSync(asset("atlas_fx.json"), "utf8")) as {
  image: string; size: number[];
  frames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }>;
};
const png = pngAlpha(asset(atlas.image));

test("M2.8c: atlas_fx contains the 16 aligned transparent cheer frames, ribbon and exact title assets", () => {
  const expected = Array.from({ length: 4 }, (_, c) => Array.from({ length: 4 }, (_, f) => `cheer_${c}_${f}`)).flat();
  assert.deepEqual(Object.keys(atlas.frames).sort(), [...expected, "fx_ribbon", "txt_summit", "txt_defeat"].sort());
  assert.deepEqual(atlas.size, [png.width, png.height]);
  for (const name of expected) {
    const { rect, anchor } = atlas.frames[name], bounds = alphaBounds(png, rect);
    assert.deepEqual([rect.w, rect.h], [200, 200]);
    assert.deepEqual(anchor, { x: 100, y: 188 });
    assert.ok(bounds.width <= 184 && bounds.height <= 170, name);
    assert.ok(Math.abs(bounds.bottom - 188) <= 1, name);
    assert.equal(png.at(rect.x, rect.y), 0, `${name}: transparent canvas`);
  }
  assert.deepEqual([atlas.frames.fx_ribbon.rect.w, atlas.frames.fx_ribbon.rect.h], [560, 140]);
  for (const name of ["txt_summit", "txt_defeat"]) {
    assert.deepEqual([atlas.frames[name].rect.w, atlas.frames[name].rect.h], [360, 110]);
    assert.ok(alphaBounds(png, atlas.frames[name].rect).width > 180);
  }
});

test("M2.8c: atlas_fx is a palette PNG below 160 KB and all frame rectangles stay disjoint", () => {
  assert.equal(png.colorType, 3);
  assert.ok(png.transparency.includes(0));
  assert.ok(readFileSync(asset(atlas.image)).length <= 160_000);
  const rects = Object.values(atlas.frames).map(frame => frame.rect);
  for (const [i, a] of rects.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= png.width && a.y + a.h <= png.height);
    for (const b of rects.slice(i + 1)) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
});

test("M2.8c: existing atlas images retain their exact original bytes", () => {
  const originals = {
    atlas_chars: "072a968982c515191f26869597050280d57c08837c4d9acff23f2ff61953a32a",
    atlas_enemies: "d8d1e54a66c797868c9071aa66b7e45e9734589c699c3de1b15f0412ea0ff9f0",
    atlas_main: "48383086dbdb85c4e1b7265b0da0466b5bee6f708afce698ce3ac88e80282725",
    atlas_parallax: "10ef8ec6b092b0e3c0b4a67b714a71336ed2487b31497c8456d4844e86c545e0",
    atlas_parallax_m2: "41c92466e0fda82d5285090c0e278b0cde0a47fd6fac8c328513dafc5148ba0d",
  };
  for (const [name, digest] of Object.entries(originals)) {
    assert.equal(createHash("sha256").update(readFileSync(asset(`${name}.png`))).digest("hex"), digest, name);
  }
  // M2.8d authorizes recoloring only ui_logo. Keep the original atlas as the pixel baseline.
  const baselinePath = new URL("./fixtures/atlas_ui_m28d_before.png", import.meta.url);
  assert.equal(createHash("sha256").update(readFileSync(baselinePath)).digest("hex"),
    "f6d9dc23a2fa603363e36eb50aa12e21919776fb82100771a01616aef65ee6a0", "atlas_ui baseline");
  const beforeTable = JSON.parse(readFileSync(new URL("./fixtures/atlas_ui_m28.json", import.meta.url), "utf8"));
  const currentTable = JSON.parse(readFileSync(asset("atlas_ui.json"), "utf8"));
  assert.deepEqual(currentTable, beforeTable, "atlas_ui frame table");
  const before = pngAlpha(baselinePath), current = pngAlpha(asset("atlas_ui.png"));
  assert.deepEqual([current.width, current.height, current.colorType], [before.width, before.height, before.colorType],
    "atlas_ui dimensions and PNG mode");
  const expected = before.rgbaBytes(), actual = current.rgbaBytes(), logo = beforeTable.frames.ui_logo.rect;
  for (let y = 0; y < before.height; y++) for (let x = 0; x < before.width; x++) {
    if (x >= logo.x && x < logo.x + logo.w && y >= logo.y && y < logo.y + logo.h) continue;
    const at = (y * before.width + x) * 4;
    if (actual.readUInt32BE(at) !== expected.readUInt32BE(at)) {
      assert.equal(actual.readUInt32BE(at), expected.readUInt32BE(at), `atlas_ui pixel outside ui_logo: ${x},${y}`);
    }
  }
});
