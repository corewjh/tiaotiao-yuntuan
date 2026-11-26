import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT, VANISH_TICKS } from "../minigame/src/core/constants.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import {
  nextSideLevel, recordSideClear, restoreSideProgress, sideChapter, visibleSideStageIds,
} from "../minigame/src/core/sideChapters.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import {
  ACCENT_DB, assignMuseCloudDegrees, buildMusicBoxSong, CloudMusicPlayer, computeMusicBoxSnap,
  dbToGain, isInProfileScale, isMusicBoxOnBeat, isPentatonicInRange, isPentatonicPc,
  LEVEL_MUSIC_PROFILE, MUSE_DEGREE_COLORS,
  MUSE_MAX_MIDI_A6, MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC, MUSIC_BOX_BGM_ATTEN_DB,
  MUSIC_BOX_BGM_BASE_VOL, MUSIC_BOX_BPM, MUSIC_BOX_DELAY_FEEDBACK, MUSIC_BOX_DELAY_SEC,
  MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_CHORD,
  MUSIC_BOX_LAYER_ROOT_DB, MUSIC_BOX_LAYER_ROOT_MIDI, MUSIC_BOX_PAD_VOICING, MUSIC_BOX_PENTATONIC,
  MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_BARS_PER_PASS, MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC,
  MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS, MUSIC_BOX_SONG_PAD_DB,
  MUSIC_BOX_SONG_PASS_GAP_SLOTS, MUSIC_BOX_SONG_SLOTS_PER_BAR, MUSIC_BOX_SONG_VANISH_DB, MUSIC_BOX_SONG_VANISH_DURATION_SEC,
  MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC, museColorForDegree, NEUTRAL_CLOUD_COLOR,
  quantizeLandingDurations, ReplayScheduler, resolveMusicBoxPitch, resolveMusicBoxRepeat,
  resolvePentatonicThird, resolveProfileHarmony, resolveSpringArpeggio, SAMPLE_MIN_MIDI,
} from "../minigame/src/music/index.ts";
import type {
  InnerAudioLike, MusicBoxRecordedNote, MusicHost, WebAudioBiquadFilterLike,
  WebAudioBufferLike, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioDelayLike,
  WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import { showsDevTools } from "../minigame/src/platform/devTools.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import {
  MUSIC_BOX_CLEAR_UI, pitchBarHeightPx, resolveMusicBoxPlaybackCursor,
} from "../minigame/src/side4/musicBoxClearUi.ts";
import { DEBUG_PANEL_UI, debugSwitchOptionRect } from "../minigame/src/side4/musicBoxPanel.ts";
import { createMusicBoxPlayMod, resetMusicBoxSessionSettings } from "../minigame/src/side4/musicBoxPlay.ts";
import type { MusicBoxLevelMeta } from "../minigame/src/side4/musicBoxPlay.ts";
import {
  buildLevel401, buildLevel402, buildLevel403, verifyEveryCloudReachable, verifyNoDoubleJumpRoute,
} from "../tools/levels/design_side4.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";
import { canvasMock } from "./helpers/canvas.ts";

const topWx: Record<string, unknown> = {};
Object.defineProperty(globalThis, "wx", { value: topWx, configurable: true });
const { drawSideHub, drawSideMenu, sideActionAt, visibleSideChapters } = await import("../minigame/src/scenes/side.ts");
Reflect.deleteProperty(globalThis, "wx");

const side4Levels = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};
const level401 = side4Levels.levels.find(entry => entry.id === 401)!;
const level402 = side4Levels.levels.find(entry => entry.id === 402)!;
const level403 = side4Levels.levels.find(entry => entry.id === 403)!;
const meta403 = level403.side4 as MusicBoxLevelMeta;

test("M3.6 Chunk 58: 401/402/403 have 2-3 distinct-color clouds per row, generator-written degrees, <=8px stagger, balanced colors (±20%), and 100% per-cloud no-double-jump reachability", () => {
  assert.ok(level403, "level 403 must exist in subpkg_side4/levels.json");
  assert.equal(level403.stage, 3);
  assert.equal(level403.kind, "climb");
  assert.equal(meta403.mode, "musicbox");

  // All 3 stages are byte-for-byte reproducible from design_side4.ts
  assert.equal(JSON.stringify(buildLevel401().level), JSON.stringify(level401));
  assert.equal(JSON.stringify(buildLevel402().level), JSON.stringify(level402));
  assert.equal(JSON.stringify(buildLevel403().level), JSON.stringify(level403));

  const allowedTypes = new Set<number>([
    OBJECT.platform, OBJECT.vanish, OBJECT.spring, OBJECT.finishFlag,
  ]);
  const expectedRanges: Readonly<Record<number, readonly [number, number]>> = {
    401: [2287, 2287],
    402: [2287, 2287],
    403: [2287, 2287],
  };

  for (const lv of [level401, level402, level403]) {
    const meta = lv.side4 as MusicBoxLevelMeta;
    const startRow = lv.rows.find(r => r[2] === OBJECT.platform && r[3] === MARKER.start)!;
    const goalRows = lv.rows.filter(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);
    assert.ok(startRow);
    assert.equal(goalRows.length, 5);

    // Heights preserved (~80m, ~150m, ~227m), 0 enemies, 0 stars
    const height = startRow[1] - goalRows[0][1];
    const [minH, maxH] = expectedRanges[lv.id];
    assert.ok(height >= minH && height <= maxH, `level ${lv.id} height ${height} outside [${minH}, ${maxH}]`);
    for (const row of lv.rows) {
      assert.ok(!isEnemy(row[2]), `level ${lv.id} must have 0 enemies`);
      assert.notEqual(row[2], OBJECT.medal, `level ${lv.id} must have 0 stars`);
      assert.ok(allowedTypes.has(row[2]), `level ${lv.id} uses disallowed type ${row[2]}`);
    }

    // Generator-written cloudDegrees, solo phrase/mood clouds (M3.6b Chunks 62-63), and 2-3 distinct-color choice clouds per row
    const climbRows: readonly (readonly number[])[] = meta.climbRows ?? [];
    const cloudDegrees: readonly number[] = meta.cloudDegrees ?? [];
    const phraseRows = new Set<number>(meta.phraseCloudRows ?? []);
    const moodRows = new Set<number>(meta.moodCloudRows ?? []);
    assert.ok(climbRows.length >= 15, `level ${lv.id} must declare climbRows`);
    assert.equal(cloudDegrees.length, lv.rows.length, `level ${lv.id} cloudDegrees length must match rows`);

    const degCounts = [0, 0, 0, 0, 0];
    let prevSetKey = "";
    let totalClimbClouds = 0;
    for (let r = 0; r < climbRows.length; r++) {
      const rowIndices = climbRows[r];
      totalClimbClouds += rowIndices.length;
      if (rowIndices.length === 1 && (phraseRows.has(rowIndices[0]) || moodRows.has(rowIndices[0]))) {
        assert.equal(cloudDegrees[rowIndices[0]], -1, `level ${lv.id} special row ${r} must have non-pitch degree -1`);
        continue;
      }
      assert.ok(rowIndices.length === 2 || rowIndices.length === 3, `level ${lv.id} row ${r} must have 2-3 clouds, got ${rowIndices.length}`);
      const rowDegs = rowIndices.map(idx => cloudDegrees[idx]);
      assert.ok(rowDegs.every(d => Number.isInteger(d) && d >= 0 && d <= 4), `level ${lv.id} row ${r} invalid degrees ${rowDegs}`);
      assert.equal(new Set(rowDegs).size, rowDegs.length, `level ${lv.id} row ${r} clouds must have distinct colors/degrees`);
      const setKey = [...rowDegs].sort((a, b) => a - b).join(",");
      assert.notEqual(setKey, prevSetKey, `level ${lv.id} consecutive choice rows ${r - 1}/${r} must not repeat same color set`);
      prevSetKey = setKey;

      // Subtle stagger <= 1 world unit (<= 8 design px) and non-increasing y for higher degrees
      const ys = rowIndices.map(idx => lv.rows[idx][1]);
      assert.ok(Math.max(...ys) - Math.min(...ys) <= 1, `level ${lv.id} row ${r} vertical stagger exceeds 1 world unit (8 px)`);
      for (let i = 0; i < rowIndices.length; i++) {
        for (let j = i + 1; j < rowIndices.length; j++) {
          if (rowDegs[i] > rowDegs[j]) {
            assert.ok(ys[i] <= ys[j], `level ${lv.id} row ${r}: higher degree cloud must not sit lower than lower degree`);
          }
        }
      }
      for (const d of rowDegs) degCounts[d]++;
    }

    // Five-color distribution roughly even (within ±20%) across choice clouds
    const totalChoiceClouds = degCounts.reduce((a, b) => a + b, 0);
    const mean = totalChoiceClouds / 5;
    for (let d = 0; d < 5; d++) {
      const dev = Math.abs(degCounts[d] - mean) / mean;
      assert.ok(dev <= 0.2, `level ${lv.id} degree ${d} count ${degCounts[d]} deviates ${(dev * 100).toFixed(1)}% (> 20%) from mean ${mean}`);
    }

    // Per-cloud no-double-jump reachability for all 4 characters (start -> row 0, every cloud -> next row, last row -> goal)
    for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
      const report = verifyEveryCloudReachable(lv.rows, climbRows, ch);
      assert.equal(report.ok, true, `level ${lv.id} char ${ch} failed per-cloud reachability: ${JSON.stringify(report.failedClouds)}`);
      assert.ok(report.checkedTransitions === totalClimbClouds + 1);
    }

    const audit = auditLevel({ id: lv.id, rows: lv.rows });
    assert.equal(audit.goalReachable, true);
    assert.equal(audit.unreachable.length, 0);
  }

  // Runtime uses generator-written cloudDegrees directly (not row-index hash) for choice clouds
  const fakeHost: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext: () => ({ src: "", volume: 1, play() {}, stop() {}, onEnded() {}, onError() {} }),
    readSampleBinary: () => null,
  };
  const runtimePlayer = new CloudMusicPlayer(fakeHost, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const w401 = createWorld(level401.rows);
  const mod401 = createMusicBoxPlayMod(w401, level401, runtimePlayer, () => true, false);
  const meta401 = level401.side4 as MusicBoxLevelMeta;
  const special401 = new Set([...(meta401.phraseCloudRows ?? []), ...(meta401.moodCloudRows ?? [])]);
  for (const row of meta401.climbRows!) {
    for (const idx of row) {
      if (special401.has(idx)) continue;
      assert.equal(mod401.cloudDegrees.get(idx), meta401.cloudDegrees![idx], `runtime degree at row ${idx} must match generator metadata`);
    }
  }
  runtimePlayer.dispose();
});

