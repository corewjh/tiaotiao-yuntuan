import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PERKS } from "../minigame/src/core/constants.ts";
import atlasPerks from "../minigame/assets/atlas_perks.json" with { type: "json" };
import { pngAlpha } from "../tools/png-alpha.ts";

test("atlas_perks removes the deleted fallback shield frame and clears its 96x96 region to transparent", () => {
  const frameNames = Object.keys(atlasPerks.frames).sort();
  assert.deepEqual(frameNames, Object.keys(PERKS.cards).map(id => `perk_${id}`).sort());
  const prompts = JSON.parse(readFileSync(new URL("../art/prompts.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(prompts.m210Perks.assets).sort(), frameNames);

  const png = pngAlpha(new URL("../minigame/assets/atlas_perks.png", import.meta.url));
  assert.deepEqual([png.width, png.height], [492, 296]);
  assert.equal(png.colorType, 3);
  for (let y = 198; y < 198 + 96; y++) {
    for (let x = 394; x < 394 + 96; x++) {
      assert.equal(png.at(x, y), 0, `expected transparent pixel at (${x}, ${y})`);
    }
  }
});
