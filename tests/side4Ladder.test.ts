import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { isPlatform } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_ARP_DB, ACCOMP_ROOT_DB, ACCENT_DB, BEAT_SEC, BeatGridClock, chordTonesInRange,
  CloudMusicPlayer, colorForLadderNote, colorForSongNote, dbToGain, drawReplayOverlay,
  highestChordRootInRange, OCTAVE_DOUBLE_DB, ON_BEAT_TOLERANCE_SEC, REPLAY_UI, replayActionAt,
  replayButtonRect, resolveChordVoicing, resolveGoalSlotNote, resolveSlotNote, SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI, SLOT_CRESCENDO_ARP_DB, SLOT_CRESCENDO_ROOT_DB, SLOT_CYCLE_LENGTH,
  SLOT_PROGRESSION, SLOT_SEQUENCE, slotAccompanimentLevels,
} from "../minigame/src/music/index.ts";
import type {
  MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { CLOUD_BREATH_AMPLITUDE, CLOUD_FLASH_SEC, cloudBreathScale } from "../minigame/src/side4/beatVisuals.ts";
import { createLadderPlayMod } from "../minigame/src/side4/ladderPlay.ts";
import type { LadderLevelMeta } from "../minigame/src/side4/ladderPlay.ts";
import { SPRING_FLYOVER_STAGGER_SEC } from "../minigame/src/side4/songPlay.ts";
import * as side4 from "../minigame/src/side4/index.ts";
import { assignCloudLayers } from "../tools/levels/design_side4.ts";
import { canvasMock } from "./helpers/canvas.ts";

const mainline24 = JSON.parse(readFileSync(new URL("../data/levels24.json", import.meta.url), "utf8")) as {
  levels: { id: number; rows: number[][] }[];
};
const mainline1_1 = mainline24.levels.find(entry => entry.id === 1)!;
const side4Levels = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};
const level401 = side4Levels.levels.find(entry => entry.id === 401)!;
const meta401 = level401.side4 as LadderLevelMeta;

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

test("401 preserves mainline 1-1 geometry verbatim, lists [401, 402, 403], and retains 52 layers + layerColors in levels.json", () => {
  assert.deepEqual(side4Levels.levels.map(l => l.id), [401, 402, 403], "levels.json must contain 401, 402, and 403");
  assert.equal(level401.id, 401);
  assert.equal(level401.stage, 1);
  assert.equal(level401.kind, "climb");
  assert.deepEqual(level401.rows, mainline1_1.rows, "401 must copy mainline 1-1 verbatim (clouds, enemies, stars)");

  assert.equal(meta401.mode, "ladder");
  assert.equal(meta401.layerCount, 52);
  assert.equal(meta401.layerYs?.length, 52);
  assert.equal(meta401.layerColors?.length, 52);

  const recomputed = assignCloudLayers(level401.rows);
  assert.deepEqual(recomputed.layerYs, meta401.layerYs);
  const landableRows = level401.rows.map((r, i) => ({ r, i })).filter(({ r }) => isPlatform(r[2]));
  assert.equal(meta401.clouds?.length, landableRows.length);

  const ys = meta401.layerYs!;
  for (let i = 1; i < ys.length; i++) {
    assert.ok(ys[i - 1] - ys[i] > 12, `layers ${i - 1} and ${i} should differ by > 12`);
  }
});

