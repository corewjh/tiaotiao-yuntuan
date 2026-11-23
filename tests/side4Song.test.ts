import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, BEAT_SEC, buildSongReplay,
  CloudMusicPlayer, colorForSongNote, dbToGain, drawReplayOverlay, GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC, pickAvoidanceChordTone, ReplayScheduler, SKIPPED_NOTE_STROKE, SONG_CHORDS,
} from "../minigame/src/music/index.ts";
import type {
  MusicHost, SongScoreData, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createSongPlayMod, SPRING_FLYOVER_STAGGER_SEC } from "../minigame/src/side4/songPlay.ts";
import type { SongLevelMeta } from "../minigame/src/side4/songPlay.ts";
import * as side4 from "../minigame/src/side4/index.ts";
import {
  buildSongLevel, loadSongSource, parseAndValidateSong, verifyNoDoubleJumpRoute,
} from "../tools/levels/design_side4.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";
import { canvasMock } from "./helpers/canvas.ts";

const songMoli = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/song_moli.json", import.meta.url), "utf8")) as SongScoreData;
const side4Levels = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};
const level402 = side4Levels.levels.find(entry => entry.id === 402)!;
const meta402 = level402.side4 as SongLevelMeta;

interface RecordedVoice {
  midi: number;
  gain: number;
  startTime: number;
}

function createFakeHost() {
  const voices: RecordedVoice[] = [];
  let now = 0;
  const ctx: WebAudioContextLike = {
    get currentTime() { return now; },
    state: "running",
    destination: {},
    createGain(): WebAudioGainLike {
      let value = 1;
      return {
        gain: {
          get value() { return value; },
          set value(v: number) { value = v; },
          setValueAtTime(v: number) { value = v; },
        },
        connect() {},
        disconnect() {},
      };
    },
    createBufferSource(): WebAudioBufferSourceLike {
      let gain: WebAudioGainLike | null = null;
      let rate = 1;
      const src: WebAudioBufferSourceLike = {
        buffer: null,
        playbackRate: {
          get value() { return rate; },
          set value(v: number) { rate = v; },
          setValueAtTime(v: number) { rate = v; },
        },
        connect(dest) { gain = dest as WebAudioGainLike; },
        disconnect() {},
        start(when = 0) {
          const base = (src.buffer as { midi: number }).midi;
          const midi = Math.round(base + 12 * Math.log2(rate));
          voices.push({ midi, gain: gain?.gain.value ?? 1, startTime: when });
        },
        stop() {},
      };
      return src;
    },
    decodeAudioData(data: ArrayBuffer) {
      return Promise.resolve({ midi: new Uint8Array(data)[0] });
    },
  };
  const host: MusicHost = {
    createWebAudioContext: () => ctx,
    createInnerAudioContext() { throw new Error("unexpected fallback"); },
    readSampleBinary(path: string) {
      const m = /n(\d+)\.mp3$/.exec(path);
      return m ? new Uint8Array([Number(m[1])]).buffer : null;
    },
  };
  return { host, voices, setTime(t: number) { now = t; } };
}

test("song_moli.json matches DEV_SPEC M3.4 §3 verbatim: 69 notes, C4-F5, ends on C4, exact chord & thickening sequence", () => {
  assert.equal(songMoli.key, "F");
  assert.equal(songMoli.timeSignature, "4/4");
  assert.equal(songMoli.bpm, 100);
  assert.equal(songMoli.bars.length, 14);
  assert.equal(songMoli.notes.length, 69);

  const midis = songMoli.notes.map(n => n.midi);
  assert.equal(Math.min(...midis), 60, "lowest note must be C4 (60)");
  assert.equal(Math.max(...midis), 77, "highest note must be F5 (77)");
  assert.equal(songMoli.notes[0].pitch, "A4"); // 3 in 1=F
  assert.equal(songMoli.notes[68].pitch, "C4"); // last note 5, = C4
  assert.equal(songMoli.notes[68].midi, 60);

  // Exact bar chord table from M3.4 §3
  const expectedBars: readonly [number, readonly string[], boolean][] = [
    [1,  ["F", "Dm"],         false],
    [2,  ["Bbadd9", "C"],     true],
    [3,  ["F", "Dm"],         false],
    [4,  ["Bbadd9", "F"],     false],
    [5,  ["Bbadd9", "F"],     false],
    [6,  ["Dm7", "C"],        false],
    [7,  ["Fadd9", "Am7"],    false],
    [8,  ["C7sus4", "F"],     false],
    [9,  ["Fadd9", "Gm7"],    false],
    [10, ["Dm7", "Bbadd9"],   true],
    [11, ["Gm7", "Dm7"],      false],
    [12, ["Bbadd9", "Dm7"],   false],
    [13, ["Gm7", "C7sus4"],   true],
    [14, ["F"],               true],
  ];
  assert.deepEqual(
    songMoli.bars.map(b => [b.bar, [...b.chords], b.thickened]),
    expectedBars,
  );

  // Total duration = 14 bars * 4 beats = 56 beats, and every note chord matches its bar half
  let beatSum = 0;
  for (let i = 0; i < songMoli.notes.length; i++) {
    const n = songMoli.notes[i];
    assert.equal(n.index, i);
    assert.ok(Math.abs(n.beatOffset - beatSum) < 1e-9);
    beatSum += n.beats;
    const bar = songMoli.bars[n.bar - 1];
    const expectedChord = bar.chords.length === 1 ? bar.chords[0] : (n.beatInBar < 2 ? bar.chords[0] : bar.chords[1]);
    assert.equal(n.chord, expectedChord, `note ${i} chord mismatch`);
    assert.equal(n.thickened, bar.thickened);
  }
  assert.equal(beatSum, 56);
});

