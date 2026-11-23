import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { isPlatform } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, ACCENT_DB, buildLadderReplay, CloudMusicPlayer, colorForLadderNote, colorForSongNote,
  computePassingToneMidi, dbToGain, drawReplayOverlay, LADDER_BASS_FIFTH_DB, LADDER_CHORDS,
  LADDER_CRESCENDO_FIFTH_DB, LADDER_CRESCENDO_ROOT_DB, LADDER_CYCLE_LENGTH, LADDER_FALL_DECAY1_DB,
  LADDER_FALL_DECAY2_DB, LADDER_FINALE_NOTES, LADDER_GOAL_BEATS, LADDER_GOAL_MIDI,
  LADDER_PAIR_CHORDS, LADDER_PHRASES, LADDER_REPEAT_ORNAMENT_DB, LADDER_ROUND_BREATH_BEATS,
  LADDER_ROUND_ROTATION, ladderAccompanimentLevels, LadderMusicState, ladderNoteForLayer,
  ladderVariantForRound, MAX_RECORDED_NOTES, MAX_REPLAY_SEC, OCTAVE_DOUBLE_DB, PASSING_NOTE_BEATS,
  PASSING_NOTE_DB, PASSING_NOTE_MIN_SEMITONES, PASSING_NOTE_SEC, REPLAY_BEAT_SEC, REPLAY_UI,
  replayActionAt, replayButtonRect, ReplayScheduler, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
  TRUNCATED_FADE_IN_SEC,
} from "../minigame/src/music/index.ts";
import type {
  LadderRecordedEvent, MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createLadderPlayMod } from "../minigame/src/side4/ladderPlay.ts";
import type { LadderLevelMeta } from "../minigame/src/side4/ladderPlay.ts";
import { SPRING_FLYOVER_STAGGER_SEC } from "../minigame/src/side4/songPlay.ts";
import * as side4 from "../minigame/src/side4/index.ts";
import { assignCloudLayers, buildLevel401 } from "../tools/levels/design_side4.ts";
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

test("401 Scale Ladder copies mainline 1-1 verbatim, removes 403, and writes 52 layers + offline colors to levels.json", () => {
  assert.deepEqual(side4Levels.levels.map(l => l.id), [401, 402], "levels.json must contain only 401 and 402");
  assert.equal(level401.id, 401);
  assert.equal(level401.stage, 1);
  assert.equal(level401.kind, "climb");
  assert.deepEqual(level401.rows, mainline1_1.rows, "401 must copy mainline 1-1 verbatim (clouds, enemies, stars)");

  assert.equal(meta401.mode, "ladder");
  assert.equal(meta401.layerCount, 52);
  assert.equal(meta401.layerYs?.length, 52);
  assert.equal(meta401.layerColors?.length, 52);

  // Offline layering & colors are 100% deterministic and cover every landable cloud.
  const recomputed = assignCloudLayers(level401.rows);
  assert.deepEqual(recomputed.layerYs, meta401.layerYs);
  assert.deepEqual(recomputed.layerColors, meta401.layerColors);
  assert.deepEqual(recomputed.clouds, meta401.clouds);
  assert.equal(JSON.stringify(buildLevel401()), JSON.stringify(level401));

  const landableRows = level401.rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => isPlatform(r[2]));
  assert.equal(meta401.clouds?.length, landableRows.length);

  // Layer y values strictly descend from bottom (layer 0) to top (layer 51) with inter-layer gap > 12.
  const ys = meta401.layerYs!;
  for (let i = 1; i < ys.length; i++) {
    assert.ok(ys[i - 1] - ys[i] > 12, `layers ${i - 1} and ${i} should differ by > 12 (got ${ys[i - 1] - ys[i]})`);
  }

  // Every cloud in the same layer gets identical pitch, chord, and offline color.
  const world = createWorld(level401.rows);
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const mod = createLadderPlayMod(world, level401, player, () => true);
  const layerGroups = new Map<number, number[]>();
  for (const c of meta401.clouds!) {
    assert.equal(typeof c.color, "string");
    const arr = layerGroups.get(c.layer) ?? [];
    arr.push(c.row);
    layerGroups.set(c.layer, arr);
  }
  let multiCloudLayersChecked = 0;
  for (const [layer, rows] of layerGroups) {
    if (rows.length < 2) continue;
    multiCloudLayersChecked++;
    const expected = mod.music.noteForLayer(layer);
    for (const r of rows) {
      assert.equal(mod.getLayerForRow(r), layer);
      assert.equal(mod.music.noteForLayer(mod.getLayerForRow(r)!).midi, expected.midi);
    }
  }
  assert.ok(multiCloudLayersChecked > 10, "1-1 must have many multi-cloud layers verified");
  player.dispose();
});

