import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import {
  isDevOnlySideStage, nextSideLevel, recordSideClear, restoreSideProgress, visibleSideStageIds,
} from "../minigame/src/core/sideChapters.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import {
  ACCENT_DB, assignMuseCloudDegrees, buildMusicBoxSong, CloudMusicPlayer, computeMusicBoxSnap,
  dbToGain, isMusicBoxOnBeat, isPentatonicInRange, isPentatonicPc, MUSE_DEGREE_COLORS,
  MUSE_MAX_MIDI_A6, MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC, MUSIC_BOX_BGM_ATTEN_DB,
  MUSIC_BOX_BGM_BASE_VOL, MUSIC_BOX_BPM, MUSIC_BOX_DELAY_FEEDBACK, MUSIC_BOX_DELAY_SEC,
  MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_CHORD,
  MUSIC_BOX_LAYER_ROOT_DB, MUSIC_BOX_LAYER_ROOT_MIDI, MUSIC_BOX_PAD_VOICING, MUSIC_BOX_PENTATONIC,
  MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC, MUSIC_BOX_SONG_PAD_DB,
  MUSIC_BOX_SONG_PASS_GAP_SLOTS, MUSIC_BOX_SONG_SLOTS_PER_BAR, MUSIC_BOX_SONG_VANISH_DB, MUSIC_BOX_SONG_VANISH_DURATION_SEC,
  MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC, museColorForDegree, NEUTRAL_CLOUD_COLOR, REPLAY_UI,
  replayButtonRect, ReplayScheduler, resolveMusicBoxPitch, resolveMusicBoxRepeat,
  resolvePentatonicThird, resolveSpringArpeggio,
} from "../minigame/src/music/index.ts";
import type {
  InnerAudioLike, MusicBoxRecordedNote, MusicHost, SongScoreData, WebAudioBiquadFilterLike,
  WebAudioBufferLike, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioDelayLike,
  WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import { showsDevTools } from "../minigame/src/platform/devTools.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createLadderPlayMod } from "../minigame/src/side4/ladderPlay.ts";
import {
  formatMelodyLogEntry, MUSIC_BOX_CLEAR_UI, musicBoxPhaseStatusText, pitchBarHeightPx,
  resolveMusicBoxPlaybackCursor,
} from "../minigame/src/side4/musicBoxClearUi.ts";
import { DEBUG_PANEL_UI, debugSwitchOptionRect } from "../minigame/src/side4/musicBoxPanel.ts";
import { createMusicBoxPlayMod, resetMusicBoxSessionSettings } from "../minigame/src/side4/musicBoxPlay.ts";
import type { MusicBoxLevelMeta } from "../minigame/src/side4/musicBoxPlay.ts";
import { createSongPlayMod } from "../minigame/src/side4/songPlay.ts";
import { buildLevel403, verifyNoDoubleJumpRoute } from "../tools/levels/design_side4.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawSideHub, drawSideMenu, sideActionAt } = await import("../minigame/src/scenes/side.ts");
Reflect.deleteProperty(globalThis, "wx");

const side4Levels = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};
const level403 = side4Levels.levels.find(entry => entry.id === 403)!;
const meta403 = level403.side4 as MusicBoxLevelMeta;

test("M3.4f Chunk 27: 403 is procedurally generated (~2300 height, normal/vanish/spring only, zero enemies, 3 test scenes) and passes all level rules", () => {
  assert.ok(level403, "level 403 must exist in subpkg_side4/levels.json");
  assert.equal(level403.stage, 3);
  assert.equal(level403.kind, "climb");
  assert.equal(meta403.mode, "musicbox");

  // Reproducible byte-for-byte from design_side4.ts
  const rebuilt = buildLevel403().level;
  assert.equal(JSON.stringify(rebuilt), JSON.stringify(level403));

  // Height close to 401 (~2300 units)
  const startRow = level403.rows.find(r => r[2] === OBJECT.platform && r[3] === MARKER.start)!;
  const goalRows = level403.rows.filter(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);
  assert.ok(startRow);
  assert.equal(goalRows.length, 5);
  const height = startRow[1] - goalRows[0][1];
  assert.ok(height >= 2150 && height <= 2450, `403 height ${height} should be ~2300`);

  // Only normal/vanish/spring clouds (+ flags/stars), zero enemies, zero spikes/boosts/rings
  const allowedTypes = new Set<number>([
    OBJECT.platform, OBJECT.vanish, OBJECT.spring, OBJECT.checkpointFlag, OBJECT.medal, OBJECT.finishFlag,
  ]);
  for (const row of level403.rows) {
    assert.ok(!isEnemy(row[2]), `403 must not contain enemies (found type ${row[2]})`);
    assert.ok(allowedTypes.has(row[2]), `403 uses disallowed object type ${row[2]}`);
  }

  // LEVELS.md spacing rules along mainPathRows: dy <= 68 (<= 96 after spring), |dx| <= 60
  const mainRows = meta403.mainPathRows!;
  assert.ok(mainRows.length >= 40);
  for (let i = 1; i < mainRows.length; i++) {
    const prev = level403.rows[mainRows[i - 1]];
    const cur = level403.rows[mainRows[i]];
    const dy = prev[1] - cur[1];
    const dx = Math.abs(cur[0] - prev[0]);
    const maxDy = prev[2] === OBJECT.spring ? 96 : 68;
    assert.ok(dy > 0 && dy <= maxDy, `step ${i}: dy=${dy} exceeds max ${maxDy}`);
    assert.ok(dx <= 60, `step ${i}: dx=${dx} exceeds 60`);
  }

  // Three intentional test scenes: wide normal shelf, consecutive vanish chain, consecutive spring chain
  const wideRows = meta403.sections!.widePlatformRows!;
  const vanishRows = meta403.sections!.vanishChainRows!;
  const springRows = meta403.sections!.springChainRows!;
  assert.ok(wideRows.length >= 3, "must have a wide normal cloud platform");
  const wideY = level403.rows[wideRows[0]][1];
  assert.ok(wideRows.every(r => level403.rows[r][2] === OBJECT.platform && level403.rows[r][1] === wideY));
  assert.ok(vanishRows.length >= 4, "must have consecutive vanishing clouds");
  assert.ok(vanishRows.every(r => level403.rows[r][2] === OBJECT.vanish));
  assert.ok(springRows.length >= 4, "must have consecutive springs");
  assert.ok(springRows.every(r => level403.rows[r][2] === OBJECT.spring));

  // Clearable without double jump for all 4 characters and passes star reachability audit
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const route = verifyNoDoubleJumpRoute(level403.rows, mainRows, ch);
    assert.equal(route.cleared, true, `char ${ch} failed 403 no-double-jump route`);
    assert.equal(route.damageTaken, false);
    assert.equal(route.fellOut, false);
  }
  const audit = auditLevel({ id: 403, rows: level403.rows });
  assert.equal(audit.goalReachable, true);
  assert.equal(audit.unreachable.length, 0);
});

test("M3.4f Chunk 27: 403 entry is hidden in release builds (showsDevTools), visible in develop/trial, excluded from progress/stars/unlocks, and uses neutral clouds", () => {
  // Release vs develop/trial visibility via showsDevTools
  const releaseFlag = showsDevTools("release", false);
  const trialFlag = showsDevTools("trial", false);
  const devFlag = showsDevTools("develop", false);
  assert.equal(releaseFlag, false);
  assert.equal(trialFlag, true);
  assert.equal(devFlag, true);

  assert.deepEqual([...visibleSideStageIds(4, releaseFlag)], [401, 402]);
  assert.deepEqual([...visibleSideStageIds(4, trialFlag)], [401, 402, 403]);
  assert.deepEqual([...visibleSideStageIds(4, devFlag)], [401, 402, 403]);
  assert.equal(isDevOnlySideStage(403), true);

  // Stage menu hides row 3 (403) in release and shows it in develop/trial
  const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawSideMenu>[1];
  const progress4 = restoreSideProgress({}, 4);
  const releaseLabels: string[] = [];
  const devLabels: string[] = [];
  drawSideMenu(canvasMock({ fillText: t => releaseLabels.push(t) }), art, true, 0, progress4, null, 4, releaseFlag);
  drawSideMenu(canvasMock({ fillText: t => devLabels.push(t) }), art, true, 0, progress4, null, 4, devFlag);
  assert.ok(!releaseLabels.some(t => t.includes("音乐盒")), "release stage menu must not show 403");
  assert.ok(devLabels.includes("3 · 音乐盒"), "dev/trial stage menu must show 403");
  assert.equal(sideActionAt(384, 565, true, 4, releaseFlag), undefined);
  assert.equal(sideActionAt(384, 565, true, 4, devFlag), 403);

  // Side hub completion counts only 401 & 402 (never 403); nextSideLevel after 402 is null
  const hubLabels: string[] = [];
  const state = (chapter: 1 | 2 | 3 | 4) => ({ unlocked: chapter === 4, progress: restoreSideProgress({}, chapter) });
  drawSideHub(canvasMock({ fillText: t => hubLabels.push(t) }), art, state, true);
  assert.ok(hubLabels.includes("已通 0/2"), "Side 4 completion denominator must stay 2 (excluding 403)");
  assert.equal(nextSideLevel(progress4, 402), null);
  recordSideClear(progress4, 403, { crowns: 3, total: 99999 });
  assert.equal(progress4[403], undefined);

  // Mode M uses Muse fixed cloud coloring by default; Mode A keeps neutral cloud coloring
  const host: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext: () => ({
      src: "", volume: 1, play() {}, stop() {}, onEnded() {}, onError() {},
    }),
    readSampleBinary: () => null,
  };
  const player = new CloudMusicPlayer(host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true);
  const museTints: unknown[] = [];
  const row0 = meta403.mainPathRows![0];
  const drawnM = mod.drawCloud?.(
    canvasMock(),
    { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => museTints.push(eff) },
    world.objects[row0],
    100,
    100,
  );
  assert.equal(drawnM, true);
  assert.deepEqual(museTints, [museColorForDegree(mod.cloudDegrees.get(row0)!).rgb]);

  mod.setPitchMode("A");
  const neutralTints: unknown[] = [];
  const drawnA = mod.drawCloud?.(
    canvasMock(),
    { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => neutralTints.push(eff) },
    world.objects[row0],
    100,
    100,
  );
  assert.equal(drawnA, true);
  assert.deepEqual(neutralTints, [NEUTRAL_CLOUD_COLOR.rgb]);
  resetMusicBoxSessionSettings();
  player.dispose();
});