test("402 level layout satisfies spacing 30-38, non-main ratio <= 20%, springs off main path, no-double-jump reachability, and >= 100 reachable stars", () => {
  assert.ok(level402);
  assert.equal(level402.stage, 2);
  assert.equal(level402.kind, "climb");
  const mainRows = meta402.mainPathRows!;
  const nonMainRows = meta402.nonMainRows!;
  assert.equal(mainRows.length, 69);

  // Adjacent vertical gaps in [30, 38], mean around 34, total height around 2350
  const gaps: number[] = [];
  for (let i = 0; i < mainRows.length - 1; i++) {
    const y0 = level402.rows[mainRows[i]][1];
    const y1 = level402.rows[mainRows[i + 1]][1];
    const dy = y0 - y1;
    assert.ok(dy >= 30 && dy <= 38, `gap ${i} -> ${i + 1} is ${dy}, expected 30-38`);
    gaps.push(dy);
  }
  const meanGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
  assert.ok(meanGap >= 32 && meanGap <= 36, `mean gap ${meanGap} not near 34`);

  const startY = level402.rows[mainRows[0]][1];
  const goalRows = level402.rows.filter(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);
  assert.equal(goalRows.length, 5);
  assert.deepEqual(goalRows.map(r => r[0]).sort((a, b) => a - b), [4, 28, 52, 76, 100]);
  const goalY = goalRows[0][1];
  assert.ok(level402.rows.some(r => r[2] === OBJECT.finishFlag && r[0] === 52 && r[1] === goalY));
  assert.ok(startY - goalY >= 2200 && startY - goalY <= 2500, `height ${startY - goalY} not near 2350`);

  // Non-main-path clouds <= 20% of main path, all springs exclusively on non-main path
  assert.ok(nonMainRows.length / mainRows.length <= 0.20, `non-main ratio ${nonMainRows.length}/${mainRows.length} > 20%`);
  const mainSet = new Set(mainRows);
  const nonMainSet = new Set(nonMainRows);
  const springs = level402.rows.map((r, i) => ({ r, i })).filter(({ r }) => r[2] === OBJECT.spring);
  assert.ok(springs.length >= 6 && springs.length <= 9, `expected ~7-8 springs (every 8-10 main clouds), got ${springs.length}`);
  for (const { i } of springs) {
    assert.ok(!mainSet.has(i) && nonMainSet.has(i), `spring row ${i} must be on non-main path only`);
  }

  // No enemies in starting screen, all enemies patrol (param > 0)
  const enemies = level402.rows.filter(r => isEnemy(r[2]));
  for (const e of enemies) {
    assert.ok(e[1] < startY - VIEW, `enemy at y=${e[1]} must not be in starting screen (startY=${startY})`);
    assert.ok(e[3] > 0, "enemies must have patrol target > 0");
  }

  // No-double-jump reachability without falling below camera bottom or taking damage (all 4 characters)
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const route = verifyNoDoubleJumpRoute(level402.rows, mainRows, ch);
    assert.equal(route.cleared, true, `char ${ch} failed to clear 402 without double jump (maxVisited=${route.maxVisited})`);
    assert.equal(route.damageTaken, false);
    assert.equal(route.fellOut, false);
  }

  // Star reachability >= 100 and 0 unreachable stars
  const report = auditLevel({ id: 402, rows: level402.rows });
  assert.equal(report.goalReachable, true);
  assert.ok(report.reachable >= 100, `402 reachable stars ${report.reachable} < 100`);
  assert.equal(report.unreachable.length, 0);
});

