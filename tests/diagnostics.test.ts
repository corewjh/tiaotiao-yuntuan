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

test("BGM loading keeps title silent until download, allows morning immediately, and retries failures", async () => {
  const audio = createAudio();
  const bgm = voices[0];
  const title = audio.setMusic("title");
  assert.equal(bgm.src, "");
  const pending = loads.at(-1)!;
  await audio.setMusic("morning");
  assert.equal(bgm.src, "audio/bgm_morning.mp3");
  pending.fail();
  await title;
  assert.equal(bgm.src, "audio/bgm_morning.mp3");
  const retry = audio.setMusic("night");
  assert.equal(loads.at(-1)!.name, "bgm");
  loads.at(-1)!.success();
  await retry;
  assert.equal(bgm.src, "subpkg_bgm/bgm_night.mp3");
  assert.equal(bgm.paused, false);
  audio.suspendMusic();
  assert.equal(bgm.paused, true);
  audio.toggleMusic();
  assert.equal(audio.musicEnabled, false);
});
