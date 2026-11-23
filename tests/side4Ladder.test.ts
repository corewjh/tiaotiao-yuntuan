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
  LADDER_CYCLE_LENGTH, LADDER_FINALE_NOTES, LADDER_GOAL_MIDI, LADDER_PAIR_CHORDS, LADDER_PHRASES,
  LADDER_ROUND_ROTATION, LadderMusicState, ladderNoteForLayer, ladderVariantForRound,
  MAX_RECORDED_NOTES, MAX_REPLAY_SEC, OCTAVE_DOUBLE_DB, PASSING_NOTE_BEATS, PASSING_NOTE_DB,
  PASSING_NOTE_MIN_SEMITONES, PASSING_NOTE_SEC, REPLAY_BEAT_SEC, REPLAY_UI, replayActionAt,
  replayButtonRect, ReplayScheduler, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, TRUNCATED_FADE_IN_SEC,
} from "../minigame/src/music/index.ts";
import type {
  LadderRecordedEvent, MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "../minigame/src/music/index.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createLadderPlayMod } from "../minigame/src/side4/ladderPlay.ts";
import type { LadderLevelMeta } from "../minigame/src/side4/ladderPlay.ts";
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

  // 4. Goal landing -> 1'' (C6 = 84), chord C, thickened (+3 dB + weak C5=72 + C bass 48 at -9 dB)
  fake.voices.length = 0;
  world.tick = 120;
  mod.onLand!(world, world.objects[7]);
  assert.equal(mod.music.getLastMidi(), 84);
  assert.equal(mod.music.getChord()!.name, "C");
  assert.ok(fake.voices.some(v => v.midi === 84 && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === 72 && Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === 48 && Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-4));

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

test("M3.4c-15: 401 replay quantizes erratic ticks strictly to {0.25, 0.5, 1, 2} beats, caps same-layer repeats at 2, aligns 2-beat root/fifth bass, and truncates to 30 s", async () => {
  const mkEvent = (
    tick: number,
    layer: number,
    extra: Partial<LadderRecordedEvent> = {},
  ): LadderRecordedEvent => {
    const info = ladderNoteForLayer(layer);
    return {
      tick,
      layer,
      round: info.round,
      slot: info.slot,
      midi: info.midi,
      db: 0,
      chordName: info.chord.name,
      label: info.solfege,
      color: info.color.hex,
      ...extra,
    };
  };

  // 1. Erratic real landing ticks (3, 47, 100, 19, 6, 8, 9, 85, ...) with normal, passing, combo, downward, and round-end notes
  const erratic: LadderRecordedEvent[] = [
    mkEvent(5, 0),                                       // 1 beat (C)
    mkEvent(52, 0, { isPassing: true, midi: 64, db: PASSING_NOTE_DB }), // 0.25 beat deducted from prev note's slot!
    mkEvent(52, 3),                                      // 1 beat (G7, F4)
    mkEvent(152, 1),                                     // downward jump kept! 1 beat (C)
    mkEvent(171, 4, { isCombo: true }),                  // 0.5 beat (C)
    mkEvent(177, 5, { isCombo: true }),                  // 0.5 beat (C)
    mkEvent(185, 6, { isCombo: true }),                  // 0.5 beat (F)
    mkEvent(194, 7, { isCombo: true }),                  // 0.5 beat (F)
    mkEvent(279, 10),                                    // last note before round 1 -> 2 beats (Am)
    mkEvent(310, 12),                                    // round 1 slot 0 -> 1 beat (C)
    mkEvent(395, 23),                                    // round 1 slot 11 -> 2 beats (G7)
  ];

  const quantized = buildLadderReplay(erratic);
  const allowedBeats = new Set([0.25, 0.5, 1, 2]);
  const seenBeats = new Set<number>();
  for (const n of quantized.notes) {
    const beats = Math.round((n.durationSec / REPLAY_BEAT_SEC) * 100) / 100;
    assert.ok(allowedBeats.has(beats), `unexpected beat duration ${beats} (must be in {0.25, 0.5, 1, 2})`);
    seenBeats.add(beats);
  }
  assert.deepEqual([...seenBeats].sort((a, b) => a - b), [0.25, 0.5, 1, 2], "all four quantized durations must appear");

  // Passing tone deducted from previous 1-beat note: starts at beat 0.75, next landing still lands at beat 1.0!
  const passingNote = quantized.notes.find(n => Math.abs(n.durationSec - 0.25 * REPLAY_BEAT_SEC) < 1e-6)!;
  assert.ok(Math.abs(passingNote.timeSec - 0.75 * REPLAY_BEAT_SEC) < 1e-6);
  const afterPassing = quantized.notes[2];
  assert.ok(Math.abs(afterPassing.timeSec - 1.0 * REPLAY_BEAT_SEC) < 1e-6, "beat grid must stay aligned after passing tone");
  // Downward jump (layer 3 -> layer 1 = E4=64) preserved at beat 2.0
  assert.equal(quantized.notes[3].midi, 64);
  assert.ok(Math.abs(quantized.notes[3].timeSec - 2.0 * REPLAY_BEAT_SEC) < 1e-6);

  // 2. Same-layer consecutive repeats capped at 2 (5 landings on layer 2 -> only 2 notes in replay!)
  const repeated5 = [
    mkEvent(10, 2),
    mkEvent(30, 2),
    mkEvent(50, 2),
    mkEvent(70, 2),
    mkEvent(90, 2),
  ];
  const dedupedReplay = buildLadderReplay(repeated5);
  assert.equal(dedupedReplay.notes.length, 2, "5 consecutive landings on the same layer must keep exactly 2 notes");

  // 3. 2-beat bass accompaniment: every even beat = chord root (-9 dB), every odd beat = chord fifth (-12 dB)
  const bass = quantized.bassEvents!;
  assert.ok(bass.length >= 8);
  for (let b = 0; b < bass.length; b++) {
    assert.ok(Math.abs(bass[b].timeSec - b * REPLAY_BEAT_SEC) < 1e-6, `bass[${b}] must align on beat ${b}`);
    const chord = LADDER_CHORDS[bass[b].chord as keyof typeof LADDER_CHORDS];
    if (b % 2 === 0) {
      assert.equal(bass[b].role, "root");
      assert.equal(bass[b].midi, chord.bassRootMidi);
      assert.equal(bass[b].db, ACCOMP_DB);
    } else {
      assert.equal(bass[b].role, "fifth");
      assert.equal(bass[b].midi, chord.bassFifthMidi);
      assert.equal(bass[b].db, LADDER_BASS_FIFTH_DB);
    }
  }

  // Verify ReplayScheduler actually plays the 2-beat root (-9 dB) and fifth (-12 dB) bass voices
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
  const sched = new ReplayScheduler(player);
  fake.setTime(0);
  sched.start(quantized.notes, quantized.totalSec, { fadeInSec: quantized.fadeInSec, bassEvents: quantized.bassEvents });
  for (let ms = 60; ms <= 2000; ms += 60) {
    fake.setTime(ms / 1000);
    sched.step(60);
  }
  assert.ok(
    fake.voices.some(v => Math.abs(v.startTime - 0) < 1e-3 && v.midi === LADDER_CHORDS.C.bassRootMidi && Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-3),
    "beat 0 must play C bass root at -9 dB",
  );
  assert.ok(
    fake.voices.some(v => Math.abs(v.startTime - REPLAY_BEAT_SEC) < 1e-3 && v.midi === LADDER_CHORDS.G7.bassFifthMidi && Math.abs(v.gain - dbToGain(LADDER_BASS_FIFTH_DB)) < 1e-3),
    "beat 1 must play active chord G7 fifth at -12 dB",
  );

  // 4. Long recording (> 30 s) truncates to last 30 s with 1.5 s fade-in and caps at 256 notes
  const longRecorded = Array.from({ length: 300 }, (_, i) => mkEvent(i * 15, i % 48));
  const longReplay = buildLadderReplay(longRecorded);
  assert.ok(longReplay.notes.length <= MAX_RECORDED_NOTES);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.equal(longReplay.fadeInSec, TRUNCATED_FADE_IN_SEC);
  assert.ok((longReplay.bassEvents?.length ?? 0) > 0);
  assert.ok(longReplay.bassEvents!.every(b => b.timeSec >= 0 && b.timeSec <= MAX_REPLAY_SEC + 1e-6));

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