test("M3.4e Chunk 23: 16-slot sequence picks chord tones in C4-C6 for C/Am/F/G, clamps r > count to top tone, adds round 2+ high-octave doubling (<= C6), and crescendos per 16-slot round", () => {
  assert.deepEqual([...SLOT_SEQUENCE], [0, 1, 2, 3, 2, 3, 4, 5, 4, 5, 6, 5, 4, 3, 2, 1]);
  assert.equal(SLOT_CYCLE_LENGTH, 16);
  assert.deepEqual(SLOT_PROGRESSION.map(b => b[0]), ["C", "Am", "F", "G"]);

  // Exact sorted chord tones in [C4=60, C6=84]
  assert.deepEqual(chordTonesInRange("C"), [60, 64, 67, 72, 76, 79, 84]);
  assert.deepEqual(chordTonesInRange("Am"), [60, 64, 69, 72, 76, 81, 84]);
  assert.deepEqual(chordTonesInRange("F"), [60, 65, 69, 72, 77, 81, 84]);
  assert.deepEqual(chordTonesInRange("G"), [62, 67, 71, 74, 79, 83]);

  // Every chord & every slot 0..47 yields a valid chord tone in [C4, C6], with round 2+ (idx >= 16) octave double <= C6
  for (const chord of ["C", "Am", "F", "G"]) {
    const pcs = resolveChordVoicing(chord).pcs;
    const tones = chordTonesInRange(chord);
    for (let idx = 0; idx < 48; idx++) {
      const out = resolveSlotNote(idx, chord);
      assert.equal(out.slot, idx % 16);
      assert.equal(out.round, Math.floor(idx / 16));
      assert.ok(out.midi >= SAMPLE_MIN_MIDI && out.midi <= SAMPLE_MAX_MIDI);
      assert.ok(pcs.includes(out.midi % 12), `idx ${idx} midi ${out.midi} not in ${chord}`);
      assert.equal(out.midi, tones[Math.min(SLOT_SEQUENCE[idx % 16], tones.length - 1)]);

      // G has 6 tones (indices 0..5), so r=6 (slot 10) clamps to top tone B5 (83)
      if (chord === "G" && out.slot === 10) assert.equal(out.midi, 83);

      // Round 0 (slots 1..16): no octave double; Round 1+ (slot 17+, idx >= 16): octave double if midi + 12 <= 84
      if (idx < 16) {
        assert.equal(out.octaveDouble, null);
      } else if (out.midi + 12 <= SAMPLE_MAX_MIDI) {
        assert.deepEqual(out.octaveDouble, { midi: out.midi + 12, db: OCTAVE_DOUBLE_DB });
      } else {
        assert.equal(out.octaveDouble, null);
      }
    }
  }

  // Accompaniment crescendo per 16-slot round: rounds 0-1 (-9 / -12 dB), rounds 2+ & goal (-6 / -9 dB)
  assert.deepEqual(slotAccompanimentLevels(0, false), { rootDb: ACCOMP_ROOT_DB, arpDb: ACCOMP_ARP_DB });
  assert.deepEqual(slotAccompanimentLevels(1, false), { rootDb: ACCOMP_ROOT_DB, arpDb: ACCOMP_ARP_DB });
  assert.deepEqual(slotAccompanimentLevels(2, false), { rootDb: SLOT_CRESCENDO_ROOT_DB, arpDb: SLOT_CRESCENDO_ARP_DB });
  assert.deepEqual(slotAccompanimentLevels(0, true), { rootDb: SLOT_CRESCENDO_ROOT_DB, arpDb: SLOT_CRESCENDO_ARP_DB });

  // Goal highest root <= C6 for each chord in the progression
  assert.equal(highestChordRootInRange("C"), 84);
  assert.equal(highestChordRootInRange("Am"), 81);
  assert.equal(highestChordRootInRange("F"), 77);
  assert.equal(highestChordRootInRange("G"), 79);
  for (const chord of ["C", "Am", "F", "G"]) {
    const goal = resolveGoalSlotNote(chord);
    assert.equal(goal.melodyDb, ACCENT_DB);
    assert.ok(goal.octaveDouble.midi >= SAMPLE_MIN_MIDI && goal.octaveDouble.midi <= SAMPLE_MAX_MIDI);
    assert.equal(goal.octaveDouble.db, OCTAVE_DOUBLE_DB);
    assert.equal(goal.octaveDouble.midi % 12, goal.midi % 12);
  }
});

