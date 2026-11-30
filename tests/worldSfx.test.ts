import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";

test("Playtest fix 3: all 32 world platform SFX mp3 files exist in subpkg_sfx and are non-empty", () => {
  const kinds = ["jump", "spring", "vanish", "boost"] as const;
  let total = 0;
  for (let w = 1; w <= 8; w++) {
    for (const k of kinds) {
      const sz = statSync(new URL(`../minigame/subpkg_sfx/sfx_w${w}_${k}.mp3`, import.meta.url)).size;
      assert.ok(sz > 1000 && sz < 12000, `sfx_w${w}_${k}.mp3 unexpected size ${sz}`);
      total += sz;
    }
  }
  assert.ok(total < 200 * 1024, `32 world platform SFX total ${total} B stays compact`);
});

test("Playtest fix 3 + Endless: audio routes world platform SFX when sfx subpkg ready and falls back cleanly otherwise", async () => {
  const played: string[] = [];
  let loadSucceeds = true;
  (globalThis as Record<string, unknown>).wx = {
    getStorageSync: () => undefined,
    setStorageSync: () => {},
    createInnerAudioContext: () => ({
      src: "", volume: 1,
      onEnded() {}, onError() {}, stop() {},
      play(this: { src: string }) { played.push(this.src); },
    }),
    loadSubpackage(opts: { name: string; success?: () => void; fail?: (e: unknown) => void }) {
      if (loadSucceeds) opts.success?.();
      else opts.fail?.(new Error("fail"));
    },
  };
  const { createAudio, preloadSfxPackage, resetDeathSfxState } = await import("../minigame/src/platform/audio.ts");
  resetDeathSfxState();
  const audio = createAudio();

  // Before subpkg_sfx loads: always falls back to default audio/sfx_*.mp3.
  audio.play("jump", 0, 1, 3);
  audio.play("spring", 0, 1, 6);
  audio.play("vanish", 0, 1, 7);
  audio.play("boost", 0, 1, 8);
  assert.deepEqual(played.splice(0), [
    "audio/sfx_jump.mp3", "audio/sfx_spring.mp3", "audio/sfx_vanish.mp3", "audio/sfx_boost.mp3",
  ]);

  // After subpkg_sfx loads: world 1..8 uses subpkg_sfx/sfx_w{w}_{kind}.mp3; world 0 (side/title) & non-platform sounds stay default.
  assert.equal(await preloadSfxPackage(), true);
  audio.play("jump", 0, 1, 1);
  audio.play("spring", 1, 1, 4);
  audio.play("vanish", 2, 1, 6);
  audio.play("boost", 3, 1, 8);
  audio.play("jump", 0, 1, 0);
  audio.play("spike", 0, 1, 5);
  assert.deepEqual(played.splice(0), [
    "subpkg_sfx/sfx_w1_jump.mp3",
    "subpkg_sfx/sfx_w4_spring.mp3",
    "subpkg_sfx/sfx_w6_vanish.mp3",
    "subpkg_sfx/sfx_w8_boost.mp3",
    "audio/sfx_jump.mp3",
    "audio/sfx_spike.mp3",
  ]);
  resetDeathSfxState();
});

test("Endless seamless world skin swap keeps previous skin while next world loads", async () => {
  const { activateWorldSkin, setWorldSkinLoaderForTest, resetWorldSkinForTest } = await import("../minigame/src/render/worldSkin.ts");
  let active = 1;
  let resolveNext!: (m: Map<string, never>) => void;
  const map1 = new Map<string, never>();
  const map2 = new Map<string, never>();
  const setCalls: (Map<string, never> | null)[] = [];
  const fakeArt = { setPlatformSkin(m: Map<string, never> | null) { setCalls.push(m); } } as never;

  setWorldSkinLoaderForTest({
    activeWorld: () => active,
    loadWorld: (w: number) => {
      active = w;
      if (w === 1) return Promise.resolve(map1);
      return new Promise(res => { resolveNext = res; });
    },
    release() {},
  });
  try {
    await activateWorldSkin(1, fakeArt);
    setCalls.length = 0;
    // keep=true (Endless world switch): does NOT clear platformSkin to null while world 2 loads.
    const pending = activateWorldSkin(2, fakeArt, true);
    await Promise.resolve();
    assert.deepEqual(setCalls, [], "previous world skin stays active while next loads");
    resolveNext(map2);
    assert.equal(await pending, true);
    assert.deepEqual(setCalls, [map2]);
  } finally {
    resetWorldSkinForTest();
  }
});
