// M3.5 Chunk 44: Custom BGM playback tests (scene eligibility, looping, 1-bar gap, background/foreground next-bar resume, WebAudio-only fallback).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { createWorld } from "../minigame/src/core/world.ts";
import { sideChapterForLevel } from "../minigame/src/core/sideChapters.ts";
import type { CustomBgmRecord } from "../minigame/src/platform/audio.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import {
  attach as attachSide4, buildMusicBoxSong, CloudMusicPlayer, CUSTOM_BGM_BAR_SEC,
  CUSTOM_BGM_LOOP_GAP_BARS, CUSTOM_BGM_MASTER_DB, CUSTOM_BGM_MAX_BYTES, CustomBgmController,
  createMusicBoxPlayMod, deserializeCustomBgmNotes, dispose as disposeSide4,
  getCustomBgmFallbackCount, getCustomBgmSnapshot, isInProfileScale, LEVEL_MUSIC_PROFILE,
  MUSE_DEGREE_COLORS, MUSE_MAX_MIDI_A6, MUSIC_BOX_LIVE_MASTER_DB, MUSIC_BOX_SONG_SLOTS_PER_BAR,
  museColorForMidi, quantizeLandingDurations, resetCustomBgmFallbackCount, SAMPLE_DIR,
  SAMPLE_MIN_MIDI, serializeCustomBgm, stepCustomBgm, syncCustomBgm,
} from "../minigame/src/side4/index.ts";
import type { MusicBoxPlayController } from "../minigame/src/side4/musicBoxPlay.ts";
import type {
  InnerAudioLike, MusicBoxRecordedNote, MusicHost, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";

const wxStub = ((globalThis as Record<string, unknown>).wx ??= {}) as Record<string, unknown>;
const { createAudio, CUSTOM_BGM_KEY, isCustomBgmScene } = await import("../minigame/src/platform/audio.ts");
const { DESIGN_HEIGHT } = await import("../minigame/src/render/artwork.ts");
const { actionAt, CONTROL_BUBBLE, drawMenu, MUSIC_BUBBLE, PAUSE_BUBBLE, pauseBgmBox } = await import("../minigame/src/scenes/menu.ts");

interface ScheduledEvent {
  readonly when: number;
  readonly stopAt: number | null;
  readonly stoppedEarly: boolean;
  readonly rate: number;
  readonly gain: number;
  readonly loop: boolean;
}

function createFakeWebAudioHost() {
  let nowSec = 0;
  let resumeCalls = 0;
  let stopAllCount = 0;
  const scheduled: ScheduledEvent[] = [];
  const activeGains: { value: number }[] = [];

  const makeParam = (initial = 1) => {
    const param = {
      value: initial,
      setValueAtTime(v: number) { param.value = v; },
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    };
    return param;
  };

  const ctx: WebAudioContextLike = {
    get currentTime() { return nowSec; },
    state: "running",
    sampleRate: 44100,
    destination: {},
    resume() { resumeCalls++; return Promise.resolve(); },
    close() { return Promise.resolve(); },
    decodeAudioData(buf, ok) {
      ok?.({ decoded: true, bytes: buf.byteLength });
      return Promise.resolve({ decoded: true, bytes: buf.byteLength });
    },
    createGain(): WebAudioGainLike {
      const gain = makeParam(1);
      activeGains.push(gain);
      return { gain, connect() {}, disconnect() {} };
    },
    createDelay() {
      return { delayTime: makeParam(0.388), connect() {}, disconnect() {} };
    },
    createBuffer(_ch, len, sr) {
      const arr = new Float32Array(len);
      return { length: len, sampleRate: sr, getChannelData: () => arr };
    },
    createBiquadFilter() {
      return { type: "highpass", frequency: makeParam(3000), connect() {}, disconnect() {} };
    },
    createBufferSource() {
      const playbackRate = makeParam(1);
      let connectedGain: WebAudioGainLike | null = null;
      const entry = {
        when: 0,
        stopAt: null as number | null,
        stoppedEarly: false,
        rate: 1,
        gain: 1,
        loop: false,
      };
      const src = {
        buffer: null as unknown,
        loop: false,
        playbackRate,
        onended: null as (() => void) | null,
        connect(dest: unknown) {
          if (dest && typeof dest === "object" && "gain" in dest) {
            connectedGain = dest as WebAudioGainLike;
          }
        },
        disconnect() {},
        start(when = nowSec) {
          entry.when = when;
          entry.rate = playbackRate.value;
          entry.gain = connectedGain?.gain.value ?? 1;
          entry.loop = src.loop;
          scheduled.push(entry);
        },
        stop(when = 0) {
          if (when === 0) {
            entry.stoppedEarly = true;
            stopAllCount++;
          } else {
            entry.stopAt = when;
          }
        },
      };
      return src;
    },
  };

  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext(): InnerAudioLike {
      return { src: "", volume: 1, loop: false, play() {}, stop() {}, destroy() {}, onEnded() {}, onError() {} };
    },
    readSampleBinary: () => new ArrayBuffer(16),
  };

  return {
    host,
    scheduled,
    get nowSec() { return nowSec; },
    advanceSec(dt: number) { nowSec += dt; },
    get resumeCalls() { return resumeCalls; },
    get stopAllCount() { return stopAllCount; },
    get masterGainLinear() { return activeGains[0]?.value ?? 0; },
  };
}

function createFallbackOnlyHost() {
  let innerPlayCalls = 0;
  const host: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext(): InnerAudioLike {
      return {
        src: "",
        volume: 1,
        loop: false,
        play() { innerPlayCalls++; },
        stop() {},
        destroy() {},
        onEnded() {},
        onError() {},
      };
    },
    readSampleBinary: () => null,
  };
  return { host, get innerPlayCalls() { return innerPlayCalls; } };
}