test("M3.5 Chunk 42: Cloud Song 3 stages (401 B · 白云起音 ~80m normal-only, 402 G · 高云逐响 ~150m normal+spring+vanish, 403 M · 漫云成曲 227m) are single-jump reachable, all stars reachable, excluded from Side Hub, and use Muse coloring", () => {
  // Release vs develop/trial visibility via showsDevTools
  assert.equal(showsDevTools("release", false), false);
  assert.equal(showsDevTools("trial", false), true);
  assert.equal(showsDevTools("develop", false), true);

  // Chapter table side4 has [401, 402, 403] with the 3 Cloud Song names, and Side Hub excludes chapter 4
  const def = sideChapter(4);
  assert.deepEqual([...visibleSideStageIds(4, true)], [401, 402, 403]);
  assert.deepEqual([...def.stageNames], ["B · 白云起音（八音盒）", "G · 高云逐响（马林巴）", "M · 漫云成曲（竖琴）"]);
  assert.deepEqual(visibleSideChapters(true).map(c => c.chapter), [1, 2, 3]);
  assert.deepEqual(visibleSideChapters(false).map(c => c.chapter), [1, 2, 3]);

  // Stage menu displays title "云之歌" and all 3 stages unlocked directly
  const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawSideMenu>[1];
  const progress4 = restoreSideProgress({}, 4);
  const menuLabels: string[] = [];
  drawSideMenu(canvasMock({ fillText: t => menuLabels.push(t) }), art, true, 0, progress4, null, 4, true);
  assert.ok(menuLabels.includes("云之歌"));
  assert.ok(menuLabels.some(t => t.includes("B · 白云起音（八音盒）")));
  assert.ok(menuLabels.some(t => t.includes("G · 高云逐响（马林巴）")));
  assert.ok(menuLabels.some(t => t.includes("M · 漫云成曲（竖琴）")));
  assert.equal(sideActionAt(384, 333, true, 4, true), 401);
  assert.equal(sideActionAt(384, 449, true, 4, true), 402);
  assert.equal(sideActionAt(384, 565, true, 4, true), 403);
  assert.equal(nextSideLevel(progress4, 401), 402);
  assert.equal(nextSideLevel(progress4, 402), 403);
  assert.equal(nextSideLevel(progress4, 403), null);
  recordSideClear(progress4, 403, { crowns: 3, total: 99999 });
  assert.equal(progress4[403].cleared, true);

  // Side Hub never mentions Cloud Song
  const hubLabels: string[] = [];
  const state = (chapter: 1 | 2 | 3 | 4) => ({ unlocked: chapter === 4, progress: restoreSideProgress({}, chapter) });
  drawSideHub(canvasMock({ fillText: t => hubLabels.push(t) }), art, state, true);
  assert.ok(!hubLabels.some(t => t.includes("云之歌")));

  // 401 B · 白云起音（八音盒）: normal clouds ONLY (equal height 2287 ~229m), 0 enemies, reproducible, single-jump reachable
  assert.equal(JSON.stringify(buildLevel401().level), JSON.stringify(level401));
  const meta401 = level401.side4 as MusicBoxLevelMeta;
  const h401 = meta401.startY! - meta401.goalY!;
  assert.equal(h401, 2287, `401 height ${h401} should equal unified 2287 (~229 m)`);
  assert.ok(level401.rows.every(r => !isEnemy(r[2]) && r[2] !== OBJECT.vanish && r[2] !== OBJECT.spring), "401 must have normal clouds only");
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const r401 = verifyNoDoubleJumpRoute(level401.rows, meta401.mainPathRows!, ch);
    assert.equal(r401.cleared, true, `401 failed single-jump for char ${ch}`);
  }
  const audit401 = auditLevel({ id: 401, rows: level401.rows });
  assert.equal(audit401.goalReachable, true);
  assert.equal(audit401.unreachable.length, 0);

  // 402 G · 高云逐响（马林巴）: normal + vanish + spring (equal height 2287 ~229m), 0 enemies, reproducible, single-jump reachable
  assert.equal(JSON.stringify(buildLevel402().level), JSON.stringify(level402));
  const meta402 = level402.side4 as MusicBoxLevelMeta;
  const h402 = meta402.startY! - meta402.goalY!;
  assert.equal(h402, 2287, `402 height ${h402} should equal unified 2287 (~229 m)`);
  assert.ok(level402.rows.every(r => !isEnemy(r[2])), "402 must have 0 enemies");
  assert.ok(level402.rows.some(r => r[2] === OBJECT.spring), "402 must include spring clouds");
  assert.ok(level402.rows.some(r => r[2] === OBJECT.vanish), "402 must include vanish clouds");
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const r402 = verifyNoDoubleJumpRoute(level402.rows, meta402.mainPathRows!, ch);
    assert.equal(r402.cleared, true, `402 failed single-jump for char ${ch}`);
  }
  const audit402 = auditLevel({ id: 402, rows: level402.rows });
  assert.equal(audit402.goalReachable, true);
  assert.equal(audit402.unreachable.length, 0);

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
  assert.ok(fake.voices.some(v => v.loop && v.midi === LEVEL_MUSIC_PROFILE[403].droneMidis[0] && Math.abs(v.gain - dbToGain(MUSIC_BOX_DRONE_DB)) < 1e-6));

  // Switch to M3.4f comparison profile (Mode A, snap off, echo off, drone off); fixed BGM mp3 removed in M3.5 Chunk 40
  mod.setPitchMode("A");
  mod.setSnapMode("off");
  mod.setEchoEnabled(false);
  mod.setDroneEnabled(false);
  mod.setBgmMode("-12db");
  assert.equal(fake.bgmInstances.length, 0, "M3.5 Chunk 40: fixed bgm_morning.mp3 removed, never starts InnerAudio");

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

  const beat403 = LEVEL_MUSIC_PROFILE[403].beatSec;
  const offBeatOffset403 = LEVEL_MUSIC_PROFILE[403].sixteenthSec / 2;
  // 2. Repeated landings on the SAME cloud (off-beat timestamps for 403's 104 BPM) -> -3, -6, -9, -12, -12 dB & alternating C4/G4; different cloud resets
  const expectedDbs = [-3, -6, -9, -12, -12];
  const expectedMidis = [67, 60, 67, 60, 67];
  for (let i = 0; i < expectedDbs.length; i++) {
    fake.voices.length = 0;
    // Choose timestamps strictly > 40 ms off nearest 16th grid from 2.137 (half a 16th off at 403's 104 BPM)
    fake.setTime(2.137 + offBeatOffset403 + i * beat403);
    mod.onLand!(world, normalObj);
    const repVoice = fake.voices.find(v => v.midi === expectedMidis[i])!;
    assert.ok(repVoice, `repeat ${i}: expected midi ${expectedMidis[i]}`);
    assert.ok(Math.abs(repVoice.gain - dbToGain(expectedDbs[i])) < 1e-6);
  }
  const otherNormalObj = world.objects[meta403.mainPathRows![1]];
  fake.voices.length = 0;
  fake.setTime(2.137 + offBeatOffset403 + 6 * beat403);
  mod.onLand!(world, otherNormalObj);
  const resetVoice = fake.voices.find(v => v.midi !== null && v.midi >= 60)!;
  assert.ok(Math.abs(resetVoice.gain - 1) < 1e-6, "landing on a different cloud must reset repeat attenuation");

  // 3. Vanishing cloud (off-beat) -> M3.5b Chunk 47: -6 dB, ~120 ms truncated + fadeout, NO white-noise click and NO highpass filter
  const vanishObj = world.objects[meta403.sections!.vanishChainRows![0]];
  fake.voices.length = 0;
  const filtersBefore = fake.filterCount;
  const vanishTime = 2.137 + offBeatOffset403 + 8 * beat403;
  fake.setTime(vanishTime);
  mod.onLand!(world, vanishObj);
  const noteVoice = fake.voices.find(v => v.midi !== null && v.midi >= 60)!;
  const clickVoice = fake.voices.find(v => v.midi === null);
  assert.ok(noteVoice, "vanishing cloud must emit truncated melody note");
  assert.equal(clickVoice, undefined, "M3.5b Chunk 47: vanishing cloud must not emit white-noise shatter click");
  assert.equal(noteVoice.startTime, vanishTime);
  assert.ok(Math.abs(noteVoice.gain - dbToGain(MUSIC_BOX_VANISH_DB)) < 1e-6);
  assert.ok(noteVoice.stopTime !== null && Math.abs((noteVoice.stopTime - noteVoice.startTime) - (MUSIC_BOX_VANISH_DURATION_SEC + 0.01)) < 1e-6);
  assert.ok(noteVoice.ramps.some(r => Math.abs(r.endTime - (vanishTime + MUSIC_BOX_VANISH_DURATION_SEC)) < 1e-6));
  assert.equal(fake.filterCount, filtersBefore, "M3.5b Chunk 47: vanishing cloud must not create highpass filter");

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

  // 5. Debug switches: BGM stays silent (fixed BGM removed), drone C3 at -18 dB, DelayNode echo (0.388 s, fb 0.25, wet -12 dB)
  mod.setBgmMode("original");
  mod.setBgmMode("mute");
  assert.equal(fake.bgmInstances.length, 0);

  fake.voices.length = 0;
  mod.setDroneEnabled(true);
  const droneVoices = fake.voices.filter(v => v.loop);
  assert.equal(droneVoices.length, LEVEL_MUSIC_PROFILE[403].droneMidis.length, "M3.5d Chunk 52: drone loops stage tonic root + fifth");
  assert.deepEqual(droneVoices.map(v => v.midi), [...LEVEL_MUSIC_PROFILE[403].droneMidis]);
  assert.ok(droneVoices.every(v => Math.abs(v.gain - dbToGain(MUSIC_BOX_DRONE_DB)) < 1e-6));
  mod.setDroneEnabled(false);

  mod.setEchoEnabled(true);
  assert.equal(fake.delays.length, 1, "echo must use WebAudio DelayNode (not ConvolverNode)");
  assert.ok(Math.abs(fake.delays[0].delayTime - LEVEL_MUSIC_PROFILE[403].delaySec) < 1e-6);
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
  assert.equal(song.passCount, 1);
  assert.equal(song.notes.length, 48); // 4 intro + 40 pass-1 + 4 ending arpeggio notes (M3.6c Chunk 64 single-pass)
  assert.equal(song.introNoteCount, 4);
  assert.ok(Math.abs(song.introDurationSec - 8 * MUSIC_BOX_EIGHTH_SEC) < 1e-9);
  assert.equal(song.totalMelodySlots, 40); // M3.5e Chunk 56: uniform 1 eighth note per melody note
  assert.equal(song.truncated, false);
  assert.equal(song.replayLabel, "重播这首");
  assert.deepEqual([...song.barChords], ["C", "Am", "F", "G", "C"]);
  assert.deepEqual([...song.endingChord], [60, 64, 67, 72]);

  // Bar 1 intro (4 quarter notes) + single pass (bar 2+, uniform eighth spacing) + ending arpeggio
  const introOffset = song.introNoteCount;
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(song.notes[introOffset + i].timeSec - (song.introDurationSec + i * MUSIC_BOX_EIGHTH_SEC)) < 1e-9);
  }
  assert.ok(Math.abs(song.notes[introOffset + 40].timeSec - song.endingTimeSec) < 1e-9);

  // First melody note of each 8-slot bar gets +3 dB; vanish notes get -3 dB + 0.18s + reverb (no click, M3.5b Chunk 47); others 0 dB
  for (let i = 0; i < 40; i++) {
    const n1 = song.notes[introOffset + i];
    const expectedDb = i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0
      ? ACCENT_DB
      : (seq40[i].short ? MUSIC_BOX_SONG_VANISH_DB : 0);
    assert.equal(n1.db, expectedDb, `note ${i} db mismatch`);
    assert.equal(Boolean(n1.short), seq40[i].short, `note ${i} short flag mismatch`);
    if (seq40[i].short) {
      assert.equal(n1.shortDurationSec, MUSIC_BOX_SONG_VANISH_DURATION_SEC);
      assert.equal(n1.reverb, true);
      assert.equal(n1.click, undefined, "M3.5b Chunk 47: end-of-run vanish note must not emit click");
    }
  }

  // Bass events: 1 intro bar (2 events) + 5 bars × 1 pass × 2 events/bar = 12 events, all low octave (< 60)
  const bass = song.bassEvents!;
  assert.equal(bass.length, 12);
  const expectedChordCycle = MUSIC_BOX_SONG_CHORDS;
  const expectedRootPc: Record<string, number> = { C: 0, Am: 9, F: 5, G: 7 };
  const expectedFifthPc: Record<string, number> = { C: 7, Am: 4, F: 0, G: 2 };
  for (let b = 0; b < 5; b++) {
    const chord = expectedChordCycle[b % 4];
    const evRoot = bass[2 + b * 2];
    const evFifth = bass[2 + b * 2 + 1];
    assert.equal(evRoot.chord, chord);
    assert.equal(evRoot.role, "root");
    assert.ok(evRoot.midi < 60, `bass root ${evRoot.midi} must be low octave`);
    assert.equal(evRoot.midi % 12, expectedRootPc[chord]);
    assert.ok(Math.abs(evRoot.timeSec - (song.introDurationSec + (b * 8) * MUSIC_BOX_EIGHTH_SEC)) < 1e-9);

    assert.equal(evFifth.chord, chord);
    assert.equal(evFifth.role, "fifth");
    assert.ok(evFifth.midi < 60, `bass fifth ${evFifth.midi} must be low octave`);
    assert.equal(evFifth.midi % 12, expectedFifthPc[chord]);
    assert.ok(Math.abs(evFifth.timeSec - (song.introDurationSec + (b * 8 + 4) * MUSIC_BOX_EIGHTH_SEC)) < 1e-9);
  }

  // Ending tonic arpeggio carries C4-E4-G4-C5 ascending notes with fadeout + dotted-8th DelayNode echo send
  const endingNotes = song.notes.slice(introOffset + 40, introOffset + 44);
  assert.deepEqual(endingNotes.map(n => n.midi), [...MUSIC_BOX_ENDING_CHORD]);
  for (let i = 0; i < endingNotes.length; i++) {
    assert.ok(endingNotes[i].short && (endingNotes[i].fadeOutSec ?? 0) > 0 && endingNotes[i].sendToDelay === true);
    if (i > 0) assert.ok(endingNotes[i].timeSec > endingNotes[i - 1].timeSec, "ending arpeggio must ascend in time");
  }

  // 2. Super-long sequence (200 notes) caps cleanly to MUSIC_BOX_SONG_MAX_NOTES (<= 60 s across 2 passes at 116 BPM)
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

  // Clear-screen M3.6 Chunk 61 4-button panel renders 播放成曲, 设为 BGM, 再来一次, 返回
  const clearLabels: string[] = [];
  mod.drawClear!(canvasMock({ fillText: t => clearLabels.push(String(t)) }), null);
  assert.ok(clearLabels.includes("播放成曲"), "clear panel must show 播放成曲 button");
  assert.ok(clearLabels.includes("设为 BGM"), "clear panel must show 设为 BGM button");
  assert.ok(clearLabels.includes("再来一次"), "clear panel must show 再来一次 button");
  assert.ok(clearLabels.includes("返回"), "clear panel must show 返回 button");

  // Step through full playback and verify stage 403 ending tonic arpeggio (A4-C5-E5-A5) plays
  for (let ms = 60; ms <= Math.ceil(built.totalSec * 1000) + 180; ms += 60) {
    fake.setTime(5.0 + ms / 1000);
    mod.stepClear!(60);
  }
  assert.equal(mod.scheduler.finished, true);
  const endVoices = fake.voices.filter(v => v.midi !== null && v.startTime >= 5.0 + built.endingTimeSec - 0.05);
  for (const m of LEVEL_MUSIC_PROFILE[403].endingChord) {
    assert.ok(endVoices.some(v => v.midi === m), `ending arpeggio voice MIDI ${m} must play`);
  }

  // Clicking "播放成曲" restarts playback from note 1
  assert.equal(
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.playSongBtn.x + 20, MUSIC_BOX_CLEAR_UI.playSongBtn.y + 20),
    true,
  );
  assert.equal(mod.scheduler.playing, true);
  assert.equal(mod.scheduler.elapsedSec, 0);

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
        // M3.5b Chunk 47: Vanish note in end-of-run song keeps -3 dB / 0.18s / reverb, without shatter click
        assert.equal(
          fake.voices.some(v => v.midi === null && Math.abs(v.startTime - note.timeSec) < 0.02),
          false,
          `count=${count} vanish note ${i} must not emit shatter click`,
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

  // 3. M3.6d Chunk 65: Mode M binds pitch strictly to mood's registerMidis (height-independent); C6 cap still clamps <= 84
  const startY = meta403.startY!;
  const goalY = meta403.goalY!;
  const seg0Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: startY, rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const seg1Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: Math.round((startY + goalY) / 2), rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const seg2Midi = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4 });
  const starryTopA6 = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 0, startY, goalY, octaveCap: "A6", fixedDegree: 4, profile: LEVEL_MUSIC_PROFILE[402] });
  const starryTopC6 = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 0, startY, goalY, octaveCap: "C6", fixedDegree: 4, profile: LEVEL_MUSIC_PROFILE[402] });
  assert.equal(seg0Midi, 81); // morning degree 4 = A5 at start
  assert.equal(seg1Midi, 81); // morning degree 4 = A5 at mid
  assert.equal(seg2Midi, 81); // morning degree 4 = A5 at goal (height-independent)
  assert.equal(starryTopA6, 88); // starry degree 4 = E6
  assert.equal(starryTopC6, 76); // starry degree 4 clamped <= C6 -> E5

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

  // Landing 0 at t = 10.0 anchors grid & plucks stage tonic root (-15 dB) for new highest row (M3.5d Chunk 52: 403 -> A3)
  const profile403 = LEVEL_MUSIC_PROFILE[403];
  fake.voices.length = 0;
  fake.setTime(10.0);
  mod.onLand!(world, cloud0);
  assert.ok(
    fake.voices.some(v => v.midi === profile403.layerRootMidi && Math.abs(v.gain - dbToGain(MUSIC_BOX_LAYER_ROOT_DB)) < 1e-6),
    "new highest cloud row must trigger stage tonic root -15 dB pluck",
  );

  // Landing 1 on exact 16th grid (+2*16th + 20ms <= 40ms) -> on-beat reward: +3 dB melody + profile harmony at -6 dB + tonic root pluck
  fake.voices.length = 0;
  const s16_403 = profile403.sixteenthSec;
  const onBeatTime = 10.0 + 2 * s16_403 + 0.02;
  fake.setTime(onBeatTime);
  const scoreBefore = world.score;
  const medalsBefore = world.medals;
  mod.onLand!(world, cloud1);
  const expectedMidi1 = mod.recordedNotes.at(-1)!.midi;
  const expectedThird1 = resolveProfileHarmony(expectedMidi1, profile403, profile403.chords[0], "A6");
  assert.equal(mod.recordedNotes.at(-1)!.onBeat, true);
  assert.equal(mod.stats.onBeatCount, 1);
  assert.ok(fake.voices.some(v => v.midi === expectedMidi1 && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === expectedThird1 && Math.abs(v.gain - dbToGain(MUSIC_BOX_THIRD_DB)) < 1e-5));
  assert.equal(world.score, scoreBefore, "on-beat reward must not touch score");
  assert.equal(world.medals, medalsBefore, "on-beat reward must not touch stars");

  // Re-landing on lower cloud0 must NOT trigger a new layer root pluck
  fake.voices.length = 0;
  fake.setTime(10.0 + 4 * s16_403 + s16_403 / 2); // off-beat at 403's 104 BPM
  mod.onLand!(world, cloud0);
  assert.ok(!fake.voices.some(v => v.midi === profile403.layerRootMidi), "landing lower must not pluck tonic root");

  // Off-beat landing on higher cloud2 -> normal 0 dB melody, NO harmony, YES layer root pluck
  fake.voices.length = 0;
  fake.setTime(10.0 + 6 * s16_403 + s16_403 / 2);
  mod.onLand!(world, cloud2);
  const expectedMidi2 = mod.recordedNotes.at(-1)!.midi;
  assert.equal(mod.recordedNotes.at(-1)!.onBeat, false);
  assert.ok(fake.voices.some(v => v.midi === expectedMidi2 && Math.abs(v.gain - 1) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === profile403.layerRootMidi));

  // M3.4h Chunk 38: Vanishing cloud uses plat_vanish / plat_vanish_N frames with Muse tint, never strokeRect or setLineDash
  const vanishRowIdx = meta403.sections!.vanishChainRows![0];
  const vanishObj = world.objects[vanishRowIdx];
  let dashedCalls = 0;
  let strokeRectCalls = 0;
  const vanishDrawn: { key: string; eff: unknown }[] = [];
  const drawSpyCtx = canvasMock({
    setLineDash() { dashedCalls++; },
    strokeRect() { strokeRectCalls++; },
  });
  const drawSpyArt = {
    sprite: (_c: unknown, k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => {
      vanishDrawn.push({ key: k, eff });
    },
  };

  vanishObj.vanish = 0;
  const drewVanish = mod.drawCloud!(drawSpyCtx, drawSpyArt, vanishObj, 120, 200);
  assert.equal(drewVanish, true);
  vanishObj.vanish = VANISH_TICKS - 1;
  mod.drawCloud!(drawSpyCtx, drawSpyArt, vanishObj, 120, 200);
  vanishObj.vanish = VANISH_TICKS - 2;
  mod.drawCloud!(drawSpyCtx, drawSpyArt, vanishObj, 120, 200);
  vanishObj.vanish = 0;

  assert.equal(dashedCalls, 0, "403 drawCloud must not call setLineDash");
  assert.equal(strokeRectCalls, 0, "403 drawCloud must not call strokeRect");
  const expectedVanishRgb = museColorForDegree(mod.cloudDegrees.get(vanishRowIdx)!).rgb;
  assert.deepEqual(vanishDrawn, [
    { key: "plat_vanish", eff: expectedVanishRgb },
    { key: "plat_vanish_1", eff: expectedVanishRgb },
    { key: "plat_vanish_2", eff: expectedVanishRgb },
  ]);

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
  assert.equal(song.passCount, 1);
  assert.equal(song.melodyNoteCount, 32);
  assert.equal(song.pass1Notes.length, 32);
  assert.equal(song.notes.length, 40); // 4 intro + 32 pass1 + 4 ending arpeggio notes (M3.6c Chunk 64 single-pass)
  assert.equal(song.introNoteCount, 4);
  assert.equal(song.totalMelodySlots, 32); // M3.5e Chunk 56: 32 notes × 1 eighth = 4 bars
  assert.equal(song.barChords.length, 4); // C, Am, F, G
  assert.equal(song.passGapSec, 0);
  assert.equal(MUSIC_BOX_SONG_PASS_GAP_SLOTS, 0);
  assert.ok(Math.abs(song.endingTimeSec - (song.introDurationSec + song.pass1DurationSec)) < 1e-9);
  assert.equal(song.pass2StartSec, song.endingTimeSec);

  // Single pass (after 4-note Bar-1 intro): downbeats (0, 8, 16, 24) get +3 dB and key/chord-aware harmony (-6 dB); zero pass-2 notes
  const profile401 = LEVEL_MUSIC_PROFILE[401];
  const introOffset = song.introNoteCount;
  for (let i = 0; i < 32; i++) {
    const n1 = song.notes[introOffset + i];
    assert.equal(n1.pass, 1);
    assert.equal(n1.sourceIndex, i);
    const barChord = song.barChords[Math.floor(i / MUSIC_BOX_SONG_SLOTS_PER_BAR)];
    if (i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0) {
      assert.equal(n1.db, ACCENT_DB);
      assert.ok(n1.harmony, `bar downbeat ${i} must have key/chord-aware harmony`);
      assert.equal(n1.harmony!.midi, resolveProfileHarmony(n1.midi, profile401, barChord, "A6"));
      assert.equal(n1.harmony!.db, MUSIC_BOX_THIRD_DB);
    } else {
      assert.equal(n1.harmony, null, `non-downbeat ${i} should not double harmony in single-pass song`);
    }
  }
  assert.equal(song.notes.filter(n => n.pass === 2).length, 0, "M3.6c Chunk 64: single-pass song has zero pass-2 notes");

  // Per-bar open-fifth sustained pad: 1 intro bar + 4 bars × 1 pass = 5 pads, low octave (< 60), -18 dB, F bar uses A-E
  assert.equal(song.padEvents.length, 5);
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
  assert.ok(fake.delays.length >= 1 && Math.abs(fake.delays[0].delayTime - LEVEL_MUSIC_PROFILE[403].delaySec) < 1e-6);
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

test("M3.6 Chunk 61: standalone Cloud Song clear panel has strictly 4 buttons (播放成曲/设为BGM/再来一次/返回), mood+note title, pitch bars & progress, zero stars/wallet/crowns/time, and retry re-opens mood picker on current mood", async () => {
  resetMusicBoxSessionSettings();
  const { loadLastCloudSongMood, resetLastCloudSongMood } = await import("../minigame/src/side4/index.ts");

  // 1. Pitch bar height strictly increases linearly with MIDI: C4 (60) = 25% of avail height, A6 (93) = 100%
  assert.ok(Math.abs(pitchBarHeightPx(60) / pitchBarHeightPx(93) - 0.25) < 1e-6, "C4 must be 25% of A6 height");
  assert.equal(pitchBarHeightPx(93), MUSIC_BOX_CLEAR_UI.pitchBarAvailH, "A6 must fill 100% of available bar height");
  for (let i = 1; i < MUSIC_BOX_PENTATONIC_MUSE.length; i++) {
    const prev = MUSIC_BOX_PENTATONIC_MUSE[i - 1];
    const curr = MUSIC_BOX_PENTATONIC_MUSE[i];
    assert.ok(
      pitchBarHeightPx(curr) > pitchBarHeightPx(prev),
      `pitchBarHeightPx(${curr}) must exceed pitchBarHeightPx(${prev})`,
    );
  }

  // 2. All 4 button rects stay inside panel box and do not overlap each other
  const btnRects = [
    MUSIC_BOX_CLEAR_UI.playSongBtn,
    MUSIC_BOX_CLEAR_UI.setBgmBtn,
    MUSIC_BOX_CLEAR_UI.retryBtn,
    MUSIC_BOX_CLEAR_UI.backBtn,
  ];
  const box = MUSIC_BOX_CLEAR_UI.box;
  for (let i = 0; i < btnRects.length; i++) {
    const r = btnRects[i];
    assert.ok(r.x >= box.x && r.y >= box.y && r.x + r.w <= box.x + box.w && r.y + r.h <= box.y + box.h);
    for (let j = i + 1; j < btnRects.length; j++) {
      const o = btnRects[j];
      const overlaps = r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y;
      assert.equal(overlaps, false, `clear buttons ${i} and ${j} must not overlap`);
    }
  }

  // 3. Build a run with mood="starry" (normal, vanish, spring landings) and clear hooks
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  let retryCalls = 0;
  let exitCalls = 0;
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true, fake.host, {
    moodId: "starry",
    onRetry: () => { retryCalls++; },
    onExit: () => { exitCalls++; },
  });
  assert.equal(mod.customClear, true, "Cloud Song must replace default clear screen completely");

  const cloud0 = world.objects[meta403.mainPathRows![0]];
  const cloud1 = world.objects[meta403.mainPathRows![1]];
  const vanishObj = world.objects[meta403.sections!.vanishChainRows![0]];
  const springObj = world.objects[meta403.sections!.springChainRows![0]];

  fake.setTime(2.0);
  mod.onLand!(world, cloud0);
  fake.setTime(2.0 + 4 * MUSIC_BOX_16TH_SEC + 0.01);
  mod.onLand!(world, cloud1);
  fake.setTime(2.0 + 8 * MUSIC_BOX_16TH_SEC + 0.06);
  mod.onLand!(world, vanishObj);
  fake.setTime(2.0 + 12 * MUSIC_BOX_16TH_SEC + 0.01);
  mod.onLand!(world, springObj);

  fake.voices.length = 0;
  fake.setTime(10.0);
  mod.onClear!(world);
  const song = mod.getBuiltSong()!;
  assert.equal(song.pass1Notes.length, mod.recordedNotes.length, "1 pitch bar per single-pass melody note");

  // 4. Playback cursor maps elapsedSec at note k -> activeIndex === k across the single pass
  for (let k = 0; k < song.melodyNoteCount; k++) {
    const c1 = resolveMusicBoxPlaybackCursor(song, song.pass1Notes[k].timeSec, false);
    assert.equal(c1.pass, 1);
    assert.equal(c1.activeIndex, k, `at note ${k} time must highlight bar ${k}`);
    assert.equal(c1.playedCount, k + 1);
  }
  const cEnd = resolveMusicBoxPlaybackCursor(song, song.endingTimeSec, false);
  assert.equal(cEnd.pass, 1);
  assert.equal(cEnd.inEnding, true);
  assert.equal(cEnd.playedCount, song.melodyNoteCount);
  const cDone = resolveMusicBoxPlaybackCursor(song, song.totalSec, true);
  assert.equal(cDone.playedCount, song.melodyNoteCount, "finished playback shows full progress bar");

  // 5. Draw uses unified art.panel (1 ui_panel + strictly 4 button panels), title with mood + recorded count,
  //    pitch bars & progress, and ZERO stars/wallet/crowns/time/score
  const panelCalls: { x: number; y: number; w: number; h: number; key?: string }[] = [];
  const p1Texts: string[] = [];
  let dashedBars = 0;
  mod.drawClear!(
    canvasMock({
      fillText: t => p1Texts.push(String(t)),
      setLineDash(d) { if (Array.from(d).length > 0) dashedBars++; },
    }),
    { panel: (_c: unknown, x: number, y: number, w: number, h: number, key?: string) => panelCalls.push({ x, y, w, h, key }) },
  );
  assert.equal(panelCalls[0]?.key, "ui_panel");
  const buttonPanels = panelCalls.slice(1);
  assert.equal(buttonPanels.length, 4, `clear panel must render strictly 4 buttons, got ${buttonPanels.length}`);
  assert.ok(p1Texts.includes(`星空 · 已录 ${mod.recordedNotes.length} 音`), `expected mood+note header in ${JSON.stringify(p1Texts)}`);
  assert.ok(p1Texts.includes("播放成曲"));
  assert.ok(p1Texts.includes("设为 BGM"));
  assert.ok(p1Texts.includes("再来一次"));
  assert.ok(p1Texts.includes("返回"));
  assert.ok(p1Texts.some(t => t.includes(`/ ${song.melodyNoteCount}`)));
  assert.ok(dashedBars >= 1, "vanish cloud pitch bar must render with dashed outline");
  // No stars, wallet, crowns, time, score, or pause/next-level buttons
  assert.ok(!p1Texts.some(t => /星星|王冠|时间|总分|过程分|钱包|暂停|下一关/.test(t)));

  // 6. Button actions: 播放成曲 restarts from 0; single-pass shows 成曲播放 / 播放完毕; 再来一次 triggers retry + preserves mood; 返回 exits
  fake.voices.length = 0;
  fake.setTime(30.0);
  assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.playSongBtn.x + 20, MUSIC_BOX_CLEAR_UI.playSongBtn.y + 20), true);
  assert.equal(mod.scheduler.playing, true);
  assert.equal(mod.scheduler.elapsedSec, 0, "播放成曲 must restart from note 1 (elapsedSec = 0)");

  mod.scheduler.elapsedSec = song.introDurationSec + song.eighthSec * 0.5;
  const playTexts: string[] = [];
  mod.drawClear!(canvasMock({ fillText: t => playTexts.push(String(t)) }), null);
  assert.ok(playTexts.some(t => t.includes("成曲播放")), "single-pass playback must label 成曲播放");
  assert.ok(!playTexts.some(t => t.includes("第 2/2 遍")), "single-pass playback must not label 第 2/2 遍");

  // Tap 再来一次 -> invokes onRetry, stops song, saves current mood ("starry") so re-entering highlights "starry"
  resetLastCloudSongMood();
  assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.retryBtn.x + 20, MUSIC_BOX_CLEAR_UI.retryBtn.y + 20), true);
  assert.equal(retryCalls, 1);
  assert.equal(mod.scheduler.playing, false);
  assert.equal(loadLastCloudSongMood(), "starry", "retry must save current mood for mood picker highlight");
  const wRetry = createWorld(level403.rows);
  const modRetry = createMusicBoxPlayMod(wRetry, level403, player, () => true, false, fake.host, { openMoodPicker: true });
  assert.equal(modRetry.moodPicker.open, true);
  assert.equal(modRetry.moodPicker.highlighted, "starry", "retry mood picker must highlight this run's mood");

  // Tap 返回 -> invokes onExit and stops playback
  mod.onClear!(world);
  assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.backBtn.x + 20, MUSIC_BOX_CLEAR_UI.backBtn.y + 20), true);
  assert.equal(exitCalls, 1);
  assert.equal(mod.scheduler.playing, false);

  // 7. All 3 Cloud Song levels (401, 402, 403) use the standalone 4-button pure-creation clear panel
  for (const lvl of [level401, level402]) {
    const w = createWorld(lvl.rows);
    const m = createMusicBoxPlayMod(w, lvl, player, () => true, true, fake.host);
    m.onLand!(w, w.objects[(lvl.side4 as MusicBoxLevelMeta).mainPathRows![0]]);
    m.onClear!(w);
    const panels: { x: number; y: number; w: number; h: number; key?: string }[] = [];
    m.drawClear!(
      canvasMock(),
      { panel: (_c: unknown, x: number, y: number, w2: number, h2: number, key?: string) => panels.push({ x, y, w: w2, h: h2, key }) },
    );
    assert.deepEqual(panels[0], { ...MUSIC_BOX_CLEAR_UI.box, key: "ui_panel" }, `level ${lvl.id} must use 4-button clear panel`);
    assert.equal(panels.length, 5, `level ${lvl.id} must draw 1 outer panel + 4 buttons`);
  }

  mod.disposeBgm();
  player.dispose();
  resetLastCloudSongMood();
  resetMusicBoxSessionSettings();
});