test("M3.4e Chunk 23: 401 slot advances strictly by landing count regardless of layer (up/down/repeat) over steady C-Am-F-G accompaniment", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level401.rows);
  const mod = createLadderPlayMod(world, level401, player, () => true);
  world.sideMod = mod;

  // Pick 3 distinct layers to jump up, down, and repeat on the exact same cloud!
  const rowL0 = meta401.clouds!.find(c => c.layer === 0)!.row;
  const rowL5 = meta401.clouds!.find(c => c.layer === 5)!.row;
  const rowL2 = meta401.clouds!.find(c => c.layer === 2)!.row;

  // 20 landings covering > 1 full 16-slot cycle AND all 4 bars (C -> Am -> F -> G -> C)
  // Mix of upward jumps, downward falls, and same-layer repeats!
  const landingRows = [
    rowL0, rowL0, rowL0, rowL5, rowL2, rowL2, rowL5, rowL0,
    rowL2, rowL5, rowL2, rowL0, rowL0, rowL5, rowL2, rowL5,
    rowL0, rowL0, rowL2, rowL5, // indices 16..19 -> round 2 (high-octave doubling!)
  ];

  let now = 1.0;
  const advanceTo = (target: number) => {
    while (now + 0.06 < target) {
      now += 0.06;
      fake.setTime(now);
      mod.stepAfter?.(world);
    }
    now = target;
    fake.setTime(now);
  };

  for (let i = 0; i < landingRows.length; i++) {
    // Land at t = 1.0 (anchor), then on half-beats (1.3, 1.9, 2.5, ...) so round-1 vs round-2 doubling is isolated from Chunk 24 on-beat doubling
    const targetTime = i === 0 ? 1.0 : 1.0 + i * 0.6 - 0.3;
    advanceTo(targetTime);
    mod.onLand!(world, world.objects[landingRows[i]]);
    mod.stepAfter!(world);
    assert.equal(mod.getLandingCount(), i + 1, "each landing must advance slot by exactly 1 regardless of layer");
  }
  advanceTo(1.0 + 17 * 0.6); // pump through bar 4 (G) and bar 5 (C)

  // Verify accompaniment looped steadily C -> Am -> F -> G -> C without waiting for player
  const barChordsSeen = [0, 4, 8, 12, 16].map(b => mod.accompaniment.beatLog[b]?.chord);
  assert.deepEqual(barChordsSeen, ["C", "Am", "F", "G", "C"]);
  // Verify 4-beat pattern on bar 0 (C): root -9 dB, 3rd -12 dB, 5th -12 dB, 3rd -12 dB
  assert.deepEqual(mod.accompaniment.beatLog.slice(0, 4).map(b => b.role), ["root", "third", "fifth", "third"]);
  assert.deepEqual(
    mod.accompaniment.beatLog.slice(0, 4).map(b => b.db),
    [ACCOMP_ROOT_DB, ACCOMP_ARP_DB, ACCOMP_ARP_DB, ACCOMP_ARP_DB],
  );

  // Verify every recorded melody note (with label) is a chord tone of the active accompaniment chord at its exact sounding time
  const melodyPrimary = mod.recorded.filter(r => !r.accompaniment && r.label !== undefined);
  assert.equal(melodyPrimary.length, 20);
  for (let i = 0; i < melodyPrimary.length; i++) {
    const rec = melodyPrimary[i];
    const activeChord = mod.accompaniment.getChordAt(rec.timeSec);
    const expected = resolveSlotNote(i, activeChord);
    assert.equal(rec.midi, expected.midi, `landing ${i} at ${rec.timeSec}s (${activeChord}) pitch mismatch`);
    assert.ok(rec.midi >= SAMPLE_MIN_MIDI && rec.midi <= SAMPLE_MAX_MIDI);
    assert.ok(resolveChordVoicing(activeChord).pcs.includes(rec.midi % 12));

    // Check round 2 (idx 16..19): high-octave weak voice present at the same timestamp when midi + 12 <= 84
    const doublesAtTime = mod.recorded.filter(
      r => !r.accompaniment && r.label === undefined && Math.abs(r.timeSec - rec.timeSec) < 1e-6,
    );
    if (expected.octaveDouble) {
      assert.equal(doublesAtTime.length, 1, `round 2 landing ${i} must emit weak high-octave voice`);
      assert.equal(doublesAtTime[0].midi, expected.octaveDouble.midi);
      assert.equal(doublesAtTime[0].db, OCTAVE_DOUBLE_DB);
    } else {
      assert.equal(doublesAtTime.length, 0, `landing ${i} must not emit high-octave voice`);
    }
  }

  player.dispose();
});