test("402 progression handles advance, skip, in-place/backtrack no-advance, non-main-path avoidance, checkpoint truncation, and pentatonic colors", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // Check pentatonic colors: distinct hues & brighter in high octave than low octave
  assert.ok(colorForSongNote("sol", 72).luminance > colorForSongNote("sol", 60).luminance);
  assert.ok(colorForSongNote("la", 74).luminance > colorForSongNote("la", 62).luminance);
  assert.ok(colorForSongNote("do", 77).luminance > colorForSongNote("do", 65).luminance);

  // Check avoidance rule across every chord & melody pitch in song_moli
  for (const note of songMoli.notes) {
    const avoid = pickAvoidanceChordTone(note.chord, note.midi, 0);
    assert.ok(avoid >= 60 && avoid <= 72, `avoidance tone ${avoid} outside C4-C5`);
    assert.ok(Math.abs(avoid - note.midi) > 2, `avoidance tone ${avoid} within 2 semitones of ${note.midi}`);
    assert.ok(SONG_CHORDS[note.chord].pcs.includes(avoid % 12), `avoidance tone ${avoid} not in chord ${note.chord}`);
  }

  const world = createWorld(level402.rows);
  const mod = createSongPlayMod(world, level402, player, () => true, songMoli);
  world.sideMod = mod;

  const mainRows = meta402.mainPathRows!;
  const nonMainRows = meta402.nonMainRows!;
  const landRow = (rowIdx: number) => {
    const obj = world.objects[rowIdx];
    world.player.x = obj.x + 8;
    world.player.y = obj.y + 1;
    world.player.py = obj.y - 5;
    world.player.vy = 4;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  };

  // Clouds draw colored sprite with NO text at rest; landing spawns solfege popup
  const restTexts: string[] = [];
  const restCtx = canvasMock({ fillText: t => restTexts.push(t) });
  const tints: unknown[] = [];
  mod.drawCloud?.(restCtx, { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => tints.push(eff) },
    world.objects[mainRows[0]], 100, 100);
  assert.equal(restTexts.length, 0, "clouds must not display solfege text at rest");
  assert.equal(tints.length, 1);

  // 1. Land on note 0 -> advances progress to 0, plays note 0 + bar 1 accompaniment beat 0, pops solfege
  fake.voices.length = 0;
  fake.setTime(1.0);
  landRow(mainRows[0]);
  assert.equal(mod.getProgress(), 0);
  assert.ok(mod.getHitIndices().has(0));
  assert.equal(mod.getSkippedIndices().size, 0);
  assert.ok(mod.popups.some(p => p.text === songMoli.notes[0].solfege));
  assert.ok(fake.voices.some(v => v.midi === songMoli.notes[0].midi && Math.abs(v.gain - 1) < 1e-6));
  assert.ok(fake.voices.some(v => Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6));

  // 2. Skip note 1 and land directly on note 2 -> progress = 2, note 1 marked skipped
  fake.voices.length = 0;
  fake.setTime(1.6);
  landRow(mainRows[2]);
  assert.equal(mod.getProgress(), 2);
  assert.ok(mod.getHitIndices().has(2));
  assert.ok(mod.getSkippedIndices().has(1));

  // 3. Re-land in place on note 2 -> progress stays 2, plays 1 chord tone melody without switching bar
  fake.voices.length = 0;
  fake.setTime(1.9);
  landRow(mainRows[2]);
  assert.equal(mod.getProgress(), 2);
  const repeatVoices = fake.voices.filter(v => Math.abs(v.gain - 1) < 1e-6);
  assert.equal(repeatVoices.length, 1);
  assert.ok(SONG_CHORDS[songMoli.notes[2].chord].pcs.includes(repeatVoices[0].midi % 12));
  assert.equal(mod.accompaniment.switchLog.length, 1);

  // 4. Step backward to note 0 -> progress stays 2, plays 1 chord tone melody without switching bar
  fake.voices.length = 0;
  fake.setTime(2.5);
  landRow(mainRows[0]);
  assert.equal(mod.getProgress(), 2);
  const backVoices = fake.voices.filter(v => Math.abs(v.gain - 1) < 1e-6);
  assert.equal(backVoices.length, 1);
  assert.equal(mod.accompaniment.switchLog.length, 1);

  // 5. Advance to bar 2* (note 7, thickened!) -> plays +3 dB + weak high octave and switches accompaniment to bar 2
  fake.voices.length = 0;
  fake.setTime(3.1);
  landRow(mainRows[7]);
  assert.equal(mod.getProgress(), 7);
  assert.equal(songMoli.notes[7].thickened, true);
  assert.ok(fake.voices.some(v => v.midi === songMoli.notes[7].midi && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-6));
  assert.ok(fake.voices.some(v => v.midi === songMoli.notes[7].midi + 12));
  assert.equal(mod.accompaniment.switchLog.at(-1)?.barNumber, 2);

  // 6. Land on neutral non-main-path cloud (off-beat at t=3.7) -> progress stays 7, plays avoidance tone in C4-C5 at -9 dB
  const neutralNonMainRow = nonMainRows.find(idx => level402.rows[idx][2] === OBJECT.platform)!;
  fake.voices.length = 0;
  fake.setTime(3.7);
  landRow(neutralNonMainRow);
  assert.equal(mod.getProgress(), 7);
  const nonMainC4C5 = fake.voices.filter(v => v.midi >= 60 && v.midi <= 72 && Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-6);
  assert.equal(nonMainC4C5.length, 1);
  assert.ok(Math.abs(nonMainC4C5[0].midi - songMoli.notes[7].midi) > 2);

  // 7. Land on checkpoint cloud (note 22, MARKER.checkpoint = -2), then advance to note 25, then trigger reset
  fake.setTime(4.0);
  landRow(mainRows[22]);
  assert.equal(world.checkpoint, MARKER.checkpoint);
  assert.equal(mod.getProgress(), 22);
  fake.setTime(4.6);
  landRow(mainRows[25]);
  assert.equal(mod.getProgress(), 25);
  assert.ok(mod.getHitIndices().has(25));

  // Simulate losing a life -> onReset truncates progress and hits back to checkpoint (22)
  mod.onReset?.(world);
  assert.equal(mod.getProgress(), 22);
  assert.ok(mod.getHitIndices().has(22));
  assert.ok(!mod.getHitIndices().has(25));
  assert.ok(!mod.getSkippedIndices().has(24));

  player.dispose();
});

test("402 replay uses exact 69-note score timings at BPM 100, silent rests for skipped notes, and 40% skip-rate title threshold", () => {
  // 42/69 hit -> skip rate = 27/69 = 39.13% <= 40% -> "你的演奏"
  const goodHits = new Set(Array.from({ length: 42 }, (_, i) => i));
  const goodReplay = buildSongReplay(songMoli, goodHits);
  assert.equal(goodReplay.notes.length, 69);
  assert.equal(goodReplay.title, "你的演奏");
  assert.equal(goodReplay.subtitle, undefined);
  assert.equal(goodReplay.notes[0].db, 0);
  assert.equal(goodReplay.notes[0].reverb, true);
  assert.equal(goodReplay.notes[0].rest, false);
  assert.equal(goodReplay.notes[42].hit, false);
  assert.equal(goodReplay.notes[42].rest, true);
  assert.equal(goodReplay.notes[42].reverb, false);
  // BPM 100: 56 beats * 0.6s = 33.6s
  assert.ok(Math.abs(goodReplay.totalSec - 56 * 0.6) < 1e-9);

  // 41/69 played -> skip rate = 28/69 = 40.58% > 40% -> "原曲回放" + "你奏出了 41/69 个音"
  const lowHits = new Set(Array.from({ length: 41 }, (_, i) => i));
  const lowReplay = buildSongReplay(songMoli, lowHits);
  assert.equal(lowReplay.title, "原曲回放");
  assert.equal(lowReplay.subtitle, "你奏出了 41/69 个音");
});

