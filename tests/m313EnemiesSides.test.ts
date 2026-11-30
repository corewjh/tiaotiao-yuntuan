import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { WORLD_PLATFORMS } from "../minigame/src/worldTheme/constants.ts";
import { createWorldSkins } from "../minigame/src/worldTheme/worldSkins.ts";

interface AtlasFile {
  image: string;
  frames: Record<string, { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } }>;
}

const root = fileURLToPath(new URL("..", import.meta.url));
const mainAtlas = JSON.parse(readFileSync(join(root, "minigame/assets/atlas_main.json"), "utf8")) as AtlasFile;

test("M3.13 assets: all 8 mainline enemy atlases and 3 side combined skin atlases have exact frame sizes & anchors", () => {
  // 8 mainline enemy atlases in subpkg_worlds
  for (let w = 1; w <= 8; w++) {
    const jsonPath = join(root, `minigame/subpkg_worlds/atlas_enemy_w${w}.json`);
    const pngPath = join(root, `minigame/subpkg_worlds/atlas_enemy_w${w}.png`);
    assert.ok(existsSync(jsonPath) && existsSync(pngPath), `missing W${w} enemy atlas`);
    assert.deepEqual([...readFileSync(pngPath).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    const atlas = JSON.parse(readFileSync(jsonPath, "utf8")) as AtlasFile;
    assert.equal(atlas.image, `atlas_enemy_w${w}.png`);
    for (const k of ["enemy_0", "enemy_1", "enemy_hit"]) {
      const f = atlas.frames[k];
      assert.ok(f, `W${w} missing ${k}`);
      assert.equal(f.rect.w, 72);
      assert.equal(f.rect.h, 80);
      assert.deepEqual(f.anchor, { x: 36, y: 40 });
    }
  }

  // 3 side combined skin atlases (11 platforms + 3 enemies) in subpkg_side1..3
  for (const ch of [1, 2, 3]) {
    const jsonPath = join(root, `minigame/subpkg_side${ch}/atlas_side${ch}_skin.json`);
    const pngPath = join(root, `minigame/subpkg_side${ch}/atlas_side${ch}_skin.png`);
    assert.ok(existsSync(jsonPath) && existsSync(pngPath), `missing Side ${ch} skin atlas`);
    assert.deepEqual([...readFileSync(pngPath).subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    const atlas = JSON.parse(readFileSync(jsonPath, "utf8")) as AtlasFile;
    assert.equal(atlas.image, `atlas_side${ch}_skin.png`);
    for (const name of WORLD_PLATFORMS.frameNames) {
      const ref = mainAtlas.frames[name];
      const f = atlas.frames[name];
      assert.ok(ref && f, `Side ${ch} missing ${name}`);
      assert.equal(f.rect.w, ref.rect.w);
      assert.equal(f.rect.h, ref.rect.h);
      assert.deepEqual(f.anchor, ref.anchor);
    }
    for (const k of ["enemy_0", "enemy_1", "enemy_hit"]) {
      const f = atlas.frames[k];
      assert.ok(f, `Side ${ch} missing ${k}`);
      assert.equal(f.rect.w, 72);
      assert.equal(f.rect.h, 80);
      assert.deepEqual(f.anchor, { x: 36, y: 40 });
    }
  }

  // All 19 side SFX files exist in subpkg_sfx and are non-empty
  const sfxNames = [
    ...[1, 2, 3].flatMap(ch => ["jump", "spring", "vanish", "boost"].map(k => `sfx_s${ch}_${k}.mp3`)),
    "sfx_s1_wind.mp3", "sfx_s1_melt.mp3", "sfx_s1_zap.mp3",
    "sfx_s2_flip_up.mp3", "sfx_s2_flip_down.mp3",
    "sfx_s3_portal_in.mp3", "sfx_s3_portal_out.mp3",
  ];
  for (const name of sfxNames) {
    const p = join(root, "minigame/subpkg_sfx", name);
    assert.ok(existsSync(p) && statSync(p).size > 500, `missing or empty ${name}`);
  }
});

test("M3.13 runtime: worldSkins maps all 7 enemy types for W1-W8 and releases enemy images on swap/release", async () => {
  const created: { src: string; onload?: () => void }[] = [];
  const loader = createWorldSkins({
    createImage() {
      const img = {
        _src: "",
        onload: undefined as (() => void) | undefined,
        onerror: undefined as (() => void) | undefined,
        get src() { return this._src; },
        set src(v: string) { this._src = v; if (v) queueMicrotask(() => this.onload?.()); },
      };
      created.push(img);
      return img as unknown as HTMLImageElement;
    },
    readFileSync(path: string) {
      return readFileSync(join(root, "minigame", path), "utf8");
    },
  });

  const m1 = await loader.loadWorld(1);
  assert.ok(m1);
  assert.ok(m1.has("plat_normal"));
  for (let t = 10; t <= 16; t++) {
    assert.ok(m1.has(`enemy${t}_0`) && m1.has(`enemy${t}_1`) && m1.has(`enemy${t}_hit`), `missing enemy${t}`);
  }
  assert.equal(created.length, 2);
  const w1Plat = created[0], w1Enemy = created[1];

  const m8 = await loader.loadWorld(8);
  assert.ok(m8);
  assert.equal(w1Plat.src, "");
  assert.equal(w1Enemy.src, "");
  assert.ok(m8.get("enemy11_0")?.image.src.endsWith("atlas_enemy_w8.png"));

  loader.release();
  assert.equal(created[2].src, "");
  assert.equal(created[3].src, "");
});

test("M3.13 runtime: activateSideSkin maps platforms & enemies, side SFX routing & mechanic cues work cleanly", async () => {
  const played: string[] = [];
  const g = globalThis as { wx?: Record<string, unknown> };
  const prevWx = g.wx;
  const createdImgs: { src: string }[] = [];
  g.wx = {
    getStorageSync: () => undefined,
    setStorageSync() {},
    loadSubpackage: (opts: { success?: () => void }) => opts.success?.(),
    getFileSystemManager: () => ({
      readFileSync: (p: string) => readFileSync(join(root, "minigame", p), "utf8"),
    }),
    createImage: () => {
      const img = {
        _src: "",
        onload: undefined as (() => void) | undefined,
        onerror: undefined as (() => void) | undefined,
        get src() { return this._src; },
        set src(v: string) { this._src = v; if (v) queueMicrotask(() => this.onload?.()); },
      };
      createdImgs.push(img);
      return img;
    },
    createInnerAudioContext: () => ({
      src: "", volume: 1,
      onEnded() {}, onError() {}, stop() {},
      play(this: { src: string }) { played.push(this.src); },
    }),
  };

  try {
    const { activateSideSkin, clearWorldSkin } = await import("../minigame/src/render/worldSkin.ts");
    const { createAudio, preloadSfxPackage } = await import("../minigame/src/platform/audio.ts");
    const { createWorld } = await import("../minigame/src/core/world.ts");
    const { attach: attachSide2 } = await import("../minigame/src/side2/index.ts");
    const { attach: attachSide3, PORTAL } = await import("../minigame/src/side3/index.ts");

    // Side skin activation & release
    let activeMap: Map<string, unknown> | null = null;
    const fakeArt = { setPlatformSkin: (m: Map<string, unknown> | null) => { activeMap = m; } } as never;
    const ok = await activateSideSkin(2, fakeArt);
    assert.equal(ok, true);
    assert.ok(activeMap);
    const skinMap = activeMap as Map<string, unknown>;
    assert.ok(skinMap.has("plat_normal") && skinMap.has("plat_spring_0") && skinMap.has("enemy10_0") && skinMap.has("enemy16_hit"));
    assert.ok(!skinMap.has("plat_flip"), "Side 2 custom flip cloud must not be overridden");
    clearWorldSkin(fakeArt);
    assert.equal(activeMap, null);
    assert.equal(createdImgs[0].src, "");

    // Audio routing for Side 1-3 platform SFX & mechanic SFX
    await preloadSfxPackage();
    const audio = createAudio();
    audio.play("jump", 0, 1, 101);
    audio.play("spring", 0, 1, 102);
    audio.play("vanish", 0, 1, 103);
    audio.playFx("s2_flip_up", 0.85);
    audio.playFx("s3_portal_in", 0.82);
    assert.deepEqual(played, [
      "subpkg_sfx/sfx_s1_jump.mp3",
      "subpkg_sfx/sfx_s2_spring.mp3",
      "subpkg_sfx/sfx_s3_vanish.mp3",
      "subpkg_sfx/sfx_s2_flip_up.mp3",
      "subpkg_sfx/sfx_s3_portal_in.mp3",
    ]);

    // Side 2 mechanic SFX fires on flip direction change
    const fxKeys: string[] = [];
    const w2 = createWorld([[52, 600, 0, -1], [52, 100, 0, -5]]);
    attachSide2(w2, { kind: "climb" }, { isMusicEnabled: () => true, isSfxEnabled: () => true, playSideFx: k => fxKeys.push(k) });
    w2.player.flip!.direction = -1;
    w2.sideMod!.stepAfter!(w2);
    w2.player.flip!.direction = 1;
    w2.sideMod!.stepAfter!(w2);
    assert.deepEqual(fxKeys, ["s2_flip_up", "s2_flip_down"]);

    // Side 3 mechanic SFX fires in/out pair on portal flash
    fxKeys.length = 0;
    const w3 = createWorld([[52, 600, 0, -1], [52, 100, 0, -5]]);
    attachSide3(w3, { id: 301, stage: 1, kind: "climb", rows: [], side3: { pairs: [] } },
      { isMusicEnabled: () => true, isSfxEnabled: () => true, playSideFx: k => fxKeys.push(k) });
    const ctrl = w3.sideMod as { flash: { color: string; remaining: number } | null; stepAfter(w: unknown): void };
    ctrl.flash = { color: "cyan", remaining: PORTAL.flashTicks + 1 };
    ctrl.stepAfter(w3); // decrements to flashTicks -> portal_in
    ctrl.stepAfter(w3); // flashTicks - 1
    ctrl.stepAfter(w3); // flashTicks - 2 -> portal_out
    assert.deepEqual(fxKeys, ["s3_portal_in", "s3_portal_out"]);
  } finally {
    if (prevWx === undefined) delete g.wx; else g.wx = prevWx;
  }

  // Rolling main-package delta strictly <= 5 KB (5,120 B) vs post-M3.13 baseline 686,099 B
  const M313_BASELINE = 686099;
  const current = statSync(new URL("../minigame/game.js", import.meta.url)).size;
  assert.ok(current - M313_BASELINE <= 5 * 1024, `M3.13 game.js delta ${current - M313_BASELINE} B exceeds 5 KB cap`);
});
