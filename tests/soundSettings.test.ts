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
const { CLOUD_SONG_KEY, createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");
const {
  drawSoundSettings, soundBubbleIcon, soundSettingsActionAt, soundSettingsLayout,
} = await import("../minigame/src/scenes/soundSettings.ts");
const { CLOUD_SONG_TOAST_MS, ...side4Exports } = await import("../minigame/src/side4/index.ts");
const { actionAt, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M3.5 Chunk 41: cloudSongEnabled defaults off (ignoring legacy musicEnabled), sfxEnabled defaults on, and customBgm defaults BGM on", () => {
  storage.clear(); voices.length = 0;
  // Legacy musicEnabled: true must be ignored so old players also start with music OFF.
  storage.set("musicEnabled", true);
  const audio = createAudio();
  assert.equal(audio.musicEnabled, false);
  assert.equal(audio.sfxEnabled, true);
  assert.equal(audio.hasCustomBgm, false);
  assert.equal(audio.bgmEnabled, false);

  audio.toggleSfx();
  assert.equal(storage.get("sfxEnabled"), false);
  assert.equal(storage.get(CLOUD_SONG_KEY), undefined);

  audio.toggleMusic();
  assert.equal(storage.get(CLOUD_SONG_KEY), true);
  assert.equal(storage.get("musicEnabled"), true, "legacy key must not be overwritten");

  const restored = createAudio();
  assert.equal(restored.musicEnabled, true);
  assert.equal(restored.sfxEnabled, false);
  restored.toggleSfx();
  assert.equal(storage.get("sfxEnabled"), true);

  // Saving customBgm automatically enables BGM and persists under CUSTOM_BGM_KEY only.
  restored.saveCustomBgm({ levelId: 403, savedAt: 12345, notes: [[60, 0, 1], [64, 0, 0]] });
  assert.equal(restored.hasCustomBgm, true);
  assert.equal(restored.bgmEnabled, true);
  restored.toggleBgm();
  assert.equal(restored.bgmEnabled, false);
  const afterReload = createAudio();
  assert.equal(afterReload.hasCustomBgm, true);
  assert.equal(afterReload.bgmEnabled, false);
  assert.ok(storage.get(CUSTOM_BGM_KEY));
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
  assert.equal(voices.length, 8);
  audio.toggleSfx(); audio.play("medal");
  assert.ok(voices.some(voice => voice.src === "audio/sfx_medal_1.mp3"));
});

test("M2.8e: the music switch never changes effects, and no fixed BGM InnerAudioContext plays", () => {
  storage.clear(); voices.length = 0;
  const audio = createAudio();
  audio.toggleSfx();
  assert.equal(audio.musicEnabled, false);
  audio.toggleSfx(); audio.toggleMusic();
  assert.equal(audio.musicEnabled, true);
  assert.equal(audio.sfxEnabled, true);
  audio.play("ui_tap");
  assert.ok(voices.some(voice => voice.src === "audio/sfx_ui_tap.mp3" && !voice.paused));
  assert.ok(!voices.some(voice => voice.src.includes("bgm_")));
});

test("M3.5 Chunk 41: sound settings dynamically lay out BGM row, 进入云之歌 sub-button, release-only SFX row, and 3-way bubble icon", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  assert.equal(actionAt("title", 702, 66, bubbles, false), "music");
  const hit = (x: number, y: number) => actionAt("title", x, y, bubbles, false, false, null, "drag", false, true);
  assert.equal(hit(384, 450), "toggleMusic"); assert.equal(hit(384, 560), "toggleSfx");
  assert.equal(hit(384, 370), undefined); assert.equal(hit(384, 730), "closeSound");
  assert.equal(soundSettingsActionAt(20, 20), "closeSound");

  // 1. Dev/trial, music OFF, no BGM: 2 rows (音乐 关, 音效 开)
  const lay2 = soundSettingsLayout({ showCloudSong: true, music: false, hasBgm: false, bgm: false, sfx: true });
  assert.deepEqual(lay2.rows.map(r => r.action), ["toggleMusic", "toggleSfx"]);

  // 2. Dev/trial, music ON, no BGM: shows 进入云之歌 sub-button under 音乐
  const layMusicOn = soundSettingsLayout({ showCloudSong: true, music: true, hasBgm: false, bgm: false, sfx: true });
  assert.deepEqual(layMusicOn.rows.map(r => r.action), ["toggleMusic", "enterCloudSong", "toggleSfx"]);
  assert.ok(layMusicOn.panel.h > lay2.panel.h);
  assert.equal(soundSettingsActionAt(384, layMusicOn.rows[1].y, { showCloudSong: true, music: true }), "enterCloudSong");

  // 3. Dev/trial, has BGM: BGM row sits between 音乐 and 音效, height expands accordingly
  const layWithBgm = soundSettingsLayout({ showCloudSong: true, music: false, hasBgm: true, bgm: true, sfx: true });
  assert.deepEqual(layWithBgm.rows.map(r => r.action), ["toggleMusic", "toggleBgm", "toggleSfx"]);
  assert.ok(layWithBgm.panel.h > lay2.panel.h);
  assert.equal(soundSettingsActionAt(384, layWithBgm.rows[1].y, { showCloudSong: true, music: false, hasBgm: true, bgm: true }), "toggleBgm");

  // 4. Release build (showCloudSong = false): ONLY 音效 row, no 音乐 / BGM / 进入云之歌
  const layRelease = soundSettingsLayout({ showCloudSong: false, music: true, hasBgm: true, bgm: true, sfx: true });
  assert.deepEqual(layRelease.rows.map(r => r.action), ["toggleSfx"]);
  labels.length = 0;
  drawSoundSettings(ctx, { panel() {} } as never, true, true, true, true, false);
  assert.ok(labels.includes("音效 开"));
  assert.ok(!labels.some(l => l.includes("音乐") || l.includes("BGM") || l.includes("云之歌")));

  // 5. Top-left/right sound bubble icon: on if ANY of music, bgm, sfx is true
  for (const music of [false, true]) for (const bgm of [false, true]) for (const sfx of [false, true]) {
    assert.equal(soundBubbleIcon(music, sfx, bgm), music || bgm || sfx ? "ui_icon_music_on" : "ui_icon_music_off");
  }
});