test("M3.4c-12: 402 skipped notes (5, 6, 20) emit no melody voices, keep accompaniment & totalSec, and draw hollow gray circles", async () => {
  const skippedIndices = new Set([4, 5, 19]); // 5th, 6th, 20th notes (1-based)
  const fullHits = new Set(Array.from({ length: 69 }, (_, i) => i));
  const partialHits = new Set(Array.from({ length: 69 }, (_, i) => i).filter(i => !skippedIndices.has(i)));

  const fullReplay = buildSongReplay(songMoli, fullHits);
  const partialReplay = buildSongReplay(songMoli, partialHits);
  assert.equal(partialReplay.totalSec, fullReplay.totalSec, "total timeline duration must stay identical");

  // Play full replay via ReplayScheduler and verify the 3 skipped note timestamps emit zero melody voices
  // while any chord accompaniment at a skipped note still plays!
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const scheduler = new ReplayScheduler(player);
  const melodyGain = dbToGain(0);
  const accompGain = dbToGain(ACCOMP_DB);

  fake.setTime(0);
  scheduler.start(partialReplay.notes, partialReplay.totalSec);
  for (let ms = 60; ms <= Math.ceil(partialReplay.totalSec * 1000) + 200; ms += 60) {
    fake.setTime(ms / 1000);
    scheduler.step(60);
  }

  // Verify all 3 skipped notes (5th, 6th, 20th) emit zero melody voices
  for (const idx of skippedIndices) {
    const spec = partialReplay.notes[idx];
    assert.equal(spec.rest, true);
    assert.equal(spec.hit, false);
    const melodyAtTime = fake.voices.filter(
      v => Math.abs(v.startTime - spec.timeSec) < 1e-3 && Math.abs(v.gain - melodyGain) < 1e-3,
    );
    assert.equal(melodyAtTime.length, 0, `skipped note index ${idx} at ${spec.timeSec}s must emit zero melody voices`);
  }

  // Also verify a skipped note on a chord boundary (index 7 = bar 2 beat 0, Bbadd9) still plays chord accompaniment!
  const chordBoundaryHits = new Set(Array.from({ length: 69 }, (_, i) => i).filter(i => i !== 7));
  const boundaryReplay = buildSongReplay(songMoli, chordBoundaryHits);
  assert.ok(boundaryReplay.notes[7].chord && boundaryReplay.notes[7].chord.length > 0);
  fake.voices.length = 0;
  fake.setTime(0);
  scheduler.start(boundaryReplay.notes, boundaryReplay.totalSec);
  for (let ms = 60; ms <= Math.ceil(boundaryReplay.notes[7].timeSec * 1000) + 300; ms += 60) {
    fake.setTime(ms / 1000);
    scheduler.step(60);
  }
  const t7 = boundaryReplay.notes[7].timeSec;
  assert.equal(
    fake.voices.filter(v => Math.abs(v.startTime - t7) < 1e-3 && Math.abs(v.gain - melodyGain) < 1e-3).length,
    0,
    "skipped note on chord boundary must emit zero melody voices",
  );
  assert.ok(
    fake.voices.filter(v => Math.abs(v.startTime - t7) < 1e-3 && Math.abs(v.gain - accompGain) < 1e-3).length
      >= boundaryReplay.notes[7].chord!.length,
    "skipped note on chord boundary must still play its chord accompaniment",
  );

  // Verify ribbon rendering draws skipped notes as hollow gray circles (#9AA3B5, 2 px stroke, no fill)
  // and played notes as filled circles.
  const drawOps: { kind: "fill" | "stroke"; strokeStyle: string; lineWidth: number; fillStyle: string; lastArcR: number }[] = [];
  let lastArcR = 0;
  const ctx = canvasMock({
    arc(_x, _y, r) { lastArcR = r; },
    fill() {
      drawOps.push({
        kind: "fill",
        strokeStyle: String(this.strokeStyle),
        lineWidth: this.lineWidth ?? 0,
        fillStyle: String(this.fillStyle),
        lastArcR,
      });
    },
    stroke() {
      drawOps.push({
        kind: "stroke",
        strokeStyle: String(this.strokeStyle),
        lineWidth: this.lineWidth ?? 0,
        fillStyle: String(this.fillStyle),
        lastArcR,
      });
    },
  });
  // Position scheduler right over notes 4 & 5 so both skipped and played notes are visible inside the ribbon
  scheduler.start(partialReplay.notes, partialReplay.totalSec);
  scheduler.elapsedSec = partialReplay.notes[4].timeSec;
  drawReplayOverlay(ctx, scheduler, partialReplay, true);

  const grayHollowStrokes = drawOps.filter(
    op => op.kind === "stroke" && op.strokeStyle.toUpperCase() === SKIPPED_NOTE_STROKE && op.lineWidth === 2 && op.lastArcR === 7,
  );
  assert.ok(grayHollowStrokes.length >= 2, "visible skipped notes #5 and #6 must render as #9AA3B5 2px hollow circles");
  assert.ok(
    drawOps.some(op => op.kind === "fill" && (op.lastArcR === 7 || op.lastArcR === 11)),
    "played notes must still render as filled colored circles",
  );
  player.dispose();
});