interface RecordedWebVoice {
  midi: number | null; // null = synthesized click
  gain: number;
  startTime: number;
  stopTime: number | null;
  loop: boolean;
  rate: number;
  ramps: { target: number; endTime: number }[];
}

function createMusicBoxFakeHost() {
  let now = 1.0;
  const voices: RecordedWebVoice[] = [];
  const bgmInstances: { src: string; volume: number; loop: boolean; playing: boolean; paused: boolean }[] = [];
  const delays: { delayTime: number; maxDelayTime: number }[] = [];
  const gains: { value: number; connectedTo: unknown[] }[] = [];
  let filterCount = 0;

  const ctx: WebAudioContextLike = {
    get currentTime() { return now; },
    state: "running",
    sampleRate: 44100,
    destination: { kind: "dest" },
    resume() {},
    close() {},
    createBuffer(_ch: number, length: number, sampleRate: number): WebAudioBufferLike {
      const data = new Float32Array(length);
      return { length, sampleRate, getChannelData: () => data };
    },
    createBiquadFilter(): WebAudioBiquadFilterLike {
      filterCount++;
      let freq = 1000;
      const node: WebAudioBiquadFilterLike = {
        type: "highpass",
        frequency: {
          get value() { return freq; },
          set value(v: number) { freq = v; },
          setValueAtTime(v: number) { freq = v; },
        },
        connect() {},
        disconnect() {},
      };
      return node;
    },
    createDelay(maxDelayTime = 1): WebAudioDelayLike {
      const rec = { delayTime: 0, maxDelayTime };
      delays.push(rec);
      return {
        delayTime: {
          get value() { return rec.delayTime; },
          set value(v: number) { rec.delayTime = v; },
          setValueAtTime(v: number) { rec.delayTime = v; },
        },
        connect() {},
        disconnect() {},
      };
    },
    createGain(): WebAudioGainLike {
      const entry = { value: 1, connectedTo: [] as unknown[], ramps: [] as { target: number; endTime: number }[] };
      gains.push(entry);
      const node: WebAudioGainLike & { _entry?: typeof entry } = {
        _entry: entry,
        gain: {
          get value() { return entry.value; },
          set value(v: number) { entry.value = v; },
          setValueAtTime(v: number) { entry.value = v; },
          linearRampToValueAtTime(v: number, t: number) { entry.ramps.push({ target: v, endTime: t }); },
        },
        connect(dest) { entry.connectedTo.push(dest); },
        disconnect() {},
      };
      return node;
    },
    createBufferSource(): WebAudioBufferSourceLike {
      let rate = 1;
      let destGain: { _entry?: { value: number; ramps: { target: number; endTime: number }[] } } | null = null;
      let rec: RecordedWebVoice | null = null;
      const src: WebAudioBufferSourceLike = {
        buffer: null,
        loop: false,
        playbackRate: {
          get value() { return rate; },
          set value(v: number) { rate = v; },
          setValueAtTime(v: number) { rate = v; },
        },
        connect(dest) {
          if (dest && typeof dest === "object" && "_entry" in dest) {
            destGain = dest as typeof destGain;
          }
        },
        disconnect() {},
        start(when = 0) {
          const buf = src.buffer as { midi?: number } | null;
          const midi = typeof buf?.midi === "number" ? Math.round(buf.midi + 12 * Math.log2(rate)) : null;
          rec = {
            midi,
            gain: destGain?._entry?.value ?? 1,
            startTime: when,
            stopTime: null,
            loop: Boolean(src.loop),
            rate,
            ramps: destGain?._entry?.ramps ? [...destGain._entry.ramps] : [],
          };
          voices.push(rec);
        },
        stop(when?: number) {
          if (rec && when !== undefined) rec.stopTime = when;
        },
      };
      return src;
    },
    decodeAudioData(data: ArrayBuffer) {
      return Promise.resolve({ midi: new Uint8Array(data)[0] });
    },
  };

  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext(): InnerAudioLike {
      const state = { src: "", volume: 1, loop: false, playing: false, paused: true };
      bgmInstances.push(state);
      return {
        get src() { return state.src; },
        set src(v: string) { state.src = v; },
        get volume() { return state.volume; },
        set volume(v: number) { state.volume = v; },
        get loop() { return state.loop; },
        set loop(v: boolean) { state.loop = v; },
        get paused() { return state.paused; },
        play() { state.playing = true; state.paused = false; },
        pause() { state.playing = false; state.paused = true; },
        stop() { state.playing = false; state.paused = true; },
        destroy() { state.playing = false; state.paused = true; },
        onEnded() {},
        onError() {},
      };
    },
    readSampleBinary(path: string) {
      const m = /n(\d+)\.mp3$/.exec(path);
      return m ? new Uint8Array([Number(m[1])]).buffer : null;
    },
  };

  return {
    host,
    voices,
    bgmInstances,
    delays,
    gains,
    get filterCount() { return filterCount; },
    setTime(t: number) { now = t; },
  };
}

test("M3.4f Chunk 28: all 3 pitch modes (A/B/C) strictly output C-major pentatonic in C4–C6", () => {
  assert.deepEqual([...MUSIC_BOX_PENTATONIC], [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]);
  const startY = 2400;
  const goalY = 128;

  for (const mode of ["A", "B", "C"] as const) {
    const seen = new Set<number>();
    for (let row = 0; row < 60; row++) {
      const y = startY - Math.round((row / 59) * (startY - goalY));
      for (let x = 0; x <= 128; x += 16) {
        const midi = resolveMusicBoxPitch({ mode, x, y, rowIndex: row, startY, goalY });
        assert.ok(isPentatonicInRange(midi), `mode ${mode} emitted non-pentatonic or out-of-range MIDI ${midi}`);
        seen.add(midi);
      }
    }
    assert.ok(seen.size >= 8, `mode ${mode} should cover the pentatonic range (saw ${seen.size} pitches)`);
  }

  // Mode A segment bounds: seg 1 in C4-A4, seg 2 in C5-A5, seg 3 in E5-C6
  const lowA = resolveMusicBoxPitch({ mode: "A", x: 10, y: startY, rowIndex: 0, startY, goalY });
  const midA = resolveMusicBoxPitch({ mode: "A", x: 10, y: startY - 1100, rowIndex: 10, startY, goalY });
  const highA = resolveMusicBoxPitch({ mode: "A", x: 120, y: goalY, rowIndex: 50, startY, goalY });
  assert.equal(lowA, 60);  // C4
  assert.equal(midA, 72);  // C5
  assert.equal(highA, 84); // C6

  // Mode B linear height: bottom = C4, top = C6, monotonic non-decreasing as height increases
  let prevB = 0;
  for (let y = startY; y >= goalY; y -= 50) {
    const m = resolveMusicBoxPitch({ mode: "B", x: 64, y, rowIndex: 0, startY, goalY });
    assert.ok(m >= prevB, `mode B must be monotonic with height (${m} < ${prevB})`);
    prevB = m;
  }
  assert.equal(resolveMusicBoxPitch({ mode: "B", x: 64, y: startY, rowIndex: 0, startY, goalY }), 60);
  assert.equal(resolveMusicBoxPitch({ mode: "B", x: 64, y: goalY, rowIndex: 0, startY, goalY }), 84);
});

