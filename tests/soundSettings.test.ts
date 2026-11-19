import assert from "node:assert/strict";
import test from "node:test";
import { canvasMock } from "./helpers/canvas.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";

const storage = new Map<string, unknown>();
const voices: { src: string; paused: boolean; plays: number; stops: number; volume: number }[] = [];
const labels: string[] = [];
const ctx = canvasMock({ fillText: line => { labels.push(String(line)); } });
let touchStart: (event: TouchEvent) => void = () => {};
const mockWx = {
  getStorageSync: (key: string) => storage.get(key),
  setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
  createInnerAudioContext() {
    const audio = { src: "", paused: true, plays: 0, stops: 0, volume: 1,
      play() { this.plays++; this.paused = false; }, pause() { this.paused = true; },
      stop() { this.stops++; this.paused = true; }, onEnded() {}, onError() {} };
    voices.push(audio);
    return audio;
  },
  createCanvas: () => ({ width: 0, height: 0, getContext: () => ctx }),
  createImage: () => ({ onload: undefined as (() => void) | undefined, set src(_path: string) { this.onload?.(); } }),
  getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
  loadSubpackage: ({ success }: { success(): void }) => success(),
  onTouchStart: (listener: typeof touchStart) => { touchStart = listener; },
  onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
  showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
};
Object.defineProperty(globalThis, "wx", { configurable: true, value: mockWx });
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { drawSoundSettings, soundBubbleIcon, soundSettingsActionAt } = await import("../minigame/src/scenes/soundSettings.ts");
const { actionAt, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8e: missing sfxEnabled defaults on and both independent boolean preferences round-trip", () => {
  storage.clear(); voices.length = 0;
  storage.set("musicEnabled", false);
  const audio = createAudio();
  assert.equal(audio.musicEnabled, false); assert.equal(audio.sfxEnabled, true);
  audio.toggleSfx();
  assert.equal(storage.get("sfxEnabled"), false);
  assert.equal(storage.get("musicEnabled"), false);
  audio.toggleMusic();
  assert.equal(storage.get("musicEnabled"), true);
  const restored = createAudio();
  assert.equal(restored.musicEnabled, true); assert.equal(restored.sfxEnabled, false);
  restored.toggleSfx();
  assert.equal(storage.get("sfxEnabled"), true);
});

test("M2.8e: muting effects stops active voices once and every muted cue leaves the pool untouched", () => {
  storage.clear(); voices.length = 0;
  const audio = createAudio();
  audio.play("ui_tap"); audio.play("clear");
  audio.toggleSfx();
  assert.equal(voices.reduce((sum, voice) => sum + voice.stops, 0), 2);
  const muted = structuredClone(voices.map(({ src, plays, stops }) => ({ src, plays, stops })));
  for (const cue of ["ui_tap", "ui_back", "clear", "medal", "medal_1", "medal_2", "medal_3", "inv_get", "boost", "score_roll"] as const) {
    audio.play(cue, 3);
  }
  assert.deepEqual(voices.map(({ src, plays, stops }) => ({ src, plays, stops })), muted);
  assert.equal(voices.length, 9);
  audio.toggleSfx(); audio.play("medal");
  assert.ok(voices.some(voice => voice.src === "audio/sfx_medal_1.mp3"));
});

test("M2.8e: the music switch never changes effects, and the effects switch never pauses BGM", async () => {
  storage.clear(); voices.length = 0;
  const audio = createAudio(), bgm = voices[0];
  await audio.setMusic("morning");
  audio.toggleSfx();
  assert.equal(bgm.paused, false); assert.equal(audio.musicEnabled, true);
  audio.toggleSfx(); audio.toggleMusic();
  assert.equal(bgm.paused, true); assert.equal(audio.sfxEnabled, true);
  audio.play("ui_tap");
  assert.ok(voices.some(voice => voice.src === "audio/sfx_ui_tap.mp3" && !voice.paused));
});

test("M2.8e: title settings route two separate rows, swallow inner blank taps, and close on outside taps", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  assert.equal(actionAt("title", 702, 66, bubbles, false), "music");
  const hit = (x: number, y: number) => actionAt("title", x, y, bubbles, false, false, null, "drag", false, true);
  assert.equal(hit(384, 450), "toggleMusic"); assert.equal(hit(384, 560), "toggleSfx");
  assert.equal(hit(384, 370), undefined); assert.equal(hit(384, 730), "closeSound");
  assert.equal(soundSettingsActionAt(20, 20), "closeSound");
  for (const music of [false, true]) for (const sfx of [false, true]) {
    labels.length = 0;
    drawSoundSettings(ctx, { panel() {} } as never, music, sfx);
    assert.ok(labels.includes(`音乐 ${music ? "开" : "关"}`));
    assert.ok(labels.includes(`音效 ${sfx ? "开" : "关"}`));
    assert.equal(soundBubbleIcon(music, sfx), music || sfx ? "ui_icon_music_on" : "ui_icon_music_off");
  }
});

test("M2.8e: the app bubble opens settings before toggling, keeps the overlay open, and consumes outside clicks", async () => {
  storage.clear(); storage.set("musicEnabled", true);
  let render: (now: number) => void = () => {}, now = 0;
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: (listener: typeof render) => { render = listener; } });
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    const click = (x: number, y: number) => touchStart({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
    const frame = () => { labels.length = 0; render(now += 60); };
    click(702, 66); frame();
    assert.equal(storage.get("musicEnabled"), true);
    assert.ok(labels.includes("声音设置"));
    click(384, 560); frame();
    assert.equal(storage.get("sfxEnabled"), false); assert.ok(labels.includes("音乐 开"));
    click(384, 450); frame();
    assert.equal(storage.get("musicEnabled"), false); assert.ok(labels.includes("音效 关"));
    click(384, 730); frame();
    assert.ok(!labels.includes("声音设置"));
    click(702, 66); frame();
    assert.ok(labels.includes("声音设置"));
  } finally { Reflect.deleteProperty(globalThis, "requestAnimationFrame"); }
});