test("M3.4b-7 / M3.4d-19: 402 spring flyover plays crossed notes sequentially, staggers same-tick crossings by 150 ms, skips re-sounding on landing, and counts as played in replay", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level402.rows);
  const mod = createSongPlayMod(world, level402, player, () => true, songMoli);
  world.sideMod = mod;
  const mainRows = meta402.mainPathRows!;

  const landRow = (rowIdx: number) => {
    const obj = world.objects[rowIdx];
    world.player.x = obj.x + 8;
    world.player.y = obj.y + 1;
    world.player.py = obj.y - 5;
    world.player.vy = 4;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  };

  // Land on main cloud 5, then jump onto spring #1 (anchored beside main cloud 6)
  landRow(mainRows[5]);
  assert.equal(mod.getProgress(), 5);
  const springRow = meta402.nonMainRows!.find(idx => level402.rows[idx][2] === OBJECT.spring)!;
  fake.voices.length = 0;
  fake.setTime(5.0);
  landRow(springRow);
  assert.equal(mod.isFlyoverActive(), true);

  // Step through entire spring ascent until vy >= 0
  const beforeApexVoices: RecordedVoice[] = [];
  for (let t = 0; t < 30; t++) {
    fake.setTime(5.0 + (t + 1) * 0.06);
    const prevLen = fake.voices.length;
    stepWorld(world, NO_INPUT);
    beforeApexVoices.push(...fake.voices.slice(prevLen));
    if (!mod.isFlyoverActive()) break;
  }
  assert.equal(mod.isFlyoverActive(), false);
  const flown = [...mod.getFlownIndices()].sort((a, b) => a - b);
  assert.ok(flown.length >= 2, `spring #1 should fly over >= 2 notes, got ${flown.length}`);
  assert.equal(flown[0], 6);
  for (let i = 1; i < flown.length; i++) {
    assert.equal(flown[i], flown[i - 1] + 1, "flown notes must advance sequentially");
  }
  assert.equal(mod.getProgress(), flown.at(-1)!);

  // Landing on the exact last flown cloud (j === progress) must NOT re-sound it
  fake.voices.length = 0;
  landRow(mainRows[mod.getProgress()]);
  assert.equal(fake.voices.length, 0, "landing on last flown cloud must not repeat its note");
  assert.ok(!world.sounds.includes("jump"));

  // Replay counts hit + flown as played (0 dB + reverb) and uses "你奏出了 X/69 个音"
  mod.onClear?.(world);
  const replay = mod.getBuiltReplay()!;
  assert.equal(replay.hitCount, 1 + flown.length);
  assert.equal(replay.subtitle, `你奏出了 ${1 + flown.length}/69 个音`);
  for (const idx of flown) {
    assert.equal(replay.notes[idx].db, 0);
    assert.equal(replay.notes[idx].reverb, true);
  }

  // Verify 150 ms (sixteenth-note) stagger when 2 main-path clouds are crossed within the same single tick
  assert.equal(SPRING_FLYOVER_STAGGER_SEC, 0.15);
  const closeRows = [
    [52, 240, OBJECT.platform, MARKER.start],
    [20, 236, OBJECT.spring, 0],
    [52, 230, OBJECT.platform, 0],
    [52, 224, OBJECT.platform, 0],
    [52, 128, OBJECT.platform, MARKER.goal],
  ];
  const closeLevel: SideLevel = {
    id: 402, stage: 2, kind: "climb", rows: closeRows,
    side4: { song: "song_moli", mainPathRows: [0, 2, 3], nonMainRows: [1] },
  };
  const w2 = createWorld(closeRows);
  const m2 = createSongPlayMod(w2, closeLevel, player, () => true, songMoli);
  w2.sideMod = m2;
  // Land on start (0), then land on spring (1), then jump y above both cloud 2 (230) and cloud 3 (224) in one tick
  w2.player.x = 60; w2.player.y = 241; w2.player.py = 235; w2.player.vy = 4; w2.player.state = "fall";
  stepWorld(w2, NO_INPUT);
  fake.voices.length = 0;
  fake.setTime(10.0);
  w2.player.x = 28; w2.player.y = 237; w2.player.py = 231; w2.player.vy = 4; w2.player.state = "fall";
  stepWorld(w2, NO_INPUT);
  // Spring tick: vy = -13, next step moves y from 241 to 228 -> crosses 230; force a large step crossing both 230 and 224:
  const w3 = createWorld(closeRows);
  const m3 = createSongPlayMod(w3, closeLevel, player, () => true, songMoli);
  w3.sideMod = m3;
  w3.player.x = 60; w3.player.y = 241; w3.player.py = 235; w3.player.vy = 4; w3.player.state = "fall";
  stepWorld(w3, NO_INPUT);
  w3.player.x = 28; w3.player.y = 237; w3.player.py = 231; w3.player.vy = 4; w3.player.state = "fall";
  stepWorld(w3, NO_INPUT);
  // Now flyoverActive = true and progress = 0; place feet at y=220 (above both 230 and 224) with vy < 0
  fake.voices.length = 0;
  fake.setTime(20.0);
  w3.player.y = 220;
  w3.player.vy = -10;
  m3.stepAfter?.(w3);
  assert.deepEqual([...m3.getFlownIndices()], [1, 2]);
  const melodyTimes = fake.voices
    .filter(v => Math.abs(v.gain - 1) < 1e-6)
    .map(v => v.startTime);
  assert.equal(melodyTimes.length, 2);
  assert.ok(Math.abs((melodyTimes[1] - melodyTimes[0]) - SPRING_FLYOVER_STAGGER_SEC) < 1e-9,
    `expected 150 ms stagger, got ${melodyTimes[1] - melodyTimes[0]} s`);

  // Verify all 7 springs in 402 fly over >= 2 notes each
  const springs402 = meta402.nonMainRows!.filter(idx => level402.rows[idx][2] === OBJECT.spring);
  assert.equal(springs402.length, 7);
  for (const sRow of springs402) {
    const sy = level402.rows[sRow][1];
    // Find the main-path cloud just below this spring (anchorIndex - 1)
    let belowIdx = 0;
    for (let i = 0; i < mainRows.length; i++) {
      if (level402.rows[mainRows[i]][1] > sy) belowIdx = i;
    }
    const sw = createWorld(level402.rows);
    const sm = createSongPlayMod(sw, level402, player, () => true, songMoli);
    sw.sideMod = sm;
    // Land on anchor-1 so progress = belowIdx, then bounce off spring
    const belowObj = sw.objects[mainRows[belowIdx]];
    sw.player.x = belowObj.x + 8; sw.player.y = belowObj.y + 1; sw.player.py = belowObj.y - 5; sw.player.vy = 4; sw.player.state = "fall";
    stepWorld(sw, NO_INPUT);
    const sObj = sw.objects[sRow];
    sw.player.x = sObj.x + 8; sw.player.y = sObj.y + 1; sw.player.py = sObj.y - 5; sw.player.vy = 4; sw.player.state = "fall";
    stepWorld(sw, NO_INPUT);
    for (let t = 0; t < 30 && sm.isFlyoverActive(); t++) stepWorld(sw, NO_INPUT);
    assert.ok(sm.getFlownIndices().size >= 2, `spring row ${sRow} flew over ${sm.getFlownIndices().size} notes`);
  }

  player.dispose();
});