test("M3.4f Chunk 28: default 0 ms latency, 32nd/16th snap wait <= grid length, vanish envelope+click, spring 4-note arp <= C6, repeat attenuation & reset, and BGM/drone/DelayNode switches", async () => {
  resetMusicBoxSessionSettings();
  assert.equal(MUSIC_BOX_BPM, 116);
  assert.ok(Math.abs(MUSIC_BOX_32ND_SEC - 60 / 116 / 8) < 1e-9);
  assert.ok(Math.abs(MUSIC_BOX_16TH_SEC - 60 / 116 / 4) < 1e-9);

  // Snap wait bounds across 100 arbitrary timestamps
  for (const mode of ["off", "32nd", "16th"] as const) {
    const maxWait = mode === "off" ? 0 : mode === "32nd" ? MUSIC_BOX_32ND_SEC : MUSIC_BOX_16TH_SEC;
    for (let i = 0; i < 100; i++) {
      const t = 1.0 + i * 0.0371;
      const snap = computeMusicBoxSnap(t, 1.0, mode);
      assert.ok(snap.delaySec >= 0 && snap.delaySec <= maxWait + 1e-9,
        `snap ${mode} delay ${snap.delaySec} exceeded grid ${maxWait}`);
      if (mode === "off") assert.equal(snap.whenSec, t);
    }
  }

  // Spring arpeggio caps strictly at C6 (84)
  assert.deepEqual([...resolveSpringArpeggio(60)], [60, 62, 64, 67]);
  assert.deepEqual([...resolveSpringArpeggio(76)], [76, 79, 81, 84]);
  assert.deepEqual([...resolveSpringArpeggio(79)], [79, 81, 84]);
  assert.deepEqual([...resolveSpringArpeggio(84)], [84]);
  for (const base of MUSIC_BOX_PENTATONIC) {
    const arp = resolveSpringArpeggio(base);
    assert.ok(arp.length >= 1 && arp.length <= 4);
    assert.ok(arp.every(m => isPentatonicInRange(m)));
    for (let i = 1; i < arp.length; i++) assert.ok(arp[i] > arp[i - 1]);
  }

  // Anti-noise repeat helper: -3 dB steps to -12 dB floor, alternates root and upper fifth (pentatonic C4-C6)
  const r0 = resolveMusicBoxRepeat(60, 0);
  const r1 = resolveMusicBoxRepeat(60, 1);
  const r2 = resolveMusicBoxRepeat(60, 2);
  const r3 = resolveMusicBoxRepeat(60, 3);
  const r4 = resolveMusicBoxRepeat(60, 4);
  const r5 = resolveMusicBoxRepeat(60, 5);
  assert.deepEqual(r0, { midi: 60, dbDelta: 0 });
  assert.deepEqual(r1, { midi: 67, dbDelta: -3 }); // G4 = perfect 5th above C4
  assert.deepEqual(r2, { midi: 60, dbDelta: -6 });
  assert.deepEqual(r3, { midi: 67, dbDelta: -9 });
  assert.deepEqual(r4, { midi: 60, dbDelta: -12 });
  assert.deepEqual(r5, { midi: 67, dbDelta: -12 }); // clamped at -12 dB
  for (const base of MUSIC_BOX_PENTATONIC) {
    for (let s = 0; s <= 5; s++) {
      assert.ok(isPentatonicInRange(resolveMusicBoxRepeat(base, s).midi));
    }
  }

  // Full controller integration on level 403
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host);
  world.sideMod = mod;

  // Verify M3.4g Muse default switch states: Mode M, A6 cap, 16th snap, BGM muted, C3 drone ON, echo ON, IV bass F
  assert.deepEqual(mod.settings, {
    pitchMode: "M",
    octaveCap: "A6",
    snapMode: "16th",
    bgmMode: "mute",
    droneEnabled: true,
    echoEnabled: true,
    ivBassMode: "F",
  });
  assert.equal(fake.bgmInstances.length, 0, "default muted BGM must not start InnerAudio");
  assert.equal(fake.delays.length, 1, "default echo ON must wire WebAudio DelayNode");
  assert.ok(fake.voices.some(v => v.loop && v.midi === 48 && Math.abs(v.gain - dbToGain(MUSIC_BOX_DRONE_DB)) < 1e-6));

  // Switch to M3.4f comparison profile (Mode A, snap off, echo off, drone off, BGM -12 dB) to verify all comparison modes
  mod.setPitchMode("A");
  mod.setSnapMode("off");
  mod.setEchoEnabled(false);
  mod.setDroneEnabled(false);
  mod.setBgmMode("-12db");
  assert.equal(fake.bgmInstances.length, 1);
  assert.equal(fake.bgmInstances[0].playing, true);
  assert.ok(Math.abs(fake.bgmInstances[0].volume - MUSIC_BOX_BGM_BASE_VOL * dbToGain(MUSIC_BOX_BGM_ATTEN_DB)) < 1e-6);

  // 1. Mode A + snap off normal cloud landing -> exact 0 ms latency, 0 dB (+ C3 layer root pluck on new highest row)
  const normalObj = world.objects[meta403.mainPathRows![0]];
  fake.voices.length = 0;
  fake.setTime(2.137);
  world.player.x = 12; // left bin -> C4 (60)
  mod.onLand!(world, normalObj);
  const m0 = fake.voices.find(v => v.midi === 60)!;
  assert.ok(m0);
  assert.equal(m0.startTime, 2.137);
  assert.ok(Math.abs(m0.gain - 1) < 1e-6);

  // 2. Repeated landings on the SAME cloud (off-beat timestamps) -> -3, -6, -9, -12, -12 dB & alternating C4/G4; different cloud resets
  const expectedDbs = [-3, -6, -9, -12, -12];
  const expectedMidis = [67, 60, 67, 60, 67];
  for (let i = 0; i < expectedDbs.length; i++) {
    fake.voices.length = 0;
    // Choose timestamps strictly > 40 ms off nearest 16th grid from 2.137 (offset +0.065 + i * 0.51724 = half a 16th off)
    fake.setTime(2.137 + 0.065 + i * 0.51724);
    mod.onLand!(world, normalObj);
    const repVoice = fake.voices.find(v => v.midi === expectedMidis[i])!;
    assert.ok(repVoice, `repeat ${i}: expected midi ${expectedMidis[i]}`);
    assert.ok(Math.abs(repVoice.gain - dbToGain(expectedDbs[i])) < 1e-6);
  }
  const otherNormalObj = world.objects[meta403.mainPathRows![1]];
  fake.voices.length = 0;
  fake.setTime(2.137 + 0.065 + 6 * 0.51724);
  mod.onLand!(world, otherNormalObj);
  const resetVoice = fake.voices.find(v => v.midi !== null && v.midi >= 60)!;
  assert.ok(Math.abs(resetVoice.gain - 1) < 1e-6, "landing on a different cloud must reset repeat attenuation");

  // 3. Vanishing cloud (off-beat) -> -6 dB, ~120 ms truncated + fadeout + white-noise click
  const vanishObj = world.objects[meta403.sections!.vanishChainRows![0]];
  fake.voices.length = 0;
  const filtersBefore = fake.filterCount;
  const vanishTime = 2.137 + 0.065 + 8 * 0.51724;
  fake.setTime(vanishTime);
  mod.onLand!(world, vanishObj);
  const noteVoice = fake.voices.find(v => v.midi !== null && v.midi >= 60)!;
  const clickVoice = fake.voices.find(v => v.midi === null)!;
  assert.ok(noteVoice && clickVoice, "vanishing cloud must emit truncated melody note + click");
  assert.equal(noteVoice.startTime, vanishTime);
  assert.ok(Math.abs(noteVoice.gain - dbToGain(MUSIC_BOX_VANISH_DB)) < 1e-6);
  assert.ok(noteVoice.stopTime !== null && Math.abs((noteVoice.stopTime - noteVoice.startTime) - (MUSIC_BOX_VANISH_DURATION_SEC + 0.01)) < 1e-6);
  assert.ok(noteVoice.ramps.some(r => Math.abs(r.endTime - (vanishTime + MUSIC_BOX_VANISH_DURATION_SEC)) < 1e-6));
  assert.ok(fake.filterCount > filtersBefore, "vanish shatter click must pass through highpass filter");

  // 4. Spring cloud (off-beat) -> 4-note ascending pentatonic arpeggio, 70 ms stagger, <= C6 in Mode A
  const springObj = world.objects[meta403.sections!.springChainRows![0]];
  fake.voices.length = 0;
  const springTime = 2.137 + 0.065 + 10 * 0.51724;
  fake.setTime(springTime);
  world.player.x = 12;
  mod.onLand!(world, springObj);
  const arpVoices = fake.voices.filter(v => v.midi !== null && v.midi >= 60);
  assert.ok(arpVoices.length >= 2 && arpVoices.length <= 4);
  for (let i = 0; i < arpVoices.length; i++) {
    assert.ok(isPentatonicInRange(arpVoices[i].midi!));
    assert.ok(Math.abs(arpVoices[i].startTime - (springTime + i * MUSIC_BOX_SPRING_STAGGER_SEC)) < 1e-6);
    if (i > 0) assert.ok(arpVoices[i].midi! > arpVoices[i - 1].midi!);
  }

  // 5. Debug switches: BGM original/mute, drone C3 at -18 dB, DelayNode echo (0.388 s, fb 0.25, wet -12 dB)
  mod.setBgmMode("original");
  assert.ok(Math.abs(fake.bgmInstances[0].volume - MUSIC_BOX_BGM_BASE_VOL) < 1e-6);
  mod.setBgmMode("mute");
  assert.equal(fake.bgmInstances[0].playing, false);

  fake.voices.length = 0;
  mod.setDroneEnabled(true);
  const droneVoices = fake.voices.filter(v => v.loop);
  assert.equal(droneVoices.length, 1, "Muse drone pad loops C3 tonic");
  assert.deepEqual(droneVoices.map(v => v.midi), [48]);
  assert.ok(droneVoices.every(v => Math.abs(v.gain - dbToGain(MUSIC_BOX_DRONE_DB)) < 1e-6));
  mod.setDroneEnabled(false);

  mod.setEchoEnabled(true);
  assert.equal(fake.delays.length, 1, "echo must use WebAudio DelayNode (not ConvolverNode)");
  assert.ok(Math.abs(fake.delays[0].delayTime - MUSIC_BOX_DELAY_SEC) < 1e-6);
  assert.ok(fake.gains.some(g => Math.abs(g.value - MUSIC_BOX_DELAY_FEEDBACK) < 1e-6));
  assert.ok(fake.gains.some(g => Math.abs(g.value - dbToGain(MUSIC_BOX_DELAY_WET_DB)) < 1e-6));
  mod.setEchoEnabled(false);

  // Mode C draws colored clouds instead of neutral gray
  mod.setPitchMode("C");
  const modeCTints: unknown[] = [];
  mod.drawCloud?.(
    canvasMock(),
    { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => modeCTints.push(eff) },
    normalObj, 100, 100,
  );
  assert.equal(modeCTints.length, 1);
  assert.notDeepEqual(modeCTints[0], NEUTRAL_CLOUD_COLOR.rgb);

  mod.disposeBgm();
  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4f Chunk 29: end-of-run composition aligns to 116 BPM 8th-note grid, cycles C-Am-F-G with beat 1 root / beat 3 fifth, accents bar downbeats +3 dB, preserves short vanish notes, ends on C4-E4-G4-C5, and handles 200+ notes cleanly", async () => {
  resetMusicBoxSessionSettings();
  const makeRec = (idx: number, midi: number, kind: "normal" | "vanish" | "spring" = "normal"): MusicBoxRecordedNote => ({
    midi,
    noteName: "C4",
    octave: 4,
    cloudKind: kind,
    // Intentionally chaotic original landing timestamps to prove song ignores original timing
    landTimeSec: idx * 0.73 + (idx % 3) * 0.41,
    startTimeSec: idx * 0.73 + (idx % 3) * 0.41,
    delayMs: 0,
    heightUnits: idx * 30,
    short: kind === "vanish",
  });

  // 1. 40 notes = 5 full bars (C, Am, F, G, C), including vanish & spring notes
  const seq40: MusicBoxRecordedNote[] = Array.from({ length: 40 }, (_, i) => {
    const midi = MUSIC_BOX_PENTATONIC[i % MUSIC_BOX_PENTATONIC.length];
    const kind = i % 7 === 3 ? "vanish" : i % 11 === 5 ? "spring" : "normal";
    return makeRec(i, midi, kind);
  });

  const song = buildMusicBoxSong(seq40);
  assert.equal(song.bpm, 116);
  assert.equal(song.melodyNoteCount, 40);
  assert.equal(song.passCount, 2);
  assert.equal(song.notes.length, 81); // 40 pass-1 + 40 pass-2 + 1 ending chord carrier
  assert.equal(song.truncated, false);
  assert.equal(song.replayLabel, "重播这首");
  assert.deepEqual([...song.barChords], ["C", "Am", "F", "G", "C"]);
  assert.deepEqual([...song.endingChord], [60, 64, 67, 72]);

  // Every note (pass 1, pass 2 after 1-beat gap, and ending chord) lies strictly on the 116 BPM eighth-note grid
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(song.notes[i].timeSec - i * MUSIC_BOX_EIGHTH_SEC) < 1e-9);
    assert.ok(Math.abs(song.notes[40 + i].timeSec - (40 + MUSIC_BOX_SONG_PASS_GAP_SLOTS + i) * MUSIC_BOX_EIGHTH_SEC) < 1e-9);
  }
  assert.ok(Math.abs(song.notes[80].timeSec - (80 + MUSIC_BOX_SONG_PASS_GAP_SLOTS) * MUSIC_BOX_EIGHTH_SEC) < 1e-9);

  // First melody note of each 8-slot bar gets +3 dB; vanish notes get -3 dB + 0.18s + reverb + click; others 0 dB
  for (let i = 0; i < 40; i++) {
    const expectedDb = i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0
      ? ACCENT_DB
      : (seq40[i].short ? MUSIC_BOX_SONG_VANISH_DB : 0);
    assert.equal(song.notes[i].db, expectedDb, `note ${i} db mismatch`);
    assert.equal(Boolean(song.notes[i].short), seq40[i].short, `note ${i} short flag mismatch`);
    if (seq40[i].short) {
      assert.equal(song.notes[i].shortDurationSec, MUSIC_BOX_SONG_VANISH_DURATION_SEC);
      assert.equal(song.notes[i].reverb, true);
      assert.equal(song.notes[i].click, true);
    }
  }

  // Bass events: 5 bars × 2 passes × 2 events/bar (beat 1 = slot 0 root, beat 3 = slot 4 fifth), all low octave (< 60)
  const bass = song.bassEvents!;
  assert.equal(bass.length, 20);
  const expectedChordCycle = MUSIC_BOX_SONG_CHORDS;
  const expectedRootPc: Record<string, number> = { C: 0, Am: 9, F: 5, G: 7 };
  const expectedFifthPc: Record<string, number> = { C: 7, Am: 4, F: 0, G: 2 };
  for (let b = 0; b < 5; b++) {
    const chord = expectedChordCycle[b % 4];
    const evRoot = bass[b * 2];
    const evFifth = bass[b * 2 + 1];
    assert.equal(evRoot.chord, chord);
    assert.equal(evRoot.role, "root");
    assert.ok(evRoot.midi < 60, `bass root ${evRoot.midi} must be low octave`);
    assert.equal(evRoot.midi % 12, expectedRootPc[chord]);
    assert.ok(Math.abs(evRoot.timeSec - (b * 8) * MUSIC_BOX_EIGHTH_SEC) < 1e-9);

    assert.equal(evFifth.chord, chord);
    assert.equal(evFifth.role, "fifth");
    assert.ok(evFifth.midi < 60, `bass fifth ${evFifth.midi} must be low octave`);
    assert.equal(evFifth.midi % 12, expectedFifthPc[chord]);
    assert.ok(Math.abs(evFifth.timeSec - (b * 8 + 4) * MUSIC_BOX_EIGHTH_SEC) < 1e-9);
  }

  // Ending chord note carries C4-E4-G4-C5 with fadeout + dotted-8th DelayNode echo send
  const ending = song.notes[80];
  assert.deepEqual([ending.midi, ...(ending.chord ?? [])].sort((a, b) => a - b), [...MUSIC_BOX_ENDING_CHORD]);
  assert.ok(ending.short && (ending.fadeOutSec ?? 0) > 0 && ending.sendToDelay === true);

  // 2. Super-long sequence (200 notes) caps cleanly to MUSIC_BOX_SONG_MAX_NOTES (<= 60 s across 2 passes)
  const seq200 = Array.from({ length: 200 }, (_, i) => makeRec(i, MUSIC_BOX_PENTATONIC[i % 11], i % 5 === 0 ? "vanish" : "normal"));
  const t0 = performance.now();
  const capped = buildMusicBoxSong(seq200);
  const buildMs = performance.now() - t0;
  assert.ok(buildMs < 50, `building 200-note song took ${buildMs} ms`);
  assert.equal(capped.truncated, true);
  assert.equal(capped.sourceNoteCount, 200);
  assert.equal(capped.melodyNoteCount, MUSIC_BOX_SONG_MAX_NOTES);
  assert.ok(capped.totalSec <= MUSIC_BOX_SONG_MAX_SEC, `capped song duration ${capped.totalSec}s exceeds 60 s ceiling`);
  assert.ok(capped.fadeInSec > 0);

  // 3. Full controller clear-screen integration: auto-play, "重播这首" button reuse, vanish truncation, and ending chord voices
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host);
  world.sideMod = mod;

  // Land on a normal cloud, a vanish cloud, and a spring cloud (records 1 + 1 + 4 = 6 notes)
  fake.setTime(1.0);
  world.player.x = 12;
  mod.onLand!(world, world.objects[meta403.mainPathRows![0]]);
  fake.setTime(1.5);
  mod.onLand!(world, world.objects[meta403.sections!.vanishChainRows![0]]);
  fake.setTime(2.0);
  mod.onLand!(world, world.objects[meta403.sections!.springChainRows![0]]);
  assert.ok(mod.recordedNotes.length >= 4);

  fake.voices.length = 0;
  fake.setTime(5.0);
  mod.onClear!(world);
  const built = mod.getBuiltSong()!;
  assert.ok(built);
  assert.equal(mod.scheduler.playing, true, "end-of-run song must auto-play once on clear");

  // Clear-screen Muse Panel 1 renders "重播这首", "停止播放", and "再爬一次"
  const clearLabels: string[] = [];
  mod.drawClear!(canvasMock({ fillText: t => clearLabels.push(String(t)) }), null);
  assert.ok(clearLabels.includes("重播这首"), "clear panel must show 重播这首 button");
  assert.ok(clearLabels.includes("停止播放"), "clear panel must show 停止播放 button");
  assert.ok(clearLabels.includes("再爬一次"), "clear panel must show 再爬一次 button");

  // Step through full playback and verify ending C4-E4-G4-C5 chord voices play
  for (let ms = 60; ms <= Math.ceil(built.totalSec * 1000) + 180; ms += 60) {
    fake.setTime(5.0 + ms / 1000);
    mod.stepClear!(60);
  }
  assert.equal(mod.scheduler.finished, true);
  const endVoices = fake.voices.filter(v => v.midi !== null && Math.abs(v.startTime - (5.0 + built.endingTimeSec)) < 0.08);
  for (const m of MUSIC_BOX_ENDING_CHORD) {
    assert.ok(endVoices.some(v => v.midi === m), `ending chord voice MIDI ${m} must play`);
  }

  // Clicking "重播这首" restarts playback; clicking "停止播放" stops playback
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.replayBtn.x + 20, MUSIC_BOX_CLEAR_UI.replayBtn.y + 20),
    true,
  );
  assert.equal(mod.scheduler.playing, true);
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.stopBtn.x + 20, MUSIC_BOX_CLEAR_UI.stopBtn.y + 20),
    true,
  );
  assert.equal(mod.scheduler.playing, false);

  mod.disposeBgm();
  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4f Chunk 30: debug panel reports exact trigger latency matching WebAudio startTime - landTime, tracks recent 8 notes & stats in memory only, and is invisible in release builds", async () => {
  resetMusicBoxSessionSettings();
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // 1. Release build (showDevTools = false): panel draws nothing and consumes zero taps
  const releaseWorld = createWorld(level403.rows);
  const releaseMod = createMusicBoxPlayMod(releaseWorld, level403, player, () => true, false, fake.host);
  assert.equal(releaseMod.getDebugPanelSnapshot().visible, false);
  const releaseTexts: string[] = [];
  releaseMod.drawHud!(canvasMock({ fillText: t => releaseTexts.push(String(t)) }), null, releaseWorld);
  assert.equal(releaseTexts.length, 0, "debug panel must render zero text in release build");
  assert.equal(
    releaseMod.touchPlay!(DEBUG_PANEL_UI.toggleBtn.x + 10, DEBUG_PANEL_UI.toggleBtn.y + 10),
    false,
    "debug panel must ignore taps in release build",
  );
  releaseMod.disposeBgm();

  // 2. Dev/trial build (showDevTools = true): starts collapsed, expands on tap, toggles all 5 switches in memory
  const storageWrites: string[] = [];
  const origWx = (globalThis as { wx?: Record<string, unknown> }).wx;
  Object.defineProperty(globalThis, "wx", {
    configurable: true,
    value: { setStorageSync: (k: string) => storageWrites.push(k) },
  });

  try {
    const devWorld = createWorld(level403.rows);
    const devMod = createMusicBoxPlayMod(devWorld, level403, player, () => true, true, fake.host);
    assert.equal(devMod.getDebugPanelSnapshot().visible, true);
    assert.equal(devMod.getDebugPanelSnapshot().expanded, false);

    // Collapsed pill renders "调试 ▼"
    const collapsedTexts: string[] = [];
    devMod.drawHud!(canvasMock({ fillText: t => collapsedTexts.push(String(t)) }), null, devWorld);
    assert.ok(collapsedTexts.includes("调试 ▼"));

    // Tap toggle -> expands
    assert.equal(devMod.touchPlay!(DEBUG_PANEL_UI.toggleBtn.x + 20, DEBUG_PANEL_UI.toggleBtn.y + 20), true);
    assert.equal(devMod.getDebugPanelSnapshot().expanded, true);

    // Tap switch options across all 7 rows: pitch -> B (row 0, opt 2), snap -> 16th (row 1, opt 2),
    // bgm -> mute (row 2, opt 2), drone -> on (row 3, opt 1), echo -> on (row 4, opt 1),
    // octaveCap -> C6 (row 5, opt 1), ivBassMode -> A (row 6, opt 1)
    const tapOpt = (row: number, opt: number) => {
      const r = debugSwitchOptionRect(row, opt);
      assert.equal(devMod.touchPlay!(r.x + r.w / 2, r.y + r.h / 2), true);
    };
    tapOpt(0, 2); // pitchMode = B
    tapOpt(1, 2); // snapMode = 16th
    tapOpt(2, 2); // bgmMode = mute
    tapOpt(3, 1); // droneEnabled = true
    tapOpt(4, 1); // echoEnabled = true
    tapOpt(5, 1); // octaveCap = C6
    tapOpt(6, 1); // ivBassMode = A
    assert.deepEqual(devMod.settings, {
      pitchMode: "B",
      octaveCap: "C6",
      snapMode: "16th",
      bgmMode: "mute",
      droneEnabled: true,
      echoEnabled: true,
      ivBassMode: "A",
    });
    assert.equal(storageWrites.length, 0, "debug panel switch changes must stay in memory and never write storage");

    // 3. Trigger latency reported by panel matches exact (scheduled startTime - landTime) * 1000
    const cloud0 = devWorld.objects[meta403.mainPathRows![0]];
    const cloud1 = devWorld.objects[meta403.mainPathRows![1]];
    const vanishObj = devWorld.objects[meta403.sections!.vanishChainRows![0]];
    const springObj = devWorld.objects[meta403.sections!.springChainRows![0]];

    // Anchor at t = 10.000 (snap = 16th -> first landing delay = 0 ms)
    fake.voices.length = 0;
    fake.setTime(10.0);
    devMod.onLand!(devWorld, cloud0);
    const firstScheduled = fake.voices.find(v => !v.loop && v.midi !== null)!;
    let snap = devMod.getDebugPanelSnapshot();
    const entry0 = snap.recentNotes.at(-1)!;
    assert.ok(Math.abs(entry0.delayMs - (firstScheduled.startTime - 10.0) * 1000) < 0.15);
    assert.equal(entry0.delayMs, 0);

    // Off-grid landing at t = 10.050 (16th grid ≈ 0.12931 s -> waits ~79.3 ms until next 16th grid point)
    fake.voices.length = 0;
    fake.setTime(10.05);
    devMod.onLand!(devWorld, cloud1);
    const secondScheduled = fake.voices.find(v => !v.loop && v.midi !== null)!;
    snap = devMod.getDebugPanelSnapshot();
    const entry1 = snap.recentNotes.at(-1)!;
    const actualDelayMs = (secondScheduled.startTime - 10.05) * 1000;
    assert.ok(actualDelayMs > 50 && actualDelayMs <= 130);
    assert.ok(
      Math.abs(entry1.delayMs - actualDelayMs) < 0.15,
      `panel delay ${entry1.delayMs} ms != actual scheduled delay ${actualDelayMs} ms`,
    );

    // Trigger 3 consecutive same-cloud repeats + vanish + spring + extra notes (> 8 total) to verify stats & recent 8 cap
    for (let i = 0; i < 3; i++) {
      fake.setTime(11.0 + i * 0.3);
      devMod.onLand!(devWorld, cloud1);
    }
    fake.setTime(12.0);
    devMod.onLand!(devWorld, vanishObj);
    fake.setTime(13.0);
    devMod.onLand!(devWorld, springObj);
    for (let i = 0; i < 4; i++) {
      fake.setTime(14.0 + i * 0.3);
      devMod.onLand!(devWorld, devWorld.objects[meta403.mainPathRows![2 + i]]);
    }

    snap = devMod.getDebugPanelSnapshot();
    assert.equal(snap.recentNotes.length, 8, "recentNotes must cap at last 8 notes");
    assert.equal(snap.stats.vanishCount, 1);
    assert.equal(snap.stats.springCount, 1);
    assert.equal(snap.stats.maxSameCloudStreak, 4); // 1 initial + 3 repeats on cloud1
    assert.ok(snap.stats.totalNotes >= 11);

    // Expanded panel renders stats & latest note delay
    const expandedTexts: string[] = [];
    devMod.drawHud!(canvasMock({ fillText: t => expandedTexts.push(String(t)) }), null, devWorld);
    assert.ok(expandedTexts.includes("收起 ▲"));
    assert.ok(expandedTexts.some(t => t.includes(`连踩:${snap.stats.maxSameCloudStreak}`)));
    assert.ok(expandedTexts.some(t => t.includes(`${snap.recentNotes[7].noteName}`)));

    // Tap toggle again -> collapses
    assert.equal(devMod.touchPlay!(DEBUG_PANEL_UI.toggleBtn.x + 20, DEBUG_PANEL_UI.toggleBtn.y + 20), true);
    assert.equal(devMod.getDebugPanelSnapshot().expanded, false);

    devMod.disposeBgm();
  } finally {
    if (origWx === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Object.defineProperty(globalThis, "wx", { configurable: true, value: origWx });
  }

  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4g Chunk 32: every melody note in end-of-run song (normal/vanish/spring/repeat/6th-octave A6) schedules >= 1 voice with gain >= -12 dB and duration >= 0.18 s, and debug panel classifies playNote drops by reason", async () => {
  resetMusicBoxSessionSettings();
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // Mixed sequence including normal, vanish, spring, repeated same-cloud, and 6th-octave high notes (C6=84 .. A6=93)
  const mixedMidis = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
  const makeSeq = (count: number): MusicBoxRecordedNote[] =>
    Array.from({ length: count }, (_, i) => {
      const midi = mixedMidis[i % mixedMidis.length];
      const cloudKind = i % 5 === 1 ? "vanish" : i % 5 === 3 ? "spring" : "normal";
      return {
        midi,
        noteName: "C6",
        octave: Math.floor(midi / 12) - 1,
        cloudKind,
        landTimeSec: i * 0.4,
        startTimeSec: i * 0.4,
        delayMs: 0,
        heightUnits: i * 20,
        short: cloudKind === "vanish",
      };
    });

  // Check both a normal 24-note sequence AND a truncated 140-note sequence (with fade-in)
  for (const count of [24, 140]) {
    const song = buildMusicBoxSong(makeSeq(count));
    const sched = new ReplayScheduler(player);
    let dropped = 0;
    fake.voices.length = 0;
    fake.setTime(0);
    sched.start(song.notes, song.totalSec, {
      fadeInSec: song.fadeInSec,
      bassEvents: song.bassEvents,
      onDrop: () => { dropped++; },
    });
    for (let ms = 60; ms <= Math.ceil(song.totalSec * 1000) + 200; ms += 60) {
      fake.setTime(ms / 1000);
      sched.step(60);
    }
    assert.equal(dropped, 0, `count=${count}: zero notes may drop during WebAudio song playback`);

    const minGain = dbToGain(-12) - 1e-6;
    for (let i = 0; i < song.melodyNoteCount; i++) {
      const note = song.notes[i];
      const effectiveDur = note.short ? (note.shortDurationSec ?? 0) : note.durationSec;
      assert.ok(effectiveDur >= 0.18 - 1e-9, `count=${count} note ${i}: duration ${effectiveDur}s < 0.18s`);
      // Find primary scheduled melody voice matching this note's MIDI & timestamp
      const matches = fake.voices.filter(
        v => v.midi === note.midi && Math.abs(v.startTime - note.timeSec) < 0.02,
      );
      assert.ok(matches.length >= 1, `count=${count} note ${i} (midi=${note.midi}) must schedule >= 1 voice`);
      const loudest = Math.max(...matches.map(v => v.gain));
      assert.ok(loudest >= minGain, `count=${count} note ${i} gain ${loudest} < -12 dB (${minGain})`);
      if (note.short) {
        // Vanish note in song must emit shatter click and reverb taps
        assert.ok(
          fake.voices.some(v => v.midi === null && Math.abs(v.startTime - note.timeSec) < 0.02),
          `count=${count} vanish note ${i} must emit shatter click`,
        );
      }
    }
  }

  // Verify drop-count classification in debug panel (no_sample, music_off, fallback, other)
  let musicEnabled = true;
  const unpreloadedFake = createMusicBoxFakeHost();
  const unpreloadedPlayer = new CloudMusicPlayer(unpreloadedFake.host, {
    sampleDir: "subpkg_side4/samples",
    isMusicEnabled: () => musicEnabled,
  });
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, unpreloadedPlayer, () => musicEnabled, true, unpreloadedFake.host);
  const cloud0 = world.objects[meta403.mainPathRows![0]];

  // 1) no_sample (preload not yet decoded -> buffers empty)
  mod.onLand!(world, cloud0);
  // 2) music_off
  musicEnabled = false;
  mod.onLand!(world, cloud0);
  // 3) other (disposed player)
  musicEnabled = true;
  unpreloadedPlayer.dispose();
  mod.onLand!(world, cloud0);

  const snap = mod.getDebugPanelSnapshot();
  assert.equal(snap.liveDrops.total, 3);
  assert.equal(snap.liveDrops.noSample, 1);
  assert.equal(snap.liveDrops.musicOff, 1);
  assert.equal(snap.liveDrops.other, 1);

  // 4) fallback accompaniment drops during song playback
  const fbHost: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext: () => ({
      src: "", volume: 1, play() {}, stop() {}, onEnded() {}, onError() {},
    }),
    readSampleBinary: () => null,
  };
  const fbPlayer = new CloudMusicPlayer(fbHost, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const fbWorld = createWorld(level403.rows);
  const fbMod = createMusicBoxPlayMod(fbWorld, level403, fbPlayer, () => true, true, fbHost);
  fbMod.onLand!(fbWorld, fbWorld.objects[meta403.mainPathRows![0]]);
  fbMod.onClear!(fbWorld);
  for (let ms = 60; ms <= 3000; ms += 60) fbMod.stepClear!(60);
  const fbSnap = fbMod.getDebugPanelSnapshot();
  assert.ok(fbSnap.songDrops.fallback >= 1, "fallback mode must record accompaniment drops under fallback reason");

  mod.disposeBgm();
  fbMod.disposeBgm();
  fbPlayer.dispose();
  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4g Chunk 33: Muse Mode M assigns distinct adjacent colors, covers octaves 4-6 up to A6 (with C6 cap toggle), snaps to 16th, rewards <=40ms on-beat (+3dB + pentatonic 3rd -6dB), plucks C3 on each higher row, and tracks spring bounce octave", async () => {
  resetMusicBoxSessionSettings();

  // 1. Adjacent clouds in sorted climb order never share the same Muse degree/color
  const degrees = assignMuseCloudDegrees(level403.rows);
  const landable = level403.rows
    .map((r, rowIndex) => ({ rowIndex, x: r[0], y: r[1], type: r[2] }))
    .filter(c => c.type === OBJECT.platform || c.type === OBJECT.vanish || c.type === OBJECT.spring)
    .sort((a, b) => b.y - a.y || a.x - b.x || a.rowIndex - b.rowIndex);
  assert.equal(degrees.size, landable.length);
  for (let i = 1; i < landable.length; i++) {
    assert.notEqual(
      degrees.get(landable[i].rowIndex),
      degrees.get(landable[i - 1].rowIndex),
      `adjacent clouds ${i - 1} and ${i} must not share the same Muse color/degree`,
    );
  }
  assert.equal(MUSE_DEGREE_COLORS.length, 5);

  // 2. Pentatonic upper-third rule: C->E, D->G (not F!), E->G, G->C (not B!), A->C — never F(5) or B(11)
  assert.equal(resolvePentatonicThird(60, "A6"), 64); // C4 -> E4
  assert.equal(resolvePentatonicThird(62, "A6"), 67); // D4 -> G4 (replaces F4)
  assert.equal(resolvePentatonicThird(64, "A6"), 67); // E4 -> G4
  assert.equal(resolvePentatonicThird(67, "A6"), 72); // G4 -> C5 (replaces B4)
  assert.equal(resolvePentatonicThird(69, "A6"), 72); // A4 -> C5
  for (const m of MUSIC_BOX_PENTATONIC_MUSE) {
    const tA6 = resolvePentatonicThird(m, "A6");
    const tC6 = resolvePentatonicThird(m, "C6");
    assert.ok(isPentatonicPc(tA6) && tA6 <= MUSE_MAX_MIDI_A6);
    assert.ok(isPentatonicPc(tC6) && tC6 <= 84);
  }

  // 3. Height trisection maps to groups 4, 5, 6 up to A6 (93); C6 cap toggle clamps <= 84
  const startY = meta403.startY!;
  const goalY = meta403.goalY!;
  const seg0Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: startY, rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const seg1Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: Math.round((startY + goalY) / 2), rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const seg2Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const seg2Capped = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 0, startY, goalY, octaveCap: "C6", fixedDegree: 4 });
  assert.equal(seg0Midi, 69); // A4 (group 4)
  assert.equal(seg1Midi, 81); // A5 (group 5)
  assert.equal(seg2Midi, 93); // A6 (group 6!)
  assert.equal(seg2Capped, 81); // A5 (clamped <= C6)

  // 4. On-beat <= 40 ms boundary check
  assert.equal(isMusicBoxOnBeat(10.0 + MUSIC_BOX_16TH_SEC + 0.039, 10.0), true);
  assert.equal(isMusicBoxOnBeat(10.0 + MUSIC_BOX_16TH_SEC + 0.04, 10.0), true);
  assert.equal(isMusicBoxOnBeat(10.0 + MUSIC_BOX_16TH_SEC + 0.045, 10.0), false);

  // 5. Controller integration: on-beat +3 dB + upper 3rd -6 dB, per-layer C3 root pluck (-15 dB), vanish Muse color, spring bounce octave
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host);

  const cloud0 = world.objects[meta403.mainPathRows![0]];
  const cloud1 = world.objects[meta403.mainPathRows![1]];
  const cloud2 = world.objects[meta403.mainPathRows![2]];

  // Landing 0 at t = 10.0 anchors grid & plucks C3 (-15 dB) for new highest row
  fake.voices.length = 0;
  fake.setTime(10.0);
  mod.onLand!(world, cloud0);
  assert.ok(
    fake.voices.some(v => v.midi === MUSIC_BOX_LAYER_ROOT_MIDI && Math.abs(v.gain - dbToGain(MUSIC_BOX_LAYER_ROOT_DB)) < 1e-6),
    "new highest cloud row must trigger C3 -15 dB root pluck",
  );

  // Landing 1 on exact 16th grid (+2*16th + 20ms <= 40ms) -> on-beat reward: +3 dB melody + upper 3rd at -6 dB + C3 pluck
  fake.voices.length = 0;
  const onBeatTime = 10.0 + 2 * MUSIC_BOX_16TH_SEC + 0.02;
  fake.setTime(onBeatTime);
  const scoreBefore = world.score;
  const medalsBefore = world.medals;
  mod.onLand!(world, cloud1);
  const expectedMidi1 = mod.recordedNotes.at(-1)!.midi;
  const expectedThird1 = resolvePentatonicThird(expectedMidi1, "A6");
  assert.equal(mod.recordedNotes.at(-1)!.onBeat, true);
  assert.equal(mod.stats.onBeatCount, 1);
  assert.ok(fake.voices.some(v => v.midi === expectedMidi1 && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === expectedThird1 && Math.abs(v.gain - dbToGain(MUSIC_BOX_THIRD_DB)) < 1e-5));
  assert.equal(world.score, scoreBefore, "on-beat reward must not touch score");
  assert.equal(world.medals, medalsBefore, "on-beat reward must not touch stars");

  // Re-landing on lower cloud0 must NOT trigger a new layer root pluck
  fake.voices.length = 0;
  fake.setTime(10.0 + 4 * MUSIC_BOX_16TH_SEC + 0.064); // off-beat
  mod.onLand!(world, cloud0);
  assert.ok(!fake.voices.some(v => v.midi === MUSIC_BOX_LAYER_ROOT_MIDI), "landing lower must not pluck C3 root");

  // Off-beat landing on higher cloud2 -> normal 0 dB melody, NO 3rd harmony, YES C3 root pluck
  fake.voices.length = 0;
  fake.setTime(10.0 + 6 * MUSIC_BOX_16TH_SEC + 0.064);
  mod.onLand!(world, cloud2);
  const expectedMidi2 = mod.recordedNotes.at(-1)!.midi;
  assert.equal(mod.recordedNotes.at(-1)!.onBeat, false);
  assert.ok(fake.voices.some(v => v.midi === expectedMidi2 && Math.abs(v.gain - 1) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === MUSIC_BOX_LAYER_ROOT_MIDI));

  // Vanishing cloud draws with its Muse color + dashed outline in Mode M
  const vanishObj = world.objects[meta403.sections!.vanishChainRows![0]];
  let dashedCalls = 0;
  const vanishTints: unknown[] = [];
  const drewVanish = mod.drawCloud!(
    canvasMock({ setLineDash(d) { if (Array.from(d).length > 0) dashedCalls++; } }),
    { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => vanishTints.push(eff) },
    vanishObj, 120, 200,
  );
  assert.equal(drewVanish, true);
  assert.ok(dashedCalls >= 1, "vanishing cloud must keep dashed outline in Mode M");
  assert.deepEqual(vanishTints, [museColorForDegree(mod.cloudDegrees.get(meta403.sections!.vanishChainRows![0])!).rgb]);

  // Spring arpeggio crossing octave boundary lands last note in apex octave
  const crossArp = resolveSpringArpeggio(60, "A6", 5); // starts C4 (oct 4), apex in oct 5 -> reaches >= C5 (72)
  assert.equal(crossArp.length, 4);
  assert.ok(crossArp[3] >= 72, `spring arpeggio crossing into octave 5 must reach >= 72, got ${crossArp}`);

  mod.disposeBgm();
  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4g Chunk 34: Muse 6-step song plays twice with 1-beat gap, pass-2 thirds on every note, per-bar open-fifth pads (F bar A-E), downbeat thirds, IV-bass F/A switch, ending DelayNode echo, <= 60s cap, and zero non-bass F/B pitch classes", async () => {
  resetMusicBoxSessionSettings();
  const seq32: MusicBoxRecordedNote[] = Array.from({ length: 32 }, (_, i) => {
    const midi = MUSIC_BOX_PENTATONIC_MUSE[i % MUSIC_BOX_PENTATONIC_MUSE.length];
    return {
      midi,
      noteName: "C4",
      octave: Math.floor(midi / 12) - 1,
      cloudKind: i % 9 === 4 ? "vanish" : i % 13 === 7 ? "spring" : "normal",
      landTimeSec: i * 0.4,
      startTimeSec: i * 0.4,
      delayMs: 0,
      heightUnits: i * 50,
      short: i % 9 === 4,
      onBeat: i % 4 === 0,
    };
  });

  const song = buildMusicBoxSong(seq32, { ivBassMode: "F", octaveCap: "A6" });
  assert.equal(song.passCount, 2);
  assert.equal(song.melodyNoteCount, 32);
  assert.equal(song.pass1Notes.length, 32);
  assert.equal(song.notes.length, 65); // 32 pass1 + 32 pass2 + 1 ending chord
  assert.equal(song.barChords.length, 4); // C, Am, F, G
  assert.ok(Math.abs(song.passGapSec - MUSIC_BOX_SONG_PASS_GAP_SLOTS * MUSIC_BOX_EIGHTH_SEC) < 1e-9);
  assert.ok(Math.abs(song.pass2StartSec - (song.pass1DurationSec + song.passGapSec)) < 1e-9);

  // Pass 1: downbeats (0, 8, 16, 24) get +3 dB and upper pentatonic 3rd (-6 dB); other pass-1 notes have no 3rd
  for (let i = 0; i < 32; i++) {
    const n1 = song.notes[i];
    assert.equal(n1.pass, 1);
    assert.equal(n1.sourceIndex, i);
    if (i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0) {
      assert.equal(n1.db, ACCENT_DB);
      assert.ok(n1.harmony, `pass 1 bar downbeat ${i} must have upper pentatonic 3rd`);
      assert.equal(n1.harmony!.midi, resolvePentatonicThird(n1.midi, "A6"));
      assert.equal(n1.harmony!.db, MUSIC_BOX_THIRD_DB);
    } else {
      assert.equal(n1.harmony, null, `pass 1 non-downbeat ${i} should not double third`);
    }
  }

  // Pass 2: EVERY melody note has upper pentatonic 3rd harmony
  for (let i = 0; i < 32; i++) {
    const n2 = song.notes[32 + i];
    assert.equal(n2.pass, 2);
    assert.equal(n2.sourceIndex, i);
    assert.ok(n2.harmony, `pass 2 melody note ${i} must carry upper pentatonic 3rd`);
    assert.equal(n2.harmony!.midi, resolvePentatonicThird(n2.midi, "A6"));
    if (i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0) {
      assert.equal(n2.db, ACCENT_DB);
    }
  }

  // Per-bar open-fifth sustained pad: 1 per bar × 2 passes = 8 pads, low octave (< 60), -18 dB, F bar uses A-E
  assert.equal(song.padEvents.length, 8);
  for (const pad of song.padEvents) {
    assert.equal(pad.db, MUSIC_BOX_SONG_PAD_DB);
    assert.equal(pad.midis.length, 2);
    assert.ok(pad.midis.every(m => m < 60), `pad ${pad.chord} midis ${pad.midis} must be low octave`);
    assert.equal(pad.midis[1] - pad.midis[0], 7, `pad ${pad.chord} must be an open fifth (+7 semitones)`);
    assert.ok(pad.durationSec >= 8 * MUSIC_BOX_EIGHTH_SEC - 1e-6);
    if (pad.chord === "F") {
      assert.deepEqual([...pad.midis], [...MUSIC_BOX_PAD_VOICING.F]);
      assert.deepEqual(pad.midis.map(m => m % 12), [9, 4], "F bar pad must be A-E (pentatonic only)");
    }
  }

  // STRICT PENTATONIC INVARIANT: outside the bass voice, ZERO notes may have pc 5 (F) or 11 (B)
  const checkNoForB = (midi: number, label: string) => {
    const pc = ((midi % 12) + 12) % 12;
    assert.notEqual(pc, 5, `${label} MIDI ${midi} has forbidden pc 5 (F)`);
    assert.notEqual(pc, 11, `${label} MIDI ${midi} has forbidden pc 11 (B)`);
    assert.ok(isPentatonicPc(midi), `${label} MIDI ${midi} must be C D E G A pentatonic`);
  };
  for (let i = 0; i < song.notes.length; i++) {
    const n = song.notes[i];
    checkNoForB(n.midi, `song.notes[${i}].midi`);
    if (n.harmony) checkNoForB(n.harmony.midi, `song.notes[${i}].harmony`);
    if (n.chord) {
      for (const cm of n.chord) checkNoForB(cm, `song.notes[${i}].chord`);
    }
  }
  for (let i = 0; i < song.padEvents.length; i++) {
    for (const pm of song.padEvents[i].midis) checkNoForB(pm, `song.padEvents[${i}]`);
  }

  // IV bass mode switch: "F" uses F3(53)/C3(48), "A" uses A3(57)/E3(52) -> 100% pentatonic even in bass
  const fBassDefault = song.bassEvents!.filter(b => b.chord === "F");
  assert.ok(fBassDefault.some(b => b.role === "root" && b.midi === 53));
  assert.ok(fBassDefault.some(b => b.role === "fifth" && b.midi === 48));

  const songIvA = buildMusicBoxSong(seq32, { ivBassMode: "A", octaveCap: "A6" });
  const fBassA = songIvA.bassEvents!.filter(b => b.chord === "F");
  assert.ok(fBassA.every(b => isPentatonicPc(b.midi)), "IV bass mode A must keep bass strictly pentatonic");
  assert.ok(fBassA.some(b => b.role === "root" && b.midi === 57));
  assert.ok(fBassA.some(b => b.role === "fifth" && b.midi === 52));

  // Controller integration: clear screen sets SONG_MASTER_DB, enables 0.388 s DelayNode echo, and plays sustained pads
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host);
  mod.onLand!(world, world.objects[meta403.mainPathRows![0]]);
  mod.onLand!(world, world.objects[meta403.mainPathRows![1]]);
  fake.voices.length = 0;
  fake.setTime(10.0);
  mod.onClear!(world);
  assert.equal(player.masterDb, MUSIC_BOX_SONG_MASTER_DB);
  assert.ok(fake.delays.length >= 1 && Math.abs(fake.delays[0].delayTime - MUSIC_BOX_DELAY_SEC) < 1e-6);
  for (let ms = 60; ms <= Math.ceil(mod.getBuiltSong()!.totalSec * 1000) + 180; ms += 60) {
    fake.setTime(10.0 + ms / 1000);
    mod.stepClear!(60);
  }
  assert.ok(fake.voices.some(v => v.loop && v.midi !== null && v.midi < 60), "per-bar sustained open-fifth pad must schedule");

  // Resetting level restores live masterDb
  mod.onReset!(world);
  assert.notEqual(player.masterDb, MUSIC_BOX_SONG_MASTER_DB);

  mod.disposeBgm();
  player.dispose();
  resetMusicBoxSessionSettings();
});

