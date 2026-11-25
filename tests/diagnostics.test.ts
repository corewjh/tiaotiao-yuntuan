import assert from "node:assert/strict";
import test from "node:test";

type Load = { name: string; success(): void; fail(): void };
const loads: Load[] = [];
const voices: { src: string; paused: boolean; play(): void; pause(): void; stop(): void }[] = [];
const mockWx = {
  getStorageSync: () => undefined,
  setStorageSync() {},
  loadSubpackage: (options: Load) => { loads.push(options); },
  createInnerAudioContext: () => {
    const voice = { src: "", paused: true,
      play() { this.paused = false; }, pause() { this.paused = true; }, stop() { this.paused = true; },
      onEnded() {}, onError() {},
    };
    voices.push(voice);
    return voice;
  },
};
Object.defineProperty(globalThis, "wx", { configurable: true, value: mockWx });
const { loadObservedSubpackage } = await import("../minigame/src/platform/diagnostics.ts");
const { createAudio } = await import("../minigame/src/platform/audio.ts");
Reflect.deleteProperty(globalThis, "wx");

test("subpackage loading preserves success/failure callbacks and retry requests", () => {
  let completed = 0;
  const request = () => loadObservedSubpackage({ name: "boss", success: () => completed++, fail: () => completed-- });
  request();
  assert.equal(loads.at(-1)!.name, "boss");
  loads.at(-1)!.fail();
  assert.equal(completed, -1);
  request();
  loads.at(-1)!.success();
  assert.equal(completed, 0);
});

test("the optional progress API is not required for successful package loading", () => {
  const loader = mockWx.loadSubpackage;
  Object.assign(mockWx, { loadSubpackage: (options: Load) => { options.success(); } });
  try {
    let success = false;
    loadObservedSubpackage({ name: "story", success: () => { success = true; }, fail() { assert.fail(); } });
    assert.equal(success, true);
  } finally { mockWx.loadSubpackage = loader; }
});

test("fixed BGM package is removed and toggling sfx/bgm never requests subpkg_bgm", () => {
  const before = loads.length;
  const audio = createAudio();
  assert.equal(loads.length, before);
  audio.suspendMusic();
  audio.startMusic();
  assert.equal(loads.length, before);
  audio.toggleSfx();
  assert.equal(audio.sfxEnabled, false);
  audio.toggleSfx();
  assert.equal(audio.sfxEnabled, true);
});