test("M3.4b-6: regenerating moli.song.json matches song_moli.json and 402 level data byte-for-byte", () => {
  const source = loadSongSource("moli");
  const rebuiltSong = parseAndValidateSong(source);
  const actualSongText = readFileSync(new URL("../minigame/subpkg_side4/song_moli.json", import.meta.url), "utf8");
  assert.equal(`${JSON.stringify(rebuiltSong, null, 2)}\n`, actualSongText);

  const { level: rebuilt402 } = buildSongLevel(source, rebuiltSong);
  assert.equal(JSON.stringify(rebuilt402), JSON.stringify(level402));
});

test("M3.4b-6: song validator enforces beat count, C4-C6 range, chord parsing, minor-2nd clash with allowClash, and dynamic runtime loading", async () => {
  const validBase = {
    slug: "test_tune",
    title: "测试曲",
    levelId: 499,
    key: "C",
    tonicMidi: 60,
    bpm: 100,
    timeSignature: "4/4",
    melody: "1 3 5 1'",
    chords: [["C", "C"]],
    thickenedBars: [],
  };
  const ok = parseAndValidateSong(validBase);
  assert.equal(ok.notes.length, 4);

  // 1. Beat count mismatch
  assert.throws(() => parseAndValidateSong({ ...validBase, melody: "1 3 5" }), /beats, expected 4/);

  // 2. Out-of-range pitch (< C4 or > C6)
  assert.throws(() => parseAndValidateSong({ ...validBase, melody: "7, 1 3 5" }), /out of C4-C6/);
  assert.throws(() => parseAndValidateSong({ ...validBase, melody: "1 3 5 2''" }), /out of C4-C6/);

  // 3. Unparseable chord
  assert.throws(() => parseAndValidateSong({ ...validBase, chords: [["H#maj99", "C"]] }), /unparseable chord/);

  // 4. Minor-2nd clash on integer beat (F=5 vs E=4 in C major chord) fails unless whitelisted in allowClash
  assert.throws(() => parseAndValidateSong({ ...validBase, melody: "1 4 5 1'" }), /minor 2nd/);
  const allowed = parseAndValidateSong({ ...validBase, melody: "1 4 5 1'", allowClash: ["1:2"] });
  assert.equal(allowed.notes[1].pitch, "F4");

  // 5. Runtime loads any song by level.side4.song dynamically without hardcoding moli
  side4.dispose();
  const fake = createFakeHost();
  const dynamicHost = {
    ...fake.host,
    readTextFile(path: string) {
      if (path === "subpkg_side4/song_test_tune.json") return JSON.stringify(ok);
      return null;
    },
  };
  const rows = [
    [52, 240, OBJECT.platform, MARKER.start],
    [52, 206, OBJECT.platform, 0],
    [52, 128, OBJECT.platform, MARKER.goal],
  ];
  const world = createWorld(rows);
  side4.attach(world, {
    id: 499, stage: 99, kind: "climb", rows,
    side4: { song: "song_test_tune", mainPathRows: [0, 1], nonMainRows: [] },
  }, { isMusicEnabled: () => true, isSfxEnabled: () => true }, dynamicHost);
  await new Promise(resolve => setImmediate(resolve));
  world.player.x = 60;
  world.player.y = 241;
  world.player.py = 235;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(fake.voices.some(v => v.midi === 60), "dynamic song note 0 (C4=60) must play");
  side4.dispose();
});