test("M3.4g Chunk 35: 403 dual clear panels render monotonic pitch bars, exact active bar highlight in both passes, collapsible Panel 2 with legend/4 stats/reverse melody log, pass-through retry, while 401/402 keep old M3.4b replay ribbon", async () => {
  resetMusicBoxSessionSettings();

  // 1. Pitch bar height strictly increases with MIDI across C4..A6 (pink A highest per octave & overall)
  for (let i = 1; i < MUSIC_BOX_PENTATONIC_MUSE.length; i++) {
    const prev = MUSIC_BOX_PENTATONIC_MUSE[i - 1];
    const curr = MUSIC_BOX_PENTATONIC_MUSE[i];
    assert.ok(
      pitchBarHeightPx(curr) > pitchBarHeightPx(prev),
      `pitchBarHeightPx(${curr}) must exceed pitchBarHeightPx(${prev})`,
    );
  }

  // 2. All 4 phase status strings exist (climbing is never shown on clear screen)
  assert.ok(musicBoxPhaseStatusText("climbing").includes("爬升中"));
  assert.ok(musicBoxPhaseStatusText("stopped").includes("已停下"));
  assert.ok(musicBoxPhaseStatusText("composing").includes("合成"));
  assert.equal(musicBoxPhaseStatusText("playing"), "已到达目标高度 · 已停下 · 成曲播放中");
  assert.ok(musicBoxPhaseStatusText("finished").includes("完成"));

  // 3. Build a 403 run with normal (on-beat & off-beat), vanish, and spring landings
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host);

  const cloud0 = world.objects[meta403.mainPathRows![0]];
  const cloud1 = world.objects[meta403.mainPathRows![1]];
  const vanishObj = world.objects[meta403.sections!.vanishChainRows![0]];
  const springObj = world.objects[meta403.sections!.springChainRows![0]];

  fake.setTime(2.0);
  mod.onLand!(world, cloud0); // anchor
  fake.setTime(2.0 + 4 * MUSIC_BOX_16TH_SEC + 0.01);
  mod.onLand!(world, cloud1); // on-beat (+1)
  fake.setTime(2.0 + 8 * MUSIC_BOX_16TH_SEC + 0.06);
  mod.onLand!(world, vanishObj); // off-beat vanish (+1)
  fake.setTime(2.0 + 12 * MUSIC_BOX_16TH_SEC + 0.01);
  mod.onLand!(world, springObj); // on-beat spring (+4 notes, +1 on-beat, +1 spring)

  assert.equal(mod.stats.totalNotes, mod.recordedNotes.length);
  assert.equal(mod.stats.onBeatCount, 2);
  assert.equal(mod.stats.springCount, 1);
  assert.equal(mod.stats.vanishCount, 1);

  fake.setTime(10.0);
  mod.onClear!(world);
  const song = mod.getBuiltSong()!;
  assert.equal(song.pass1Notes.length, mod.recordedNotes.length, "1 pitch bar per single-pass melody note");

  // 4. Playback cursor maps elapsedSec at note k -> activeIndex === k in both pass 1 and pass 2
  for (let k = 0; k < song.melodyNoteCount; k++) {
    const c1 = resolveMusicBoxPlaybackCursor(song, song.pass1Notes[k].timeSec, false);
    assert.equal(c1.pass, 1);
    assert.equal(c1.activeIndex, k, `pass 1 at note ${k} time must highlight bar ${k}`);
    assert.equal(c1.playedCount, k + 1);

    const c2 = resolveMusicBoxPlaybackCursor(song, song.pass1Notes[k].pass2TimeSec, false);
    assert.equal(c2.pass, 2);
    assert.equal(c2.activeIndex, k, `pass 2 at note ${k} time must highlight bar ${k}`);
    assert.equal(c2.playedCount, k + 1);
  }
  const cDone = resolveMusicBoxPlaybackCursor(song, song.totalSec, true);
  assert.equal(cDone.playedCount, song.melodyNoteCount, "finished playback shows full progress bar");

  // 5. Panel 1 rendering & interactions (status, climb 100%, pitch bars with dashed vanish, sequence, 第 2/2 遍, buttons)
  const p1Texts: string[] = [];
  let dashedBars = 0;
  mod.drawClear!(canvasMock({
    fillText: t => p1Texts.push(String(t)),
    setLineDash(d) { if (Array.from(d).length > 0) dashedBars++; },
  }), null);
  assert.ok(p1Texts.includes("已到达目标高度 · 已停下 · 成曲播放中"));
  assert.ok(p1Texts.some(t => t.includes(`已收集 ${mod.stats.totalNotes} 音`) && t.includes("米 / 目标")));
  assert.ok(p1Texts.some(t => t.includes("爬升进度 100%")));
  assert.ok(p1Texts.some(t => t.includes(`完整音序（共 ${song.melodyNoteCount} 音`)));
  assert.ok(p1Texts.includes("重播这首"));
  assert.ok(p1Texts.includes("停止播放"));
  assert.ok(p1Texts.includes("再爬一次"));
  assert.ok(p1Texts.some(t => t.includes("展开 ▼")));
  assert.ok(dashedBars >= 1, "vanish cloud pitch bar must render with dashed outline");

  // Advance into Pass 2 and verify "第 2/2 遍" renders on playback progress bar
  mod.scheduler.elapsedSec = song.pass2StartSec + song.eighthSec * 0.5;
  const p2PassTexts: string[] = [];
  mod.drawClear!(canvasMock({ fillText: t => p2PassTexts.push(String(t)) }), null);
  assert.ok(p2PassTexts.some(t => t.includes("第 2/2 遍")), "pass 2 must label 第 2/2 遍");

  // "再爬一次" and "返回选关" pass through (return false) to menu.ts CLEAR_RETRY / back_select (zero main bytes)
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.retryBtn.x + 20, MUSIC_BOX_CLEAR_UI.retryBtn.y + 20),
    false,
    "再爬一次 must pass through to menu.ts retry handler",
  );
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.selectBtn.x + 20, MUSIC_BOX_CLEAR_UI.selectBtn.y + 20),
    false,
    "返回选关 must pass through to menu.ts select handler",
  );

  // "停止播放" stops playback and switches status line to stopped; "重播这首" restarts
  assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.stopBtn.x + 20, MUSIC_BOX_CLEAR_UI.stopBtn.y + 20), true);
  assert.equal(mod.scheduler.playing, false);
  assert.equal(mod.getClearUiSnapshot().phase, "stopped");
  assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.replayBtn.x + 20, MUSIC_BOX_CLEAR_UI.replayBtn.y + 20), true);
  assert.equal(mod.scheduler.playing, true);
  assert.equal(mod.getClearUiSnapshot().phase, "playing");

  // 6. Panel 2 expands on tap, renders 5-color + vanish + spring legend, 4 stats matching recorded data, and reverse log
  assert.equal(mod.getClearUiSnapshot().panel2Expanded, false);
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.panel2CollapsedBar.x + 20, MUSIC_BOX_CLEAR_UI.panel2CollapsedBar.y + 20),
    true,
  );
  assert.equal(mod.getClearUiSnapshot().panel2Expanded, true);

  const p2Texts: string[] = [];
  mod.drawClear!(canvasMock({ fillText: t => p2Texts.push(String(t)) }), null);
  assert.ok(p2Texts.includes("收起 ▲"));
  for (const deg of MUSE_DEGREE_COLORS) {
    assert.ok(p2Texts.includes(`${deg.noteLetter} ${deg.solfege}`), `Panel 2 legend missing ${deg.noteLetter} ${deg.solfege}`);
  }
  assert.ok(p2Texts.some(t => t.includes("踩一次就碎，同一个音，更短更轻")));
  assert.ok(p2Texts.some(t => t.includes("弹飞 + 上行琶音")));
  assert.ok(p2Texts.includes("已弹音数"));
  assert.ok(p2Texts.includes("踩准节拍次数"));
  assert.ok(p2Texts.includes("叠三度和声"));
  assert.ok(p2Texts.includes("弹簧弹飞次数"));
  assert.ok(p2Texts.includes("踩碎消失云朵数"));

  // Reverse chronological melody log check: newest recorded note appears before oldest
  const newestEntry = formatMelodyLogEntry(mod.recordedNotes[mod.recordedNotes.length - 1]);
  const oldestEntry = formatMelodyLogEntry(mod.recordedNotes[0]);
  const newestIdx = p2Texts.indexOf(newestEntry);
  const oldestIdx = p2Texts.indexOf(oldestEntry);
  assert.ok(newestIdx >= 0 && oldestIdx >= 0, `expected melody log entries ${newestEntry} & ${oldestEntry}`);
  assert.ok(newestIdx < oldestIdx, "melody log must be in reverse chronological order");
  assert.match(formatMelodyLogEntry(mod.recordedNotes[1]), /^[A-G]\d+，\d+ 米处 · 踩准节拍$/);

  // Collapse Panel 2 back
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader.x + 20, MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader.y + 20),
    true,
  );
  assert.equal(mod.getClearUiSnapshot().panel2Expanded, false);

  // 7. Regression: 401 and 402 still use the old M3.4b replay ribbon (REPLAY_UI), NOT 403's dual panel
  const level401 = side4Levels.levels.find(l => l.id === 401)!;
  const level402 = side4Levels.levels.find(l => l.id === 402)!;

  const w401 = createWorld(level401.rows);
  const mod401 = createLadderPlayMod(w401, level401, player, () => true);
  mod401.onLand!(w401, w401.objects[1]);
  mod401.onClear!(w401);
  const panels401: { x: number; y: number; w: number; h: number }[] = [];
  mod401.drawClear!(
    canvasMock(),
    { panel: (_c: unknown, x: number, y: number, w: number, h: number) => panels401.push({ x, y, w, h }) },
  );
  assert.deepEqual(panels401[0], REPLAY_UI.box, "401 must keep M3.4b replay ribbon");
  assert.deepEqual(panels401[1], replayButtonRect(true));

  const w402 = createWorld(level402.rows);
  const score402 = JSON.parse(
    readFileSync(new URL("../minigame/subpkg_side4/song_moli.json", import.meta.url), "utf8"),
  ) as SongScoreData;
  const mod402 = createSongPlayMod(w402, level402, player, () => true, score402);
  mod402.onLand!(w402, w402.objects[1]);
  mod402.onClear!(w402);
  const panels402: { x: number; y: number; w: number; h: number }[] = [];
  mod402.drawClear!(
    canvasMock(),
    { panel: (_c: unknown, x: number, y: number, w: number, h: number) => panels402.push({ x, y, w, h }) },
  );
  assert.deepEqual(panels402[0], REPLAY_UI.box, "402 must keep M3.4b replay ribbon");
  assert.deepEqual(panels402[1], replayButtonRect(true));

  mod.disposeBgm();
  player.dispose();
  resetMusicBoxSessionSettings();
});
