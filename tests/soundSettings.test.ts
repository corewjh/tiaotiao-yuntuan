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
const { createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");
const {
  BGM_EMPTY_NOTICE, BGM_EMPTY_NOTICE_MS, drawSoundSettings, soundBubbleIcon, soundSettingsActionAt,
  soundSettingsLayout,
} = await import("../minigame/src/scenes/soundSettings.ts");
const { CLOUD_SONG_TOAST_MS, ...side4Exports } = await import("../minigame/src/side4/index.ts");
const { actionAt, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M3.5b Chunk 48: audio never reads/writes cloudSongEnabled, sfxEnabled defaults on, and customBgm persists BGM state", () => {
  storage.clear(); voices.length = 0;
  storage.set("cloudSongEnabled", false);
  storage.set("musicEnabled", true);
  const audio = createAudio();
  assert.equal(audio.sfxEnabled, true);
  assert.equal(audio.hasCustomBgm, false);
  assert.equal(audio.bgmEnabled, false);

  audio.toggleSfx();
  assert.equal(storage.get("sfxEnabled"), false);
  // Toggling BGM with no saved customBgm is a no-op and never creates a storage record.
  audio.toggleBgm();
  assert.equal(storage.get(CUSTOM_BGM_KEY), undefined);
  assert.equal(storage.get("cloudSongEnabled"), false, "legacy cloudSongEnabled must remain untouched");
  assert.equal(storage.get("musicEnabled"), true, "legacy musicEnabled must remain untouched");

  // Saving customBgm automatically enables BGM and persists under CUSTOM_BGM_KEY.
  audio.saveCustomBgm({ levelId: 403, savedAt: 12345, notes: [[60, 0, 1], [64, 0, 0]] });
  assert.equal(audio.hasCustomBgm, true);
  assert.equal(audio.bgmEnabled, true);
  audio.toggleBgm();
  assert.equal(audio.bgmEnabled, false);
  const afterReload = createAudio();
  assert.equal(afterReload.hasCustomBgm, true);
  assert.equal(afterReload.bgmEnabled, false);
  assert.equal(afterReload.sfxEnabled, false);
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

test("M2.8e / M3.5b: BGM toggle never changes effects, and no fixed BGM InnerAudioContext plays", () => {
  storage.clear(); voices.length = 0;
  const audio = createAudio();
  audio.saveCustomBgm({ levelId: 401, savedAt: 1, notes: [[60, 0, 1]] });
  audio.toggleBgm();
  assert.equal(audio.bgmEnabled, false);
  assert.equal(audio.sfxEnabled, true);
  audio.play("ui_tap");
  assert.ok(voices.some(voice => voice.src === "audio/sfx_ui_tap.mp3" && !voice.paused));
  assert.ok(!voices.some(voice => voice.src.includes("bgm_")));
});

test("M3.5b Chunk 48: fixed 3-row dev/trial layout (进入云之歌 / BGM / 音效) with zero overlap, 1-row release, and 2-way bubble icon", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  assert.equal(actionAt("title", 702, 66, bubbles, false), "music");
  assert.equal(soundSettingsActionAt(20, 20), "closeSound");

  // 1. Dev/trial ALWAYS shows 3 rows in fixed order: 进入云之歌, BGM, 音效 (same panel height regardless of bgm state)
  const layOff = soundSettingsLayout({ showCloudSong: true, bgm: false, sfx: true });
  const layOn = soundSettingsLayout({ showCloudSong: true, bgm: true, sfx: true });
  assert.deepEqual(layOff.rows.map(r => r.action), ["enterCloudSong", "toggleBgm", "toggleSfx"]);
  assert.deepEqual(layOn.rows.map(r => r.action), ["enterCloudSong", "toggleBgm", "toggleSfx"]);
  assert.equal(layOff.panel.h, layOn.panel.h, "dev/trial panel height must stay fixed at 3 rows");
  assert.equal(layOff.rows[0].primary, true, "进入云之歌 must use ui_btn_primary");
  assert.equal(layOff.rows[1].label, "BGM 关");
  assert.equal(layOff.rows[1].primary, false);
  assert.equal(layOn.rows[1].label, "BGM 开");
  assert.equal(layOn.rows[1].primary, true);

  // Verify zero vertical overlap between all 3 rows and panel bounds
  for (let i = 1; i < layOff.rows.length; i++) {
    const prev = layOff.rows[i - 1], curr = layOff.rows[i];
    assert.ok(prev.y + prev.h / 2 < curr.y - curr.h / 2, `row ${i - 1} overlaps row ${i}`);
  }
  assert.ok(layOff.rows[0].y - layOff.rows[0].h / 2 > layOff.panel.y + 65);
  assert.ok(layOff.rows[2].y + layOff.rows[2].h / 2 < layOff.panel.y + layOff.panel.h - 68);

  // Hit-testing each row and outside panel
  const hit = (x: number, y: number) => actionAt("title", x, y, bubbles, false, false, null, "drag", false, true);
  assert.equal(hit(384, layOff.rows[0].y), "enterCloudSong");
  assert.equal(hit(384, layOff.rows[1].y), "toggleBgm");
  assert.equal(hit(384, layOff.rows[2].y), "toggleSfx");
  assert.equal(hit(384, layOff.panel.y + 30), undefined);
  assert.equal(hit(384, layOff.panel.y + layOff.panel.h + 40), "closeSound");

  // 2. Release build (showCloudSong = false): ONLY 音效 row
  const layRelease = soundSettingsLayout({ showCloudSong: false, bgm: true, sfx: true });
  assert.deepEqual(layRelease.rows.map(r => r.action), ["toggleSfx"]);
  labels.length = 0;
  drawSoundSettings(ctx, { panel() {} } as never, true, true, false);
  assert.ok(labels.includes("音效 开"));
  assert.ok(!labels.some(l => l.includes("音乐") || l.includes("BGM") || l.includes("云之歌")));

  // 3. Top bubble icon depends ONLY on BGM and SFX (on if either is true)
  for (const bgm of [false, true]) for (const sfx of [false, true]) {
    assert.equal(soundBubbleIcon(bgm, sfx), bgm || sfx ? "ui_icon_music_on" : "ui_icon_music_off");
  }
});

test("M3.5b Chunk 48: 进入云之歌 jumps with toast; BGM without save shows 2s notice without changing storage; BGM with save toggles", async () => {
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
    const lay = soundSettingsLayout({ showCloudSong: true, bgm: false, sfx: true });

    // Open sound settings: shows 进入云之歌, BGM 关, 音效 开 (never shows 音乐 关/开)
    click(702, 66); frame();
    assert.ok(labels.includes("声音设置"));
    assert.ok(labels.includes("进入云之歌"));
    assert.ok(labels.includes("BGM 关"));
    assert.ok(labels.includes("音效 开"));
    assert.ok(!labels.some(l => l.startsWith("音乐 ")));

    // Tap BGM with no saved customBgm: stays in sound settings, shows ~2s notice "去云之歌创作吧！", storage unchanged
    click(384, lay.rows[1].y); frame();
    assert.ok(labels.includes("声音设置"), "tapping BGM without saved BGM must not jump away");
    assert.ok(labels.includes(BGM_EMPTY_NOTICE), `expected empty BGM notice, got: ${labels.join(", ")}`);
    assert.equal(storage.get(CUSTOM_BGM_KEY), undefined, "storage must stay unchanged when no custom BGM exists");
    assert.equal(storage.get("cloudSongEnabled"), undefined, "cloudSongEnabled must never be written");

    // Notice disappears after ~2 seconds
    frame(BGM_EMPTY_NOTICE_MS + 100);
    assert.ok(!labels.includes(BGM_EMPTY_NOTICE), "empty BGM notice must fade/clear after 2s");

    // Toggle SFX OFF (panel stays open)
    click(384, lay.rows[2].y); frame();
    assert.equal(storage.get("sfxEnabled"), false);
    assert.ok(labels.includes("音效 关"));

    // Tap "进入云之歌": closes sound settings, opens Cloud Song stage page with subpkg_side4 toast
    click(384, lay.rows[0].y);
    await new Promise<void>(resolve => setImmediate(resolve));
    frame();
    assert.ok(!labels.includes("声音设置"));
    assert.ok(labels.includes("自己来创造一首 BGM 吧"), `expected toast on Cloud Song page, got: ${labels.join(", ")}`);
    assert.equal(storage.get("cloudSongEnabled"), undefined, "entering Cloud Song must not write cloudSongEnabled");

    // Toast fades out after ~3 seconds
    frame(CLOUD_SONG_TOAST_MS + 100);
    assert.ok(!labels.includes("自己来创造一首 BGM 吧"), "toast must disappear after 3s");

    // Return to title directly from Cloud Song stage page (BACK button center: x=384, y=815)
    click(384, 815); frame();

    // Tap "进入云之歌" again and verify tapping dismisses toast immediately
    click(702, 66); frame();
    click(384, lay.rows[0].y);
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