test("M3.5 Chunk 41: toggling music OFF->ON closes sound settings, opens Cloud Song page with 3s/tap-dismissable toast (in subpkg_side4), while ON->OFF stays on title", async () => {
  storage.clear();
  let render: (now: number) => void = () => {}, now = 0;
  const origRequire = (globalThis as Record<string, unknown>).require;
  Object.defineProperty(globalThis, "require", {
    configurable: true,
    value: (spec: string) => {
      if (spec === "./subpkg_side4/side4.js") return side4Exports;
      throw new Error(`unexpected require ${spec}`);
    },
  });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: (listener: typeof render) => { render = listener; } });
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    const click = (x: number, y: number) => touchStart({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
    const frame = (dt = 60) => { labels.length = 0; render(now += dt); };

    // Open sound settings (music starts OFF)
    click(702, 66); frame();
    assert.ok(labels.includes("声音设置"));
    assert.ok(labels.includes("音乐 关"));
    assert.ok(!labels.includes("进入云之歌"));

    // Toggle SFX OFF (panel stays open)
    click(384, 560); frame();
    assert.equal(storage.get("sfxEnabled"), false);
    assert.ok(labels.includes("音效 关"));

    // Toggle music OFF -> ON: closes sound settings, jumps to Cloud Song stage page with toast from subpkg_side4
    click(384, 450);
    await new Promise<void>(resolve => setImmediate(resolve));
    frame();
    assert.equal(storage.get(CLOUD_SONG_KEY), true);
    assert.ok(!labels.includes("声音设置"));
    assert.ok(labels.includes("自己来创造一首 BGM 吧"), `expected toast on Cloud Song page, got: ${labels.join(", ")}`);

    // Toast fades out after ~3 seconds
    frame(CLOUD_SONG_TOAST_MS + 100);
    assert.ok(!labels.includes("自己来创造一首 BGM 吧"), "toast must disappear after 3s");

    // Return to title directly from Cloud Song stage page (BACK button center: x=384, y=815)
    click(384, 815); frame();

    // Open sound settings again: music is ON, so "进入云之歌" appears; toggling music ON -> OFF stays on title
    click(702, 66); frame();
    assert.ok(labels.includes("音乐 开"));
    assert.ok(labels.includes("进入云之歌"));
    const layOn = soundSettingsLayout({ showCloudSong: true, music: true, hasBgm: false, bgm: false, sfx: false });
    click(384, layOn.rows[0].y); frame();
    assert.equal(storage.get(CLOUD_SONG_KEY), false);
    assert.ok(labels.includes("声音设置"), "toggling music ON->OFF must stay in sound settings without jumping");
    assert.ok(labels.includes("音乐 关"));

    // Toggle OFF -> ON again and verify tapping dismisses the toast immediately
    click(384, 450);
    await new Promise<void>(resolve => setImmediate(resolve));
    frame();
    assert.ok(labels.includes("自己来创造一首 BGM 吧"));
    click(384, 200); frame();
    assert.ok(!labels.includes("自己来创造一首 BGM 吧"), "tapping must dismiss toast immediately");
  } finally {
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
    if (origRequire === undefined) Reflect.deleteProperty(globalThis, "require");
    else Object.defineProperty(globalThis, "require", { configurable: true, value: origRequire });
  }
});