test("M3.5 Chunk 43: clear panel '设为 BGM' saves exact notes (<=104 & <=2KB), enables BGM, switches label to '已设为 BGM', and requires replace confirmation when BGM already exists", async () => {
  resetMusicBoxSessionSettings();
  const { CUSTOM_BGM_MAX_BYTES, deserializeCustomBgmNotes, serializeCustomBgm } = await import("../minigame/src/music/index.ts");

  // 1. Overlong sequence (200 notes) truncates to tail 104 notes and stays <= 2 KB JSON
  const seq200: MusicBoxRecordedNote[] = Array.from({ length: 200 }, (_, i) => ({
    midi: MUSIC_BOX_PENTATONIC_MUSE[i % MUSIC_BOX_PENTATONIC_MUSE.length],
    noteName: "C4",
    octave: 4,
    cloudKind: i % 5 === 1 ? "vanish" : i % 5 === 2 ? "spring" : "normal",
    landTimeSec: i * 0.3,
    startTimeSec: i * 0.3,
    delayMs: 0,
    heightUnits: i * 10,
    short: i % 5 === 1,
    onBeat: i % 3 === 0,
  }));
  const payload200 = serializeCustomBgm(seq200, 403, 1700000000000);
  assert.equal(payload200.levelId, 403);
  assert.equal(payload200.savedAt, 1700000000000);
  assert.equal(payload200.notes.length, MUSIC_BOX_SONG_MAX_NOTES);
  assert.ok(JSON.stringify({ enabled: true, ...payload200 }).length <= CUSTOM_BGM_MAX_BYTES);
  const restored200 = deserializeCustomBgmNotes(payload200.notes, payload200.levelId, payload200.moodId);
  assert.equal(restored200.length, MUSIC_BOX_SONG_MAX_NOTES);
  for (let i = 0; i < MUSIC_BOX_SONG_MAX_NOTES; i++) {
    const orig = seq200[200 - MUSIC_BOX_SONG_MAX_NOTES + i];
    // M3.6d Chunk 65: deserialized notes map onto the saved mood's fixed 5-note registerMidis (preserving degree/pc, cloudKind, onBeat).
    assert.equal(((restored200[i].midi % 12) + 12) % 12, ((orig.midi % 12) + 12) % 12);
    assert.ok(LEVEL_MUSIC_PROFILE[403].registerMidis.includes(restored200[i].midi));
    assert.equal(restored200[i].cloudKind, orig.cloudKind);
    assert.equal(Boolean(restored200[i].onBeat), Boolean(orig.onBeat));
  }
  // Tight custom maxBytes cap further trims oldest notes to stay within limit
  const tight = serializeCustomBgm(seq200, 401, 1700000000000, 220);
  assert.ok(JSON.stringify({ enabled: true, ...tight }).length <= 220);

  // 2. Clear panel integration: no saved BGM -> "设为 BGM" saves immediately & enables BGM; existing BGM -> "替换 BGM" confirms first
  const storage = new Map<string, unknown>();
  Object.assign(topWx, {
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: unknown) => storage.set(k, structuredClone(v)),
    createInnerAudioContext: () => ({ src: "", paused: true, volume: 1, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
  });
  const { createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");
  try {
    const audio = createAudio();
    assert.equal(audio.hasCustomBgm, false);
    assert.equal(audio.bgmEnabled, false);

    const fake = createMusicBoxFakeHost();
    const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
    await player.preload();

    // Run 1 (no existing BGM): level 401
    const world1 = createWorld(level401.rows);
    const mod1 = createMusicBoxPlayMod(world1, level401, player, () => true, true, fake.host, {
      hasCustomBgm: () => audio.hasCustomBgm,
      onSaveCustomBgm: rec => audio.saveCustomBgm(rec),
    });
    const m401 = level401.side4 as MusicBoxLevelMeta;
    fake.setTime(1.0);
    mod1.onLand!(world1, world1.objects[m401.mainPathRows![0]]);
    fake.setTime(1.0 + 4 * MUSIC_BOX_16TH_SEC + 0.01);
    mod1.onLand!(world1, world1.objects[m401.mainPathRows![1]]);
    mod1.onClear!(world1);

    const labelsBefore: string[] = [];
    mod1.drawClear!(canvasMock({ fillText: t => labelsBefore.push(String(t)) }), null);
    assert.ok(labelsBefore.includes("设为 BGM"));

    // Tap "设为 BGM"
    assert.equal(mod1.touchClear!(MUSIC_BOX_CLEAR_UI.setBgmBtn.x + 20, MUSIC_BOX_CLEAR_UI.setBgmBtn.y + 20), true);
    assert.equal(audio.hasCustomBgm, true);
    assert.equal(audio.bgmEnabled, true, "saving BGM must automatically enable BGM switch");
    const saved1 = storage.get(CUSTOM_BGM_KEY) as { enabled: boolean; levelId: number; notes: readonly [number, number, number][] };
    assert.equal(saved1.enabled, true);
    assert.equal(saved1.levelId, 401);
    assert.deepEqual(saved1.notes.map(n => n[0]), mod1.recordedNotes.map(n => n.midi));

    const labelsAfter: string[] = [];
    mod1.drawClear!(canvasMock({ fillText: t => labelsAfter.push(String(t)) }), null);
    assert.ok(labelsAfter.includes("已设为 BGM"));
    assert.ok(labelsAfter.includes("已设为游戏 BGM"), "must show short confirmation notice");

    // Run 2 (BGM already exists): button reads "替换 BGM", first tap shows "替换当前 BGM？" without overwriting
    const world2 = createWorld(level402.rows);
    const mod2 = createMusicBoxPlayMod(world2, level402, player, () => true, true, fake.host, {
      hasCustomBgm: () => audio.hasCustomBgm,
      onSaveCustomBgm: rec => audio.saveCustomBgm(rec),
    });
    const m402 = level402.side4 as MusicBoxLevelMeta;
    fake.setTime(5.0);
    mod2.onLand!(world2, world2.objects[m402.mainPathRows![0]]);
    fake.setTime(5.5);
    mod2.onLand!(world2, world2.objects[m402.sections!.vanishChainRows![0]]);
    mod2.onClear!(world2);

    const labelsRun2: string[] = [];
    mod2.drawClear!(canvasMock({ fillText: t => labelsRun2.push(String(t)) }), null);
    assert.ok(labelsRun2.includes("替换 BGM"));

    // First tap opens confirmation, does NOT overwrite saved1 yet
    assert.equal(mod2.touchClear!(MUSIC_BOX_CLEAR_UI.setBgmBtn.x + 20, MUSIC_BOX_CLEAR_UI.setBgmBtn.y + 20), true);
    assert.equal(mod2.getClearUiSnapshot().confirmingReplace, true);
    assert.equal((storage.get(CUSTOM_BGM_KEY) as { levelId: number }).levelId, 401);

    const confirmLabels: string[] = [];
    mod2.drawClear!(canvasMock({ fillText: t => confirmLabels.push(String(t)) }), null);
    assert.ok(confirmLabels.includes("替换当前 BGM？"));

    // Tap Cancel -> closes dialog, still level 401
    assert.equal(mod2.touchClear!(MUSIC_BOX_CLEAR_UI.confirmNoBtn.x + 20, MUSIC_BOX_CLEAR_UI.confirmNoBtn.y + 20), true);
    assert.equal(mod2.getClearUiSnapshot().confirmingReplace, false);
    assert.equal((storage.get(CUSTOM_BGM_KEY) as { levelId: number }).levelId, 401);

    // Tap "替换 BGM" again, then Confirm -> overwrites with level 402 & re-enables BGM
    audio.toggleBgm();
    assert.equal(audio.bgmEnabled, false);
    mod2.touchClear!(MUSIC_BOX_CLEAR_UI.setBgmBtn.x + 20, MUSIC_BOX_CLEAR_UI.setBgmBtn.y + 20);
    mod2.touchClear!(MUSIC_BOX_CLEAR_UI.confirmYesBtn.x + 20, MUSIC_BOX_CLEAR_UI.confirmYesBtn.y + 20);
    assert.equal(mod2.getClearUiSnapshot().confirmingReplace, false);
    assert.equal(mod2.getClearUiSnapshot().bgmSaved, true);
    assert.equal(audio.bgmEnabled, true);
    const saved2 = storage.get(CUSTOM_BGM_KEY) as { levelId: number; notes: readonly [number, number, number][] };
    assert.equal(saved2.levelId, 402);
    assert.deepEqual(saved2.notes.map(n => n[0]), mod2.recordedNotes.map(n => n.midi));

    player.dispose();
  } finally {
    for (const k of Object.keys(topWx)) delete topWx[k];
  }
  resetMusicBoxSessionSettings();
});

test("M3.5b Chunk 47: Cloud Song strips jump/spring/double_jump/vanish SFX while keeping spring arpeggio & non-cloud cues; mainline unchanged", async () => {
  const { stepWorld } = await import("../minigame/src/core/world.ts");
  const NO_INPUT = { heldL: false, heldR: false, pressL: false, pressR: false, pressJump: null };
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const rows = [
    [52, 240, OBJECT.platform, -1],
    [52, 200, OBJECT.vanish, 0],
    [52, 160, OBJECT.spring, 0],
    [52, 100, OBJECT.medal, 0],
    [52, 60, OBJECT.platform, -5],
  ];
  const cloudWorld = createWorld(rows);
  const lv: SideLevel = { id: 402, stage: 2, kind: "climb", rows };
  cloudWorld.sideMod = createMusicBoxPlayMod(cloudWorld, lv, player, () => true, false, fake.host);

  // 1) Normal cloud landing -> no jump SFX
  cloudWorld.player.x = 64; cloudWorld.player.y = 241; cloudWorld.player.py = 235; cloudWorld.player.vy = 4; cloudWorld.player.state = "fall";
  stepWorld(cloudWorld, NO_INPUT);
  assert.equal(cloudWorld.sounds.includes("jump"), false);
  assert.equal(cloudWorld.sounds.includes("spring"), false);
  assert.equal(cloudWorld.sounds.includes("double_jump"), false);

  // 2) Vanishing cloud landing -> no vanish/jump SFX and no shatter click
  fake.voices.length = 0;
  cloudWorld.player.x = 64; cloudWorld.player.y = 201; cloudWorld.player.py = 195; cloudWorld.player.vy = 4; cloudWorld.player.state = "fall";
  stepWorld(cloudWorld, NO_INPUT);
  assert.equal(cloudWorld.sounds.includes("vanish"), false);
  assert.equal(cloudWorld.sounds.includes("jump"), false);
  assert.equal(fake.voices.some(v => v.midi === null), false, "vanish cloud must not emit shatter click");

  // 3) Spring cloud landing -> no spring SFX, 4-note ascending pentatonic arpeggio preserved
  fake.voices.length = 0;
  cloudWorld.player.x = 64; cloudWorld.player.y = 161; cloudWorld.player.py = 155; cloudWorld.player.vy = 4; cloudWorld.player.state = "fall";
  stepWorld(cloudWorld, NO_INPUT);
  assert.equal(cloudWorld.sounds.includes("spring"), false);
  assert.ok(fake.voices.filter(v => v.midi !== null && v.midi >= 60).length >= 2, "spring 4-note arpeggio must remain");

  // 4) Mid-air double jump -> double_jump SFX stripped, non-cloud cues preserved
  cloudWorld.player.state = "rise";
  cloudWorld.player.vy = -1;
  cloudWorld.player.landed = false;
  stepWorld(cloudWorld, { ...NO_INPUT, pressJump: "M" });
  assert.equal(cloudWorld.sounds.includes("double_jump"), false, "double_jump SFX must be stripped in Cloud Song");

  cloudWorld.sounds.push("hurt", "clear", "jump", "spring", "double_jump", "vanish");
  cloudWorld.sideMod.stepAfter!(cloudWorld);
  assert.deepEqual(cloudWorld.sounds, ["hurt", "clear"]);

  // 5) Mainline world (no side4 mod) keeps jump/spring SFX completely unchanged
  const mainWorld = createWorld(rows);
  mainWorld.player.x = 64; mainWorld.player.y = 241; mainWorld.player.py = 235; mainWorld.player.vy = 4; mainWorld.player.state = "fall";
  stepWorld(mainWorld, NO_INPUT);
  assert.equal(mainWorld.sounds.includes("jump"), true, "mainline normal cloud must keep jump SFX");
  mainWorld.player.x = 64; mainWorld.player.y = 161; mainWorld.player.py = 155; mainWorld.player.vy = 4; mainWorld.player.state = "fall";
  stepWorld(mainWorld, NO_INPUT);
  assert.equal(mainWorld.sounds.includes("spring"), true, "mainline spring cloud must keep spring SFX");
  player.dispose();
});

test("M3.5b Chunk 47b: landing on normal/vanish/spring clouds spawns matching solfege popups (1st note only for spring, no 3rd on beat), fades over 22 ticks, and clears on reset", async () => {
  const { stepWorld } = await import("../minigame/src/core/world.ts");
  const { NO_INPUT } = await import("../minigame/src/core/types.ts");
  const { profileSolfegeForMidi, museColorForMidi } = await import("../minigame/src/music/index.ts");
  const p402 = LEVEL_MUSIC_PROFILE[402];
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const rows = [
    [52, 240, OBJECT.platform, -1],
    [40, 200, OBJECT.vanish, 0],
    [68, 160, OBJECT.spring, 0],
    [52, 60, OBJECT.platform, -5],
  ];
  const world = createWorld(rows);
  const lv: SideLevel = { id: 402, stage: 2, kind: "climb", rows };
  const mod = createMusicBoxPlayMod(world, lv, player, () => true, false, fake.host);
  world.sideMod = mod;

  // 1) Normal cloud -> 1 popup with matching movable-do solfege & color at (x+12, y-4)
  const normalObj = world.objects[0];
  mod.onLand!(world, normalObj);
  assert.equal(mod.popups.length, 1);
  const p0 = mod.popups[0];
  const midi0 = mod.recordedNotes[0].midi;
  assert.equal(p0.text, profileSolfegeForMidi(midi0, p402));
  assert.equal(p0.color, museColorForMidi(midi0, p402).hex);
  assert.equal(p0.x, normalObj.x + 12);
  assert.equal(p0.y, normalObj.y - 4);
  assert.ok(["do", "re", "mi", "sol", "la"].includes(p0.text));

  // 2) Vanish cloud (on-beat triggering upper 3rd) -> only 1 popup (primary note, no 3rd popup)
  fake.setTime(p402.beatSec); // exact on-beat at 402's 126 BPM
  const vanishObj = world.objects[1];
  const beforeVanish = mod.recordedNotes.length;
  mod.onLand!(world, vanishObj);
  assert.equal(mod.popups.length, 2, "on-beat vanish landing must spawn exactly 1 popup (no extra 3rd)");
  const p1 = mod.popups[1];
  const midi1 = mod.recordedNotes[beforeVanish].midi;
  assert.equal(p1.text, profileSolfegeForMidi(midi1, p402));
  assert.equal(p1.color, museColorForMidi(midi1, p402).hex);
  assert.equal(p1.x, vanishObj.x + 12);
  assert.equal(p1.y, vanishObj.y - 4);

  // 3) Spring cloud (4-note arpeggio) -> only 1 popup for the FIRST arpeggio note
  const springObj = world.objects[2];
  const beforeSpring = mod.recordedNotes.length;
  mod.onLand!(world, springObj);
  assert.equal(mod.popups.length, 3, "spring 4-note arpeggio must spawn exactly 1 popup for the first note");
  const p2 = mod.popups[2];
  const midi2 = mod.recordedNotes[beforeSpring].midi;
  assert.equal(p2.text, profileSolfegeForMidi(midi2, p402));
  assert.equal(p2.color, museColorForMidi(midi2, p402).hex);
  assert.equal(p2.x, springObj.x + 12);
  assert.equal(p2.y, springObj.y - 4);

  // Verify drawFront draws shadow (#171c44 offset +2,+2) + pitch color with bold 28px font
  const drawCalls: { text: string; x: number; y: number; fill: string; alpha: number; font: string }[] = [];
  const mockCtx = {
    save() {}, restore() {},
    textAlign: "", textBaseline: "", font: "", fillStyle: "", globalAlpha: 1,
    fillText(txt: string, x: number, y: number) {
      drawCalls.push({ text: txt, x, y, fill: String(mockCtx.fillStyle), alpha: mockCtx.globalAlpha, font: mockCtx.font });
    },
  } as unknown as CanvasRenderingContext2D;
  mod.drawFront!(mockCtx, null, world, 100, 1, 0, 0);
  assert.equal(drawCalls.length, 6); // 3 popups × (shadow + main)
  assert.equal(drawCalls[0].fill, "#171c44");
  assert.equal(drawCalls[1].fill, p0.color);
  assert.equal(drawCalls[0].x - drawCalls[1].x, 2);
  assert.equal(drawCalls[0].y - drawCalls[1].y, 2);
  assert.equal(drawCalls[0].font, "bold 28px sans-serif");

  // 4) After 21 ticks popups remain; after 22nd tick all popups clear
  for (let i = 0; i < 21; i++) mod.stepBefore!(world);
  assert.equal(mod.popups.length, 3);
  mod.stepBefore!(world);
  assert.equal(mod.popups.length, 0, "popups must clear after 22 ticks");

  // 5) onReset clears active popups immediately
  mod.onLand!(world, normalObj);
  assert.equal(mod.popups.length, 1);
  mod.onReset!(world);
  assert.equal(mod.popups.length, 0, "popups must clear on level reset");

  // Keep world stepping sanity
  stepWorld(world, NO_INPUT);
  player.dispose();
});

test("M3.6 Chunk 57: Cloud Song has zero stars, no timer/lives/economy, ~0.5s cloud respawn with vanish fallback & blink, simplified 2-item HUD; mainline stars/extra-life/timer unchanged", async () => {
  const { stepWorld } = await import("../minigame/src/core/world.ts");
  const { NO_INPUT } = await import("../minigame/src/core/types.ts");
  const {
    BLINK_TICKS, DEATH_MARGIN, EXTRA_LIFE_MEDALS, LAND_BASE, PLATFORM_OFFSET, TICKS_PER_SECOND, VIEW,
  } = await import("../minigame/src/core/constants.ts");
  const { drawWorld } = await import("../minigame/src/render/renderer.ts");
  const { CLOUD_SONG_RESPAWN_DELAY_TICKS } = await import("../minigame/src/side4/musicBoxPlay.ts");
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // 1) All 3 Cloud Song stages contain ZERO stars (OBJECT.medal)
  for (const lv of [level401, level402, level403]) {
    const starCount = lv.rows.filter(r => r[2] === OBJECT.medal).length;
    assert.equal(starCount, 0, `Cloud Song level ${lv.id} must have zero stars`);
  }

  // 2) No timer, no economy, no lives loss on fall-out; ~0.5s respawn onto last landed cloud with BLINK_TICKS,
  //    preserving recordedNotes and NOT counting respawn as a note
  const rows = [
    [52, 260, OBJECT.platform, -1],
    [52, 220, OBJECT.platform, 0],
    [52, 180, OBJECT.vanish, 0],
    [52, 60, OBJECT.platform, -5],
  ];
  const cloudWorld = createWorld(rows);
  const lv: SideLevel = { id: 402, stage: 2, kind: "climb", rows };
  const mod = createMusicBoxPlayMod(cloudWorld, lv, player, () => true, false, fake.host);
  cloudWorld.sideMod = mod;
  assert.equal(mod.noTimer, true);
  assert.equal(mod.noEconomy, true);
  assert.equal(cloudWorld.extraLifeAwarded, true);

  // Timer never decrements even after TICKS_PER_SECOND * 5 ticks, and seconds=1 never triggers time_warn/death
  const initialSec = cloudWorld.seconds;
  cloudWorld.seconds = 2;
  for (let i = 0; i < TICKS_PER_SECOND * 3; i++) {
    cloudWorld.player.y = 240;
    cloudWorld.player.py = 240;
    cloudWorld.player.vy = 0;
    stepWorld(cloudWorld, NO_INPUT);
    assert.equal(cloudWorld.sounds.includes("time_warn"), false);
    assert.equal(cloudWorld.result, "playing");
  }
  assert.equal(cloudWorld.seconds, 2, "Cloud Song timer must never tick down");
  cloudWorld.seconds = initialSec;

  // Land on Normal Cloud 1 (row index 1), record 1 note
  const startCloud = cloudWorld.objects[0];
  const normalCloud = cloudWorld.objects[1];
  const vanishCloud = cloudWorld.objects[2];
  fake.setTime(2.0);
  mod.onLand!(cloudWorld, normalCloud);
  assert.equal(mod.recordedNotes.length, 1);

  // Fall out below camera -> no death, lives unchanged, waits CLOUD_SONG_RESPAWN_DELAY_TICKS (~0.48s), respawns on normalCloud
  const livesBefore = cloudWorld.lives;
  const notesBefore = mod.recordedNotes.length;
  cloudWorld.player.state = "fall";
  cloudWorld.player.vy = 5;
  cloudWorld.player.y = cloudWorld.camera + VIEW + DEATH_MARGIN + 5;
  cloudWorld.player.py = cloudWorld.player.y - 5;
  fake.voices.length = 0;
  stepWorld(cloudWorld, NO_INPUT);
  assert.equal(cloudWorld.lives, livesBefore, "falling out in Cloud Song must never deduct lives");
  assert.equal(cloudWorld.result, "playing", "falling out in Cloud Song must never gameover");
  assert.equal(cloudWorld.sounds.includes("death"), false);
  assert.equal(mod.getRespawnState().pendingTicks, CLOUD_SONG_RESPAWN_DELAY_TICKS);

  for (let t = 0; t < CLOUD_SONG_RESPAWN_DELAY_TICKS - 1; t++) {
    stepWorld(cloudWorld, NO_INPUT);
    assert.equal(mod.getRespawnState().respawnCount, 0);
  }
  // Final tick triggers respawn
  stepWorld(cloudWorld, NO_INPUT);
  assert.equal(mod.getRespawnState().respawnCount, 1);
  assert.equal(cloudWorld.player.x, normalCloud.x + 12);
  assert.equal(cloudWorld.player.blink, BLINK_TICKS, "respawn must grant mainline BLINK_TICKS invincibility");
  assert.equal(mod.recordedNotes.length, notesBefore, "respawn must keep all notes and not count as a new note");
  assert.equal(fake.voices.filter(v => !v.loop).length, 0, "respawn must not emit a note");

  // 3) Vanish cloud fallback: land on vanishCloud (starts vanishing), then fall -> falls back to normalCloud!
  fake.setTime(3.0);
  vanishCloud.vanish = VANISH_TICKS;
  mod.onLand!(cloudWorld, vanishCloud);
  assert.equal(mod.recordedNotes.length, 2);
  cloudWorld.player.state = "fall";
  cloudWorld.player.vy = 5;
  cloudWorld.player.y = cloudWorld.camera + VIEW + DEATH_MARGIN + 5;
  cloudWorld.player.py = cloudWorld.player.y - 5;
  stepWorld(cloudWorld, NO_INPUT);
  for (let t = 0; t < CLOUD_SONG_RESPAWN_DELAY_TICKS; t++) stepWorld(cloudWorld, NO_INPUT);
  assert.equal(mod.getRespawnState().respawnCount, 2);
  assert.equal(cloudWorld.player.x, normalCloud.x + 12);
  assert.ok(Math.abs(cloudWorld.player.py - (normalCloud.y + PLATFORM_OFFSET + LAND_BASE)) <= 12);
  assert.equal(mod.recordedNotes.length, 2, "vanish fallback respawn must preserve recorded notes");

  // 4) No intact cloud in history (only landed on a vanished cloud) -> falls back to start cloud
  const worldStartFallback = createWorld(rows);
  const modStartFallback = createMusicBoxPlayMod(worldStartFallback, lv, player, () => true, false, fake.host);
  worldStartFallback.sideMod = modStartFallback;
  const vanishOnly = worldStartFallback.objects[2];
  const startOnly = worldStartFallback.objects[0];
  vanishOnly.vanish = VANISH_TICKS;
  modStartFallback.onLand!(worldStartFallback, vanishOnly);
  worldStartFallback.player.state = "fall";
  worldStartFallback.player.vy = 5;
  worldStartFallback.player.y = worldStartFallback.camera + VIEW + DEATH_MARGIN + 5;
  worldStartFallback.player.py = worldStartFallback.player.y - 5;
  stepWorld(worldStartFallback, NO_INPUT);
  for (let t = 0; t < CLOUD_SONG_RESPAWN_DELAY_TICKS; t++) stepWorld(worldStartFallback, NO_INPUT);
  assert.equal(worldStartFallback.player.x, startOnly.x + 12);
  assert.ok(Math.abs(worldStartFallback.player.py - (startOnly.y + PLATFORM_OFFSET + LAND_BASE)) <= 12);

  // 5) Simplified HUD: only height progress (当前米数 / 总米数) and recorded note count; no medal/life/time/score icons
  const hudTexts: string[] = [];
  const hudSprites: string[] = [];
  const hudArt = {
    sprite: (_c: unknown, k: string) => hudSprites.push(k),
    panel() {},
    appearance: undefined,
  } as unknown as Parameters<typeof drawWorld>[1];
  cloudWorld.player.y = 160 + LAND_BASE;
  cloudWorld.player.py = cloudWorld.player.y;
  drawWorld(canvasMock({ fillText: t => hudTexts.push(String(t)) }), hudArt, cloudWorld, 1);
  assert.ok(hudTexts.some(t => /\d+\s*\/\s*\d+\s*米/.test(t)), `HUD must show height progress, got ${JSON.stringify(hudTexts)}`);
  assert.ok(hudTexts.some(t => t.includes(`已录 ${mod.recordedNotes.length} 音`)), `HUD must show recorded note count, got ${JSON.stringify(hudTexts)}`);
  assert.equal(hudSprites.includes("ui_icon_medal"), false, "Cloud Song HUD must not draw star icon");
  assert.equal(hudSprites.includes("ui_icon_life"), false, "Cloud Song HUD must not draw life icon");
  assert.equal(hudSprites.includes("ui_icon_time"), false, "Cloud Song HUD must not draw timer icon");
  assert.equal(hudSprites.includes("txt_score"), false, "Cloud Song HUD must not draw score label");

  // 6) Mainline stars, 50-star extra life, and timer remain completely unchanged
  const mainRows = [
    [52, 240, OBJECT.platform, -1],
    [60, 224, OBJECT.medal, 0],
    [60, 210, OBJECT.medal, 0],
    [52, 60, OBJECT.platform, -5],
  ];
  const mainWorld = createWorld(mainRows);
  mainWorld.medals = EXTRA_LIFE_MEDALS - 1;
  const mainLivesBefore = mainWorld.lives;
  mainWorld.player.x = 60;
  mainWorld.player.y = 224;
  mainWorld.player.py = 228;
  mainWorld.player.vy = -2;
  mainWorld.player.state = "rise";
  stepWorld(mainWorld, NO_INPUT);
  assert.equal(mainWorld.medals, EXTRA_LIFE_MEDALS);
  assert.equal(mainWorld.sounds.includes("medal"), true, "mainline must keep medal SFX");
  assert.equal(mainWorld.sounds.includes("extra_life"), true, "mainline must keep extra_life SFX at 50 stars");
  assert.equal(mainWorld.lives, mainLivesBefore + 1, "mainline must keep 50-star extra life");

  // Mainline timer still ticks down normally
  const mainSecBefore = mainWorld.seconds;
  for (let i = 0; i < TICKS_PER_SECOND; i++) {
    mainWorld.player.y = 220;
    mainWorld.player.py = 220;
    mainWorld.player.vy = 0;
    stepWorld(mainWorld, NO_INPUT);
  }
  assert.equal(mainWorld.seconds, mainSecBefore - 1, "mainline timer must still decrement normally");
  assert.equal(startCloud.param, -1);
  player.dispose();
});

test("M3.5d Chunk 51: LEVEL_MUSIC_PROFILE defines distinct key/BPM/chords/intro/degree-colors/movable-do solfege within [C4, A6] for 401/402/403", async () => {
  const { profileSolfegeForMidi, museColorForMidi } = await import("../minigame/src/music/index.ts");
  const p401 = LEVEL_MUSIC_PROFILE[401];
  const p402 = LEVEL_MUSIC_PROFILE[402];
  const p403 = LEVEL_MUSIC_PROFILE[403];

  assert.equal(p401.bpm, 116); assert.deepEqual(p401.chords, ["C", "Am", "F", "G"]);
  assert.equal(p402.bpm, 126); assert.deepEqual(p402.chords, ["G", "Em", "C", "D"]);
  assert.equal(p403.bpm, 104); assert.deepEqual(p403.chords, ["Am", "F", "C", "G"]);

  // All 3 moods' fixed 5-note registerMidis stay strictly inside [C4=60, A6=93] and ascend blue -> pink
  for (const p of [p401, p402, p403]) {
    assert.equal(p.registerMidis.length, 5);
    for (let deg = 0; deg < 5; deg++) {
      const midi = p.registerMidis[deg];
      assert.ok(midi >= SAMPLE_MIN_MIDI && midi <= MUSE_MAX_MIDI_A6, `stage ${p.levelId} deg ${deg} midi=${midi} out of [60, 93]`);
      assert.equal(isInProfileScale(midi, p, MUSE_MAX_MIDI_A6), true);
      if (deg > 0) assert.ok(midi > p.registerMidis[deg - 1], `stage ${p.levelId} registerMidis must strictly ascend`);
      // Color follows degree index 0..4 (蓝 绿 黄 橙 粉)
      assert.equal(museColorForMidi(midi, p).hex, MUSE_DEGREE_COLORS[deg].hex);
    }
    assert.ok(Math.abs(p.delaySec - 0.75 * 60 / p.bpm) < 1e-9);
  }

  // Degree 0 (Sky Blue) = lowest register note; degree 4 (Pink) = highest register note
  assert.equal(museColorForMidi(72, p401).colorName, "天蓝"); // morning C5
  assert.equal(museColorForMidi(79, p402).colorName, "天蓝"); // starry G5
  assert.equal(museColorForMidi(60, p403).colorName, "天蓝"); // rainy C4 (lowest)
  assert.equal(museColorForMidi(69, p403).colorName, "粉");   // rainy A4 (highest)

  // Movable-do solfege: 401/403 use C=do (so 403 A="la"); 402 uses G=do (so 402 G="do")
  assert.equal(profileSolfegeForMidi(60, p401), "do");
  assert.equal(profileSolfegeForMidi(69, p403), "la");
  assert.equal(profileSolfegeForMidi(60, p403), "do");
  assert.equal(profileSolfegeForMidi(67, p402), "do");
  assert.equal(profileSolfegeForMidi(71, p402), "mi");
  assert.equal(profileSolfegeForMidi(62, p402), "sol");
});

test("M3.5d Chunk 52: key-aware drone, layer root, chord-in-scale harmony, ending tonic arpeggio, and 402 IV-bass disable", async () => {
  const { MusicBoxDebugPanel } = await import("../minigame/src/side4/musicBoxPanel.ts");
  for (const id of [401, 402, 403] as const) {
    const p = LEVEL_MUSIC_PROFILE[id];
    // Chord-aware harmony stays strictly within stage pentatonic scale across every pitch & chord
    for (const chord of p.chords) {
      for (const midi of p.scalePoolA6) {
        const harm = resolveProfileHarmony(midi, p, chord, "A6");
        assert.equal(isInProfileScale(harm, p, MUSE_MAX_MIDI_A6), true, `stage ${id} chord ${chord} midi ${midi} -> harm ${harm} out of scale`);
      }
    }
    // Drone & ending arpeggio match stage tonic
    const lv = side4Levels.levels.find(l => l.id === id)!;
    const fake = createMusicBoxFakeHost();
    const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
    await player.preload();
    const w = createWorld(lv.rows);
    const mod = createMusicBoxPlayMod(w, lv, player, () => true, true, fake.host);
    // Drone plays stage tonic root + fifth
    for (const dm of p.droneMidis) {
      assert.ok(fake.voices.some(v => v.loop && v.midi === dm), `stage ${id} drone must include MIDI ${dm}`);
    }
    // First climb landing plucks stage tonic layer root
    fake.voices.length = 0;
    mod.onLand!(w, w.objects.find(o => o.type === OBJECT.platform)!);
    assert.ok(fake.voices.some(v => v.midi === p.layerRootMidi), `stage ${id} layer root must pluck MIDI ${p.layerRootMidi}`);
    // Clear song uses stage's ending tonic arpeggio
    mod.onClear!(w);
    assert.deepEqual([...mod.getBuiltSong()!.endingChord], [...p.endingChord]);
    player.dispose();
  }

  // Debug panel IV低音 F/A toggle: works on 401/403 (hasFChord=true), disabled on 402 (hasFChord=false)
  const panel = new MusicBoxDebugPanel(true);
  panel.expanded = true;
  let ivMode: "F" | "A" = "F";
  const handlers = {
    setPitchMode() {}, setOctaveCap() {}, setSnapMode() {}, setBgmMode() {},
    setDroneEnabled() {}, setEchoEnabled() {},
    setIvBassMode(m: "F" | "A") { ivMode = m; },
  };
  const optA = debugSwitchOptionRect(6, 1);
  panel.touch(optA.x + 5, optA.y + 5, handlers, false);
  assert.equal(ivMode, "F", "402 (no F chord) must ignore IV-bass toggle taps");
  panel.touch(optA.x + 5, optA.y + 5, handlers, true);
  assert.equal(ivMode, "A", "401/403 (has F chord) must accept IV-bass toggle taps");
});

test("M3.5d Chunk 53: fixed 4-quarter-note Bar-1 intro plays strictly once before Pass 1, restarts chord[0] at Bar 2, and never plays at stage start", async () => {
  const sampleRecorded: MusicBoxRecordedNote[] = Array.from({ length: 16 }, (_, i) => ({
    midi: 72,
    noteName: "C5",
    octave: 5,
    cloudKind: "normal",
    landTimeSec: i * 0.25,
    startTimeSec: i * 0.25,
    delayMs: 0,
    heightUnits: i * 30,
    short: false,
    onBeat: false,
  }));

  for (const id of [401, 402, 403] as const) {
    const p = LEVEL_MUSIC_PROFILE[id];
    const song = buildMusicBoxSong(sampleRecorded, { levelId: id });
    assert.equal(song.introNoteCount, 4);
    assert.ok(Math.abs(song.introDurationSec - 8 * p.eighthSec) < 1e-9);

    // Bar 1: exact 4 quarter notes of profile.introMotif
    const introNotes = song.notes.slice(0, 4);
    assert.deepEqual(introNotes.map(n => n.midi), [...p.introMotif]);
    for (let k = 0; k < 4; k++) {
      assert.ok(Math.abs(introNotes[k].timeSec - k * 2 * p.eighthSec) < 1e-9);
      assert.ok(Math.abs(introNotes[k].durationSec - 2 * p.eighthSec) < 1e-9);
      assert.equal(introNotes[k].sourceIndex, undefined, "intro note must not have player sourceIndex");
    }
    // Bar 1 bass + pad match chord[0]
    assert.equal(song.bassEvents![0].chord, p.chords[0]);
    assert.equal(song.bassEvents![0].timeSec, 0);
    assert.equal(song.bassEvents![1].chord, p.chords[0]);
    assert.ok(Math.abs(song.bassEvents![1].timeSec - 4 * p.eighthSec) < 1e-9);
    assert.equal(song.padEvents[0].chord, p.chords[0]);
    assert.equal(song.padEvents[0].timeSec, 0);

    // Bar 2: player melody begins at introDurationSec with chord[0] restarted
    const firstPlayerPass1 = song.notes[4];
    assert.equal(firstPlayerPass1.sourceIndex, 0);
    assert.equal(firstPlayerPass1.pass, 1);
    assert.ok(Math.abs(firstPlayerPass1.timeSec - song.introDurationSec) < 1e-9);
    assert.equal(song.barChords[0], p.chords[0]);
    assert.equal(song.padEvents[1].chord, p.chords[0]);
    assert.ok(Math.abs(song.padEvents[1].timeSec - song.introDurationSec) < 1e-9);

    // M3.6c Chunk 64: Single-pass song — zero pass-2 notes, intro appears strictly once
    const pass2Notes = song.notes.filter(n => n.pass === 2);
    assert.equal(pass2Notes.length, 0, `stage ${id}: single-pass song must have 0 pass-2 notes`);
    const introOnlyNotes = song.notes.filter(n => n.pass === 1 && n.sourceIndex === undefined);
    assert.equal(introOnlyNotes.length, 4, `stage ${id}: intro must appear strictly once`);

    // Stage start must NOT play intro motif (only tonic drone loops)
    const lv = side4Levels.levels.find(l => l.id === id)!;
    const fake = createMusicBoxFakeHost();
    const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
    await player.preload();
    const w = createWorld(lv.rows);
    createMusicBoxPlayMod(w, lv, player, () => true, true, fake.host);
    const nonLoopVoices = fake.voices.filter(v => !v.loop);
    assert.equal(nonLoopVoices.length, 0, `stage ${id}: stage start must never play intro notes`);
    player.dispose();
  }
});

test("M3.5e Chunk 56: uniform stage-BPM eighth-note rhythm from Bar 2 onward across 401/402/403 while preserving intro, chords, and ending arpeggio", () => {
  // Chaotic real landing intervals spanning 0.05 s to 2.4 s must all collapse to exact uniform stage eighthSec
  const chaoticTimes = [0, 0.05, 0.35, 1.55, 3.2, 3.25, 4.9, 6.8, 9.2, 9.4, 11.1, 13.5, 14.0, 16.2, 17.9, 20.4];
  for (const id of [401, 402, 403] as const) {
    const p = LEVEL_MUSIC_PROFILE[id];
    const e = p.eighthSec;
    const recorded: MusicBoxRecordedNote[] = chaoticTimes.map((t, i) => ({
      midi: p.scalePoolA6[i % p.scalePoolA6.length],
      noteName: "C5",
      octave: 5,
      cloudKind: i % 5 === 2 ? "vanish" : "normal",
      landTimeSec: t,
      startTimeSec: t,
      delayMs: 0,
      heightUnits: i * 40,
      short: i % 5 === 2,
      onBeat: false,
    }));
    const song = buildMusicBoxSong(recorded, { levelId: id });
    assert.equal(song.bpm, p.bpm);
    assert.equal(song.introNoteCount, 4);
    assert.ok(Math.abs(song.introDurationSec - 8 * e) < 1e-9);
    assert.equal(song.totalMelodySlots, recorded.length);
    assert.deepEqual([...song.barChords], [p.chords[0], p.chords[1]], `stage ${id}: 16 notes = 2 bars of 8 notes`);
    assert.deepEqual([...song.endingChord], [...p.endingChord]);

    // Required M3.5e + M3.6c assertion: from Bar 2 onward (single pass), adjacent player notes are strictly stage eighthSec apart
    const pass1 = song.notes.filter(n => n.pass === 1 && n.sourceIndex !== undefined);
    const pass2 = song.notes.filter(n => n.pass === 2 && n.sourceIndex !== undefined);
    assert.equal(pass1.length, recorded.length);
    assert.equal(pass2.length, 0);
    assert.ok(Math.abs(pass1[0].timeSec - song.introDurationSec) < 1e-9, `stage ${id}: Pass 1 starts at Bar 2`);
    for (let i = 0; i < pass1.length; i++) {
      assert.ok(Math.abs(pass1[i].durationSec - e) < 1e-9);
      assert.equal(song.pass1Notes[i].durationSlots, 1);
      assert.equal(song.pass1Notes[i].slotOffset, i);
      if (i > 0) {
        assert.ok(
          Math.abs((pass1[i].timeSec - pass1[i - 1].timeSec) - e) < 1e-9,
          `stage ${id} Pass 1 note ${i - 1}->${i} spacing must equal eighthSec (${e})`,
        );
      }
    }

    // Cursor maps uniform eighth-note grid cleanly in both passes
    const c5 = resolveMusicBoxPlaybackCursor(song, song.introDurationSec + 5.2 * e, false);
    assert.equal(c5.pass, 1);
    assert.equal(c5.activeIndex, 5);
    assert.equal(c5.playedCount, 6);
  }
});

test("M3.6 Chunk 59: mood card picker decouples key/tempo/chords from stage id, persists last mood in existing sideProgress.v1 key, and extends customBgm with legacy levelId mapping", async () => {
  const { isWorldFrozen } = await import("../minigame/src/core/world.ts");
  const {
    CLOUD_SONG_MOOD_ORDER, CustomBgmController, deserializeCustomBgmNotes, getMoodMusicProfile,
    loadLastCloudSongMood, MOOD_MUSIC_PROFILE, MOOD_PICKER_UI, moodCardRect, moodIdForLegacyLevel,
    resetLastCloudSongMood, serializeCustomBgm,
  } = await import("../minigame/src/side4/index.ts");
  const { createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");

  // 1. Mood profiles match the 3 spec moods (morning=C 116, rainy=Am 104, starry=G 126) & legacy levelId mapping
  assert.deepEqual([...CLOUD_SONG_MOOD_ORDER], ["morning", "rainy", "starry"]);
  assert.equal(MOOD_MUSIC_PROFILE.morning.bpm, 116);
  assert.deepEqual([...MOOD_MUSIC_PROFILE.morning.chords], ["C", "Am", "F", "G"]);
  assert.equal(MOOD_MUSIC_PROFILE.rainy.bpm, 104);
  assert.deepEqual([...MOOD_MUSIC_PROFILE.rainy.chords], ["Am", "F", "C", "G"]);
  assert.equal(MOOD_MUSIC_PROFILE.starry.bpm, 126);
  assert.deepEqual([...MOOD_MUSIC_PROFILE.starry.chords], ["G", "Em", "C", "D"]);

  assert.equal(moodIdForLegacyLevel(401), "morning");
  assert.equal(moodIdForLegacyLevel(402), "starry");
  assert.equal(moodIdForLegacyLevel(403), "rainy");
  assert.equal(getMoodMusicProfile(undefined, 401).moodId, "morning");
  assert.equal(getMoodMusicProfile(undefined, 402).moodId, "starry");
  assert.equal(getMoodMusicProfile(undefined, 403).moodId, "rainy");
  assert.equal(getMoodMusicProfile("rainy", 401).moodId, "rainy");

  // 2. Card geometry: 3 non-overlapping cards + back button inside panel
  for (let i = 1; i < 3; i++) {
    const prev = moodCardRect(i - 1);
    const cur = moodCardRect(i);
    assert.ok(prev.y + prev.h < cur.y, `mood cards ${i - 1} and ${i} must not overlap`);
  }
  assert.ok(moodCardRect(2).y + moodCardRect(2).h < MOOD_PICKER_UI.backBtn.y, "back button must not overlap card 2");

  // 3. First entry highlights "morning", freezes world until picked, then decouples profile from levelId & saves in sideProgress.v1
  const storage = new Map<string, unknown>([
    ["sideProgress.v1", { 101: { cleared: true, bestCrowns: 2, bestScore: 5000 } }],
  ]);
  const prevWx = (globalThis as { wx?: Record<string, unknown> }).wx;
  Object.assign(topWx, {
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: unknown) => storage.set(k, structuredClone(v)),
    createInnerAudioContext: () => ({ src: "", paused: true, volume: 1, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: topWx });

  try {
    resetLastCloudSongMood();
    assert.equal(loadLastCloudSongMood(), "morning", "first visit defaults to morning");

    const fake = createMusicBoxFakeHost();
    const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
    await player.preload();

    // Enter stage 401 with mood picker open -> frozen until a card is chosen
    const w401 = createWorld(level401.rows);
    const mod401 = createMusicBoxPlayMod(w401, level401, player, () => true, false, fake.host, { openMoodPicker: true });
    w401.sideMod = mod401;
    assert.equal(mod401.moodPicker.open, true);
    assert.equal(mod401.moodPicker.highlighted, "morning");
    assert.equal(isWorldFrozen(w401), true, "world must stay frozen while mood picker is open");
    assert.equal(mod401.hidePause?.(), true, "pause button must be hidden while mood picker is open");

    const pickerTexts: string[] = [];
    mod401.drawHud!(canvasMock({ fillText: t => pickerTexts.push(String(t)) }), null, w401);
    assert.ok(pickerTexts.includes("清晨"));
    assert.ok(pickerTexts.includes("雨天"));
    assert.ok(pickerTexts.includes("星空"));
    assert.ok(pickerTexts.includes("返回"));

    // Tap "雨天" (card index 1) on level 401 -> 401 now runs A minor 104 BPM (decoupled from levelId 401!)
    const rainyCard = moodCardRect(1);
    assert.equal(mod401.touchPlay!(rainyCard.x + 30, rainyCard.y + 30), true);
    assert.equal(mod401.moodPicker.open, false);
    assert.equal(isWorldFrozen(w401), false, "world unfreezes once mood is selected");
    assert.equal(mod401.moodId, "rainy");
    assert.equal(mod401.profile.bpm, 104);
    assert.deepEqual([...mod401.profile.chords], ["Am", "F", "C", "G"]);

    // Verify NO new storage keys added — saved in sideProgress.v1 preserving chapter 1 data
    assert.deepEqual([...storage.keys()], ["sideProgress.v1"]);
    const savedSideProg = storage.get("sideProgress.v1") as Record<string, unknown>;
    assert.equal(savedSideProg.side4Mood, "rainy");
    assert.deepEqual(savedSideProg[101], { cleared: true, bestCrowns: 2, bestScore: 5000 });

    // Re-entering stage 403 highlights last chosen mood ("rainy"), and picking "星空" runs G major 126 BPM on 403
    const w403 = createWorld(level403.rows);
    const mod403 = createMusicBoxPlayMod(w403, level403, player, () => true, false, fake.host, { openMoodPicker: true });
    assert.equal(mod403.moodPicker.highlighted, "rainy", "subsequent entry must highlight last chosen mood");
    const starryCard = moodCardRect(2);
    mod403.touchPlay!(starryCard.x + 30, starryCard.y + 30);
    assert.equal(mod403.moodId, "starry");
    assert.equal(mod403.profile.bpm, 126);
    assert.deepEqual([...mod403.profile.chords], ["G", "Em", "C", "D"]);

    // 4. customBgm records moodId (e.g. level 401 + mood "rainy") and rebuilds by moodId, NOT levelId
    const audio = createAudio();
    const meta401 = level401.side4 as MusicBoxLevelMeta;
    mod401.onLand!(w401, w401.objects[meta401.climbRows![0][0]]);
    mod401.onLand!(w401, w401.objects[meta401.climbRows![1][0]]);
    const serialized = serializeCustomBgm(mod401.recordedNotes, 401, 1700000100000, undefined, mod401.moodId);
    assert.equal(serialized.levelId, 401);
    assert.equal(serialized.moodId, "rainy");
    audio.saveCustomBgm(serialized);
    const reloaded = createAudio().customBgm!;
    assert.equal(reloaded.moodId, "rainy");

    const bgmCtrl = new CustomBgmController(player);
    bgmCtrl.sync({ active: true, record: reloaded });
    assert.equal(bgmCtrl.builtSong!.bpm, 104, "customBgm with moodId='rainy' on levelId=401 must rebuild at rainy 104 BPM");
    assert.deepEqual([...bgmCtrl.builtSong!.endingChord], [...MOOD_MUSIC_PROFILE.rainy.endingChord]);
    bgmCtrl.stop();

    // 5. Legacy customBgm save without moodId maps 401->morning, 402->starry, 403->rainy cleanly
    for (const [legacyId, expectedMood] of [[401, "morning"], [402, "starry"], [403, "rainy"]] as const) {
      const legacySave = {
        enabled: true,
        levelId: legacyId,
        savedAt: 1700000000000 + legacyId,
        notes: [[67, 0, 1], [69, 0, 0]] as const,
      };
      storage.set(CUSTOM_BGM_KEY, legacySave);
      const readLegacy = createAudio().customBgm!;
      assert.equal(readLegacy.moodId, undefined);
      const expectedProf = MOOD_MUSIC_PROFILE[expectedMood];
      const rebuiltNotes = deserializeCustomBgmNotes(readLegacy.notes, readLegacy.levelId, readLegacy.moodId);
      assert.equal(rebuiltNotes.length, 2);
      bgmCtrl.sync({ active: true, record: readLegacy });
      assert.equal(bgmCtrl.builtSong!.bpm, expectedProf.bpm, `legacy levelId ${legacyId} must map to ${expectedMood}`);
      assert.deepEqual([...bgmCtrl.builtSong!.endingChord], [...expectedProf.endingChord]);
      bgmCtrl.stop();
    }

    player.dispose();
  } finally {
    resetLastCloudSongMood();
    for (const k of Object.keys(topWx)) delete topWx[k];
    if (prevWx === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Object.defineProperty(globalThis, "wx", { configurable: true, value: prevWx });
  }
});

test("M3.6 Chunk 60 (updated by M3.6f Chunk 71): summit musical staff-line transition follows uncompressed mood eighth-note tempo, plays notes + mood intro, hides HUD, displays '点击跳过', and skips cleanly on tap", async () => {
  const { stepWorld } = await import("../minigame/src/core/world.ts");
  const { NO_INPUT } = await import("../minigame/src/core/types.ts");
  const { FINISH_FRAMES } = await import("../minigame/src/core/constants.ts");
  const { drawWorld } = await import("../minigame/src/render/renderer.ts");
  const {
    computeSummitTransitionTiming, MOOD_MUSIC_PROFILE, SUMMIT_SKIP_HINT_TEXT,
  } = await import("../minigame/src/side4/index.ts");

  // 1. M3.6f Chunk 71: no [2.05, 3.95] clamp and no >32 note speedup — stepSec stays at mood eighthSec and totalSec scales linearly
  for (const moodId of ["morning", "rainy", "starry"] as const) {
    const profile = MOOD_MUSIC_PROFILE[moodId];
    const t32 = computeSummitTransitionTiming(32, profile);
    const t64 = computeSummitTransitionTiming(64, profile);
    assert.ok(Math.abs(t32.stepSec - profile.eighthSec) < 1e-9, `${moodId}: stepSec must equal eighthSec`);
    assert.ok(Math.abs(t64.stepSec - profile.eighthSec) < 1e-9, `${moodId}: >32 notes must NOT speed up`);
    assert.ok(t64.totalSec > t32.totalSec && t64.totalSec > 4.0, `${moodId}: duration must not be clamped to 4.0 s`);
  }
  const s16Starry = computeSummitTransitionTiming(16, MOOD_MUSIC_PROFILE.starry).stepSec;
  const s16Morning = computeSummitTransitionTiming(16, MOOD_MUSIC_PROFILE.morning).stepSec;
  const s16Rainy = computeSummitTransitionTiming(16, MOOD_MUSIC_PROFILE.rainy).stepSec;
  assert.ok(s16Starry < s16Morning && s16Morning < s16Rainy, "transition speed must follow mood BPM");

  // 2. Full summit playback: crosses goal -> starts transition -> hides HUD -> lights clouds -> plays mood intro -> enters clear
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const w = createWorld(level401.rows);
  const mod = createMusicBoxPlayMod(w, level401, player, () => false, true, fake.host, { moodId: "rainy" });
  w.sideMod = mod;
  const meta401 = level401.side4 as MusicBoxLevelMeta;

  // Record 6 clouds along the climb
  for (let i = 0; i < 6; i++) {
    fake.setTime(1 + i * 0.4);
    mod.onLand!(w, w.objects[meta401.climbRows![i][0]]);
  }
  assert.equal(mod.recordedPath.length, 6);

  // Cross goal line -> enters finishing & activates custom transition (does NOT auto-clear at FINISH_FRAMES)
  fake.voices.length = 0;
  w.player.y = meta401.goalY! - 10;
  w.player.py = meta401.goalY! + 2;
  w.player.state = "rise";
  w.player.vy = -5;
  stepWorld(w, NO_INPUT);
  assert.equal(w.result, "finishing");
  assert.equal(w.sounds.includes("clear"), false, "custom summit transition strips mainline clear fanfare");
  assert.equal(mod.getTransitionSnapshot().active, true);
  assert.equal(mod.hidePause?.(), true, "pause button must be hidden during summit transition");

  // Stepping FINISH_FRAMES + 5 physics ticks must NOT prematurely force clear while customTransition is active
  for (let i = 0; i < FINISH_FRAMES + 5; i++) stepWorld(w, NO_INPUT);
  assert.equal(w.result, "finishing");

  // HUD must be hidden during transition, while drawOverlay renders glowing staff line, mood caption & "点击跳过"
  const transTexts: string[] = [];
  const transSprites: string[] = [];
  let lineToCalls = 0;
  const artStub = {
    sprite: (_c: unknown, k: string) => transSprites.push(k),
    panel() {},
    appearance: undefined,
  } as unknown as Parameters<typeof drawWorld>[1];
  // Step 1 s into transition so multiple clouds are lit
  mod.stepTransition!(w, 1000);
  drawWorld(
    canvasMock({
      fillText: t => transTexts.push(String(t)),
      lineTo: () => { lineToCalls++; },
    }),
    artStub,
    w,
    1,
  );
  assert.ok(!transTexts.some(t => t.includes("已录") || /\d+\s*\/\s*\d+\s*米/.test(t)), "HUD must be hidden during transition");
  assert.equal(transSprites.includes("ui_icon_medal"), false);
  assert.ok(transTexts.some(t => t.includes("雨天")), "transition must display mood name");
  assert.ok(transTexts.includes(SUMMIT_SKIP_HINT_TEXT), "transition must display '点击跳过'");
  assert.ok(lineToCalls >= 5, "transition must draw staff lines and glowing cloud polyline");

  // Step remaining duration to completion -> lights all 6 clouds + plays all 4 rainy intro notes -> enters clear
  const snapMid = mod.getTransitionSnapshot();
  const expected6 = computeSummitTransitionTiming(6, MOOD_MUSIC_PROFILE.rainy).totalSec;
  assert.ok(Math.abs(snapMid.totalSec - expected6) < 1e-9);
  for (let ms = 0; ms < 6000 && w.result === "finishing"; ms += 60) {
    mod.stepTransition!(w, 60);
  }
  assert.equal(w.result, "clear");
  const snapEnd = mod.getTransitionSnapshot();
  assert.equal(snapEnd.finished, true);
  assert.equal(snapEnd.litCount, 6);
  assert.equal(snapEnd.introPlayedCount, 4);
  for (const introMidi of MOOD_MUSIC_PROFILE.rainy.introMotif) {
    assert.ok(fake.voices.some(v => v.midi === introMidi), `mood intro MIDI ${introMidi} must play during summit transition`);
  }

  // 3. Tap to skip immediately ends transition and enters clear
  const wSkip = createWorld(level401.rows);
  const modSkip = createMusicBoxPlayMod(wSkip, level401, player, () => false, false, fake.host, { moodId: "starry" });
  wSkip.sideMod = modSkip;
  modSkip.onLand!(wSkip, wSkip.objects[meta401.climbRows![0][0]]);
  wSkip.player.y = meta401.goalY! - 10;
  wSkip.player.py = meta401.goalY! + 2;
  wSkip.player.state = "rise";
  wSkip.player.vy = -5;
  stepWorld(wSkip, NO_INPUT);
  assert.equal(modSkip.getTransitionSnapshot().active, true);
  modSkip.stepTransition!(wSkip, 200);
  assert.equal(wSkip.result, "finishing");
  modSkip.skipTransition!(wSkip);
  assert.equal(wSkip.result, "clear");
  assert.equal(modSkip.getTransitionSnapshot().active, false);
  assert.equal(modSkip.getTransitionSnapshot().skipped, true);

  player.dispose();
});

test("M3.6b Chunk 62: phrase clouds (401:3, 402/403:4) sit at target heights & top-1, capture last <=8 notes without recording, support audition & drag reorder on clear panel, fallback to full recording when empty, and round-trip via customBgm <= 2 KB", async () => {
  const {
    buildSongFromPhraseCards, capturePhraseCard, CUSTOM_BGM_MAX_BYTES, CustomBgmController,
    deserializeCustomBgmCards, MOOD_MUSIC_PROFILE, PHRASE_CARD_MAX_NOTES, phraseCardRect,
    serializeCustomBgmFromCards,
  } = await import("../minigame/src/side4/index.ts");
  const { createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");

  // 1. Phrase cloud counts (M3.6e Chunk 66: 5 per stage at ~1/5, 2/5, 3/5, 4/5, top-1), solo-row placement, and 4-char reachability
  const expectedPhraseSpec: readonly { level: SideLevel; count: number; fracs: readonly number[] }[] = [
    { level: level401, count: 5, fracs: [1 / 5, 2 / 5, 3 / 5, 4 / 5] },
    { level: level402, count: 5, fracs: [1 / 5, 2 / 5, 3 / 5, 4 / 5] },
    { level: level403, count: 5, fracs: [1 / 5, 2 / 5, 3 / 5, 4 / 5] },
  ];
  for (const spec of expectedPhraseSpec) {
    const meta = spec.level.side4 as MusicBoxLevelMeta;
    const pRows = meta.phraseCloudRows ?? [];
    const climbRows = meta.climbRows ?? [];
    assert.equal(pRows.length, spec.count, `level ${spec.level.id} must have ${spec.count} phrase clouds`);
    const span = meta.startY! - meta.goalY!;
    // Last phrase cloud must be the final climbing row immediately before the goal
    const lastClimbRow = climbRows[climbRows.length - 1];
    assert.deepEqual([...lastClimbRow], [pRows[pRows.length - 1]], `level ${spec.level.id} top phrase cloud must occupy the top-1 row`);
    for (let i = 0; i < pRows.length; i++) {
      const idx = pRows[i];
      const owningRow = climbRows.find(r => r.includes(idx));
      assert.ok(owningRow && owningRow.length === 1, `level ${spec.level.id} phrase cloud ${idx} must be a solo row`);
      assert.equal(spec.level.rows[idx][2], OBJECT.platform, `level ${spec.level.id} phrase cloud must be a solid platform`);
      if (i < spec.fracs.length) {
        const frac = (meta.startY! - spec.level.rows[idx][1]) / span;
        assert.ok(
          Math.abs(frac - spec.fracs[i]) <= 0.12,
          `level ${spec.level.id} phrase cloud ${i} at ${(frac * 100).toFixed(1)}% too far from ${(spec.fracs[i] * 100).toFixed(1)}%`,
        );
      }
    }
    for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
      assert.equal(verifyEveryCloudReachable(spec.level.rows, climbRows, ch).ok, true);
    }
  }

  // 2. Pure capturePhraseCard edge cases: 0 -> null, <8 -> all, >8 -> last 8, preserves degree/octaveLayer/moodId
  const fakeRecs = (n: number): MusicBoxRecordedNote[] => Array.from({ length: n }, (_, i) => ({
    midi: MOOD_MUSIC_PROFILE.morning.layerMidis[i % 3][i % 5],
    noteName: "C5",
    octave: 5,
    cloudKind: "normal",
    landTimeSec: i * 0.3,
    startTimeSec: i * 0.3,
    delayMs: 0,
    heightUnits: i * 20,
    short: false,
    onBeat: false,
    degree: i % 5,
    octaveLayer: (i % 3) as 0 | 1 | 2,
    moodId: "morning",
  }));
  assert.equal(capturePhraseCard([], 0, 1, "morning"), null, "0 notes must capture nothing");
  assert.equal(capturePhraseCard(fakeRecs(5), 5, 1, "morning"), null, "0 new notes since last capture must capture nothing");
  const cardShort = capturePhraseCard(fakeRecs(5), 0, 1, "morning")!;
  assert.equal(cardShort.notes.length, 5, "<8 notes captures all available");
  const cardLong = capturePhraseCard(fakeRecs(12), 0, 2, "morning")!;
  assert.equal(cardLong.notes.length, PHRASE_CARD_MAX_NOTES, ">8 notes captures only the last 8");
  assert.deepEqual(cardLong.notes.map(n => n.degree), [4, 0, 1, 2, 3, 4, 0, 1]);
  assert.ok(cardLong.notes.every(n => n.octaveLayer === 1), "M3.6d Chunk 65: octaveLayer writes fixed compatibility value 1");
  assert.ok(cardLong.notes.every(n => n.moodId === "morning"));

  // 3. Card layout geometry: 3 and 4 cards sit cleanly above the 4 buttons inside box with zero overlap
  const clearBtns = [
    MUSIC_BOX_CLEAR_UI.playSongBtn, MUSIC_BOX_CLEAR_UI.setBgmBtn,
    MUSIC_BOX_CLEAR_UI.retryBtn, MUSIC_BOX_CLEAR_UI.backBtn,
  ];
  for (const count of [3, 4]) {
    const rects = Array.from({ length: count }, (_, i) => phraseCardRect(i, count));
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      assert.ok(r.x >= MUSIC_BOX_CLEAR_UI.box.x && r.x + r.w <= MUSIC_BOX_CLEAR_UI.box.x + MUSIC_BOX_CLEAR_UI.box.w);
      assert.ok(r.y + r.h < MUSIC_BOX_CLEAR_UI.playSongBtn.y, "phrase cards must sit strictly above the 4 clear buttons");
      for (let j = i + 1; j < rects.length; j++) {
        assert.ok(r.x + r.w < rects[j].x, `phrase cards ${i} and ${j} must not overlap`);
      }
      for (const b of clearBtns) {
        const overlaps = r.x < b.x + b.w && r.x + r.w > b.x && r.y < b.y + b.h && r.y + r.h > b.y;
        assert.equal(overlaps, false);
      }
    }
  }

  // 4. End-to-end controller test on 401: landing on phrase clouds captures cards without recording notes,
  //    audition plays card in its mood, drag reorders cards & changes song + customBgm order, and 0-card run falls back to full recording
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const meta401 = level401.side4 as MusicBoxLevelMeta;
  const pRows401 = meta401.phraseCloudRows!;
  const choiceRowIndices = meta401.climbRows!.filter(r => r.length >= 2).map(r => r[0]);

  const storage = new Map<string, unknown>();
  const prevWx = (globalThis as { wx?: Record<string, unknown> }).wx;
  Object.assign(topWx, {
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: unknown) => storage.set(k, structuredClone(v)),
    createInnerAudioContext: () => ({ src: "", paused: true, volume: 1, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: topWx });

  try {
    const audio = createAudio();
    const w = createWorld(level401.rows);
    const mod = createMusicBoxPlayMod(w, level401, player, () => true, false, fake.host, {
      moodId: "starry",
      hasCustomBgm: () => audio.hasCustomBgm,
      onSaveCustomBgm: rec => audio.saveCustomBgm(rec),
    });

    // Landing on phrase cloud 0 BEFORE any notes -> captures nothing, records nothing
    fake.voices.length = 0;
    mod.onLand!(w, w.objects[pRows401[0]]);
    assert.equal(mod.phraseCards.length, 0);
    assert.equal(mod.recordedNotes.length, 0);

    // Record 10 notes -> land on phrase cloud 0 -> captures LAST 8 notes (no extra note recorded; emits 1 chime)
    for (let i = 0; i < 10; i++) {
      fake.setTime(1 + i * 0.35);
      mod.onLand!(w, w.objects[choiceRowIndices[i % 5]]);
    }
    assert.equal(mod.recordedNotes.length, 10);
    const beforePhrase0 = mod.recordedNotes.length;
    const expectedCard1Midis = mod.recordedNotes.slice(2, 10).map(n => n.midi);
    fake.voices.length = 0;
    fake.setTime(5.0);
    mod.onLand!(w, w.objects[pRows401[0]]);
    assert.equal(mod.recordedNotes.length, beforePhrase0, "phrase cloud landing must NOT record a note");
    assert.equal(mod.phraseCards.length, 1);
    assert.deepEqual(mod.phraseCards[0].notes.map(n => n.midi), expectedCard1Midis);
    assert.equal(mod.phraseCards[0].moodId, "starry");
    assert.ok(fake.voices.some(v => !v.loop && v.midi === MOOD_MUSIC_PROFILE.starry.endingChord[3]), "phrase capture must play chime using existing sample");

    // Record 3 notes (< 8) -> land on phrase cloud 1 -> captures all 3 notes
    for (let i = 0; i < 3; i++) {
      fake.setTime(6 + i * 0.35);
      mod.onLand!(w, w.objects[choiceRowIndices[5 + i]]);
    }
    const expectedCard2Midis = mod.recordedNotes.slice(10, 13).map(n => n.midi);
    mod.onLand!(w, w.objects[pRows401[1]]);
    assert.equal(mod.phraseCards.length, 2);
    assert.deepEqual(mod.phraseCards[1].notes.map(n => n.midi), expectedCard2Midis);

    // Record 4 notes -> land on phrase cloud 2 (top-1) -> captures all 4 notes (total 3 cards)
    for (let i = 0; i < 4; i++) {
      fake.setTime(8 + i * 0.35);
      mod.onLand!(w, w.objects[choiceRowIndices[8 + i]]);
    }
    const expectedCard3Midis = mod.recordedNotes.slice(13, 17).map(n => n.midi);
    mod.onLand!(w, w.objects[pRows401[2]]);
    assert.equal(mod.phraseCards.length, 3);
    assert.deepEqual(mod.phraseCards[2].notes.map(n => n.midi), expectedCard3Midis);

    // Enter clear screen -> song is built from [Card1, Card2, Card3] (8 + 3 + 4 = 15 notes, NOT all 17 recorded notes)
    mod.onClear!(w);
    const initialSong = mod.getBuiltSong()!;
    assert.equal(initialSong.melodyNoteCount, 15);
    assert.deepEqual(
      initialSong.pass1Notes.map(n => n.midi),
      [...expectedCard1Midis, ...expectedCard2Midis, ...expectedCard3Midis],
    );

    // Draw clear panel shows the 3 phrase cards (乐句 1, 乐句 2, 乐句 3) plus the 4 buttons
    const clearTexts: string[] = [];
    mod.drawClear!(canvasMock({ fillText: t => clearTexts.push(String(t)) }), null);
    assert.ok(clearTexts.includes("乐句 1"));
    assert.ok(clearTexts.includes("乐句 2"));
    assert.ok(clearTexts.includes("乐句 3"));
    assert.ok(clearTexts.includes("播放成曲"));

    // Tap card index 1 (Card 2) -> auditions ONLY Card 2's 3 notes at starry BPM (1-pass preview)
    const rCard1 = phraseCardRect(1, 3);
    assert.equal(mod.touchClear!(rCard1.x + rCard1.w / 2, rCard1.y + rCard1.h / 2), true);
    assert.equal(mod.touchClearEnd!(rCard1.x + rCard1.w / 2, rCard1.y + rCard1.h / 2), true);
    const preview = mod.getActiveDisplaySong()!;
    assert.equal(preview.passCount, 1);
    assert.equal(preview.bpm, MOOD_MUSIC_PROFILE.starry.bpm);
    assert.deepEqual(preview.pass1Notes.map(n => n.midi), expectedCard2Midis);

    // Horizontal drag Card 0 -> slot 2 (reorder [1, 2, 3] -> [2, 3, 1])
    const r0 = phraseCardRect(0, 3);
    const r2 = phraseCardRect(2, 3);
    mod.touchClear!(r0.x + r0.w / 2, r0.y + r0.h / 2);
    mod.touchClearMove!(r2.x + r2.w / 2, r2.y + r2.h / 2);
    mod.touchClearEnd!(r2.x + r2.w / 2, r2.y + r2.h / 2);
    assert.deepEqual(mod.phraseCards.map(c => c.id), [2, 3, 1]);

    // Click 播放成曲 -> plays full song in new reordered card sequence [Card2, Card3, Card1]
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.playSongBtn.x + 20, MUSIC_BOX_CLEAR_UI.playSongBtn.y + 20);
    const reorderedSong = mod.getBuiltSong()!;
    assert.deepEqual(
      reorderedSong.pass1Notes.map(n => n.midi),
      [...expectedCard2Midis, ...expectedCard3Midis, ...expectedCard1Midis],
    );

    // Click 设为 BGM -> saves reordered cards in customBgm (<= 2 KB) and CustomBgmController rebuilds exact order
    mod.touchClear!(MUSIC_BOX_CLEAR_UI.setBgmBtn.x + 20, MUSIC_BOX_CLEAR_UI.setBgmBtn.y + 20);
    const savedRaw = storage.get(CUSTOM_BGM_KEY)!;
    assert.ok(JSON.stringify(savedRaw).length <= CUSTOM_BGM_MAX_BYTES, "card-based customBgm must stay <= 2 KB");
    const reloaded = createAudio().customBgm!;
    assert.equal(reloaded.cards?.length, 3);
    const restoredCards = deserializeCustomBgmCards(reloaded)!;
    assert.equal(restoredCards.length, 3);
    assert.deepEqual(
      buildSongFromPhraseCards(restoredCards).pass1Notes.map(n => n.midi),
      [...expectedCard2Midis, ...expectedCard3Midis, ...expectedCard1Midis],
    );
    const bgmCtrl = new CustomBgmController(player);
    bgmCtrl.sync({ active: true, record: reloaded });
    assert.deepEqual(
      bgmCtrl.builtSong!.pass1Notes.map(n => n.midi),
      [...expectedCard2Midis, ...expectedCard3Midis, ...expectedCard1Midis],
    );
    bgmCtrl.stop();

    // Tight byte cap still enforces <= maxBytes for serializeCustomBgmFromCards
    const tightCards = serializeCustomBgmFromCards(mod.phraseCards, 401, 1700000000000, 260);
    assert.ok(JSON.stringify({ enabled: true, ...tightCards }).length <= 260);

    // 5. Fallback when ZERO phrase cards were collected -> clear song uses full recordedNotes
    const wFallback = createWorld(level401.rows);
    const modFallback = createMusicBoxPlayMod(wFallback, level401, player, () => true, false, fake.host, { moodId: "morning" });
    for (let i = 0; i < 6; i++) {
      fake.setTime(20 + i * 0.3);
      modFallback.onLand!(wFallback, wFallback.objects[choiceRowIndices[i]]);
    }
    assert.equal(modFallback.phraseCards.length, 0);
    modFallback.onClear!(wFallback);
    assert.deepEqual(
      modFallback.getBuiltSong()!.pass1Notes.map(n => n.midi),
      modFallback.recordedNotes.map(n => n.midi),
      "zero phrase cards must fall back to full recordedNotes",
    );

    // 6. Phrase cloud drawing is distinct and never uses strokeRect or setLineDash
    let strokeRects = 0;
    let dashes = 0;
    const drawnSprites: unknown[] = [];
    const drewPhrase = mod.drawCloud!(
      canvasMock({ strokeRect() { strokeRects++; }, setLineDash() { dashes++; } }),
      { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => drawnSprites.push(eff) },
      w.objects[pRows401[0]],
      200,
      200,
    );
    assert.equal(drewPhrase, true);
    assert.equal(strokeRects, 0);
    assert.equal(dashes, 0);
    assert.equal(drawnSprites.length, 1);

    player.dispose();
  } finally {
    for (const k of Object.keys(topWx)) delete topWx[k];
    if (prevWx === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Object.defineProperty(globalThis, "wx", { configurable: true, value: prevWx });
  }
});

test("M3.6b Chunk 63 (updated by M3.6f Chunk 70): mid-run mood picker on phrase clouds 1..4 freezes world with '保持', updates live/recorded mood, inserts 1-beat new-mood tonic pad between cross-mood cards, and rebuilds multi-mood customBgm", async () => {
  const { isWorldFrozen } = await import("../minigame/src/core/world.ts");
  const {
    buildSongFromPhraseCards, CHORD_VOICINGS, CUSTOM_BGM_MAX_BYTES, CustomBgmController,
    MOOD_MUSIC_PROFILE, MOOD_PICKER_UI, moodCardRect,
  } = await import("../minigame/src/side4/index.ts");
  const { createAudio, CUSTOM_BGM_KEY } = await import("../minigame/src/platform/audio.ts");

  // 1. M3.6f Chunk 70: mood clouds removed from 401/402/403; 5 solo phrase clouds remain 4-char reachable
  for (const lv of [level401, level402, level403]) {
    const meta = lv.side4 as MusicBoxLevelMeta;
    const mRows = meta.moodCloudRows ?? [];
    const pList = meta.phraseCloudRows ?? [];
    const climbRows = meta.climbRows ?? [];
    assert.equal(mRows.length, 0, `level ${lv.id} must have 0 mood clouds after M3.6f Chunk 70`);
    assert.equal(pList.length, 5, `level ${lv.id} must keep 5 phrase clouds`);
    for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
      assert.equal(verifyEveryCloudReachable(lv.rows, climbRows, ch).ok, true);
    }
  }

  // 2. Mid-run mood picker interaction on 402 phrase cloud: freezes world, shows '保持', switching mood changes live/recorded mood & card moods
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const meta402 = level402.side4 as MusicBoxLevelMeta;
  const pRows402 = meta402.phraseCloudRows!;
  const choiceRows402 = meta402.climbRows!.filter(r => r.length >= 2).map(r => r[0]);

  const storage = new Map<string, unknown>();
  const prevWx = (globalThis as { wx?: Record<string, unknown> }).wx;
  Object.assign(topWx, {
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: unknown) => storage.set(k, structuredClone(v)),
    createInnerAudioContext: () => ({ src: "", paused: true, volume: 1, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: topWx });

  try {
    // 2a. Keep button ("保持") preserves current mood without exiting stage (triggered by phrase cloud 1)
    let exitCalled = 0;
    const wKeep = createWorld(level402.rows);
    const modKeep = createMusicBoxPlayMod(wKeep, level402, player, () => true, false, fake.host, {
      moodId: "morning",
      onExit: () => { exitCalled++; },
    });
    wKeep.sideMod = modKeep;
    modKeep.onLand!(wKeep, wKeep.objects[pRows402[0]]);
    assert.equal(modKeep.recordedNotes.length, 0, "phrase cloud must NOT record a note");
    assert.equal(modKeep.moodPicker.open, true);
    assert.equal(modKeep.moodPicker.mode, "midrun");
    assert.equal(modKeep.moodPicker.highlighted, "morning");
    assert.equal(isWorldFrozen(wKeep), true, "landing on phrase cloud 1 must freeze world & open mood picker");
    assert.equal(modKeep.hidePause?.(), true);

    const midPickerTexts: string[] = [];
    modKeep.drawHud!(canvasMock({ fillText: t => midPickerTexts.push(String(t)) }), null, wKeep);
    assert.ok(midPickerTexts.includes("保持"), "mid-run mood picker must show '保持' button");
    assert.equal(midPickerTexts.includes("返回"), false, "mid-run mood picker must not show '返回'");

    // Tap "保持" -> closes picker, unfreezes, keeps morning, never exits
    const keepBtn = MOOD_PICKER_UI.backBtn;
    assert.equal(modKeep.touchPlay!(keepBtn.x + 20, keepBtn.y + 20), true);
    assert.equal(modKeep.moodPicker.open, false);
    assert.equal(isWorldFrozen(wKeep), false);
    assert.equal(modKeep.moodId, "morning");
    assert.equal(exitCalled, 0);

    // 2b. Switch mood mid-run: morning -> record 4 notes -> land on phrase cloud 1 (captures Card 1 in morning + opens mid-run picker)
    //     -> pick rainy -> record 4 notes (rainy) -> land on phrase cloud 2 (captures Card 2 in rainy)
    //     -> clear song modulates with 1-beat Am transition pad!
    const audio = createAudio();
    const w = createWorld(level402.rows);
    const mod = createMusicBoxPlayMod(w, level402, player, () => true, false, fake.host, {
      moodId: "morning",
      hasCustomBgm: () => audio.hasCustomBgm,
      onSaveCustomBgm: rec => audio.saveCustomBgm(rec),
    });
    w.sideMod = mod;

    for (let i = 0; i < 4; i++) {
      fake.setTime(1 + i * 0.4);
      mod.onLand!(w, w.objects[choiceRows402[i]]);
    }
    assert.ok(mod.recordedNotes.every(n => n.moodId === "morning"));
    mod.onLand!(w, w.objects[pRows402[0]]);
    assert.equal(mod.phraseCards.length, 1);
    assert.equal(mod.phraseCards[0].moodId, "morning");
    assert.equal(isWorldFrozen(w), true);

    // Pick rainy (card index 1) for phrase 2
    const rainyRect = moodCardRect(1);
    assert.equal(mod.touchPlay!(rainyRect.x + 20, rainyRect.y + 20), true);
    assert.equal(isWorldFrozen(w), false);
    assert.equal(mod.moodId, "rainy");
    assert.equal(mod.profile.bpm, MOOD_MUSIC_PROFILE.rainy.bpm);

    // Subsequent notes & Card 2 record rainy mood and strictly rainy pentatonic scale
    for (let i = 0; i < 4; i++) {
      fake.setTime(5 + i * 0.4);
      mod.onLand!(w, w.objects[choiceRows402[6 + i]]);
    }
    const postSwitchNotes = mod.recordedNotes.slice(4);
    assert.equal(postSwitchNotes.length, 4);
    assert.ok(postSwitchNotes.every(n => n.moodId === "rainy"), "post-switch recorded notes must carry new moodId");
    assert.ok(postSwitchNotes.every(n => isInProfileScale(n.midi, MOOD_MUSIC_PROFILE.rainy, MUSE_MAX_MIDI_A6)));

    mod.onLand!(w, w.objects[pRows402[1]]);
    assert.equal(mod.phraseCards.length, 2);
    assert.equal(mod.phraseCards[1].moodId, "rainy");

    // 3. Cross-mood song: intro in morning, Card 1 at 116 BPM (C), 1-beat Am tonic transition pad (no ramp), Card 2 at 104 BPM (Am), ending in rainy
    mod.onClear!(w);
    const song = mod.getBuiltSong()!;
    assert.equal(song.transitionPadCount, 1, "must record 1 mood transition per pass between morning -> rainy");
    assert.deepEqual(song.notes.slice(0, 4).map(n => n.midi), [...MOOD_MUSIC_PROFILE.morning.introMotif]);
    assert.deepEqual([...song.endingChord], [...MOOD_MUSIC_PROFILE.rainy.endingChord]);

    const t0 = song.cardTimings![0];
    const t1 = song.cardTimings![1];
    assert.equal(t0.moodId, "morning");
    assert.equal(t1.moodId, "rainy");
    assert.ok(t1.transitionPadSec !== undefined, "cross-mood card 1 must have transitionPadSec");
    assert.ok(Math.abs(t1.transitionPadSec! - t0.pass1EndSec) < 1e-9);
    assert.ok(
      Math.abs((t1.pass1StartSec - t0.pass1EndSec) - MOOD_MUSIC_PROFILE.rainy.beatSec) < 1e-9,
      "transition gap must equal exactly 1 beat of the new mood (rainy)",
    );
    // Verify the transition pad event itself in the single pass uses rainy's tonic chord (Am) open-fifth pad
    const transPads = song.padEvents.filter(
      p => p.chord === MOOD_MUSIC_PROFILE.rainy.chords[0]
        && Math.abs(p.durationSec - MOOD_MUSIC_PROFILE.rainy.beatSec) < 1e-9,
    );
    assert.equal(transPads.length, 1, "1-beat transition pad must appear once in single-pass song");
    assert.deepEqual([...transPads[0].midis], [...CHORD_VOICINGS.Am.padMidis]);

    // Verify per-card eighth-note spacing switches directly without gradual tempo ramp
    const p1 = song.pass1Notes;
    assert.ok(Math.abs((p1[1].timeSec - p1[0].timeSec) - MOOD_MUSIC_PROFILE.morning.eighthSec) < 1e-9);
    assert.ok(Math.abs((p1[5].timeSec - p1[4].timeSec) - MOOD_MUSIC_PROFILE.rainy.eighthSec) < 1e-9);

    // 4. Reordering [morning, rainy] -> [rainy, morning] swaps intro to rainy, transition pad to 1-beat C, and ending to morning
    const swappedSong = buildSongFromPhraseCards([mod.phraseCards[1], mod.phraseCards[0]]);
    assert.deepEqual(swappedSong.notes.slice(0, 4).map(n => n.midi), [...MOOD_MUSIC_PROFILE.rainy.introMotif]);
    assert.deepEqual([...swappedSong.endingChord], [...MOOD_MUSIC_PROFILE.morning.endingChord]);
    assert.ok(
      Math.abs((swappedSong.cardTimings![1].pass1StartSec - swappedSong.cardTimings![0].pass1EndSec) - MOOD_MUSIC_PROFILE.morning.beatSec) < 1e-9,
    );

    // 5. Save cross-mood cards as customBgm -> persists <= 2 KB and CustomBgmController rebuilds per-card mood switching & transition pads
    assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.setBgmBtn.x + 20, MUSIC_BOX_CLEAR_UI.setBgmBtn.y + 20), true);
    const saved = storage.get(CUSTOM_BGM_KEY)!;
    assert.ok(JSON.stringify(saved).length <= CUSTOM_BGM_MAX_BYTES);
    const reloaded = createAudio().customBgm!;
    assert.deepEqual(reloaded.cards?.map(c => c.moodId), ["morning", "rainy"]);

    const bgmCtrl = new CustomBgmController(player);
    bgmCtrl.sync({ active: true, record: reloaded });
    const bgmSong = bgmCtrl.builtSong!;
    assert.equal(bgmSong.transitionPadCount, 1);
    assert.deepEqual(bgmSong.notes.slice(0, 4).map(n => n.midi), [...MOOD_MUSIC_PROFILE.morning.introMotif]);
    assert.deepEqual([...bgmSong.endingChord], [...MOOD_MUSIC_PROFILE.rainy.endingChord]);
    assert.ok(Math.abs((bgmSong.pass1Notes[1].timeSec - bgmSong.pass1Notes[0].timeSec) - MOOD_MUSIC_PROFILE.morning.eighthSec) < 1e-9);
    assert.ok(Math.abs((bgmSong.pass1Notes[5].timeSec - bgmSong.pass1Notes[4].timeSec) - MOOD_MUSIC_PROFILE.rainy.eighthSec) < 1e-9);
    bgmCtrl.stop();

    player.dispose();
  } finally {
    for (const k of Object.keys(topWx)) delete topWx[k];
    if (prevWx === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Object.defineProperty(globalThis, "wx", { configurable: true, value: prevWx });
  }
});

test("M3.6c Chunk 64: end-of-run composition plays strictly once (intro + 1 pass + ending), stops without looping on clear, customBgm loops 1 pass per cycle, and cross-mood transition pad remains intact", async () => {
  const {
    buildSongFromPhraseCards, CHORD_VOICINGS, CUSTOM_BGM_LOOP_GAP_BARS, CustomBgmController,
    MOOD_MUSIC_PROFILE, MUSIC_BOX_SONG_SLOTS_PER_BAR, serializeCustomBgmFromCards,
  } = await import("../minigame/src/side4/index.ts");

  // 1. Recording fallback (no cards): passCount = 1, endingTimeSec = intro + 1 pass, totalSec = intro + 1 pass + 8-slot ending
  const pMorning = MOOD_MUSIC_PROFILE.morning;
  const pRainy = MOOD_MUSIC_PROFILE.rainy;
  const seq16: MusicBoxRecordedNote[] = Array.from({ length: 16 }, (_, i) => ({
    midi: pMorning.layerMidis[i % 3][i % 5],
    noteName: "C5",
    octave: 5,
    cloudKind: "normal",
    landTimeSec: i * 0.3,
    startTimeSec: i * 0.3,
    delayMs: 0,
    heightUnits: i * 20,
    short: false,
    onBeat: false,
    degree: i % 5,
    octaveLayer: (i % 3) as 0 | 1 | 2,
    moodId: "morning",
  }));
  const fallbackSong = buildMusicBoxSong(seq16, { moodId: "morning" });
  assert.equal(fallbackSong.passCount, 1);
  assert.equal(fallbackSong.passGapSec, 0);
  assert.equal(fallbackSong.notes.filter(n => n.pass === 2).length, 0);
  const expectedFallbackEnd = fallbackSong.introDurationSec + 16 * pMorning.eighthSec;
  assert.ok(Math.abs(fallbackSong.endingTimeSec - expectedFallbackEnd) < 1e-9);
  assert.equal(fallbackSong.pass2StartSec, fallbackSong.endingTimeSec);
  assert.ok(Math.abs(fallbackSong.totalSec - (expectedFallbackEnd + 8 * pMorning.eighthSec)) < 1e-9);
  // Non-downbeat notes must NOT receive second-pass harmony
  const melodyOnly = fallbackSong.notes.filter(n => n.sourceIndex !== undefined);
  assert.equal(melodyOnly.length, 16);
  for (let i = 0; i < melodyOnly.length; i++) {
    assert.equal(Boolean(melodyOnly[i].harmony), i % MUSIC_BOX_SONG_SLOTS_PER_BAR === 0);
  }

  // 2. Cross-mood phrase cards: passCount = 1, intro (morning) + card1 (morning) + 1-beat Am pad + card2 (rainy) + ending (rainy)
  const card1 = {
    id: 1,
    moodId: "morning" as const,
    notes: seq16.slice(0, 8).map(n => ({
      midi: n.midi, degree: n.degree!, octaveLayer: n.octaveLayer!, moodId: "morning" as const,
      cloudKind: "normal" as const, short: false, onBeat: false, noteName: n.noteName, octave: n.octave,
    })),
  };
  const card2 = {
    id: 2,
    moodId: "rainy" as const,
    notes: Array.from({ length: 8 }, (_, i) => ({
      midi: pRainy.layerMidis[i % 3][i % 5], degree: i % 5, octaveLayer: (i % 3) as 0 | 1 | 2, moodId: "rainy" as const,
      cloudKind: "normal" as const, short: false, onBeat: false, noteName: "A5", octave: 5,
    })),
  };
  const cardSong = buildSongFromPhraseCards([card1, card2]);
  assert.equal(cardSong.passCount, 1);
  assert.equal(cardSong.passGapSec, 0);
  assert.equal(cardSong.notes.filter(n => n.pass === 2).length, 0);
  assert.equal(cardSong.notes.filter(n => n.sourceIndex !== undefined).length, 16);
  assert.equal(cardSong.transitionPadCount, 1);
  const expectedCardEnd = cardSong.introDurationSec + 8 * pMorning.eighthSec + pRainy.beatSec + 8 * pRainy.eighthSec;
  assert.ok(Math.abs(cardSong.endingTimeSec - expectedCardEnd) < 1e-9);
  assert.equal(cardSong.pass2StartSec, cardSong.endingTimeSec);
  assert.ok(Math.abs(cardSong.totalSec - (expectedCardEnd + 8 * pRainy.eighthSec)) < 1e-9);
  const rainyTransPads = cardSong.padEvents.filter(
    p => p.chord === pRainy.chords[0]
      && Math.abs(p.durationSec - pRainy.beatSec) < 1e-9
      && p.midis[0] === CHORD_VOICINGS.Am.padMidis[0] && p.midis[1] === CHORD_VOICINGS.Am.padMidis[1],
  );
  assert.equal(rainyTransPads.length, 1, "cross-mood 1-beat tonic transition pad must still exist in single-pass song");

  // 3. Clear screen playback stops at end of single pass (no looping); customBgm loops 1 pass per cycle + 1-bar gap
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const clearSched = new ReplayScheduler(player);
  clearSched.start(cardSong.notes, cardSong.totalSec, { bassEvents: cardSong.bassEvents, padEvents: cardSong.padEvents });
  for (let ms = 0; ms < Math.ceil(cardSong.totalSec * 1000) + 600; ms += 60) {
    fake.setTime(1 + ms / 1000);
    clearSched.step(60);
  }
  assert.equal(clearSched.finished, true);
  assert.equal(clearSched.playing, false, "clear screen playback must stop after 1 pass without looping");

  const savedCards = serializeCustomBgmFromCards([card1, card2], 402, 1700000300000);
  const bgmCtrl = new CustomBgmController(player);
  fake.voices.length = 0;
  fake.setTime(10.0);
  bgmCtrl.sync({ active: true, record: { enabled: true, ...savedCards } });
  // M3.6e Chunk 66: levelId=402 switches sample path to samples_marimba; flush async fake decode before stepping loop.
  await new Promise(resolve => setImmediate(resolve));
  const bgmSong = bgmCtrl.builtSong!;
  assert.equal(bgmSong.passCount, 1);
  const expectedGapBar = CUSTOM_BGM_LOOP_GAP_BARS * MUSIC_BOX_SONG_SLOTS_PER_BAR * pRainy.eighthSec;
  assert.ok(Math.abs(bgmCtrl.snapshot().loopTotalSec - (bgmSong.totalSec + expectedGapBar)) < 1e-6);

  // Step through 1 full customBgm loop -> loopCount increments to 1, starting the 2nd loop of the single-pass song
  const loopMs = Math.ceil(bgmCtrl.snapshot().loopTotalSec * 1000);
  for (let ms = 60; ms <= loopMs + 120; ms += 60) {
    fake.setTime(10.0 + ms / 1000);
    bgmCtrl.step(60);
  }
  assert.equal(bgmCtrl.snapshot().loopCount, 1, "customBgm must loop cleanly after playing 1 pass + 1-bar gap");
  assert.equal(bgmCtrl.isActive, true);
  bgmCtrl.stop();
  player.dispose();
});

test("M3.6d Chunk 65: pitch register is bound to mood (rainy C4-A4, morning C5-A5, starry G5-E6), height-independent, updates on mid-run mood cloud switch, enforces per-card register in cross-mood songs, and reads legacy saves cleanly", async () => {
  const {
    buildSongFromPhraseCards, CustomBgmController, deserializeCustomBgmCards,
    deserializeCustomBgmNotes, MOOD_MUSIC_PROFILE, moodCardRect,
  } = await import("../minigame/src/side4/index.ts");

  // 1. Exact 5-note ascending registerMidis per mood, mutually distinct
  assert.deepEqual([...MOOD_MUSIC_PROFILE.rainy.registerMidis], [60, 62, 64, 67, 69]);
  assert.deepEqual([...MOOD_MUSIC_PROFILE.morning.registerMidis], [72, 74, 76, 79, 81]);
  assert.deepEqual([...MOOD_MUSIC_PROFILE.starry.registerMidis], [79, 81, 83, 86, 88]);
  assert.notDeepEqual(MOOD_MUSIC_PROFILE.rainy.registerMidis, MOOD_MUSIC_PROFILE.morning.registerMidis);
  assert.notDeepEqual(MOOD_MUSIC_PROFILE.morning.registerMidis, MOOD_MUSIC_PROFILE.starry.registerMidis);
  assert.notDeepEqual(MOOD_MUSIC_PROFILE.rainy.registerMidis, MOOD_MUSIC_PROFILE.starry.registerMidis);

  // 2. For every mood & every color degree (0..4), start height and goal height emit the EXACT same MIDI pitch
  const startY = 2400;
  const goalY = 128;
  for (const moodId of ["rainy", "morning", "starry"] as const) {
    const prof = MOOD_MUSIC_PROFILE[moodId];
    for (let deg = 0; deg < 5; deg++) {
      const bottom = resolveMusicBoxPitch({ mode: "M", x: 64, y: startY, rowIndex: 0, startY, goalY, fixedDegree: deg, profile: prof });
      const mid = resolveMusicBoxPitch({ mode: "M", x: 64, y: 1200, rowIndex: 10, startY, goalY, fixedDegree: deg, profile: prof });
      const top = resolveMusicBoxPitch({ mode: "M", x: 64, y: goalY, rowIndex: 40, startY, goalY, fixedDegree: deg, profile: prof });
      assert.equal(bottom, prof.registerMidis[deg], `${moodId} deg ${deg} bottom pitch mismatch`);
      assert.equal(mid, bottom, `${moodId} deg ${deg} mid pitch must equal bottom`);
      assert.equal(top, bottom, `${moodId} deg ${deg} top pitch must equal bottom`);
    }
  }

  // 3. Mid-run mood switch on phrase cloud 1 immediately moves new live/recorded notes into the new mood's registerMidis,
  //    and cross-mood phrase-card composition keeps every card strictly inside its own mood's registerMidis
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const meta402 = level402.side4 as MusicBoxLevelMeta;
  const choiceRows402 = meta402.climbRows!.filter(r => r.length >= 2);
  const phraseRows402 = meta402.phraseCloudRows!;
  const w = createWorld(level402.rows);
  const mod = createMusicBoxPlayMod(w, level402, player, () => true, false, fake.host, { moodId: "rainy" });
  w.sideMod = mod;

  // Record 4 notes at bottom (rainy: 60..69), land on phrase cloud 1 -> captures Card 1 AND opens mid-run mood picker
  for (let i = 0; i < 4; i++) {
    fake.setTime(1 + i * 0.4);
    mod.onLand!(w, w.objects[choiceRows402[i][0]]);
  }
  const rainyNotes = mod.recordedNotes.slice(0, 4);
  assert.ok(rainyNotes.every(n => MOOD_MUSIC_PROFILE.rainy.registerMidis.includes(n.midi)), "pre-switch notes must sit in rainy register (60..69)");
  mod.onLand!(w, w.objects[phraseRows402[0]]);
  assert.equal(mod.moodPicker.open, true);

  // Switch mood to starry (card index 2 -> 79..88) for phrase 2
  const starryBtn = moodCardRect(2);
  mod.touchPlay!(starryBtn.x + 20, starryBtn.y + 20);
  assert.equal(mod.moodId, "starry");

  // Record 4 notes after switch -> strictly in starry register (79..88), capture Card 2
  for (let i = 0; i < 4; i++) {
    fake.setTime(5 + i * 0.4);
    mod.onLand!(w, w.objects[choiceRows402[10 + i][0]]);
  }
  const starryNotes = mod.recordedNotes.slice(4, 8);
  assert.ok(starryNotes.every(n => MOOD_MUSIC_PROFILE.starry.registerMidis.includes(n.midi)), "post-switch notes must sit in starry register (79..88)");
  mod.onLand!(w, w.objects[phraseRows402[1]]);

  const crossSong = buildSongFromPhraseCards(mod.phraseCards);
  assert.equal(crossSong.transitionPadCount, 1);
  for (const item of crossSong.pass1Notes) {
    const expectedReg = item.cardIndex === 0
      ? MOOD_MUSIC_PROFILE.rainy.registerMidis
      : MOOD_MUSIC_PROFILE.starry.registerMidis;
    assert.ok(expectedReg.includes(item.midi), `card ${item.cardIndex} note MIDI ${item.midi} outside ${item.moodId} register ${expectedReg}`);
  }

  // 4. Legacy saves (old octave-4 / octave-6 MIDIs, v1 3-tuples, v2 4-tuples, cards) load without error and project into mood registerMidis
  const legacyV1Notes = deserializeCustomBgmNotes([[60, 0, 1], [86, 1, 0], [93, 0, 0]], 401);
  assert.equal(legacyV1Notes.length, 3);
  assert.deepEqual(legacyV1Notes.map(n => n.midi), [72, 74, 81]); // C5, D5, A5 in morning register

  const legacyCards = deserializeCustomBgmCards({
    levelId: 403,
    moodId: "rainy",
    notes: [[84, 0, 0, 1], [93, 0, 0, 1], [67, 0, 0, 1], [71, 0, 0, 1]],
    cards: [{ moodId: "rainy", count: 2 }, { moodId: "starry", count: 2 }],
  })!;
  assert.equal(legacyCards.length, 2);
  assert.deepEqual(legacyCards[0].notes.map(n => n.midi), [60, 69]); // C4, A4 in rainy register
  assert.deepEqual(legacyCards[1].notes.map(n => n.midi), [79, 83]); // G5, B5 in starry register

  const bgmCtrl = new CustomBgmController(player);
  bgmCtrl.sync({
    active: true,
    record: {
      enabled: true,
      levelId: 403,
      moodId: "rainy",
      savedAt: 1700000400000,
      notes: [[84, 0, 0, 1], [93, 0, 0, 1], [67, 0, 0, 1], [71, 0, 0, 1]],
      cards: [{ moodId: "rainy", count: 2 }, { moodId: "starry", count: 2 }],
    },
  });
  assert.deepEqual(bgmCtrl.builtSong!.pass1Notes.map(n => n.midi), [60, 69, 79, 83]);
  bgmCtrl.stop();
  player.dispose();
});

test("M3.6e Chunk 66: equal height across 401/402/403, 5 phrase clouds + adjacent mood cloud, per-stage instrument routing (music_box/marimba/harp), customBgm levelId instrument selection with music_box default, stage names, and 3 sample sets within size caps", async () => {
  const fsMod = await import("node:fs");
  const {
    attach: attachSide4, CLOUD_SONG_INSTRUMENTS, CLOUD_SONG_STAGE_NAMES, dispose: disposeSide4,
    getCustomBgmSnapshot, instrumentForLevel, LEVEL_MUSIC_PROFILE, sampleDirForLevel,
    stageNameForLevel, syncCustomBgm,
  } = await import("../minigame/src/side4/index.ts");

  // 1. All 3 stages share identical height (2287, ~229 m) and preserve per-stage cloud type rules
  const h401 = (level401.side4 as MusicBoxLevelMeta).startY! - (level401.side4 as MusicBoxLevelMeta).goalY!;
  const h402 = (level402.side4 as MusicBoxLevelMeta).startY! - (level402.side4 as MusicBoxLevelMeta).goalY!;
  const h403 = (level403.side4 as MusicBoxLevelMeta).startY! - (level403.side4 as MusicBoxLevelMeta).goalY!;
  assert.equal(h401, 2287);
  assert.equal(h402, h401, "402 must have exact same height as 401");
  assert.equal(h403, h401, "403 must have exact same height as 401");

  // 2. Every stage has 5 solo phrase clouds at ~1/5, ~2/5, ~3/5, ~4/5, top-1, and 0 mood clouds (M3.6f Chunk 70)
  const targetFracs = [1 / 5, 2 / 5, 3 / 5, 4 / 5] as const;
  for (const lv of [level401, level402, level403]) {
    const meta = lv.side4 as MusicBoxLevelMeta;
    const climbRows = meta.climbRows ?? [];
    const pRows = meta.phraseCloudRows ?? [];
    const mRows = meta.moodCloudRows ?? [];
    const span = meta.startY! - meta.goalY!;
    assert.equal(pRows.length, 5, `level ${lv.id} must have 5 phrase clouds`);
    assert.equal(mRows.length, 0, `level ${lv.id} must have 0 mood clouds after M3.6f Chunk 70`);
    // Top-1 row is phrase #5
    assert.deepEqual([...climbRows[climbRows.length - 1]], [pRows[4]], `level ${lv.id} top-1 must be phrase cloud #5`);
    for (let i = 0; i < 4; i++) {
      const frac = (meta.startY! - lv.rows[pRows[i]][1]) / span;
      assert.ok(
        Math.abs(frac - targetFracs[i]) <= 0.05,
        `level ${lv.id} phrase cloud #${i + 1} at ${(frac * 100).toFixed(1)}% too far from ${(targetFracs[i] * 100).toFixed(0)}%`,
      );
    }
  }

  // 3. Stage names include instrument remarks in sideChapters, profiles, stage menu, and clear panel
  assert.equal(LEVEL_MUSIC_PROFILE[401].name, "B · 白云起音（八音盒）");
  assert.equal(LEVEL_MUSIC_PROFILE[402].name, "G · 高云逐响（马林巴）");
  assert.equal(LEVEL_MUSIC_PROFILE[403].name, "M · 漫云成曲（竖琴）");
  assert.equal(stageNameForLevel(401), CLOUD_SONG_STAGE_NAMES[401]);
  assert.equal(stageNameForLevel(402), CLOUD_SONG_STAGE_NAMES[402]);
  assert.equal(stageNameForLevel(403), CLOUD_SONG_STAGE_NAMES[403]);
  assert.equal(sampleDirForLevel(401), "subpkg_side4/samples");
  assert.equal(sampleDirForLevel(402), "subpkg_side4/samples_marimba");
  assert.equal(sampleDirForLevel(403), "subpkg_side4/samples_harp");
  assert.equal(sampleDirForLevel(undefined), "subpkg_side4/samples");
  assert.equal(instrumentForLevel(999).id, "music_box");

  // 4. Live attach routes each stage to its own instrument sampleDir and renders stage name on clear panel
  disposeSide4();
  const readPaths: string[] = [];
  const fake = createMusicBoxFakeHost();
  const trackingHost: MusicHost = {
    ...fake.host,
    readSampleBinary: (p: string) => {
      readPaths.push(p);
      return fake.host.readSampleBinary(p);
    },
  };
  for (const [lv, expectedDir, expectedName] of [
    [level401, "subpkg_side4/samples", "B · 白云起音（八音盒）"],
    [level402, "subpkg_side4/samples_marimba", "G · 高云逐响（马林巴）"],
    [level403, "subpkg_side4/samples_harp", "M · 漫云成曲（竖琴）"],
  ] as const) {
    const startIdx = readPaths.length;
    const w = createWorld(lv.rows);
    attachSide4(w, lv, { isMusicEnabled: () => true, isSfxEnabled: () => true, showDevTools: false }, trackingHost);
    await new Promise(resolve => setImmediate(resolve));
    const mod = w.sideMod as ReturnType<typeof createMusicBoxPlayMod>;
    assert.equal(mod.sampleDir, expectedDir, `stage ${lv.id} must attach sampleDir ${expectedDir}`);
    assert.equal(mod.stageName, expectedName);
    const loadedNow = readPaths.slice(startIdx);
    assert.ok(
      loadedNow.some(p => p.startsWith(`${expectedDir}/n`)),
      `stage ${lv.id} must preload samples from ${expectedDir}`,
    );
    // Clear panel displays stage name with instrument remark
    mod.onLand!(w, w.objects[(lv.side4 as MusicBoxLevelMeta).climbRows![0][0]]);
    mod.onClear!(w);
    const clearTexts: string[] = [];
    mod.drawClear!(canvasMock({ fillText: t => clearTexts.push(String(t)) }), null);
    assert.ok(clearTexts.includes(expectedName), `stage ${lv.id} clear panel must display ${expectedName}`);
  }

  // 5. customBgm routes instrument by saved levelId (401/402/403) and defaults missing/legacy levelId to music_box
  const makeRec = (levelId?: number) => ({
    enabled: true,
    levelId: levelId as number,
    moodId: "morning" as const,
    savedAt: 1700000500000 + (levelId ?? 0),
    notes: [[72, 0, 0, 1], [76, 0, 0, 1], [79, 0, 0, 1]] as [number, 0 | 1 | 2, 0 | 1, 1 | 2 | 3 | 4][],
  });
  for (const [lid, expectedDir] of [
    [401, CLOUD_SONG_INSTRUMENTS.music_box.sampleDir],
    [402, CLOUD_SONG_INSTRUMENTS.marimba.sampleDir],
    [403, CLOUD_SONG_INSTRUMENTS.harp.sampleDir],
    [undefined, CLOUD_SONG_INSTRUMENTS.music_box.sampleDir],
    [999, CLOUD_SONG_INSTRUMENTS.music_box.sampleDir],
  ] as const) {
    syncCustomBgm({ active: true, paused: false, record: makeRec(lid) }, trackingHost);
    await new Promise(resolve => setImmediate(resolve));
    const snap = getCustomBgmSnapshot()!;
    assert.equal(snap.sampleDir, expectedDir, `customBgm levelId=${String(lid)} must use ${expectedDir}`);
  }
  disposeSide4();

  // 6. All 3 sample sets on disk have 25 files (n60..n84), each <= 6 KB (6144 B), each set <= 200 KB (204800 B)
  for (const inst of Object.values(CLOUD_SONG_INSTRUMENTS)) {
    const dirUrl = new URL(`../minigame/${inst.sampleDir}/`, import.meta.url);
    const files = fsMod.readdirSync(dirUrl).filter(f => f.endsWith(".mp3"));
    assert.equal(files.length, 25, `${inst.sampleDir} must contain 25 MP3 files`);
    let setTotal = 0;
    for (let midi = 60; midi <= 84; midi++) {
      const fpath = new URL(`n${midi}.mp3`, dirUrl);
      const stat = fsMod.statSync(fpath);
      assert.ok(stat.size > 0 && stat.size <= 6 * 1024, `${inst.sampleDir}/n${midi}.mp3 (${stat.size} B) exceeds 6 KB`);
      setTotal += stat.size;
    }
    assert.ok(setTotal <= 200 * 1024, `${inst.sampleDir} total ${setTotal} B exceeds 200 KB`);
  }
});

test("M3.6f Chunk 70: 0 mood clouds across 401-403, 5 mood choices (opening + phrase clouds 1-4), phrase cloud 5 captures only without picker, respawn re-landing does not repeat capture/picker, 0-note phrase still opens picker, and retry preserves opening mood in side4Mood", async () => {
  const { isWorldFrozen } = await import("../minigame/src/core/world.ts");
  const {
    CLOUD_SONG_MOOD_ORDER, CLOUD_SONG_RESPAWN_DELAY_TICKS, loadLastCloudSongMood,
    MOOD_MUSIC_PROFILE, MOOD_PICKER_UI, moodCardRect, MUSIC_BOX_CLEAR_UI, resetLastCloudSongMood,
  } = await import("../minigame/src/side4/index.ts");

  // 1. All 3 stages: height 2287, 0 moodCloudRows, 5 solo phrase clouds, 4-char per-cloud reachability
  for (const lv of [level401, level402, level403]) {
    const meta = lv.side4 as MusicBoxLevelMeta;
    assert.equal(meta.startY! - meta.goalY!, 2287);
    assert.equal(meta.moodCloudRows, undefined, `level ${lv.id} must omit moodCloudRows`);
    assert.equal(meta.phraseCloudRows?.length, 5);
    for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
      assert.equal(verifyEveryCloudReachable(lv.rows, meta.climbRows!, ch).ok, true);
    }
  }

  const storage = new Map<string, unknown>();
  const prevWx = (globalThis as { wx?: Record<string, unknown> }).wx;
  Object.assign(topWx, {
    getStorageSync: (k: string) => storage.get(k),
    setStorageSync: (k: string, v: unknown) => storage.set(k, structuredClone(v)),
    createInnerAudioContext: () => ({ src: "", paused: true, volume: 1, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: topWx });
  resetLastCloudSongMood();

  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  try {
    const meta401 = level401.side4 as MusicBoxLevelMeta;
    const pRows = meta401.phraseCloudRows!;
    const choiceRows = meta401.climbRows!.filter(r => r.length >= 2).map(r => r[0]);

    // 2. Full 5-phrase run selecting 5 moods: [rainy, morning, starry, rainy, morning]
    const plannedMoods = ["rainy", "morning", "starry", "rainy", "morning"] as const;
    let retried = 0;
    const w = createWorld(level401.rows);
    const mod = createMusicBoxPlayMod(w, level401, player, () => true, false, fake.host, {
      openMoodPicker: true,
      onRetry: () => { retried++; },
    });
    w.sideMod = mod;
    assert.equal(mod.moodPicker.open, true);
    assert.equal(mod.moodPicker.mode, "start");

    // Pick Phrase 1 opening mood = rainy
    const pickMood = (moodId: typeof plannedMoods[number]) => {
      const idx = CLOUD_SONG_MOOD_ORDER.indexOf(moodId);
      const r = moodCardRect(idx);
      assert.equal(mod.touchPlay!(r.x + 20, r.y + 20), true);
    };
    pickMood(plannedMoods[0]);
    assert.equal(mod.moodId, "rainy");
    assert.equal(mod.moodPicker.open, false);
    assert.equal(loadLastCloudSongMood(), "rainy");

    for (let phrase = 0; phrase < 5; phrase++) {
      const expectedMood = plannedMoods[phrase];
      assert.equal(mod.moodId, expectedMood);
      const startLen = mod.recordedNotes.length;
      for (let k = 0; k < 3; k++) {
        fake.setTime(phrase * 4 + 1 + k * 0.35);
        mod.onLand!(w, w.objects[choiceRows[phrase * 4 + k]]);
      }
      const added = mod.recordedNotes.slice(startLen);
      assert.equal(added.length, 3);
      assert.ok(added.every(n => n.moodId === expectedMood));
      assert.ok(added.every(n => MOOD_MUSIC_PROFILE[expectedMood].registerMidis.includes(n.midi)));

      // Land on phrase cloud #(phrase + 1)
      mod.onLand!(w, w.objects[pRows[phrase]]);
      assert.equal(mod.phraseCards.length, phrase + 1);
      assert.equal(mod.phraseCards[phrase].moodId, expectedMood);

      if (phrase < 4) {
        // Phrase clouds 1..4 freeze world & open mid-run mood picker with "保持"
        assert.equal(mod.moodPicker.open, true, `phrase cloud ${phrase + 1} must open mid-run mood picker`);
        assert.equal(mod.moodPicker.mode, "midrun");
        assert.equal(mod.moodPicker.highlighted, expectedMood);
        assert.equal(isWorldFrozen(w), true);
        pickMood(plannedMoods[phrase + 1]);
        assert.equal(mod.moodPicker.open, false);
        assert.equal(isWorldFrozen(w), false);
      } else {
        // Phrase cloud 5 (top-1) captures card ONLY — must NOT open mood picker
        assert.equal(mod.moodPicker.open, false, "5th phrase cloud must NOT open mood picker");
        assert.equal(isWorldFrozen(w), false);
      }
    }

    assert.deepEqual(mod.phraseCards.map(c => c.moodId), [...plannedMoods]);
    // side4Mood must still record opening mood (rainy), NOT phrase 5's mood (morning)
    assert.equal(loadLastCloudSongMood(), "rainy", "mid-run mood switches must not overwrite opening side4Mood");

    // 3. Fall-out respawn and re-landing on already visited phrase cloud 2 does NOT repeat capture or picker
    const cardsBeforeRespawn = mod.phraseCards.length;
    assert.equal(mod.onFallOut!(w), true);
    for (let t = 0; t < CLOUD_SONG_RESPAWN_DELAY_TICKS; t++) mod.stepBefore!(w);
    assert.equal(mod.getRespawnState().respawnCount, 1);
    mod.onLand!(w, w.objects[pRows[1]]);
    assert.equal(mod.phraseCards.length, cardsBeforeRespawn, "re-landing after respawn must not capture duplicate card");
    assert.equal(mod.moodPicker.open, false, "re-landing after respawn must not re-open mood picker");

    // 4. Retry preserves opening mood ("rainy") in side4Mood, even though activeMoodId ended on "morning"
    mod.onClear!(w);
    assert.equal(mod.moodId, "morning");
    assert.equal(mod.touchClear!(MUSIC_BOX_CLEAR_UI.retryBtn.x + 20, MUSIC_BOX_CLEAR_UI.retryBtn.y + 20), true);
    assert.equal(retried, 1);
    assert.equal(loadLastCloudSongMood(), "rainy", "retryStage must save opening mood (Phrase 1) to side4Mood");
    // Re-entering with openMoodPicker defaults to Phrase 1 opening mood ("rainy")
    const wRetry = createWorld(level401.rows);
    const modRetry = createMusicBoxPlayMod(wRetry, level401, player, () => true, false, fake.host, { openMoodPicker: true });
    assert.equal(modRetry.moodPicker.open, true);
    assert.equal(modRetry.moodPicker.highlighted, "rainy");

    // 5. 0-note phrase landing on phrase cloud 1 still opens mood picker (and creates no empty card), and never re-opens on second visit
    const wZero = createWorld(level401.rows);
    const modZero = createMusicBoxPlayMod(wZero, level401, player, () => true, false, fake.host, { moodId: "morning" });
    wZero.sideMod = modZero;
    modZero.onLand!(wZero, wZero.objects[pRows[0]]);
    assert.equal(modZero.phraseCards.length, 0, "0-note phrase must not capture an empty card");
    assert.equal(modZero.moodPicker.open, true, "0-note phrase on phrase cloud 1 must still open mood picker");
    assert.equal(modZero.moodPicker.mode, "midrun");
    // Tap "保持" -> closes picker
    assert.equal(modZero.touchPlay!(MOOD_PICKER_UI.backBtn.x + 20, MOOD_PICKER_UI.backBtn.y + 20), true);
    assert.equal(modZero.moodPicker.open, false);
    // Landing on the same phrase cloud 1 again does NOT re-open mood picker
    modZero.onLand!(wZero, wZero.objects[pRows[0]]);
    assert.equal(modZero.moodPicker.open, false, "already-visited 0-note phrase cloud must not re-open mood picker");

    player.dispose();
  } finally {
    for (const k of Object.keys(topWx)) delete topWx[k];
    if (prevWx === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Object.defineProperty(globalThis, "wx", { configurable: true, value: prevWx });
    resetLastCloudSongMood();
  }
});

test("M3.6f Chunk 71: summit transition replays only card notes at per-card mood tempo & register, inserts 1-beat silent gap (no pad) on mood changes, ends with last card mood intro, falls back to last 16 notes when 0 cards, stops audio immediately on skip, and always displays '点击跳过'", async () => {
  const { stepWorld } = await import("../minigame/src/core/world.ts");
  const { NO_INPUT } = await import("../minigame/src/core/types.ts");
  const {
    buildSummitTransitionSchedule, CLOUD_SONG_MOOD_ORDER, MOOD_MUSIC_PROFILE, MOOD_PICKER_UI,
    moodCardRect, SUMMIT_FALLBACK_MAX_NOTES, SUMMIT_INTRO_TAIL_SEC, SUMMIT_SKIP_HINT_TEXT,
    SUMMIT_SKIP_HINT_Y, SUMMIT_ZOOM_IN_SEC,
  } = await import("../minigame/src/side4/index.ts");

  const makeCard = (id: number, moodId: "morning" | "rainy" | "starry", count: number) => {
    const prof = MOOD_MUSIC_PROFILE[moodId];
    return {
      id,
      moodId,
      notes: Array.from({ length: count }, (_, i) => {
        const degree = i % 5;
        const midi = prof.registerMidis[degree];
        return {
          midi,
          degree,
          octaveLayer: 1 as const,
          moodId,
          cloudKind: "normal" as const,
          short: false,
          onBeat: false,
          noteName: "C5",
          octave: 5,
          cloudX: 24 + (i % 3) * 32,
          cloudY: 2000 - id * 300 - i * 25,
        };
      }),
    };
  };

  // 1. 5 full 8-note cards in morning: 40 notes @ morning eighthSec + 0.30 zoom + 4-note intro (~11.7 s, within 10-12 s)
  const fiveMorning = [1, 2, 3, 4, 5].map(id => makeCard(id, "morning", 8));
  const sched5Morning = buildSummitTransitionSchedule(fiveMorning, [], MOOD_MUSIC_PROFILE.morning);
  assert.equal(sched5Morning.nodes.length, 40);
  assert.equal(sched5Morning.moodGapCount, 0);
  assert.equal(sched5Morning.usedFallback, false);
  assert.equal(sched5Morning.endingMoodId, "morning");
  const expected5MorningTotal = SUMMIT_ZOOM_IN_SEC + 40 * MOOD_MUSIC_PROFILE.morning.eighthSec
    + 3 * MOOD_MUSIC_PROFILE.morning.eighthSec + SUMMIT_INTRO_TAIL_SEC;
  assert.ok(Math.abs(sched5Morning.totalSec - expected5MorningTotal) < 1e-9);
  assert.ok(sched5Morning.totalSec >= 10 && sched5Morning.totalSec <= 12.5, `5 full morning cards total ${sched5Morning.totalSec}s`);

  // 2. Cross-mood cards [morning(4), rainy(4), starry(4)]: exact per-card eighthSec, 1-beat silent gap on each mood change, last card mood intro
  const crossCards = [makeCard(1, "morning", 4), makeCard(2, "rainy", 4), makeCard(3, "starry", 4)];
  const schedCross = buildSummitTransitionSchedule(crossCards, [], MOOD_MUSIC_PROFILE.morning);
  assert.equal(schedCross.nodes.length, 12);
  assert.equal(schedCross.moodGapCount, 2);
  assert.equal(schedCross.endingMoodId, "starry");
  // Morning card spacing
  assert.ok(Math.abs((schedCross.nodes[1].timeSec - schedCross.nodes[0].timeSec) - MOOD_MUSIC_PROFILE.morning.eighthSec) < 1e-9);
  // Gap from last morning note (index 3) to first rainy note (index 4) = morning.eighthSec + rainy.beatSec
  const gapMorningToRainy = schedCross.nodes[4].timeSec - schedCross.nodes[3].timeSec;
  assert.ok(
    Math.abs(gapMorningToRainy - (MOOD_MUSIC_PROFILE.morning.eighthSec + MOOD_MUSIC_PROFILE.rainy.beatSec)) < 1e-9,
    `expected 1-beat rainy gap, got ${gapMorningToRainy}`,
  );
  // Rainy card spacing
  assert.ok(Math.abs((schedCross.nodes[5].timeSec - schedCross.nodes[4].timeSec) - MOOD_MUSIC_PROFILE.rainy.eighthSec) < 1e-9);
  // Gap from last rainy note (index 7) to first starry note (index 8) = rainy.eighthSec + starry.beatSec
  const gapRainyToStarry = schedCross.nodes[8].timeSec - schedCross.nodes[7].timeSec;
  assert.ok(
    Math.abs(gapRainyToStarry - (MOOD_MUSIC_PROFILE.rainy.eighthSec + MOOD_MUSIC_PROFILE.starry.beatSec)) < 1e-9,
    `expected 1-beat starry gap, got ${gapRainyToStarry}`,
  );
  // Per-card register pitches
  assert.ok(schedCross.nodes.slice(0, 4).every(n => MOOD_MUSIC_PROFILE.morning.registerMidis.includes(n.midi)));
  assert.ok(schedCross.nodes.slice(4, 8).every(n => MOOD_MUSIC_PROFILE.rainy.registerMidis.includes(n.midi)));
  assert.ok(schedCross.nodes.slice(8, 12).every(n => MOOD_MUSIC_PROFILE.starry.registerMidis.includes(n.midi)));

  // 3. End-to-end controller playback: records >8 notes per phrase (10 notes in morning, 10 in starry),
  //    transition replays ONLY the 8+8=16 card notes (not all 20), plays ZERO pad voices during the 1-beat gap,
  //    ends with starry's 4-note intro motif, and always renders "点击跳过" below staff lines (y > 780)
  const fake = createMusicBoxFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const meta401 = level401.side4 as MusicBoxLevelMeta;
  const pRows = meta401.phraseCloudRows!;
  const choiceRows = meta401.climbRows!.filter(r => r.length >= 2).map(r => r[0]);

  const w = createWorld(level401.rows);
  const mod = createMusicBoxPlayMod(w, level401, player, () => false, false, fake.host, { moodId: "morning" });
  w.sideMod = mod;
  for (let i = 0; i < 10; i++) {
    fake.setTime(1 + i * 0.35);
    mod.onLand!(w, w.objects[choiceRows[i]]);
  }
  mod.onLand!(w, w.objects[pRows[0]]); // captures Card 1 (8 notes, morning) + opens midrun picker
  const starryBtn = moodCardRect(CLOUD_SONG_MOOD_ORDER.indexOf("starry"));
  mod.touchPlay!(starryBtn.x + 20, starryBtn.y + 20);
  for (let i = 0; i < 10; i++) {
    fake.setTime(6 + i * 0.35);
    mod.onLand!(w, w.objects[choiceRows[12 + i]]);
  }
  mod.onLand!(w, w.objects[pRows[1]]); // captures Card 2 (8 notes, starry) + opens midrun picker
  mod.touchPlay!(MOOD_PICKER_UI.backBtn.x + 20, MOOD_PICKER_UI.backBtn.y + 20); // tap "保持" to unfreeze
  assert.equal(mod.recordedNotes.length, 20);
  assert.equal(mod.phraseCards.length, 2);

  // Trigger summit transition
  fake.voices.length = 0;
  w.player.y = meta401.goalY! - 10;
  w.player.py = meta401.goalY! + 2;
  w.player.state = "rise";
  w.player.vy = -5;
  stepWorld(w, NO_INPUT);

  const snapStart = mod.getTransitionSnapshot();
  assert.equal(snapStart.active, true);
  assert.equal(snapStart.usedFallback, false);
  assert.equal(snapStart.nodeCount, 16, "transition must replay only the 8+8=16 card notes, not all 20 recorded notes");
  assert.equal(snapStart.moodGapCount, 1);
  assert.equal(snapStart.endingMoodId, "starry");

  // Frame 0 draw (elapsedSec = 0): "点击跳过" (<= 6 chars) is ALREADY drawn at bottom clear of staff lines (y > 780)
  const drawnSkipCalls: { text: string; y: number }[] = [];
  mod.drawOverlay!(canvasMock({ fillText: (t, _x, y) => drawnSkipCalls.push({ text: String(t), y }) }), null, w);
  const skipDraw = drawnSkipCalls.find(c => c.text === SUMMIT_SKIP_HINT_TEXT);
  assert.ok(skipDraw, "must always display '点击跳过' from the first frame");
  assert.ok(SUMMIT_SKIP_HINT_TEXT.length <= 6);
  assert.equal(skipDraw!.y, SUMMIT_SKIP_HINT_Y);
  assert.ok(skipDraw!.y > 780, "skip hint must sit clear below the 5th staff line (y=780)");

  // Run transition to completion: verify exact 16 melody notes + 4 starry intro notes = 20 playNote calls (0 pads/drones!)
  const playedOpts: { midi: number; accompaniment?: boolean }[] = [];
  const origPlayNote = player.playNote.bind(player);
  player.playNote = (opts) => {
    playedOpts.push({ midi: opts.midi, accompaniment: opts.accompaniment });
    return origPlayNote(opts);
  };
  for (let ms = 0; ms < 12000 && w.result === "finishing"; ms += 50) {
    mod.stepTransition!(w, 50);
  }
  assert.equal(w.result, "clear");
  assert.equal(fake.voices.filter(v => v.loop).length, 0, "transition must never start drone/pad loops");
  assert.equal(playedOpts.length, 16 + 4, "transition must play exactly 16 card notes + 4 ending intro notes with zero pads");
  assert.ok(playedOpts.every(o => !o.accompaniment), "transition must not schedule pad/accompaniment voices");
  assert.deepEqual(
    playedOpts.slice(16).map(o => o.midi),
    [...MOOD_MUSIC_PROFILE.starry.introMotif],
    "ending must play the LAST card mood's 4-note intro motif",
  );

  // 4. Zero cards collected -> falls back to last 16 recorded notes at active mood tempo
  player.playNote = origPlayNote;
  const wFb = createWorld(level401.rows);
  const modFb = createMusicBoxPlayMod(wFb, level401, player, () => false, false, fake.host, { moodId: "rainy" });
  wFb.sideMod = modFb;
  for (let i = 0; i < 24; i++) {
    fake.setTime(20 + i * 0.35);
    modFb.onLand!(wFb, wFb.objects[choiceRows[i % 20]]);
  }
  assert.equal(modFb.phraseCards.length, 0);
  assert.equal(modFb.recordedNotes.length, 24);
  const expectedLast16 = modFb.recordedNotes.slice(-SUMMIT_FALLBACK_MAX_NOTES).map(n => n.midi);

  const fbPlayed: number[] = [];
  player.playNote = (opts) => {
    fbPlayed.push(opts.midi);
    return origPlayNote(opts);
  };
  wFb.player.y = meta401.goalY! - 10;
  wFb.player.py = meta401.goalY! + 2;
  wFb.player.state = "rise";
  wFb.player.vy = -5;
  stepWorld(wFb, NO_INPUT);

  const fbSnap = modFb.getTransitionSnapshot();
  assert.equal(fbSnap.usedFallback, true);
  assert.equal(fbSnap.nodeCount, SUMMIT_FALLBACK_MAX_NOTES);
  for (let ms = 0; ms < 12000 && wFb.result === "finishing"; ms += 50) {
    modFb.stepTransition!(wFb, 50);
  }
  player.playNote = origPlayNote;
  assert.equal(wFb.result, "clear");
  assert.deepEqual(fbPlayed.slice(0, 16), expectedLast16);
  assert.deepEqual(fbPlayed.slice(16), [...MOOD_MUSIC_PROFILE.rainy.introMotif]);

  // 5. Skip immediately stops all active audio voices and enters clear
  const wStop = createWorld(level401.rows);
  const modStop = createMusicBoxPlayMod(wStop, level401, player, () => false, false, fake.host, { moodId: "morning" });
  wStop.sideMod = modStop;
  for (let i = 0; i < 6; i++) {
    fake.setTime(40 + i * 0.35);
    modStop.onLand!(wStop, wStop.objects[choiceRows[i]]);
  }
  modStop.onLand!(wStop, wStop.objects[pRows[0]]);
  modStop.touchPlay!(MOOD_PICKER_UI.backBtn.x + 20, MOOD_PICKER_UI.backBtn.y + 20); // tap "保持" to unfreeze
  fake.voices.length = 0;
  wStop.player.y = meta401.goalY! - 10;
  wStop.player.py = meta401.goalY! + 2;
  wStop.player.state = "rise";
  wStop.player.vy = -5;
  stepWorld(wStop, NO_INPUT);
  modStop.stepTransition!(wStop, 900);
  assert.ok(fake.voices.some(v => v.stopTime === null), "voices must be playing before skip");
  modStop.skipTransition!(wStop);
  assert.equal(wStop.result, "clear");
  assert.ok(fake.voices.every(v => v.stopTime !== null), "skip must immediately stop every active transition voice");

  player.dispose();
});