test("M3.4e Chunk 22: 402 accompaniment waits for player across fast/slow/erratic tempos, aligns melodies to half-beat grid, skips without rests, and closes with 1 tonic bar", async () => {
  const mainRows = meta402.mainPathRows!;
  const isOnHalfBeatGrid = (origin: number, whenSec: number) => {
    const slot = Math.floor((whenSec - origin + 1e-9) / HALF_BEAT_SEC);
    const prevGrid = origin + slot * HALF_BEAT_SEC;
    const distPrev = Math.abs(whenSec - prevGrid);
    const distNext = Math.abs(whenSec - (prevGrid + HALF_BEAT_SEC));
    return distPrev <= GRID_SNAP_TOLERANCE_SEC + 1e-6 || distNext <= 1e-6;
  };

  // Helper to simulate a player landing on specified note indices at specified audio timestamps
  const simulatePlayer = async (schedule: readonly { noteIdx: number; timeSec: number }[], tailSec = 0) => {
    const fake = createFakeHost();
    const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
    await player.preload();
    const melodyEvents: { noteIdx: number; bar: number; whenSec: number; midi: number }[] = [];
    player.setRecorder(rec => {
      if (!rec.accompaniment && rec.label) {
        melodyEvents.push({
          noteIdx: mod.getProgress(),
          bar: songMoli.notes[mod.getProgress()].bar,
          whenSec: rec.timeSec,
          midi: rec.midi,
        });
      }
    });

    const world = createWorld(level402.rows);
    const mod = createSongPlayMod(world, level402, player, () => true, songMoli);
    world.sideMod = mod;

    let clockNow = 0;
    const advanceTo = (targetSec: number) => {
      while (clockNow + 0.06 < targetSec) {
        clockNow += 0.06;
        fake.setTime(clockNow);
        mod.stepAfter?.(world);
      }
      clockNow = targetSec;
      fake.setTime(clockNow);
    };

    for (const step of schedule) {
      advanceTo(step.timeSec);
      const obj = world.objects[mainRows[step.noteIdx]];
      world.player.x = obj.x + 8;
      world.player.y = obj.y + 1;
      world.player.py = obj.y - 5;
      world.player.vy = 4;
      world.player.state = "fall";
      stepWorld(world, NO_INPUT);
    }

    if (tailSec > 0) advanceTo(clockNow + tailSec);
    return { fake, player, world, mod, melodyEvents, advanceTo, getNow: () => clockNow };
  };

  // Three players crossing bars 1 -> 2 -> 3 -> 4 (notes 0..20):
  // Bar 1: notes 0..6, Bar 2: notes 7..11, Bar 3: notes 12..18, Bar 4: notes 19..22
  const noteIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
  const fastSchedule = noteIndices.map((noteIdx, i) => ({ noteIdx, timeSec: 1.0 + i * 0.37 }));
  const slowSchedule = noteIndices.map((noteIdx, i) => ({ noteIdx, timeSec: 1.0 + i * 1.13 }));
  const erraticGaps = [0, 0.32, 1.45, 0.41, 0.35, 1.80, 0.55, 0.33, 0.92, 0.48, 1.61, 0.38, 0.44, 1.27, 0.31, 0.89, 0.36, 1.52, 0.42, 0.77];
  let acc = 1.0;
  const erraticSchedule = noteIndices.map((noteIdx, i) => {
    acc += erraticGaps[i];
    return { noteIdx, timeSec: acc };
  });

  for (const [label, sched] of [["fast", fastSchedule], ["slow", slowSchedule], ["erratic", erraticSchedule]] as const) {
    const run = await simulatePlayer(sched, 0.6);
    const origin = run.mod.clock.originSec!;
    assert.ok(origin !== null);
    assert.ok(run.melodyEvents.length === noteIndices.length, `${label}: all notes must sound`);

    // Every melody note falls on the half-beat grid (exact or within 60 ms snap window)
    for (const ev of run.melodyEvents) {
      assert.ok(isOnHalfBeatGrid(origin, ev.whenSec), `${label}: note ${ev.noteIdx} at ${ev.whenSec} not on half-beat grid`);
    }

    // Every bar switch timestamp equals the exact sounding timestamp of that bar's first melody note
    const firstNoteByBar = new Map<number, number>();
    for (const ev of run.melodyEvents) {
      if (!firstNoteByBar.has(ev.bar)) firstNoteByBar.set(ev.bar, ev.whenSec);
    }
    assert.equal(run.mod.accompaniment.switchLog.length, 4, `${label}: must switch once per bar 1..4`);
    for (const sw of run.mod.accompaniment.switchLog) {
      assert.ok(sw.barNumber !== undefined);
      const expectedWhen = firstNoteByBar.get(sw.barNumber!)!;
      assert.ok(Math.abs(sw.atSec - expectedWhen) < 1e-6,
        `${label}: bar ${sw.barNumber} switch at ${sw.atSec} != first melody note at ${expectedWhen}`);
      // And beat 0 (bass root -9 dB) of the new bar fires at that exact timestamp
      const beat0 = run.mod.accompaniment.beatLog.find(
        b => Math.abs(b.whenSec - expectedWhen) < 1e-6 && b.beatInBar === 0 && b.role === "root",
      );
      assert.ok(beat0, `${label}: bar ${sw.barNumber} must restart pattern on beat 0 at ${expectedWhen}`);
      assert.equal(beat0.db, ACCOMP_ROOT_DB);
    }
    run.player.dispose();
  }

  // Slow player staying in bar 1 loops bar 1's chords ("F", "Dm") repeatedly without advancing to bar 2
  const slowBar1 = await simulatePlayer([{ noteIdx: 0, timeSec: 1.0 }], 5.0);
  const bar1Beats = slowBar1.mod.accompaniment.beatLog;
  assert.ok(bar1Beats.length >= 8, `expected >= 2 full 4-beat loops of bar 1, got ${bar1Beats.length}`);
  for (const b of bar1Beats) {
    assert.ok(b.chord === "F" || b.chord === "Dm", `slow player in bar 1 must loop F/Dm, got ${b.chord}`);
  }
  assert.equal(bar1Beats[0].beatInBar, 0);
  assert.equal(bar1Beats[4].beatInBar, 0);
  assert.ok(Math.abs(bar1Beats[4].whenSec - (bar1Beats[0].whenSec + 4 * BEAT_SEC)) < 1e-6);
  slowBar1.player.dispose();

  // Skipped notes (4, 5, 6 -> jump straight from note 3 in bar 1 to note 7 in bar 2): no rests, chord switches straight to bar 2
  const skippedRun = await simulatePlayer([
    { noteIdx: 0, timeSec: 1.0 },
    { noteIdx: 3, timeSec: 1.6 },
    { noteIdx: 7, timeSec: 2.2 }, // skipped notes 4, 5, 6 (all bar 1) -> enters bar 2 immediately with no rest
    { noteIdx: 12, timeSec: 2.8 }, // skipped notes 8..11 -> enters bar 3 immediately
  ], 0.3);
  assert.deepEqual(skippedRun.melodyEvents.map(e => e.noteIdx), [0, 3, 7, 12]);
  assert.deepEqual(skippedRun.mod.accompaniment.switchLog.map(s => s.barNumber), [1, 2, 3]);
  // No extra delay/rest between note 3 (1.6) and note 7 (2.2)
  assert.ok(Math.abs(skippedRun.melodyEvents[2].whenSec - 2.2) < 1e-6);
  skippedRun.player.dispose();

  // Goal landing plays 1 closing bar (exactly 4 beats on tonic F: root -9 dB, 3rd -12 dB, 5th -12 dB, 3rd -12 dB) then stops
  const goalRun = await simulatePlayer([{ noteIdx: 68, timeSec: 1.0 }], 0.2);
  const goalRow = level402.rows.findIndex(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);
  goalRun.advanceTo(2.2);
  const goalObj = goalRun.world.objects[goalRow];
  goalRun.mod.onLand?.(goalRun.world, goalObj);
  goalRun.advanceTo(6.0); // > 6 beats later — must stop after exactly 4 beats!
  const closingSwitch = goalRun.mod.accompaniment.switchLog.at(-1)!;
  assert.equal(closingSwitch.closing, true);
  assert.deepEqual(closingSwitch.chords, ["F"]);
  const closingBeats = goalRun.mod.accompaniment.beatLog.filter(b => b.whenSec >= closingSwitch.atSec - 1e-6);
  assert.equal(closingBeats.length, 4, "closing bar must play exactly 4 beats then stop");
  assert.deepEqual(closingBeats.map(b => b.role), ["root", "third", "fifth", "third"]);
  assert.deepEqual(closingBeats.map(b => b.db), [ACCOMP_ROOT_DB, ACCOMP_ARP_DB, ACCOMP_ARP_DB, ACCOMP_ARP_DB]);
  assert.ok(closingBeats.every(b => b.chord === "F"));
  goalRun.player.dispose();
});