test("M3.4d-17: A/B/C phrases all chord tones in C4-C6, A->C->B->C rotation, round seams, finale 1' 3' 5', and C6 goal", () => {
  const expectedA = [60, 64, 62, 65, 64, 67, 65, 69, 67, 71, 69, 72]; // 1 3 2 4 3 5 4 6 5 7 6 1'
  const expectedB = [60, 67, 64, 69, 65, 72, 67, 74, 69, 76, 77, 79]; // 1 5 3 6 4 1' 5 2' 6 3' 4' 5'
  const expectedC = [72, 69, 67, 64, 65, 62, 64, 60, 62, 71, 60, 64]; // 1' 6 5 3 4 2 3 1 2 7 1 3
  const expectedChordsA = ["C", "G7", "C", "F", "G", "Am"];
  const expectedChordsB = ["C", "Am", "F", "G", "Am", "G7"];
  const expectedChordsC = ["Am", "C", "G7", "C", "G", "C"];

  assert.deepEqual([...LADDER_PHRASES.A], expectedA);
  assert.deepEqual([...LADDER_PHRASES.B], expectedB);
  assert.deepEqual([...LADDER_PHRASES.C], expectedC);
  assert.deepEqual([...LADDER_PAIR_CHORDS.A], expectedChordsA);
  assert.deepEqual([...LADDER_PAIR_CHORDS.B], expectedChordsB);
  assert.deepEqual([...LADDER_PAIR_CHORDS.C], expectedChordsC);
  assert.deepEqual([...LADDER_ROUND_ROTATION], ["A", "C", "B", "C"]);

  // Verify every single slot in A, B, and C (36 slots) is inside [C4, C6] AND is a chord tone of its pair chord!
  for (const variant of ["A", "B", "C"] as const) {
    const notes = LADDER_PHRASES[variant];
    const chords = LADDER_PAIR_CHORDS[variant];
    assert.equal(notes.length, LADDER_CYCLE_LENGTH);
    assert.equal(chords.length, 6);
    for (let slot = 0; slot < LADDER_CYCLE_LENGTH; slot++) {
      const midi = notes[slot];
      assert.ok(midi >= SAMPLE_MIN_MIDI && midi <= SAMPLE_MAX_MIDI, `${variant}[${slot}] MIDI ${midi} out of C4-C6`);
      const chordName = chords[Math.floor(slot / 2)];
      const chord = LADDER_CHORDS[chordName];
      const pc = midi % 12;
      assert.ok(
        chord.chordPcs.includes(pc),
        `${variant}[${slot}] MIDI ${midi} (pc ${pc}) must be a chord tone of ${chordName}`,
      );
      assert.equal(chord.voicing[0] % 12, chord.rootPc, `${chordName} bass must be root`);
    }
  }

  // Rotation across 4 rounds (layers 0..47): 0->A, 1->C, 2->B, 3->C
  const climbLayers = meta401.layerCount! - 1; // 51
  assert.equal(climbLayers, 51);
  for (let round = 0; round < 4; round++) {
    const expectedVariant = ladderVariantForRound(round);
    const expectedNotes = LADDER_PHRASES[expectedVariant];
    const expectedChords = LADDER_PAIR_CHORDS[expectedVariant];
    for (let slot = 0; slot < LADDER_CYCLE_LENGTH; slot++) {
      const layer = round * LADDER_CYCLE_LENGTH + slot;
      const n = ladderNoteForLayer(layer, climbLayers);
      assert.equal(n.round, round);
      assert.equal(n.variant, expectedVariant);
      assert.equal(n.slot, slot);
      assert.equal(n.midi, expectedNotes[slot]);
      assert.equal(n.chord.name, expectedChords[Math.floor(slot / 2)]);
      assert.equal(n.isFinale, false);
    }
  }

  // Required round seams (DEV_SPEC M3.4d Chunk 17 #5):
  // A -> C: C5(72) -> C5(72); C -> B: E4(64) -> C4(60); B -> C: G5(79) -> C5(72); round 3 C -> finale: E4(64) -> C5(72)
  assert.deepEqual([ladderNoteForLayer(11, climbLayers).midi, ladderNoteForLayer(12, climbLayers).midi], [72, 72]);
  assert.deepEqual([ladderNoteForLayer(23, climbLayers).midi, ladderNoteForLayer(24, climbLayers).midi], [64, 60]);
  assert.deepEqual([ladderNoteForLayer(35, climbLayers).midi, ladderNoteForLayer(36, climbLayers).midi], [79, 72]);
  assert.deepEqual([ladderNoteForLayer(47, climbLayers).midi, ladderNoteForLayer(48, climbLayers).midi], [64, 72]);

  // Finale layers 48, 49, 50 = 1' 3' 5' (72, 76, 79) with chord C; Goal layer 51 = 1'' (C6 = 84) with chord C
  assert.deepEqual([...LADDER_FINALE_NOTES], [72, 76, 79]);
  for (const [idx, layer] of [48, 49, 50].entries()) {
    const fn = ladderNoteForLayer(layer, climbLayers);
    assert.equal(fn.isFinale, true);
    assert.equal(fn.midi, LADDER_FINALE_NOTES[idx]);
    assert.equal(fn.chord.name, "C");
  }
  const goalNote = ladderNoteForLayer(51, climbLayers);
  assert.equal(goalNote.isGoal, true);
  assert.equal(goalNote.midi, 84);
  assert.equal(goalNote.chord.name, "C");

  // Non-51 climb layer count (e.g., 20 climb layers + 1 goal) still assigns finale to last 3 climb layers (17, 18, 19)
  assert.equal(ladderNoteForLayer(17, 20).midi, 72);
  assert.equal(ladderNoteForLayer(18, 20).midi, 76);
  assert.equal(ladderNoteForLayer(19, 20).midi, 79);
  assert.equal(ladderNoteForLayer(20, 20).midi, 84);
});