function sampleRecord(noteCount = 16, savedAt = 1700000000000): CustomBgmRecord {
  const scale = [60, 62, 64, 67, 69, 72, 74, 76];
  const notes = Array.from({ length: noteCount }, (_, i) => [
    scale[i % scale.length],
    (i % 7 === 3 ? 1 : 0) as 0 | 1 | 2,
    (i % 2 === 0 ? 1 : 0) as 0 | 1,
  ] as const);
  return { enabled: true, levelId: 403, savedAt, notes };
}

test("M3.5 Chunk 44: scene eligibility includes title, mainline, boss, endless, side 1-3, story; excludes Cloud Song & loading/error", () => {
  // Eligible scenes
  assert.equal(isCustomBgmScene("title", null, null), true);
  assert.equal(isCustomBgmScene("select", null, null), true);
  assert.equal(isCustomBgmScene("select", 1, null), true);
  assert.equal(isCustomBgmScene("select", 2, null), true);
  assert.equal(isCustomBgmScene("select", 3, null), true);
  assert.equal(isCustomBgmScene("playing", null, null), true);   // mainline / boss / endless
  assert.equal(isCustomBgmScene("playing", 1, 1), true);         // side 1
  assert.equal(isCustomBgmScene("playing", 2, 2), true);         // side 2
  assert.equal(isCustomBgmScene("playing", 3, 3), true);         // side 3
  assert.equal(isCustomBgmScene("clear", null, null), true);
  assert.equal(isCustomBgmScene("clear", 1, 1), true);
  assert.equal(isCustomBgmScene("gameover", null, null), true);
  assert.equal(isCustomBgmScene("endlessResult", null, null), true);
  assert.equal(isCustomBgmScene("perkChoice", null, null), true);
  assert.equal(isCustomBgmScene("victory", null, null), true);
  assert.equal(isCustomBgmScene("story", null, null), true);
  assert.equal(isCustomBgmScene("story", 2, 2), true);
  assert.equal(isCustomBgmScene("storyList", null, null), true);

  // Ineligible scenes: Cloud Song stage menu, Cloud Song 3 stages (chapter 4), loading, error
  assert.equal(isCustomBgmScene("select", 4, null), false);
  assert.equal(isCustomBgmScene("playing", 4, 4), false);
  assert.equal(isCustomBgmScene("clear", 4, 4), false);
  assert.equal(isCustomBgmScene("gameover", 4, 4), false);
  assert.equal(isCustomBgmScene("playing", null, 4), false);
  assert.equal(isCustomBgmScene("loading", null, null), false);
  assert.equal(isCustomBgmScene("error", null, null), false);
});

test("M3.5 Chunk 44: CustomBgmController starts at -12 dB when active+saved, stays silent without record, stops immediately when off", async () => {
  const env = createFakeWebAudioHost();
  const player = new CloudMusicPlayer(env.host, {
    sampleDir: SAMPLE_DIR,
    isMusicEnabled: () => true,
  });
  await player.preload();
  const ctrl = new CustomBgmController(player);

  // No saved record -> never schedules
  ctrl.sync({ active: true, record: null });
  assert.equal(ctrl.isActive, false);
  assert.equal(env.scheduled.length, 0);

  // Saved record + active -> starts scheduling immediately at -12 dB
  const rec = sampleRecord(16);
  ctrl.sync({ active: true, record: rec });
  assert.equal(ctrl.isActive, true);
  assert.equal(player.masterDb, CUSTOM_BGM_MASTER_DB);
  assert.ok(env.scheduled.length > 0, "expected initial lookahead notes/bass/pad to be scheduled");

  // Switching BGM off stops immediately
  const beforeStop = env.scheduled.length;
  ctrl.sync({ active: false, paused: false, record: rec });
  assert.equal(ctrl.isActive, false);
  assert.equal(ctrl.isPaused, false);
  assert.ok(env.stopAllCount > 0, "stopping BGM must immediately stop active voices");

  // Stepping while stopped schedules nothing
  ctrl.step(600);
  assert.equal(env.scheduled.length, beforeStop);
});

test("M3.5 Chunk 44: loops with 1 full bar gap, zero overlapping notes and zero dropped notes across 2+ loops", async () => {
  const env = createFakeWebAudioHost();
  const player = new CloudMusicPlayer(env.host, {
    sampleDir: SAMPLE_DIR,
    isMusicEnabled: () => true,
  });
  await player.preload();
  const ctrl = new CustomBgmController(player);
  const rec = sampleRecord(8); // 1 bar melody -> quick 2-pass piece

  ctrl.sync({ active: true, record: rec });
  const song = ctrl.builtSong!;
  assert.ok(song);
  const barSec403 = MUSIC_BOX_SONG_SLOTS_PER_BAR * LEVEL_MUSIC_PROFILE[403].eighthSec;
  const snap0 = ctrl.snapshot();
  assert.ok(
    Math.abs(snap0.loopTotalSec - (song.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * barSec403)) < 1e-6,
    "loop total must equal 2-pass song total + 1 empty bar at saved stage BPM",
  );

  const loopTotalMs = snap0.loopTotalSec * 1000;
  // Step through loop 0 completely at 60 ms frames until loopCount reaches 1
  while (ctrl.snapshot().loopCount < 1) {
    env.advanceSec(0.06);
    ctrl.step(60);
  }
  const countAfterLoop1Start = env.scheduled.length;
  // Separate events strictly in loop 0 (scheduled before loopTotalSec - 0.5)
  const loop0Events = env.scheduled.filter(e => e.when < snap0.loopTotalSec - 0.01);
  const lastLoop0When = Math.max(...loop0Events.map(e => e.when));

  // Step through loop 1 until loopCount reaches 2
  while (ctrl.snapshot().loopCount < 2) {
    env.advanceSec(0.06);
    ctrl.step(60);
  }
  const loop1Events = env.scheduled.filter(
    e => e.when >= snap0.loopTotalSec - 0.01 && e.when < snap0.loopTotalSec * 2 - 0.01,
  );
  const firstLoop1When = Math.min(...loop1Events.map(e => e.when));

  // Verify 1-bar silent breathing room between ending chord and next bar 1 (no overlap!)
  const gapSec = firstLoop1When - lastLoop0When;
  assert.ok(
    gapSec >= barSec403,
    `expected >= 1 full bar (${barSec403.toFixed(2)}s at 403 BPM) between ending chord and next loop start, got ${gapSec.toFixed(3)}s`,
  );

  // Verify zero dropped notes: loop 1 schedules the exact same number of WebAudio events as loop 0
  assert.equal(
    loop1Events.length,
    loop0Events.length,
    `loop 1 event count (${loop1Events.length}) must match loop 0 (${loop0Events.length}) with zero dropped notes`,
  );
  assert.ok(countAfterLoop1Start > 0 && loopTotalMs > 0);
});