test("M3.4e Chunk 24: 402 on-beat landing adds weak high-octave doubling (<= C6) + 150 ms white flash without changing score/stars", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level402.rows);
  const mod = createSongPlayMod(world, level402, player, () => true, songMoli);
  world.sideMod = mod;
  const mainRows = meta402.mainPathRows!;
  const obj0 = world.objects[mainRows[0]];
  const obj1 = world.objects[mainRows[1]]; // note 1: A4 (69), bar 1 (not thickened)
  const obj2 = world.objects[mainRows[2]]; // note 2: C5 (72), bar 1 (not thickened) -> +12 = 84 (C6 <= 84!)

  // Anchor at t=1.0
  fake.setTime(1.0);
  mod.onLand!(world, obj0);

  // Off-beat landing on note 1 at t=1.30 (+300 ms) -> NO high-octave double, NO flash
  fake.voices.length = 0;
  fake.setTime(1.3);
  mod.onLand!(world, obj1);
  assert.equal(mod.visuals.isFlashing(obj1, 1.3), false);
  assert.ok(!fake.voices.some(v => v.midi === songMoli.notes[1].midi + 12));

  // On-beat landing on note 2 (C5=72) at t=1.74 (+140 ms from beat 1 at 1.60 <= 150 ms) -> adds C6 (84) at -9 dB + white flash
  fake.voices.length = 0;
  fake.setTime(1.74);
  const scoreBefore = world.score;
  const medalsBefore = world.medals;
  const comboBefore = world.combo;
  mod.onLand!(world, obj2);
  assert.equal(mod.visuals.isFlashing(obj2, 1.74), true);
  assert.equal(mod.visuals.isFlashing(obj2, 1.90), false);
  assert.ok(fake.voices.some(v => v.midi === 72 && Math.abs(v.gain - 1) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === 84 && Math.abs(v.gain - dbToGain(-9)) < 1e-5));
  assert.equal(world.score, scoreBefore);
  assert.equal(world.medals, medalsBefore);
  assert.equal(world.combo, comboBefore);

  // On-beat landing on high note > C5 (e.g. note 3 = D5=74, 74+12=86 > C6) -> flash works, high-octave double omitted!
  const obj3 = world.objects[mainRows[3]];
  assert.equal(songMoli.notes[3].midi, 74);
  assert.equal(songMoli.notes[3].thickened, false);
  fake.voices.length = 0;
  fake.setTime(2.2); // exact beat 2
  mod.onLand!(world, obj3);
  assert.equal(mod.visuals.isFlashing(obj3, 2.2), true);
  assert.ok(!fake.voices.some(v => v.midi === 86), "on-beat doubling > C6 (84) must be omitted");

  player.dispose();
});