test("M3.4e Chunk 23: 401 goal plays highest root <= C6 of active accompaniment chord (thickened) plus 1 closing bar", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level401.rows);
  const mod = createLadderPlayMod(world, level401, player, () => true);
  world.sideMod = mod;

  const rowL0 = meta401.clouds!.find(c => c.layer === 0)!.row;
  const goalRow = level401.rows.findIndex(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);

  // Anchor at t=1.0 (bar 0 = C), advance to t=4.0 (5 beats later -> bar 1 = Am!) and land on goal!
  fake.setTime(1.0);
  mod.onLand!(world, world.objects[rowL0]);
  for (let t = 1.06; t <= 4.0 + 1e-6; t += 0.06) {
    fake.setTime(t);
    mod.stepAfter!(world);
  }
  fake.setTime(4.0);
  assert.equal(mod.accompaniment.getChordAt(4.0), "Am");

  fake.voices.length = 0;
  mod.onLand!(world, world.objects[goalRow]);
  for (let t = 4.06; t <= 8.0; t += 0.06) {
    fake.setTime(t);
    mod.stepAfter!(world);
  }

  // Goal melody: highest root of Am <= C6 is A5 (81) at +3 dB + weak A4 (69) at -9 dB
  assert.ok(fake.voices.some(v => v.midi === 81 && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === 69 && Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-5));

  // Closing bar: exactly 4 beats on Am at crescendo levels (-6 dB root, -9 dB arpeggio), then stops
  const closingSwitch = mod.accompaniment.switchLog.at(-1)!;
  assert.equal(closingSwitch.closing, true);
  assert.deepEqual(closingSwitch.chords, ["Am"]);
  const closingBeats = mod.accompaniment.beatLog.filter(b => b.whenSec >= closingSwitch.atSec - 1e-6);
  assert.equal(closingBeats.length, 4);
  assert.deepEqual(closingBeats.map(b => b.role), ["root", "third", "fifth", "third"]);
  assert.deepEqual(
    closingBeats.map(b => b.db),
    [SLOT_CRESCENDO_ROOT_DB, SLOT_CRESCENDO_ARP_DB, SLOT_CRESCENDO_ARP_DB, SLOT_CRESCENDO_ARP_DB],
  );
  assert.ok(closingBeats.every(b => b.chord === "Am"));

  // Clear-screen verbatim replay & UI skip/restart buttons
  mod.onClear!(world);
  const replay = mod.getBuiltReplay()!;
  assert.ok(replay.notes.length >= 2);
  assert.ok((replay.bassEvents?.length ?? 0) >= 4);
  const texts: string[] = [];
  drawReplayOverlay(canvasMock({ fillText: t => texts.push(String(t)) }), mod.scheduler, replay, true);
  assert.ok(texts.includes("你的演奏") && texts.includes("重听") && texts.includes("跳过"));
  assert.equal(replayActionAt(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10, true), "skip");
  assert.equal(mod.touchClear?.(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10), true);
  assert.equal(mod.scheduler.playing, false);
  const centered = replayButtonRect(false);
  assert.equal(mod.touchClear?.(centered.x + 10, centered.y + 10), true);
  assert.equal(mod.scheduler.playing, true);

  player.dispose();
});