test("M3.4d-17: cycle boundary uses variant first chord (C variant -> Am) and still thickens; goal plays C6 thickened", () => {
  const music = new LadderMusicState(meta401.layerCount!);

  // Skip up from layer 0 (C) directly to layer 2 (D4 -> G7), then jump down to layer 1 (E4 -> C)
  const l0 = music.landLayer(0, false);
  assert.equal(l0.midi, 60);
  assert.equal(l0.chord.name, "C");
  assert.equal(l0.chordChanged, true);

  const l2 = music.landLayer(2, false);
  assert.equal(l2.midi, 62);
  assert.equal(l2.chord.name, "G7");
  assert.equal(l2.chordChanged, true);

  // Layer 3 shares pair (2,3) -> same G7 chord, so chordChanged === false
  const l3 = music.landLayer(3, false);
  assert.equal(l3.midi, 65);
  assert.equal(l3.chord.name, "G7");
  assert.equal(l3.chordChanged, false);

  // Jump downward to layer 1 (pair 0 -> C) -> immediately switches to layer 1's note & chord
  const l1 = music.landLayer(1, false);
  assert.equal(l1.midi, 64);
  assert.equal(l1.chord.name, "C");
  assert.equal(l1.chordChanged, true);

  // Repeat layer 1 -> exact same note, no arpeggio, chord unchanged
  const l1Repeat = music.landLayer(1, false);
  assert.equal(l1Repeat.midi, 64);
  assert.equal(l1Repeat.chord.name, "C");
  assert.equal(l1Repeat.chordChanged, false);

  // Cycle boundary at layer 12 (round 1 = C variant, slot 0 = C5=72, variant first chord = Am!):
  // No longer forced to C; keeps Am, and still thickens (+3 dB + weak C6=84)!
  const l10 = music.landLayer(10, false);
  assert.equal(l10.chord.name, "Am");
  const l12 = music.landLayer(12, false);
  assert.equal(l12.midi, 72);
  assert.equal(l12.cycleBoundary, true);
  assert.equal(l12.thickened, true);
  assert.equal(l12.chord.name, "Am", "C variant cycle boundary must use its own first chord Am");
  assert.equal(l12.melodyDb, ACCENT_DB);
  assert.deepEqual(l12.octaveDouble, { midi: 84, db: OCTAVE_DOUBLE_DB });

  // Cycle boundary at layer 24 (round 2 = B variant, slot 0 = C4=60, variant first chord = C)
  const l23 = music.landLayer(23, false);
  assert.equal(l23.midi, 64);
  const l24 = music.landLayer(24, false);
  assert.equal(l24.midi, 60);
  assert.equal(l24.cycleBoundary, true);
  assert.equal(l24.thickened, true);
  assert.equal(l24.chord.name, "C");

  // Re-landing on layer 24 does NOT re-thicken
  const l24Repeat = music.landLayer(24, false);
  assert.equal(l24Repeat.cycleBoundary, false);
  assert.equal(l24Repeat.thickened, false);

  // Goal always plays 1'' (C6 = 84), chord C, thickened
  const goal = music.landGoal(false);
  assert.equal(goal.midi, LADDER_GOAL_MIDI);
  assert.equal(goal.midi, 84);
  assert.equal(goal.chord.name, "C");
  assert.equal(goal.thickened, true);
  assert.equal(goal.melodyDb, ACCENT_DB);
  assert.deepEqual(goal.octaveDouble, { midi: 72, db: OCTAVE_DOUBLE_DB });
});

