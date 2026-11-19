import assert from "node:assert/strict";
import test from "node:test";
import type { Artwork } from "../minigame/src/render/artwork.ts";

type Load = { name: string; success(): void; fail(): void };
const loads: Load[] = [];
let progress: ((update: { progress: number }) => void) | undefined;
let version: string | undefined;
let now = 100;
const voices: { src: string; paused: boolean; play(): void; pause(): void; stop(): void }[] = [];
const mockWx = {
  getStorageSync: () => undefined,
  setStorageSync() {},
  getAccountInfoSync: () => ({ miniProgram: { envVersion: version } }),
  loadSubpackage: (options: Load) => {
    loads.push(options);
    return { onProgressUpdate: (listener: typeof progress) => { progress = listener; } };
  },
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
const { loadObservedSubpackage, packageStatus, packageStatusText, showPackageDiagnostics } =
  await import("../minigame/src/platform/diagnostics.ts");
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { DIAGNOSTICS_BOX, drawDiagnostics } = await import("../minigame/src/scenes/diagnostics.ts");
const { drawMenu, STORY_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("subpackage readings expose waiting, progress, elapsed success, failure and retry", t => {
  t.mock.method(Date, "now", () => now);
  assert.deepEqual(packageStatus("boss"), { state: "waiting" });
  let completed = 0;
  const request = () => loadObservedSubpackage({ name: "boss", success: () => completed++, fail: () => completed-- });
  request();
  assert.equal(packageStatus("boss").state, "loading");
  progress?.({ progress: 46 });
  assert.equal(packageStatusText("boss"), "boss: 加载中 46%");
  now = 280;
  loads.at(-1)!.fail();
  assert.equal(completed, -1);
  assert.equal(packageStatus("boss").state, "failure");
  request();
  now = 350;
  loads.at(-1)!.success();
  assert.equal(packageStatusText("boss"), "boss: 成功用时 70 ms");
  assert.equal(completed, 0);
});

test("the optional progress API is not required for successful package loading", () => {
  const loader = mockWx.loadSubpackage;
  Object.assign(mockWx, { loadSubpackage: (options: Load) => { options.success(); } });
  try {
    let success = false;
    loadObservedSubpackage({ name: "story", success: () => { success = true; }, fail() { assert.fail(); } });
    assert.equal(success, true);
    assert.equal(packageStatus("story").state, "success");
  } finally { mockWx.loadSubpackage = loader; }
});

test("readings are enabled only for develop and trial, including on a real device", () => {
  for (const value of [undefined, "release", "unknown", "develop", "trial"]) {
    version = value;
    assert.equal(showPackageDiagnostics(), value === "develop" || value === "trial");
  }
});

test("observing BGM keeps title silent until download, allows morning immediately, and retries failures", async () => {
  const audio = createAudio();
  const bgm = voices[0];
  const title = audio.setMusic("title");
  assert.equal(audio.musicDebug.requested, "title");
  assert.equal(audio.musicDebug.state, "等待分包");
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
  assert.deepEqual(audio.musicDebug, { requested: "night", current: "night", state: "播放中" });
  audio.suspendMusic();
  assert.equal(audio.musicDebug.state, "后台暂停");
  audio.toggleMusic();
  assert.equal(audio.musicDebug.state, "音乐关闭");
});

test("title diagnostics sit within the design area clear of buttons, logo and corner controls", () => {
  const labels: { x: number; y: number }[] = [];
  const ctx = { fillRect() {}, fillText: (_line: string, x: number, y: number) => labels.push({ x, y }) } as unknown as CanvasRenderingContext2D;
  drawDiagnostics(ctx, { requested: "title", current: "无", state: "静音" });
  const b = DIAGNOSTICS_BOX;
  assert.ok(labels.every(p => p.x >= b.x && p.x <= b.x + b.width && p.y > b.y && p.y < b.y + b.height));
  assert.ok(b.x + b.width < STORY_BUBBLE.x - STORY_BUBBLE.size / 2);
  const sprites: { key: string; y: number; h: number }[] = [];
  const art = { sprite(_: unknown, key: string, _x: number, y: number, _w: number, h: number) {
    sprites.push({ key, y, h });
  } } as unknown as Artwork;
  Object.assign(ctx, { save() {}, restore() {}, translate() {}, rotate() {} });
  drawMenu(ctx, art, "title", 0, null, "drag", true);
  assert.ok(b.y + b.height < 270 - 80 - 5);
  for (const button of sprites.filter(s => s.key === "ui_title_start")) assert.ok(b.y + b.height < button.y - button.h / 2);
});