test("M3.5 Chunk 44: background pause silences voices; foreground resume continues at next bar downbeat", async () => {
  const env = createFakeWebAudioHost();
  const player = new CloudMusicPlayer(env.host, {
    sampleDir: SAMPLE_DIR,
    isMusicEnabled: () => true,
  });
  await player.preload();
  const ctrl = new CustomBgmController(player);
  const rec = sampleRecord(16); // 2 bars per pass -> padEvents at 0, barSec, pass2Start, pass2Start + barSec

  ctrl.sync({ active: true, record: rec });
  const song = ctrl.builtSong!;
  assert.ok(song.padEvents.length >= 4);

  // Advance mid-way into bar 0 (~0.6 s)
  for (let i = 0; i < 10; i++) {
    env.advanceSec(0.06);
    ctrl.step(60);
  }
  const barSec403 = MUSIC_BOX_SONG_SLOTS_PER_BAR * LEVEL_MUSIC_PROFILE[403].eighthSec;
  assert.ok(ctrl.snapshot().elapsedSec > 0.5 && ctrl.snapshot().elapsedSec < barSec403);

  // Background hide pauses cleanly
  ctrl.sync({ active: false, paused: true, record: rec });
  assert.equal(ctrl.isActive, false);
  assert.equal(ctrl.isPaused, true);
  const resumesBefore = env.resumeCalls;

  // Foreground show resumes context and jumps to bar 1 downbeat (padEvents[1].timeSec)
  ctrl.sync({ active: true, paused: false, record: rec });
  assert.equal(ctrl.isActive, true);
  assert.equal(ctrl.isPaused, false);
  assert.ok(env.resumeCalls > resumesBefore, "foreground resume must call resumeContext()");
  assert.ok(
    Math.abs(ctrl.snapshot().elapsedSec - song.padEvents[1].timeSec) < 1e-6,
    `expected resume at next bar (${song.padEvents[1].timeSec.toFixed(3)}s), got ${ctrl.snapshot().elapsedSec.toFixed(3)}s`,
  );
});

test("M3.5 Chunk 44: InnerAudio fallback never plays custom BGM and records fallback in debug panel", () => {
  resetCustomBgmFallbackCount();
  const fb = createFallbackOnlyHost();
  const player = new CloudMusicPlayer(fb.host, {
    sampleDir: SAMPLE_DIR,
    isMusicEnabled: () => true,
  });
  assert.equal(player.mode, "fallback");

  const ctrl = new CustomBgmController(player);
  ctrl.sync({ active: true, record: sampleRecord(8) });
  ctrl.step(600);

  assert.equal(ctrl.isActive, false, "fallback mode must never start custom BGM scheduling");
  assert.equal(fb.innerPlayCalls, 0, "fallback mode must never play InnerAudio for custom BGM");
  assert.equal(ctrl.snapshot().fallbackCount, 1);
  assert.equal(getCustomBgmFallbackCount(), 1);

  // Verify debug panel snapshot exposes the recorded custom BGM fallback count
  const dummyRows = [
    [64, 0, 0, -1],
    [64, -40, 0, -2],
  ];
  const world = createWorld(dummyRows, undefined, null, 0);
  const level: SideLevel = { id: 403, stage: 3, kind: "climb", rows: dummyRows };
  const mod = createMusicBoxPlayMod(world, level, player, () => true, true, fb.host);
  assert.equal(mod.getDebugPanelSnapshot().customBgmFallbackCount, 1);
  resetCustomBgmFallbackCount();
});