test("M3.4c-14: double-jump passing tone only triggers at >= 5 semitones (perfect 4th+), combo eighth notes, and goal audio", async () => {
  // Pure passing-tone interval threshold checks (< 5 semitones -> null; >= 5 semitones -> scale neighbor!)
  assert.equal(PASSING_NOTE_MIN_SEMITONES, 5);
  assert.equal(computePassingToneMidi(60, 60), null, "unison (0 st) -> no passing tone");
  assert.equal(computePassingToneMidi(60, 62), null, "major 2nd (2 st) -> no passing tone");
  assert.equal(computePassingToneMidi(62, 65), null, "minor 3rd (3 st) -> no passing tone");
  assert.equal(computePassingToneMidi(60, 64), null, "major 3rd (4 st) -> no passing tone");
  assert.equal(computePassingToneMidi(60, 65), 64, "perfect 4th C4->F4 (5 st) -> E4 scale neighbor");
  assert.equal(computePassingToneMidi(60, 67), 65, "perfect 5th C4->G4 (7 st) -> F4 scale neighbor");
  assert.equal(computePassingToneMidi(64, 69), 67, "perfect 4th E4->A4 (5 st) -> G4 scale neighbor");
  assert.equal(computePassingToneMidi(67, 60), 62, "descending 5th G4->C4 (-7 st) -> D4 scale neighbor");

  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // Phrase A layers: 0=C4(60), 1=E4(64), 2=D4(62), 3=F4(65), 4=E4(64), 5=G4(67), 6=F4(65), 7=A4(69)
  const rows: number[][] = [
    [52, 900, OBJECT.platform, MARKER.start], // layer 0 -> C4 (60, C)
    [52, 880, OBJECT.platform, 0],            // layer 1 -> E4 (64, C)
    [52, 860, OBJECT.platform, 0],            // layer 2 -> D4 (62, G7)
    [52, 840, OBJECT.platform, 0],            // layer 3 -> F4 (65, G7)
    [52, 820, OBJECT.platform, 0],            // layer 4 -> E4 (64, C)
    [52, 800, OBJECT.platform, 0],            // layer 5 -> G4 (67, C)
    [52, 780, OBJECT.platform, 0],            // layer 6 -> F4 (65, F)
    [52, 0, OBJECT.platform, MARKER.goal],    // layer 7 (goal -> C5=72)
  ];
  const layered = assignCloudLayers(rows);
  const synthLevel: SideLevel = {
    id: 401, stage: 1, kind: "climb", rows,
    side4: { mode: "ladder", ...layered },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;

  // 1. Land on layer 0 (C4=60), double-jump to layer 1 (E4=64, 4 semitones < 5) -> NO passing tone!
  world.tick = 10;
  mod.onLand!(world, world.objects[0]);
  world.sounds.push("double_jump");
  mod.stepAfter!(world);
  fake.voices.length = 0;
  world.tick = 26;
  mod.onLand!(world, world.objects[1]);
  assert.ok(!fake.voices.some(v => Math.abs(v.gain - dbToGain(PASSING_NOTE_DB)) < 1e-4), "4 semitones (< 5) must NOT emit passing tone");

  // 2. Back on layer 0 (C4=60), double-jump to layer 3 (F4=65, 5 semitones >= 5) -> emits E4 (64) passing tone!
  world.tick = 42;
  mod.onLand!(world, world.objects[0]);
  world.sounds.push("double_jump");
  mod.stepAfter!(world);
  fake.voices.length = 0;
  fake.setTime(2.0);
  world.tick = 58;
  mod.onLand!(world, world.objects[3]);
  const passingVoice = fake.voices.find(v => v.midi === 64 && Math.abs(v.gain - dbToGain(PASSING_NOTE_DB)) < 1e-4);
  const landVoice = fake.voices.find(v => v.midi === 65 && Math.abs(v.gain - dbToGain(0)) < 1e-4);
  assert.ok(passingVoice, "perfect 4th C4->F4 must emit E4 (64) passing tone");
  assert.ok(landVoice, "landing tone F4 (65) must sound");
  assert.ok(Math.abs((landVoice!.startTime - passingVoice!.startTime) - PASSING_NOTE_SEC) < 1e-4);

  // 3. Combo jumps (dt <= 10 ticks, >= 3 consecutive) -> flagged as isCombo (0.5 beat in replay)
  const comboStartIdx = mod.recorded.length;
  world.tick = 74; mod.onLand!(world, world.objects[0]);
  world.tick = 82; mod.onLand!(world, world.objects[1]);
  world.tick = 90; mod.onLand!(world, world.objects[2]);
  world.tick = 98; mod.onLand!(world, world.objects[3]);
  assert.equal(mod.getComboCount(), 3);
  for (let i = comboStartIdx; i < comboStartIdx + 4; i++) {
    assert.equal(mod.recorded[i].isCombo, true);
  }

  // 4. Goal landing -> 1'' (C6 = 84), chord C, thickened (+3 dB + weak C5=72 + C bass 48 at finale -6 dB)
  fake.voices.length = 0;
  world.tick = 120;
  mod.onLand!(world, world.objects[7]);
  assert.equal(mod.music.getLastMidi(), 84);
  assert.equal(mod.music.getChord()!.name, "C");
  assert.ok(fake.voices.some(v => v.midi === 84 && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === 72 && Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === 48 && Math.abs(v.gain - dbToGain(LADDER_CRESCENDO_ROOT_DB)) < 1e-4));

  mod.onClear!(world);
  const replay = mod.getBuiltReplay()!;
  assert.ok(replay.notes.some(n => Math.abs(n.durationSec - PASSING_NOTE_BEATS * REPLAY_BEAT_SEC) < 1e-4));
  assert.equal(replay.notes[replay.notes.length - 1].midi % 12, 0);
  player.dispose();
});

test("401 spring flyover plays ascending layers sequentially without re-sounding on landing", async () => {
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  const rows: number[][] = [
    [52, 420, OBJECT.platform, MARKER.start], // layer 0
    [52, 390, OBJECT.spring, 0],              // layer 1 (spring!)
    [52, 360, OBJECT.platform, 0],            // layer 2
    [52, 330, OBJECT.platform, 0],            // layer 3
    [52, 300, OBJECT.platform, 0],            // layer 4
    [52, 120, OBJECT.platform, MARKER.goal],  // layer 5 (goal)
  ];
  const layered = assignCloudLayers(rows);
  const synthLevel: SideLevel = {
    id: 401, stage: 1, kind: "climb", rows,
    side4: { mode: "ladder", ...layered },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;

  const springObj = world.objects[1];
  world.player.x = springObj.x + 8;
  world.player.y = springObj.y + 1;
  world.player.py = springObj.y - 5;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);

  assert.equal(mod.isFlyoverActive(), true);
  assert.equal(mod.music.getLastLayer(), 1);

  const flownLayers: number[] = [];
  for (let t = 0; t < 20 && mod.isFlyoverActive(); t++) {
    const before = mod.music.getLastLayer()!;
    stepWorld(world, NO_INPUT);
    const after = mod.music.getLastLayer()!;
    if (after > before) {
      for (let l = before + 1; l <= after; l++) flownLayers.push(l);
    }
  }
  assert.deepEqual(flownLayers, [2, 3, 4], "spring must play layers 2, 3, 4 in ascending order");

  fake.voices.length = 0;
  mod.onLand!(world, world.objects[4]);
  assert.equal(fake.voices.length, 0, "landing on last flown layer must not repeat its note");

  player.dispose();
});

test("401 7-degree offline colors match phrase melody degrees, higher octave brighter, functional clouds untinted", () => {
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

  // Offline layerColors in 401 levels.json match A->C->B->C + finale + C6 goal
  const climbLayers = meta401.layerCount! - 1;
  for (let l = 0; l < meta401.layerCount!; l++) {
    assert.deepEqual(meta401.layerColors![l], ladderNoteForLayer(l, climbLayers).color.rgb);
  }

  const rows: number[][] = [
    [52, 400, OBJECT.platform, MARKER.start], // layer 0 -> C4 red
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

test("M3.4d-18: personal-tempo replay differentiates fast/slow/erratic players, inserts 1-beat round breath, turns 3rd-6th repeats into ornaments (7th+ silent), decays consecutive falls, and gives goal 2 beats", async () => {
  const climbLayers = meta401.layerCount! - 1;
  const mkEvent = (
    tick: number,
    layer: number,
    extra: Partial<LadderRecordedEvent> = {},
  ): LadderRecordedEvent => {
    const info = ladderNoteForLayer(layer, climbLayers);
    return {
      tick,
      layer,
      round: info.round,
      slot: info.slot,
      midi: info.midi,
      db: 0,
      chordName: info.chord.name,
      isFinale: info.isFinale,
      isGoal: info.isGoal,
      label: info.solfege,
      color: info.color.hex,
      ...extra,
    };
  };

  const countBeats = (notes: readonly { durationSec: number }[]) => {
    const counts: Record<string, number> = {};
    for (const n of notes) {
      const b = Math.round((n.durationSec / REPLAY_BEAT_SEC) * 100) / 100;
      counts[String(b)] = (counts[String(b)] ?? 0) + 1;
    }
    return counts;
  };

  // 1. Three players with distinct rhythms: fast (heavy combos), slow (steady with pauses), erratic (wide spread + passing + round breath + goal)
  const fastPlayer: LadderRecordedEvent[] = [
    mkEvent(0, 0, { isCombo: true }),
    mkEvent(8, 1, { isCombo: true }),
    mkEvent(16, 2, { isCombo: true }),
    mkEvent(24, 3, { isCombo: true }),
    mkEvent(36, 4),
    mkEvent(48, 5),
    mkEvent(60, 6),
    mkEvent(72, 51, { isGoal: true }),
  ];
  const slowPlayer: LadderRecordedEvent[] = [
    mkEvent(0, 0),
    mkEvent(22, 1),
    mkEvent(44, 2),
    mkEvent(66, 3),
    mkEvent(110, 4), // dt = 44 >= 1.5*22 -> 2 beats
    mkEvent(154, 5), // dt = 44 >= 1.5*22 -> 2 beats
    mkEvent(176, 6),
    mkEvent(198, 51, { isGoal: true }),
  ];
  const erraticPlayer: LadderRecordedEvent[] = [
    mkEvent(0, 0),    // dt = 20 (= m -> 1 beat)
    mkEvent(20, 0, { isPassing: true, midi: 64, db: PASSING_NOTE_DB }), // 0.25 beat deducted from prev slot
    mkEvent(20, 3),   // dt = 8 (< 0.75*20 -> 0.5 beat)
    mkEvent(28, 4),   // dt = 42 (>= 1.5*20 -> 2 beats)
    mkEvent(70, 5),   // dt = 20 -> 1 beat
    mkEvent(90, 11),  // round 0 last slot! dt = 20 -> 1 beat + 1 beat breath rest!
    mkEvent(110, 12), // round 1 slot 0 (starts 1 beat after layer 11 finishes!)
    mkEvent(130, 51, { isGoal: true }), // goal -> 2 beats
  ];

  const fastReplay = buildLadderReplay(fastPlayer);
  const slowReplay = buildLadderReplay(slowPlayer);
  const erraticReplay = buildLadderReplay(erraticPlayer);

  const fastDist = countBeats(fastReplay.notes);
  const slowDist = countBeats(slowReplay.notes);
  const erraticDist = countBeats(erraticReplay.notes);
  assert.notDeepEqual(fastDist, slowDist, "fast and slow players must produce different beat distributions");
  assert.notDeepEqual(slowDist, erraticDist, "slow and erratic players must produce different beat distributions");
  assert.notDeepEqual(fastDist, erraticDist, "fast and erratic players must produce different beat distributions");

  // All durations strictly in {0.25, 0.5, 1, 2} beats
  const allowedBeats = new Set([0.25, 0.5, 1, 2]);
  for (const r of [fastReplay, slowReplay, erraticReplay]) {
    for (const n of r.notes) {
      const b = Math.round((n.durationSec / REPLAY_BEAT_SEC) * 100) / 100;
      assert.ok(allowedBeats.has(b), `unexpected beat duration ${b}`);
    }
    // Goal note is always 2 beats
    const last = r.notes[r.notes.length - 1];
    assert.equal(last.midi, LADDER_GOAL_MIDI);
    assert.ok(Math.abs(last.durationSec - LADDER_GOAL_BEATS * REPLAY_BEAT_SEC) < 1e-6, "goal must be 2 beats");
  }

  // Round-end 1-beat breath rest in erraticReplay: between layer 11 (index 5) and layer 12 (index 6)
  const roundEndNote = erraticReplay.notes[5];
  const nextRoundNote = erraticReplay.notes[6];
  const breathGap = nextRoundNote.timeSec - (roundEndNote.timeSec + roundEndNote.durationSec);
  assert.ok(
    Math.abs(breathGap - LADDER_ROUND_BREATH_BEATS * REPLAY_BEAT_SEC) < 1e-6,
    `expected 1-beat (${REPLAY_BEAT_SEC}s) breath rest after round 0, got ${breathGap}s`,
  );

  // 2. Same-layer 8 consecutive landings: 2 normal (0 dB), 4 ornaments (0.25 beat, -6 dB), 2 silent (omitted)
  const same8 = Array.from({ length: 8 }, (_, i) => mkEvent(i * 20, 2));
  const same8Replay = buildLadderReplay(same8);
  assert.equal(same8Replay.notes.length, 6, "8 same-layer taps -> 2 normal + 4 ornaments + 2 silent");
  const normalTaps = same8Replay.notes.slice(0, 2);
  const ornamentTaps = same8Replay.notes.slice(2, 6);
  for (const n of normalTaps) {
    assert.equal(n.db, 0);
    assert.ok(n.durationSec >= REPLAY_BEAT_SEC - 1e-6);
  }
  for (const o of ornamentTaps) {
    assert.equal(o.db, LADDER_REPEAT_ORNAMENT_DB);
    assert.ok(Math.abs(o.durationSec - 0.25 * REPLAY_BEAT_SEC) < 1e-6);
  }

  // 3. Consecutive downward falls: 1st normal, 2nd-3rd (-6 dB, 0.5 beat), 4th-5th (-9 dB, 0.25 beat), climb up restores normal
  const falls: LadderRecordedEvent[] = [
    mkEvent(0, 10),   // baseline
    mkEvent(20, 9),   // fall #1 -> normal
    mkEvent(40, 8),   // fall #2 -> -6 dB, 0.5 beat
    mkEvent(60, 7),   // fall #3 -> -6 dB, 0.5 beat
    mkEvent(80, 6),   // fall #4 -> -9 dB, 0.25 beat
    mkEvent(100, 5),  // fall #5 -> -9 dB, 0.25 beat
    mkEvent(120, 8),  // climb up! -> restored to normal (0 dB, 1 beat)
  ];
  const fallReplay = buildLadderReplay(falls);
  assert.equal(fallReplay.notes.length, 7);
  assert.equal(fallReplay.notes[1].db, 0);
  assert.equal(fallReplay.notes[2].db, LADDER_FALL_DECAY1_DB);
  assert.ok(Math.abs(fallReplay.notes[2].durationSec - 0.5 * REPLAY_BEAT_SEC) < 1e-6);
  assert.equal(fallReplay.notes[3].db, LADDER_FALL_DECAY1_DB);
  assert.ok(Math.abs(fallReplay.notes[3].durationSec - 0.5 * REPLAY_BEAT_SEC) < 1e-6);
  assert.equal(fallReplay.notes[4].db, LADDER_FALL_DECAY2_DB);
  assert.ok(Math.abs(fallReplay.notes[4].durationSec - 0.25 * REPLAY_BEAT_SEC) < 1e-6);
  assert.equal(fallReplay.notes[5].db, LADDER_FALL_DECAY2_DB);
  assert.ok(Math.abs(fallReplay.notes[5].durationSec - 0.25 * REPLAY_BEAT_SEC) < 1e-6);
  assert.equal(fallReplay.notes[6].db, 0, "climbing upward must restore normal volume");
  assert.ok(Math.abs(fallReplay.notes[6].durationSec - 1 * REPLAY_BEAT_SEC) < 1e-6, "climbing upward must restore normal duration");

  // 4. 2-beat bass accompaniment follows the new quantized timeline + 30 s truncation with fade-in
  const bass = erraticReplay.bassEvents!;
  assert.ok(bass.length >= 6);
  for (let b = 0; b < bass.length; b++) {
    assert.ok(Math.abs(bass[b].timeSec - b * REPLAY_BEAT_SEC) < 1e-6);
    assert.equal(bass[b].role, b % 2 === 0 ? "root" : "fifth");
  }

  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const sched = new ReplayScheduler(player);
  fake.setTime(0);
  sched.start(erraticReplay.notes, erraticReplay.totalSec, { fadeInSec: erraticReplay.fadeInSec, bassEvents: erraticReplay.bassEvents });
  for (let ms = 60; ms <= 2000; ms += 60) {
    fake.setTime(ms / 1000);
    sched.step(60);
  }
  assert.ok(
    fake.voices.some(v => Math.abs(v.startTime - 0) < 1e-3 && v.midi === LADDER_CHORDS.C.bassRootMidi && Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-3),
    "beat 0 must play bass root at -9 dB",
  );
  assert.ok(
    fake.voices.some(v => Math.abs(v.startTime - REPLAY_BEAT_SEC) < 1e-3 && v.midi === LADDER_CHORDS.G7.bassFifthMidi && Math.abs(v.gain - dbToGain(LADDER_BASS_FIFTH_DB)) < 1e-3),
    "beat 1 must play active chord fifth at -12 dB",
  );

  // Long recording (> 30 s) truncates to last 30 s with 1.5 s fade-in and caps at 256 notes
  const longRecorded = Array.from({ length: 300 }, (_, i) => mkEvent(i * 18, i % 48));
  const longReplay = buildLadderReplay(longRecorded);
  assert.ok(longReplay.notes.length <= MAX_RECORDED_NOTES);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.equal(longReplay.fadeInSec, TRUNCATED_FADE_IN_SEC);

  // 5. Clear-screen replay UI skip / centered replay button flow
  const world = createWorld(level401.rows);
  const mod = createLadderPlayMod(world, level401, player, () => true);
  world.tick = 10;
  mod.onLand!(world, world.objects[meta401.clouds![0].row]);
  mod.onClear!(world);
  const texts: string[] = [];
  drawReplayOverlay(canvasMock({ fillText: t => texts.push(String(t)) }), mod.scheduler, mod.getBuiltReplay()!, true);
  assert.ok(texts.includes("你的演奏") && texts.includes("重听") && texts.includes("跳过"));
  assert.equal(replayActionAt(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10, true), "skip");
  assert.equal(mod.touchClear?.(REPLAY_UI.skipBtn.x + 10, REPLAY_UI.skipBtn.y + 10), true);
  assert.equal(mod.scheduler.playing, false);
  const centered = replayButtonRect(false);
  assert.equal(mod.touchClear?.(centered.x + 10, centered.y + 10), true);
  assert.equal(mod.scheduler.playing, true);
  player.dispose();
});

test("M3.4d-19: 150 ms spring stagger, round 2-3 high-octave doubling (<= C6 only), and accompaniment crescendo", async () => {
  assert.equal(SPRING_FLYOVER_STAGGER_SEC, 0.15, "spring stagger must be 150 ms (sixteenth note)");

  // 1. High-octave doubling in rounds 2 & 3 (B and second C), omitted when midi + 12 > C6 (84); absent in normal rounds 0 & 1
  const climbLayers = meta401.layerCount! - 1; // 51
  const music = new LadderMusicState(meta401.layerCount!, climbLayers);

  // Round 0 (layer 1 = E4=64) & Round 1 (layer 13 = A4=69): normal notes -> NO high-octave doubling
  assert.equal(music.landLayer(1, false).octaveDouble, null);
  assert.equal(music.landLayer(13, false).octaveDouble, null);

  // Round 2 (B, layers 24..35): midi <= 72 gets OCTAVE_DOUBLE_DB; midi > 72 (74, 76, 77, 79) gets null!
  for (let slot = 0; slot < LADDER_CYCLE_LENGTH; slot++) {
    const out = music.landLayer(24 + slot, false);
    if (out.midi + 12 <= SAMPLE_MAX_MIDI) {
      assert.deepEqual(out.octaveDouble, { midi: out.midi + 12, db: OCTAVE_DOUBLE_DB }, `round 2 slot ${slot} must double +12`);
    } else {
      assert.equal(out.octaveDouble, null, `round 2 slot ${slot} (MIDI ${out.midi}) must NOT exceed C6`);
    }
    assert.equal(out.accompDb, LADDER_CRESCENDO_ROOT_DB);
  }

  // Round 3 (second C, layers 36..47): all 12 notes are <= C5 (72), so ALL 12 get +12 doubling (<= C6)!
  for (let slot = 0; slot < LADDER_CYCLE_LENGTH; slot++) {
    const out = music.landLayer(36 + slot, false);
    assert.deepEqual(out.octaveDouble, { midi: out.midi + 12, db: OCTAVE_DOUBLE_DB }, `round 3 slot ${slot} must double +12`);
    assert.equal(out.accompDb, LADDER_CRESCENDO_ROOT_DB);
  }

  // 2. Accompaniment crescendo levels: rounds 0-1 (-9 / -12 dB) vs rounds 2-3 & finale (-6 / -9 dB)
  assert.deepEqual(ladderAccompanimentLevels(0, false), { rootDb: -9, fifthDb: -12 });
  assert.deepEqual(ladderAccompanimentLevels(1, false), { rootDb: -9, fifthDb: -12 });
  assert.deepEqual(ladderAccompanimentLevels(2, false), { rootDb: -6, fifthDb: -9 });
  assert.deepEqual(ladderAccompanimentLevels(3, false), { rootDb: -6, fifthDb: -9 });
  assert.deepEqual(ladderAccompanimentLevels(0, true), { rootDb: -6, fifthDb: -9 });

  // Verify replay bass crescendo + round 2/3 octaveDouble in buildLadderReplay
  const mk = (tick: number, layer: number): LadderRecordedEvent => {
    const info = ladderNoteForLayer(layer, climbLayers);
    return {
      tick, layer, round: info.round, slot: info.slot, midi: info.midi, db: 0,
      chordName: info.chord.name, isFinale: info.isFinale, isGoal: info.isGoal,
    };
  };
  const crescReplay = buildLadderReplay([
    mk(0, 0),    // beat 0 (round 0 -> root -9 dB)
    mk(20, 1),   // beat 1 (round 0 -> fifth -12 dB)
    mk(40, 24),  // beat 2 (round 2 C4=60 -> octaveDouble C5=72, root -6 dB)
    mk(60, 31),  // beat 3 (round 2 D5=74 -> octaveDouble null, fifth -9 dB)
    mk(80, 48),  // beat 4 (finale -> root -6 dB)
    mk(100, 51), // beat 5..6 (goal -> fifth -9 dB, root -6 dB)
  ]);
  assert.equal(crescReplay.notes[0].octaveDouble, null);
  assert.deepEqual(crescReplay.notes[2].octaveDouble, { midi: 72, db: OCTAVE_DOUBLE_DB });
  assert.equal(crescReplay.notes[3].octaveDouble, null);

  // Beat 0 & 1 are in round 0 (-9 / -12 dB); beat 2+ are in round 2 / finale (-6 / -9 dB)
  const bass = crescReplay.bassEvents!;
  assert.equal(bass[0].db, -9);
  assert.equal(bass[1].db, -12);
  const laterBass = bass.filter(b => b.timeSec >= crescReplay.notes[2].timeSec - 1e-6);
  assert.ok(laterBass.length >= 4);
  for (const b of laterBass) {
    assert.equal(b.db, b.role === "root" ? -6 : -9);
  }

  // 3. Same-tick spring flyover in 401 staggers by 150 ms
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const rows: number[][] = [
    [52, 420, OBJECT.platform, MARKER.start],
    [52, 390, OBJECT.spring, 0],
    [52, 375, OBJECT.platform, 0], // gap 15 -> crossed in same tick as layer 3!
    [52, 360, OBJECT.platform, 0],
    [52, 120, OBJECT.platform, MARKER.goal],
  ];
  const synthLevel: SideLevel = {
    id: 401, stage: 1, kind: "climb", rows,
    side4: { mode: "ladder", ...assignCloudLayers(rows) },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;
  mod.onLand!(world, world.objects[1]); // activate spring flyover at layer 1
  fake.voices.length = 0;
  fake.setTime(5.0);
  world.player.y = 350; // strictly above both layer 2 (375) and layer 3 (360) in one tick!
  world.player.vy = -12;
  mod.stepAfter!(world);
  const melodyTimes = fake.voices
    .filter(v => Math.abs(v.gain - dbToGain(0)) < 1e-4)
    .map(v => v.startTime);
  assert.equal(melodyTimes.length, 2);
  assert.ok(
    Math.abs((melodyTimes[1] - melodyTimes[0]) - 0.15) < 1e-9,
    `expected 150 ms spring stagger, got ${melodyTimes[1] - melodyTimes[0]} s`,
  );
  player.dispose();
});