test("401 spring flyover advances 1 slot per crossed layer with 150 ms stagger and skips re-sounding on landing", async () => {
  assert.equal(SPRING_FLYOVER_STAGGER_SEC, 0.15);
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const rows: number[][] = [
    [52, 420, OBJECT.platform, MARKER.start], // layer 0
    [52, 390, OBJECT.spring, 0],              // layer 1 (spring)
    [52, 375, OBJECT.platform, 0],            // layer 2
    [52, 360, OBJECT.platform, 0],            // layer 3
    [52, 120, OBJECT.platform, MARKER.goal],  // layer 4 (goal)
  ];
  const synthLevel: SideLevel = {
    id: 401, stage: 1, kind: "climb", rows,
    side4: { mode: "ladder", ...assignCloudLayers(rows) },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;

  fake.setTime(2.0);
  mod.onLand!(world, world.objects[1]); // lands on spring -> slot 0, flyover active
  assert.equal(mod.isFlyoverActive(), true);
  assert.equal(mod.getLandingCount(), 1);

  // Cross layers 2 and 3 in the exact same tick -> slots 1 and 2 staggered by 150 ms!
  fake.voices.length = 0;
  fake.setTime(2.06);
  world.player.y = 350;
  world.player.vy = -12;
  mod.stepAfter!(world);
  assert.equal(mod.getLandingCount(), 3);
  const melodyTimes = fake.voices
    .filter(v => Math.abs(v.gain - dbToGain(0)) < 1e-4)
    .map(v => v.startTime);
  assert.equal(melodyTimes.length, 2);
  assert.ok(Math.abs((melodyTimes[1] - melodyTimes[0]) - 0.15) < 1e-9);

  // Landing on last flown layer (layer 3) must NOT re-sound or advance slot
  fake.voices.length = 0;
  fake.setTime(2.6);
  mod.onLand!(world, world.objects[3]);
  assert.equal(mod.getLandingCount(), 3);
  assert.equal(fake.voices.length, 0);

  player.dispose();
});

test("401 retains levels.json layerColors for visual tinting only, keeps functional clouds untinted, and attaches cleanly", () => {
  assert.deepEqual(colorForLadderNote(60).rgb, colorForSongNote("do", 60).rgb);
  assert.deepEqual(colorForLadderNote(62).rgb, colorForSongNote("re", 62).rgb);
  assert.deepEqual(colorForLadderNote(64).rgb, colorForSongNote("mi", 64).rgb);
  assert.deepEqual(colorForLadderNote(67).rgb, colorForSongNote("sol", 67).rgb);
  assert.deepEqual(colorForLadderNote(69).rgb, colorForSongNote("la", 69).rgb);

  const fa = colorForLadderNote(65);
  assert.ok(fa.rgb[1] > fa.rgb[0] && fa.rgb[1] > fa.rgb[2], "fa must be green");
  const si = colorForLadderNote(71);
  assert.ok(si.rgb[2] > si.rgb[1] && si.rgb[0] > si.rgb[1], "si must be purple");

  for (const base of [60, 62, 64, 65, 67, 69, 71]) {
    assert.ok(colorForLadderNote(base + 12).luminance > colorForLadderNote(base).luminance);
  }
  assert.ok(colorForLadderNote(84).luminance > colorForLadderNote(72).luminance);

  const rows: number[][] = [
    [52, 400, OBJECT.platform, MARKER.start], // layer 0 -> tinted
    [52, 360, OBJECT.spring, 0],              // untinted
    [52, 320, OBJECT.vanish, 0],              // untinted
    [52, 280, OBJECT.spike, 0],               // untinted
    [20, 240, OBJECT.platform, 90],           // moving -> untinted
    [52, 120, OBJECT.platform, MARKER.goal],  // goal -> untinted
  ];
  const synthLevel: SideLevel = {
    id: 401, stage: 1, kind: "climb", rows,
    side4: { mode: "ladder", ...assignCloudLayers(rows) },
  };
  const world = createWorld(rows);
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);

  const tints: (readonly [number, number, number] | undefined)[] = [];
  const art = {
    sprite(_ctx: unknown, _key: string, _x: number, _y: number, _w?: number, _h?: number, eff?: unknown) {
      tints.push(Array.isArray(eff) ? (eff as unknown as readonly [number, number, number]) : undefined);
    },
  };
  const ctx = canvasMock();
  assert.equal(mod.drawCloud!(ctx, art, world.objects[0], 0, 0), true);
  assert.deepEqual(tints[0], colorForLadderNote(60).rgb);
  for (const idx of [1, 2, 3, 4, 5]) {
    assert.equal(mod.drawCloud!(ctx, art, world.objects[idx], 0, 0), false, `functional row ${idx} must not be tinted`);
  }

  side4.dispose();
  const attachedWorld = createWorld(level401.rows);
  side4.attach(attachedWorld, level401, { isMusicEnabled: () => true, isSfxEnabled: () => true }, fake.host);
  assert.ok(attachedWorld.sideMod, "side4.attach must install sideMod for 401");
  assert.equal((attachedWorld.sideMod as { layerCount?: number }).layerCount, 52);
  side4.dispose();
  player.dispose();
});