test("M3.5 Chunk 44: side4 module custom BGM playback works independently of cloudSongEnabled and uses no timers/ConvolverNode", async () => {
  disposeSide4();
  const env = createFakeWebAudioHost();
  const rec = sampleRecord(8);
  syncCustomBgm({ active: true, record: rec }, env.host);
  // Wait a microtask for sharedPlayer.preload() to complete
  await new Promise(resolve => setImmediate(resolve));
  const snap = getCustomBgmSnapshot();
  assert.ok(snap && snap.playing, "custom BGM should start playing after async sample preload");
  stepCustomBgm(120);
  assert.ok((getCustomBgmSnapshot()?.elapsedSec ?? 0) > 0);
  syncCustomBgm({ active: false, paused: false, record: rec });
  assert.equal(getCustomBgmSnapshot()?.playing, false);
  disposeSide4();

  // Static audit: no setTimeout, setInterval, or ConvolverNode calls in customBgm.ts (ignoring comments)
  const src = fs.readFileSync(path.resolve("minigame/src/side4/customBgm.ts"), "utf8")
    .replace(/\/\/[^\n]*/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  assert.equal(/\bsetTimeout\b/.test(src), false, "customBgm.ts must not use setTimeout");
  assert.equal(/\bsetInterval\b/.test(src), false, "customBgm.ts must not use setInterval");
  assert.equal(/\bConvolverNode\b|\bcreateConvolver\b/.test(src), false, "customBgm.ts must not use ConvolverNode");
});

function createRecordingCanvasAndArt() {
  const texts: string[] = [];
  const panels: { x: number; y: number; w: number; h: number; frame?: string }[] = [];
  const sprites: { key: string; x: number; y: number; w?: number; h?: number }[] = [];
  const ctx = {
    save() {},
    restore() {},
    translate() {},
    scale() {},
    fillRect() {},
    strokeText() {},
    fillText(label: string) { texts.push(label); },
    measureText(s: string) { return { width: s.length * 14 }; },
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineJoin: "round",
    font: "",
    textAlign: "center",
    textBaseline: "middle",
  } as unknown as CanvasRenderingContext2D;
  const art = {
    panel(_ctx: unknown, x: number, y: number, w: number, h: number, frame?: string) {
      panels.push({ x, y, w, h, frame });
    },
    sprite(_ctx: unknown, key: string, x: number, y: number, w?: number, h?: number) {
      sprites.push({ key, x, y, w, h });
    },
    hasSprite: () => true,
  } as unknown as Parameters<typeof drawMenu>[1];
  return { ctx, art, texts, panels, sprites };
}

test("M3.5 Chunk 44b: pause menu shows BGM row in mainline, boss, endless, side 1-3 (incl. Boss) when saved; hides without BGM or in Cloud Song", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  const eligibleStages: readonly { label: string; levelId: number; endless: boolean }[] = [
    { label: "mainline-1", levelId: 1, endless: false },
    { label: "boss-3", levelId: 3, endless: false },
    { label: "endless", levelId: 0, endless: true },
    { label: "side1-101", levelId: 101, endless: false },
    { label: "side1-boss-104", levelId: 104, endless: false },
    { label: "side2-201", levelId: 201, endless: false },
    { label: "side2-boss-204", levelId: 204, endless: false },
    { label: "side3-301", levelId: 301, endless: false },
    { label: "side3-boss-304", levelId: 304, endless: false },
  ];

  for (const stage of eligibleStages) {
    const chapter = stage.levelId > 0 ? (sideChapterForLevel(stage.levelId) ?? null) : null;
    const showWithBgm = true && isCustomBgmScene("playing", null, chapter);
    assert.equal(showWithBgm, true, `${stage.label} must be eligible for pause BGM row`);

    const box = pauseBgmBox(stage.endless);
    // Visible both when BGM is ON and when BGM is OFF (so user can re-enable in pause menu)
    for (const bgmEnabled of [true, false]) {
      const rec = createRecordingCanvasAndArt();
      drawMenu(
        rec.ctx, rec.art, "paused", 0, null, "drag", true, "normal", "mid", stage.endless,
        undefined, undefined, undefined, { show: showWithBgm, enabled: bgmEnabled },
      );
      const expectedText = bgmEnabled ? "BGM 开" : "BGM 关";
      assert.ok(rec.texts.includes(expectedText), `${stage.label} must draw "${expectedText}"`);
      const bgmPanel = rec.panels.find(p => Math.abs(p.y + p.h / 2 - box.y) < 1 && Math.abs(p.w - box.w) < 1);
      assert.equal(bgmPanel?.frame, bgmEnabled ? "ui_btn_primary" : "ui_btn_secondary");
      assert.equal(
        actionAt("paused", box.x, box.y, bubbles, false, false, null, "drag", stage.endless, false, false, false, showWithBgm),
        "toggleBgm",
        `${stage.label} pause BGM button must hit toggleBgm`,
      );
    }
  }

  // Hidden when no custom BGM is saved
  for (const endless of [false, true]) {
    const box = pauseBgmBox(endless);
    const rec = createRecordingCanvasAndArt();
    drawMenu(
      rec.ctx, rec.art, "paused", 0, null, "drag", true, "normal", "mid", endless,
      undefined, undefined, undefined, { show: false, enabled: false },
    );
    assert.equal(rec.texts.some(t => t.startsWith("BGM ")), false);
    assert.notEqual(
      actionAt("paused", box.x, box.y, bubbles, false, false, null, "drag", endless, false, false, false, false),
      "toggleBgm",
    );
  }

  // Hidden in all 3 Cloud Song stages (401, 402, 403) even when custom BGM exists
  for (const id of [401, 402, 403]) {
    const chapter = sideChapterForLevel(id) ?? null;
    assert.equal(chapter, 4);
    const show = true && isCustomBgmScene("playing", null, chapter);
    assert.equal(show, false, `Cloud Song stage ${id} must never show pause BGM row`);
  }
});

