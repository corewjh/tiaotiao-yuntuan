// M3.10 Block 80: Validate all 8 per-world platform skin atlases against atlas_main.json & 400 KB budget.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { WORLD_PLATFORMS } from "../minigame/src/worldTheme/constants.ts";

interface AtlasFile {
  image: string;
  frames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }>;
}

const root = fileURLToPath(new URL("..", import.meta.url));
const mainAtlas = JSON.parse(readFileSync(join(root, "minigame/assets/atlas_main.json"), "utf8")) as AtlasFile;
const worldsDir = join(root, "minigame", WORLD_PLATFORMS.subpackageRoot);

test("M3.10 Block 80: all 8 world platform atlases match atlas_main frame names, 144x48 size, and exact anchors", () => {
  assert.equal(WORLD_PLATFORMS.frameNames.length, 11);
  assert.ok(existsSync(join(root, "tools/process_world_platforms.ts")));
  assert.ok(existsSync(join(root, "art/world_platforms_preview.png")));
  assert.ok(existsSync(join(worldsDir, "game.js")));

  for (let world = 1; world <= WORLD_PLATFORMS.worldCount; world++) {
    const jsonPath = join(worldsDir, `atlas_world_${world}.json`);
    const pngPath = join(worldsDir, `atlas_world_${world}.png`);
    assert.ok(existsSync(jsonPath), `missing atlas_world_${world}.json`);
    assert.ok(existsSync(pngPath), `missing atlas_world_${world}.png`);

    // Verify valid PNG magic header
    const pngHead = readFileSync(pngPath).subarray(0, 8);
    assert.deepEqual([...pngHead], [137, 80, 78, 71, 13, 10, 26, 10]);

    const atlas = JSON.parse(readFileSync(jsonPath, "utf8")) as AtlasFile;
    assert.equal(atlas.image, `atlas_world_${world}.png`);
    assert.deepEqual(Object.keys(atlas.frames).sort(), [...WORLD_PLATFORMS.frameNames].sort());

    for (const name of WORLD_PLATFORMS.frameNames) {
      const ref = mainAtlas.frames[name];
      const frame = atlas.frames[name];
      assert.ok(ref && frame, `missing frame ${name} in world ${world}`);
      assert.equal(frame.rect.w, ref.rect.w, `world ${world} ${name} width`);
      assert.equal(frame.rect.h, ref.rect.h, `world ${world} ${name} height`);
      assert.equal(frame.rect.w, WORLD_PLATFORMS.frameWidth);
      assert.equal(frame.rect.h, WORLD_PLATFORMS.frameHeight);
      assert.deepEqual(frame.anchor, ref.anchor, `world ${world} ${name} anchor must match atlas_main`);
    }
  }
});

test("M3.10 Block 80: subpkg_worlds total size stays within 400 KB limit", () => {
  let total = 0;
  for (const name of readdirSync(worldsDir)) {
    if (name.startsWith(".")) continue;
    total += statSync(join(worldsDir, name)).size;
  }
  assert.ok(total > 50_000, `subpkg_worlds unexpectedly small: ${total} B`);
  assert.ok(total <= WORLD_PLATFORMS.maxPackageBytes, `subpkg_worlds ${total} B exceeds ${WORLD_PLATFORMS.maxPackageBytes} B`);
});
