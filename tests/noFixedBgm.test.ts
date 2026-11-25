// M3.5 Chunk 40: Verify all fixed bgm_*.mp3 files, subpkg_bgm, and source references are removed while SFX stay intact.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const minigameDir = new URL("../minigame/", import.meta.url).pathname;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

test("M3.5 Chunk 40: main package and all subpackages contain zero bgm_*.mp3 files and no subpkg_bgm", () => {
  assert.equal(existsSync(join(minigameDir, "subpkg_bgm")), false, "subpkg_bgm directory must be deleted");
  const gameJson = JSON.parse(readFileSync(join(minigameDir, "game.json"), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(!gameJson.subpackages.some(sp => sp.name === "bgm" || sp.root === "subpkg_bgm"));

  const allFiles = walk(minigameDir);
  const bgmFiles = allFiles.filter(f => /\/bgm_[^/]+\.mp3$/i.test(f));
  assert.deepEqual(bgmFiles, [], `unexpected fixed BGM mp3 files remain: ${bgmFiles.join(", ")}`);
});

test("M3.5 Chunk 40: zero bgm_*.mp3 references remain in minigame/src and all SFX files stay intact", () => {
  const srcFiles = walk(join(minigameDir, "src")).filter(f => /\.(ts|js|json)$/.test(f));
  const matches: string[] = [];
  for (const file of srcFiles) {
    const content = readFileSync(file, "utf8");
    if (/bgm_[a-z0-9_]+\.mp3/i.test(content)) matches.push(file);
  }
  assert.deepEqual(matches, [], `unexpected bgm_*.mp3 references in src: ${matches.join(", ")}`);

  const requiredSfx = [
    "sfx_jump.mp3", "sfx_double_jump.mp3", "sfx_spring.mp3", "sfx_boost.mp3", "sfx_ring_score.mp3",
    "sfx_medal_1.mp3", "sfx_medal_2.mp3", "sfx_medal_3.mp3", "sfx_enemy_hit.mp3", "sfx_curse_fire.mp3",
    "sfx_new_friend.mp3", "sfx_hurt.mp3", "sfx_medal_scatter.mp3", "sfx_vanish.mp3", "sfx_spike.mp3",
    "sfx_power_0.mp3", "sfx_power_1.mp3", "sfx_power_2.mp3", "sfx_power_3.mp3", "sfx_extra_life.mp3",
    "sfx_time_warn.mp3", "sfx_death.mp3", "sfx_clear.mp3", "sfx_gameover.mp3", "sfx_ui_tap.mp3",
    "sfx_ui_back.mp3", "sfx_score_tick.mp3",
  ];
  for (const file of requiredSfx) {
    assert.ok(existsSync(join(minigameDir, "audio", file)), `missing SFX file audio/${file}`);
  }
});