test("M3.5 Chunk 44b: pause menu BGM button never overlaps resume, difficulty, or exit buttons in drag/wheel & normal/endless", () => {
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };

  for (const scheme of ["drag", "wheel"] as const) {
    for (const endless of [false, true]) {
      const rec = createRecordingCanvasAndArt();
      drawMenu(
        rec.ctx, rec.art, "paused", 0, null, scheme, true, "normal", "mid", endless,
        undefined, undefined, undefined, { show: true, enabled: true },
      );

      const resumeBtn = rec.sprites.find(s => s.key === "txt_resume");
      const bgmBox = pauseBgmBox(endless);
      const retryBtn = rec.sprites.find(s => s.key === "txt_restart_level");
      const homeBtn = rec.sprites.find(s => s.key === "txt_home");

      assert.ok(resumeBtn, `${scheme}/${endless}: resume button missing`);
      assert.ok(homeBtn, `${scheme}/${endless}: home button missing`);
      const retryY = endless ? 735 : 827;
      if (!endless) assert.ok(retryBtn && Math.abs(retryBtn.y - retryY) < 1);
      const homeY = endless ? 849 : 941;
      assert.ok(Math.abs(homeBtn.y - homeY) < 1, `${scheme}/${endless}: expected homeY=${homeY}, got ${homeBtn.y}`);

      // Verify hit-testing resolves every button distinctly
      assert.equal(actionAt("paused", 384, resumeBtn.y, bubbles, false, false, null, scheme, endless, false, false, false, true), "resume");
      assert.equal(actionAt("paused", bgmBox.x, bgmBox.y, bubbles, false, false, null, scheme, endless, false, false, false, true), "toggleBgm");
      assert.equal(actionAt("paused", 384, retryY, bubbles, false, false, null, scheme, endless, false, false, false, true), "retry");
      assert.equal(actionAt("paused", 384, homeY, bubbles, false, false, null, scheme, endless, false, false, false, true), "title");

      // Check vertical intervals do not overlap and stay inside DESIGN_HEIGHT (1024)
      const rects: { name: string; top: number; bottom: number }[] = [
        { name: "resume", top: resumeBtn.y - 46, bottom: resumeBtn.y + 46 },
        { name: "autoJump", top: 534 - 38, bottom: 534 + 38 },
        ...(endless ? [] : [{ name: "difficulty", top: 620 - 38, bottom: 620 + 38 }]),
        { name: "bgm", top: bgmBox.y - 38, bottom: bgmBox.y + 38 },
        { name: "retry", top: retryY - 46, bottom: retryY + 46 },
        { name: "home", top: homeY - 46, bottom: homeY + 46 },
      ].sort((a, b) => a.top - b.top);

      for (let i = 1; i < rects.length; i++) {
        assert.ok(
          rects[i - 1].bottom <= rects[i].top,
          `${scheme}/${endless}: ${rects[i - 1].name} (bottom ${rects[i - 1].bottom}) overlaps ${rects[i].name} (top ${rects[i].top})`,
        );
      }
      assert.ok(rects[rects.length - 1].bottom <= DESIGN_HEIGHT, `${scheme}/${endless}: bottom button exceeds DESIGN_HEIGHT`);
    }
  }
});

test("M3.5 Chunk 44b: toggling BGM in pause syncs storage with Sound Settings and applies on resume", async () => {
  const storage = new Map<string, unknown>();
  const prevGet = wxStub.getStorageSync;
  const prevSet = wxStub.setStorageSync;
  const prevCreate = wxStub.createInnerAudioContext;
  wxStub.getStorageSync = (k: string) => storage.get(k);
  wxStub.setStorageSync = (k: string, v: unknown) => { storage.set(k, v); };
  wxStub.createInnerAudioContext = () => ({
    src: "", volume: 1, loop: false, play() {}, stop() {}, destroy() {}, onEnded() {}, onError() {},
  });

  try {
    const audio = createAudio();
    const rec = sampleRecord(8);
    audio.saveCustomBgm({ levelId: rec.levelId, savedAt: rec.savedAt, notes: rec.notes });
    assert.equal(audio.hasCustomBgm, true);
    assert.equal(audio.bgmEnabled, true);

    const env = createFakeWebAudioHost();
    const player = new CloudMusicPlayer(env.host, { sampleDir: SAMPLE_DIR, isMusicEnabled: () => true });
    await player.preload();
    const ctrl = new CustomBgmController(player);

    // Playing -> active
    ctrl.sync({ active: true, paused: false, record: audio.customBgm });
    assert.equal(ctrl.isActive, true);

    // Pause -> BGM paused
    ctrl.sync({ active: false, paused: true, record: audio.customBgm });
    assert.equal(ctrl.isActive, false);

    // Toggle BGM OFF in pause menu -> writes same customBgm storage key (synced with Sound Settings)
    audio.toggleBgm();
    assert.equal(audio.bgmEnabled, false);
    assert.equal((storage.get(CUSTOM_BGM_KEY) as CustomBgmRecord).enabled, false);
    // Re-reading from storage reflects the exact same state
    assert.equal(createAudio().bgmEnabled, false);

    // Resume with BGM OFF -> stays silent
    ctrl.sync({ active: audio.bgmEnabled, paused: false, record: audio.customBgm });
    assert.equal(ctrl.isActive, false);

    // Pause again, toggle BGM ON, then resume -> starts playing again
    audio.toggleBgm();
    assert.equal(audio.bgmEnabled, true);
    assert.equal((storage.get(CUSTOM_BGM_KEY) as CustomBgmRecord).enabled, true);
    ctrl.sync({ active: audio.bgmEnabled, paused: false, record: audio.customBgm });
    assert.equal(ctrl.isActive, true);
  } finally {
    wxStub.getStorageSync = prevGet;
    wxStub.setStorageSync = prevSet;
    wxStub.createInnerAudioContext = prevCreate;
  }
});