test("M3.4e Chunk 24: cloud breathing (±3% per beat), on-beat <=150ms boundary, weak high-octave double (<=C6), 150ms white flash, and zero score/star changes (401)", async () => {
  assert.equal(ON_BEAT_TOLERANCE_SEC, 0.15);
  assert.equal(CLOUD_BREATH_AMPLITUDE, 0.03);
  assert.equal(CLOUD_FLASH_SEC, 0.15);

  // 1. Exact boundary checks for BeatGridClock.isOnBeat (origin = 1.0, beat 1 = 1.60)
  const clock = new BeatGridClock();
  assert.equal(clock.isOnBeat(1.0), false, "unanchored clock is never on-beat");
  assert.equal(cloudBreathScale(clock, 1.0), 1, "unanchored clouds do not breathe");
  clock.anchorAt(1.0);
  assert.equal(clock.isOnBeat(1.6), true, "0 ms from beat 1 -> on-beat");
  assert.equal(clock.isOnBeat(1.45), true, "-150 ms from beat 1 -> on-beat (boundary inclusive)");
  assert.equal(clock.isOnBeat(1.75), true, "+150 ms from beat 1 -> on-beat (boundary inclusive)");
  assert.equal(clock.isOnBeat(1.449), false, "-151 ms from beat 1 -> off-beat");
  assert.equal(clock.isOnBeat(1.751), false, "+151 ms from beat 1 -> off-beat");
  assert.equal(clock.isOnBeat(1.9), false, "half-beat (+300 ms) -> off-beat");

  // Breathing scale peaks at 1.03 on whole beat and dips to 0.97 on half-beat
  assert.ok(Math.abs(cloudBreathScale(clock, 1.6) - 1.03) < 1e-9);
  assert.ok(Math.abs(cloudBreathScale(clock, 1.9) - 0.97) < 1e-9);
  assert.ok(Math.abs(cloudBreathScale(clock, 1.75) - 1.0) < 1e-9);

  // 2. End-to-end 401 landing on-beat vs off-beat: extra high-octave voice, 150 ms white flash, breathing drawCloud, zero score/star/combo change
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const world = createWorld(level401.rows);
  const mod = createLadderPlayMod(world, level401, player, () => true);
  world.sideMod = mod;
  const row0 = meta401.clouds!.find(c => c.layer === 0)!.row;
  const row1 = meta401.clouds!.find(c => c.layer === 1)!.row;
  const obj0 = world.objects[row0];
  const obj1 = world.objects[row1];

  // Anchor at t=1.0
  fake.setTime(1.0);
  mod.onLand!(world, obj0);

  // Off-beat landing at t=1.30 (+300 ms from beat 0/1) -> NO extra high-octave double, NO white flash
  fake.voices.length = 0;
  fake.setTime(1.3);
  const scoreBeforeOff = world.score;
  const medalsBeforeOff = world.medals;
  mod.onLand!(world, obj1);
  assert.equal(mod.visuals.isFlashing(obj1, 1.3), false);
  const offOctaves = fake.voices.filter(v => Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-5 && v.midi >= 60);
  assert.equal(offOctaves.length, 0, "off-beat landing in round 0 must not emit high-octave doubling");
  assert.equal(world.score, scoreBeforeOff);
  assert.equal(world.medals, medalsBeforeOff);

  // On-beat landing at t=1.60 (0 ms from beat 1) -> emits extra high-octave double (<= C6) + 150 ms white flash, ZERO score/star/combo change
  fake.voices.length = 0;
  fake.setTime(1.6);
  const scoreBeforeOn = world.score;
  const medalsBeforeOn = world.medals;
  const comboBeforeOn = world.combo;
  mod.onLand!(world, obj1);
  assert.equal(mod.visuals.isFlashing(obj1, 1.6), true, "cloud must flash white on-beat");
  assert.equal(mod.visuals.isFlashing(obj1, 1.74), true, "flash still active within 150 ms");
  assert.equal(world.score, scoreBeforeOn, "on-beat must not alter score");
  assert.equal(world.medals, medalsBeforeOn, "on-beat must not award stars/medals");
  assert.equal(world.combo, comboBeforeOn, "on-beat must not alter combo");

  // Slot 2 on C chord = G4 (67) -> on-beat adds G5 (79) at OCTAVE_DOUBLE_DB (-9 dB)
  assert.ok(fake.voices.some(v => v.midi === 67 && Math.abs(v.gain - 1) < 1e-5));
  assert.ok(fake.voices.some(v => v.midi === 79 && Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-5));

  // Verify drawCloud applies breathing scale and white highlight pass while flashing
  const scales: [number, number][] = [];
  const effects: unknown[] = [];
  const ctx = canvasMock({ scale(sx, sy) { scales.push([sx, sy]); } });
  const art = {
    sprite(_c: unknown, _k: string, _x: number, _y: number, _w?: number, _h?: number, eff?: unknown) {
      effects.push(eff);
    },
  };
  fake.setTime(1.6); // whole beat -> scale 1.03, flash active!
  mod.drawCloud!(ctx, art, obj1, 100, 200);
  assert.equal(scales.length, 1);
  assert.ok(Math.abs(scales[0][0] - 1.03) < 1e-6);
  assert.ok(effects.includes(true), "white highlight pass must draw while cloud flash is active");
  assert.equal(mod.visuals.isFlashing(obj1, 1.76), false, "flash expires after 150 ms");

  player.dispose();
});