test("M3.5b Chunk 46 regression: real-device flow (403 -> set BGM -> toggle BGM off/on -> mainline -> re-enter 401/402/403) + cloudSongEnabled=false", async () => {
  const side4Levels = JSON.parse(
    fs.readFileSync(path.resolve("minigame/subpkg_side4/levels.json"), "utf8"),
  ).levels as SideLevel[];
  const byId = (id: number) => side4Levels.find(l => l.id === id)!;

  disposeSide4();
  const env = createFakeWebAudioHost();
  let cloudSongEnabled = true;
  let savedRecord: CustomBgmRecord | null = null;
  let bgmEnabled = false;

  // Helper simulating index.ts frame() calling syncCustomBgm() each frame
  const simulateFrameSync = (scene: string, sideMenu: number | null, sideChapter: number | null) => {
    const eligible = Boolean(savedRecord && bgmEnabled && isCustomBgmScene(scene, sideMenu, sideChapter));
    syncCustomBgm({ active: eligible, paused: false, record: savedRecord }, env.host);
  };

  // 1. Enter 403 -> land a cloud -> clear -> tap "Set as BGM"
  const level403 = byId(403);
  const w403 = createWorld(level403.rows, undefined, null, 0);
  attachSide4(w403, level403, {
    isMusicEnabled: () => cloudSongEnabled,
    isSfxEnabled: () => true,
    showDevTools: true,
    hasCustomBgm: () => savedRecord !== null,
    onSaveCustomBgm: rec => { savedRecord = { ...rec, enabled: true }; bgmEnabled = true; },
  }, env.host);
  await new Promise(resolve => setImmediate(resolve));
  const mod403 = w403.sideMod as MusicBoxPlayController;
  const normalCloud403 = w403.objects.find(o => o.type === 0)!;
  w403.player.x = normalCloud403.x + 12;
  mod403.onLand!(w403, normalCloud403);
  mod403.onClear!(w403);
  savedRecord = { ...serializeCustomBgm(mod403.recordedNotes, 403), enabled: true };
  bgmEnabled = true;

  // 2. Exit to title (custom BGM starts on sharedPlayer), toggle BGM OFF then ON, enter mainline then exit
  simulateFrameSync("title", null, null);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(getCustomBgmSnapshot()?.playing, true, "custom BGM should play on title");
  bgmEnabled = false;
  simulateFrameSync("title", null, null);
  bgmEnabled = true;
  simulateFrameSync("title", null, null);
  simulateFrameSync("playing", null, null); // mainline stage
  simulateFrameSync("title", null, null);   // back to title

  // 3. Re-enter 401, 402, 403 (with BGM ON and OFF) and verify normal cloud landing schedules live notes that are NOT killed by frame sync
  const expectedLiveLinear = Math.pow(10, MUSIC_BOX_LIVE_MASTER_DB / 20);
  for (const bgmState of [true, false]) {
    bgmEnabled = bgmState;
    for (const id of [401, 402, 403]) {
      const lv = byId(id);
      const w = createWorld(lv.rows, undefined, null, 0);
      attachSide4(w, lv, {
        isMusicEnabled: () => cloudSongEnabled,
        isSfxEnabled: () => true,
        showDevTools: true,
        hasCustomBgm: () => savedRecord !== null,
      }, env.host);
      await new Promise(resolve => setImmediate(resolve));
      // Master gain must be restored to MUSIC_BOX_LIVE_MASTER_DB (not stuck at -12 dB from custom BGM)
      assert.ok(
        Math.abs(env.masterGainLinear - expectedLiveLinear) < 1e-5,
        `stage ${id} (bgm=${bgmState}): master gain must equal MUSIC_BOX_LIVE_MASTER_DB (${expectedLiveLinear.toFixed(4)}), got ${env.masterGainLinear.toFixed(4)}`,
      );
      const mod = w.sideMod as MusicBoxPlayController;
      const cloud = w.objects.find(o => o.type === 0)!;
      w.player.x = cloud.x + 12;
      const before = env.scheduled.length;
      mod.onLand!(w, cloud);
      const afterLand = env.scheduled.slice(before);
      assert.ok(afterLand.length > 0, `stage ${id} (bgm=${bgmState}): landing must schedule note(s)`);
      // Simulate next game frame inside Cloud Song calling syncCustomBgm() as index.ts frame() does!
      const stopBefore = env.stopAllCount;
      simulateFrameSync("playing", 4, 4);
      assert.equal(env.stopAllCount, stopBefore, `stage ${id} (bgm=${bgmState}): repeated syncCustomBgm(active=false) must be idempotent`);
      assert.equal(
        afterLand.some(e => e.stoppedEarly),
        false,
        `stage ${id} (bgm=${bgmState}): next frame syncCustomBgm must NOT kill freshly scheduled Cloud Song notes via sharedPlayer.stopAll()!`,
      );

      // Clear song replay must also keep playing undisturbed across per-frame syncCustomBgm calls!
      mod.onClear!(w);
      assert.equal(mod.scheduler.playing, true, `stage ${id}: clear song must start playing`);
      const clearNotesStart = env.scheduled.length;
      for (let f = 0; f < 6; f++) {
        env.advanceSec(0.06);
        simulateFrameSync("clear", 4, 4);
        mod.stepClear!(60);
      }
      assert.equal(mod.scheduler.playing, true, `stage ${id}: per-frame syncCustomBgm must NOT stop clear replay`);
      const replayScheduled = env.scheduled.slice(clearNotesStart);
      assert.equal(
        replayScheduled.some(e => e.stoppedEarly),
        false,
        `stage ${id}: per-frame syncCustomBgm must NOT kill clear replay voices!`,
      );
    }
  }

  // 4. Case with legacy cloudSongEnabled = false and all switches off (music=false, bgm=false, sfx=false)
  cloudSongEnabled = false;
  bgmEnabled = false;
  for (const id of [401, 402, 403]) {
    const lv = byId(id);
    const wOff = createWorld(lv.rows, undefined, null, 0);
    attachSide4(wOff, lv, {
      isMusicEnabled: () => false,
      isSfxEnabled: () => false,
      showDevTools: true,
    }, env.host);
    await new Promise(resolve => setImmediate(resolve));
    const beforeOff = env.scheduled.length;
    const cloudOff = wOff.objects.find(o => o.type === 0)!;
    wOff.player.x = cloudOff.x + 12;
    (wOff.sideMod as MusicBoxPlayController).onLand!(wOff, cloudOff);
    assert.ok(env.scheduled.length > beforeOff, `stage ${id}: Cloud Song must schedule notes when cloudSongEnabled=false and all switches off`);
  }

  // 5. Idempotency of ReplayScheduler.stop() and CustomBgmController.stop()
  const env2 = createFakeWebAudioHost();
  const p2 = new CloudMusicPlayer(env2.host, { sampleDir: SAMPLE_DIR, isMusicEnabled: () => true });
  await p2.preload();
  const ctrl2 = new CustomBgmController(p2);
  ctrl2.stop();
  ctrl2.stop();
  assert.equal(env2.stopAllCount, 0, "stopping an already-stopped CustomBgmController must not invoke stopAll");
  ctrl2.sync({ active: true, record: sampleRecord(8) });
  ctrl2.stop();
  const stopsAfterFirst = env2.stopAllCount;
  assert.ok(stopsAfterFirst > 0);
  ctrl2.stop();
  ctrl2.sync({ active: false, paused: false, record: sampleRecord(8) });
  assert.equal(env2.stopAllCount, stopsAfterFirst, "repeated stop() / inactive sync must not invoke stopAll again");

  disposeSide4();
});

test("M3.5d Chunk 55: 3-stage musical identity, C4-A6 pentatonic invariant, degree colors, rhythm/intro/bar-chords, customBgm v2 round-trip & v1 legacy compat", async () => {
  // 1. Same landing sequence passed to 401/402/403 yields distinct Bar-1 intro, BPM, chord sequence, and ending arpeggio
  const sharedTimes = [0, 0.24, 0.78, 1.56, 2.70, 3.00, 3.55, 4.35, 5.50];
  const makeStageRun = (levelId: 401 | 402 | 403): MusicBoxRecordedNote[] => {
    const p = LEVEL_MUSIC_PROFILE[levelId];
    return sharedTimes.map((t, i) => ({
      midi: p.scalePoolA6[(i * 2) % p.scalePoolA6.length],
      noteName: "C5",
      octave: 5,
      cloudKind: i % 4 === 2 ? "vanish" : i % 5 === 3 ? "spring" : "normal",
      landTimeSec: t,
      startTimeSec: t,
      delayMs: 0,
      heightUnits: i * 80,
      short: i % 4 === 2,
      onBeat: i % 2 === 0,
    }));
  };

  const songs = {
    401: buildMusicBoxSong(makeStageRun(401), { levelId: 401 }),
    402: buildMusicBoxSong(makeStageRun(402), { levelId: 402 }),
    403: buildMusicBoxSong(makeStageRun(403), { levelId: 403 }),
  };

  // Distinct Bar-1 intro notes, BPM, chords, ending arpeggio across all 3 stages
  assert.notEqual(songs[401].bpm, songs[402].bpm);
  assert.notEqual(songs[402].bpm, songs[403].bpm);
  assert.notEqual(songs[401].bpm, songs[403].bpm);
  assert.deepEqual(songs[401].notes.slice(0, 4).map(n => n.midi), [...LEVEL_MUSIC_PROFILE[401].introMotif]);
  assert.deepEqual(songs[402].notes.slice(0, 4).map(n => n.midi), [...LEVEL_MUSIC_PROFILE[402].introMotif]);
  assert.deepEqual(songs[403].notes.slice(0, 4).map(n => n.midi), [...LEVEL_MUSIC_PROFILE[403].introMotif]);
  assert.notDeepEqual(songs[401].notes.slice(0, 4).map(n => n.midi), songs[402].notes.slice(0, 4).map(n => n.midi));
  assert.notDeepEqual(songs[402].notes.slice(0, 4).map(n => n.midi), songs[403].notes.slice(0, 4).map(n => n.midi));
  assert.notDeepEqual(songs[401].barChords.slice(0, 2), songs[402].barChords.slice(0, 2));
  assert.notDeepEqual(songs[402].barChords.slice(0, 2), songs[403].barChords.slice(0, 2));
  assert.notDeepEqual([...songs[401].endingChord], [...songs[402].endingChord]);
  assert.notDeepEqual([...songs[402].endingChord], [...songs[403].endingChord]);

  // 2. Every melody/intro/harmony/ending note stays strictly inside stage pentatonic scale and [C4=60, A6=93]
  for (const id of [401, 402, 403] as const) {
    const p = LEVEL_MUSIC_PROFILE[id];
    const s = songs[id];
    for (const n of s.notes) {
      assert.ok(n.midi >= SAMPLE_MIN_MIDI && n.midi <= MUSE_MAX_MIDI_A6, `stage ${id} note MIDI ${n.midi} outside C4-A6`);
      assert.equal(isInProfileScale(n.midi, p, MUSE_MAX_MIDI_A6), true, `stage ${id} note MIDI ${n.midi} outside pentatonic scale`);
      if (n.harmony) {
        assert.ok(n.harmony.midi >= SAMPLE_MIN_MIDI && n.harmony.midi <= MUSE_MAX_MIDI_A6);
        assert.equal(isInProfileScale(n.harmony.midi, p, MUSE_MAX_MIDI_A6), true);
      }
    }
    // Intro appears strictly once (Pass 1 only, never in Pass 2)
    const introOnly = s.notes.filter(n => n.pass === 1 && n.sourceIndex === undefined);
    assert.equal(introOnly.length, 4);
    assert.equal(s.notes.filter(n => n.pass === 2 && n.sourceIndex === undefined).length, 0);

    // 3. Degree-based color mapping across all 3 stages: degree k always maps to MUSE_DEGREE_COLORS[k]
    for (let deg = 0; deg < 5; deg++) {
      const midi = p.layerMidis[0][deg];
      assert.equal(museColorForMidi(midi, p).hex, MUSE_DEGREE_COLORS[deg].hex, `stage ${id} degree ${deg} color mismatch`);
    }
  }

  // 4. Quantization produces all 4 durations (1, 2, 3, 4) and chords switch strictly every 8 eighths
  const e401 = LEVEL_MUSIC_PROFILE[401].eighthSec;
  const qCheck = quantizeLandingDurations([
    { midi: 72, noteName: "C5", octave: 5, cloudKind: "normal", landTimeSec: 0, startTimeSec: 0, delayMs: 0, heightUnits: 0, short: false },
    { midi: 74, noteName: "D5", octave: 5, cloudKind: "normal", landTimeSec: 1 * e401, startTimeSec: 1 * e401, delayMs: 0, heightUnits: 10, short: false },
    { midi: 76, noteName: "E5", octave: 5, cloudKind: "normal", landTimeSec: 3 * e401, startTimeSec: 3 * e401, delayMs: 0, heightUnits: 20, short: false },
    { midi: 79, noteName: "G5", octave: 5, cloudKind: "normal", landTimeSec: 6 * e401, startTimeSec: 6 * e401, delayMs: 0, heightUnits: 30, short: false },
    { midi: 81, noteName: "A5", octave: 5, cloudKind: "normal", landTimeSec: 10 * e401, startTimeSec: 10 * e401, delayMs: 0, heightUnits: 40, short: false },
  ], e401);
  assert.deepEqual([...qCheck], [1, 2, 3, 4, 2]);

  // 5. customBgm v2 round-trip (4-tuples [midi, kind, onBeat, dur] <= 2 KB) preserves stage profile & rhythm
  for (const id of [401, 402, 403] as const) {
    const p = LEVEL_MUSIC_PROFILE[id];
    const run = makeStageRun(id);
    const saved = serializeCustomBgm(run, id, 1700000100000 + id);
    assert.equal(saved.levelId, id);
    assert.ok(JSON.stringify({ enabled: true, ...saved }).length <= CUSTOM_BGM_MAX_BYTES);
    assert.ok(saved.notes.every(tuple => tuple.length === 4 && tuple[3] >= 1 && tuple[3] <= 4));

    const env = createFakeWebAudioHost();
    const player = new CloudMusicPlayer(env.host, { sampleDir: SAMPLE_DIR, isMusicEnabled: () => true });
    await player.preload();
    const ctrl = new CustomBgmController(player);
    ctrl.sync({ active: true, record: { enabled: true, ...saved } });

    const rebuilt = ctrl.builtSong!;
    assert.ok(rebuilt);
    assert.equal(rebuilt.bpm, p.bpm, `stage ${id} customBgm must rebuild at stage BPM ${p.bpm}`);
    assert.deepEqual(rebuilt.notes.slice(0, 4).map(n => n.midi), [...p.introMotif]);
    assert.deepEqual([...rebuilt.endingChord], [...p.endingChord]);
    assert.equal(rebuilt.barChords[0], p.chords[0]);
    assert.deepEqual(
      rebuilt.pass1Notes.map(n => n.durationSlots),
      saved.notes.map(t => t[3]),
      `stage ${id} customBgm v2 must preserve quantized durations`,
    );
    const expectedBarSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * p.eighthSec;
    assert.ok(Math.abs(ctrl.snapshot().loopTotalSec - (rebuilt.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * expectedBarSec)) < 1e-6);
    player.dispose();
  }

  // 6. Legacy v1 3-tuple customBgm compatibility: duration defaults to 1, still uses levelId profile, zero error, never clears storage
  const storage = new Map<string, unknown>();
  const legacyV1: CustomBgmRecord = {
    enabled: true,
    levelId: 402,
    savedAt: 1699999999999,
    notes: [
      [67, 0, 1],
      [69, 1, 0],
      [71, 2, 0],
      [74, 0, 1],
    ],
  };
  storage.set(CUSTOM_BGM_KEY, legacyV1);
  const prevGet = wxStub.getStorageSync;
  const prevSet = wxStub.setStorageSync;
  const prevCreate = wxStub.createInnerAudioContext;
  wxStub.getStorageSync = (k: string) => storage.get(k);
  wxStub.setStorageSync = (k: string, v: unknown) => { storage.set(k, v); };
  wxStub.createInnerAudioContext = () => ({
    src: "", volume: 1, loop: false, play() {}, stop() {}, destroy() {}, onEnded() {}, onError() {},
  });
  try {
    const audio = createAudio();
    assert.equal(audio.hasCustomBgm, true, "legacy v1 3-tuple record must load without clearing storage");
    assert.equal(audio.bgmEnabled, true);
    assert.deepEqual(storage.get(CUSTOM_BGM_KEY), legacyV1, "reading legacy v1 record must never wipe storage");

    const restoredV1 = deserializeCustomBgmNotes(audio.customBgm!.notes, audio.customBgm!.levelId);
    assert.equal(restoredV1.length, 4);
    assert.deepEqual(restoredV1.map(n => n.durationSlots), [1, 1, 1, 1], "legacy v1 missing duration must default to 1 eighth");

    const env = createFakeWebAudioHost();
    const player = new CloudMusicPlayer(env.host, { sampleDir: SAMPLE_DIR, isMusicEnabled: () => true });
    await player.preload();
    const ctrl = new CustomBgmController(player);
    ctrl.sync({ active: true, record: audio.customBgm });
    const rebuiltV1 = ctrl.builtSong!;
    assert.equal(rebuiltV1.bpm, LEVEL_MUSIC_PROFILE[402].bpm, "legacy v1 must use levelId 402 profile BPM");
    assert.deepEqual([...rebuiltV1.endingChord], [...LEVEL_MUSIC_PROFILE[402].endingChord]);
    assert.equal(rebuiltV1.totalMelodySlots, 4, "legacy v1 4 notes × duration 1 = 4 slots");
    player.dispose();
  } finally {
    wxStub.getStorageSync = prevGet;
    wxStub.setStorageSync = prevSet;
    wxStub.createInnerAudioContext = prevCreate;
  }
});
