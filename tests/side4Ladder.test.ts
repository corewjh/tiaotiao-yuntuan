import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { isPlatform } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import {
  ACCOMP_DB, ACCENT_DB, buildFreeReplay, CloudMusicPlayer, colorForLadderNote, colorForSongNote,
  computePassingToneMidi, dbToGain, drawReplayOverlay, LADDER_CYCLE_LENGTH, LadderMusicState,
  ladderNoteForLayer, MAX_RECORDED_NOTES, MAX_REPLAY_SEC, OCTAVE_DOUBLE_DB, PASSING_NOTE_BEATS,
  PASSING_NOTE_DB, PASSING_NOTE_SEC, REPLAY_BEAT_SEC, REPLAY_UI, replayActionAt, replayButtonRect,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, selectLadderChord, TRUNCATED_FADE_IN_SEC,
} from "../minigame/src/music/index.ts";
import type {
  MusicHost, WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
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

test("401 Scale Ladder copies mainline 1-1 verbatim, removes 403, and has deterministic offline layering (52 layers)", () => {
  assert.deepEqual(side4Levels.levels.map(l => l.id), [401, 402], "levels.json must contain only 401 and 402");
  assert.equal(level401.id, 401);
  assert.equal(level401.stage, 1);
  assert.equal(level401.kind, "climb");
  assert.deepEqual(level401.rows, mainline1_1.rows, "401 must copy mainline 1-1 verbatim (clouds, enemies, stars)");

  assert.equal(meta401.mode, "ladder");
  assert.equal(meta401.layerCount, 52);
  assert.equal(meta401.layerYs?.length, 52);

  // Offline layering is 100% deterministic and covers every landable cloud.
  const recomputed = assignCloudLayers(level401.rows);
  assert.deepEqual(recomputed.layerYs, meta401.layerYs);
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

  // Same layer clouds always produce the exact same pitch.
  const world = createWorld(level401.rows);
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const mod = createLadderPlayMod(world, level401, player, () => true);
  const layerGroups = new Map<number, number[]>();
  for (const c of meta401.clouds!) {
    const arr = layerGroups.get(c.layer) ?? [];
    arr.push(c.row);
    layerGroups.set(c.layer, arr);
  }
  let multiCloudLayersChecked = 0;
  for (const [layer, rows] of layerGroups) {
    if (rows.length < 2) continue;
    multiCloudLayersChecked++;
    const expectedMidi = mod.music.noteForLayer(layer).midi;
    for (const r of rows) {
      assert.equal(mod.getLayerForRow(r), layer);
      assert.equal(mod.music.noteForLayer(mod.getLayerForRow(r)!).midi, expectedMidi);
    }
  }
  assert.ok(multiCloudLayersChecked > 10, "1-1 must have many multi-cloud layers verified");
  player.dispose();
});

test("403 layer mod 12 maps 1..5' in section 0, wraps at layer 12, shifts across 3 sections, and stays <= C6", () => {
  const startY = 2400;
  const goalY = 0;

  // Section 0 (bottom third, y near startY): layers 0..11 -> C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5
  const expectedSec0 = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  for (let layer = 0; layer < 12; layer++) {
    const note = ladderNoteForLayer(layer, startY - 10, startY, goalY);
    assert.equal(note.section, 0);
    assert.equal(note.slot, layer);
    assert.equal(note.midi, expectedSec0[layer], `layer ${layer} should be ${expectedSec0[layer]}`);
  }
  // Layer 12 wraps back to slot 0 (1 = C4 in section 0)
  const wrapped = ladderNoteForLayer(12, startY - 10, startY, goalY);
  assert.equal(wrapped.slot, 0);
  assert.equal(wrapped.midi, 60);
  assert.equal(wrapped.degree, 1);

  // Section 1 (middle third): starts from E4 (mi)
  const expectedSec1 = [64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83];
  for (let slot = 0; slot < 12; slot++) {
    const note = ladderNoteForLayer(12 + slot, 1200, startY, goalY);
    assert.equal(note.section, 1);
    assert.equal(note.midi, expectedSec1[slot], `sec1 slot ${slot} should be ${expectedSec1[slot]}`);
    assert.ok(note.midi >= SAMPLE_MIN_MIDI && note.midi <= SAMPLE_MAX_MIDI);
  }

  // Section 2 (top third): starts from G4 (sol); slot 11 (D6=86) drops an octave to D5=74 (<= C6)
  const expectedSec2 = [67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 74];
  for (let slot = 0; slot < 12; slot++) {
    const note = ladderNoteForLayer(24 + slot, 200, startY, goalY);
    assert.equal(note.section, 2);
    assert.equal(note.midi, expectedSec2[slot], `sec2 slot ${slot} should be ${expectedSec2[slot]}`);
    assert.ok(note.midi >= SAMPLE_MIN_MIDI && note.midi <= SAMPLE_MAX_MIDI);
  }

  // Verify every single layer in actual level 401 is within [C4, C6]
  const music = new LadderMusicState(2288, 92, meta401.layerYs!);
  for (let l = 0; l < meta401.layerCount!; l++) {
    const n = music.noteForLayer(l);
    assert.ok(n.midi >= SAMPLE_MIN_MIDI && n.midi <= SAMPLE_MAX_MIDI, `401 layer ${l} MIDI ${n.midi} out of range`);
  }
});

test("403 auto-harmonizer keeps chord when note fits, switches only when needed, and every note is a chord tone", () => {
  // Exact mapping when no chord active: 1->C, 2->G, 3->Am, 4->F, 5->C, 6->F, 7->G
  const cases: readonly [number, string][] = [
    [60, "C"],  // 1
    [62, "G"],  // 2
    [64, "Am"], // 3
    [65, "F"],  // 4
    [67, "C"],  // 5
    [69, "F"],  // 6
    [71, "G"],  // 7
  ];
  for (const [midi, expected] of cases) {
    const res = selectLadderChord(null, midi, false);
    assert.equal(res.chord.name, expected);
    assert.equal(res.changed, true);
    assert.ok(res.chord.chordPcs.includes(midi % 12));
  }

  // Walking across all 52 layers of 401 (plus random jumps): EVERY note is a chord tone of active chord,
  // and chord never changes if the previous chord already contained the note.
  const music = new LadderMusicState(2288, 92, meta401.layerYs!);
  const sequence: number[] = [];
  for (let l = 0; l < meta401.layerCount! - 1; l++) sequence.push(l);
  // Add downward / skipping / repeating movements
  sequence.push(10, 11, 12, 12, 14, 16, 13, 23, 24, 25, 35, 36, 47, 48, 50);

  for (const layer of sequence) {
    const prevChord = music.getChord();
    const out = music.landLayer(layer, false);
    const pc = out.midi % 12;
    assert.ok(
      out.chord.chordPcs.includes(pc),
      `layer ${layer} midi ${out.midi} (pc ${pc}) must be a chord tone of ${out.chord.name}`,
    );
    if (!out.cycleBoundary && prevChord && prevChord.chordPcs.includes(pc)) {
      assert.equal(out.chord.name, prevChord.name, "chord must NOT change when current chord already contains the note");
      assert.equal(out.chordChanged, false);
    }
    // Root-bass voicing check
    assert.equal(out.chord.voicing[0] % 12, out.chord.rootPc);
  }
});

test("403 cycle boundary (5' -> 1) forces chord C and thickens; normal layers do not thicken", () => {
  const layerYs = Array.from({ length: 30 }, (_, i) => 2400 - i * 40);
  const music = new LadderMusicState(2400, 120, layerYs);

  // Ascend layers 0..11 (none thickened)
  for (let l = 0; l <= 11; l++) {
    const out = music.landLayer(l, false);
    assert.equal(out.cycleBoundary, false);
    assert.equal(out.thickened, false);
    assert.equal(out.melodyDb, 0);
    assert.equal(out.octaveDouble, null);
  }
  // Layer 11 in sec 0 is G5 -> chord may be C or G; move explicitly to layer 10 (F5 -> chord F) then 11? Wait: test from layer 11 -> 12
  // Also test coming from chord G (layer 1 = D4 -> G) or layer 11 (G5) -> layer 12 (cycle boundary)
  // First verify layer 11 -> layer 12 triggers cycle boundary, forces C, and thickens!
  const boundary12 = music.landLayer(12, false);
  assert.equal(boundary12.cycleBoundary, true);
  assert.equal(boundary12.thickened, true);
  assert.equal(boundary12.chord.name, "C");
  assert.equal(boundary12.melodyDb, ACCENT_DB);
  assert.deepEqual(boundary12.octaveDouble, { midi: boundary12.midi + 12, db: OCTAVE_DOUBLE_DB });

  // Re-landing on layer 12 (same layer) does NOT re-trigger cycle boundary thickening
  const repeat12 = music.landLayer(12, false);
  assert.equal(repeat12.cycleBoundary, false);
  assert.equal(repeat12.thickened, false);
  assert.equal(repeat12.midi, boundary12.midi, "same-layer repeat must play the exact same note (no arpeggio)");

  // Crossing from layer 23 (section 1, B5 -> chord G) to layer 24 (section 1/2 slot 0 = E4/G4) forces C and thickens!
  const on23 = music.landLayer(23, false);
  assert.equal(on23.chord.name, "G");
  const boundary24 = music.landLayer(24, false);
  assert.equal(boundary24.cycleBoundary, true);
  assert.equal(boundary24.thickened, true);
  assert.equal(boundary24.chord.name, "C");
  assert.equal(boundary24.chordChanged, true);
  assert.ok(boundary24.chord.chordPcs.includes(boundary24.midi % 12));
});

test("403 double-jump passing tone, combo eighth notes, same-layer repeat, and goal tonic C + thickening", async () => {
  // Pure passing tone checks
  assert.equal(computePassingToneMidi(64, 67), 65, "3 (E4) -> 5 (G4) passes through 4 (F4)");
  assert.equal(computePassingToneMidi(67, 64), 65, "5 (G4) -> 3 (E4) passes through 4 (F4)");
  assert.equal(computePassingToneMidi(64, 65), null, "adjacent 3 -> 4 has no passing tone");
  assert.equal(computePassingToneMidi(64, 64), null, "same pitch has no passing tone");

  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();

  // Keep layers 0..6 in section 0 (startY=900, goalY=0 -> bottom third is y in (600, 900]).
  const rows: number[][] = [
    [52, 900, OBJECT.platform, MARKER.start], // layer 0 -> C4 (60)
    [52, 880, OBJECT.platform, 0],            // layer 1 -> D4 (62)
    [52, 860, OBJECT.platform, 0],            // layer 2 -> E4 (64)
    [52, 840, OBJECT.platform, 0],            // layer 3 -> F4 (65)
    [52, 820, OBJECT.platform, 0],            // layer 4 -> G4 (67)
    [52, 800, OBJECT.platform, 0],            // layer 5 -> A4 (69)
    [52, 780, OBJECT.platform, 0],            // layer 6 -> B4 (71)
    [52, 0, OBJECT.platform, MARKER.goal],    // layer 7 (goal)
  ];
  const layered = assignCloudLayers(rows);
  const synthLevel: SideLevel = {
    id: 403, stage: 3, kind: "climb", rows,
    side4: { mode: "ladder", ...layered },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;

  // 1. Land on layer 2 (E4 = 3)
  world.tick = 10;
  mod.onLand!(world, world.objects[2]);
  assert.equal(mod.music.getLastMidi(), 64);

  // 2. Simulate double jump in air, then land on layer 4 (G4 = 5) -> must hear 4 (F4 = 65) then 5 (G4 = 67)
  world.sounds.push("double_jump");
  mod.stepAfter!(world);
  fake.voices.length = 0;
  fake.setTime(1.0);
  world.tick = 26; // dt = 16 (> 10, not combo)
  mod.onLand!(world, world.objects[4]);
  const passingVoice = fake.voices.find(v => v.midi === 65);
  const landVoice = fake.voices.find(v => v.midi === 67 && Math.abs(v.gain - dbToGain(0)) < 1e-4);
  assert.ok(passingVoice, "passing tone F4 (65) must sound on double-jump skip 3 -> 5");
  assert.ok(landVoice, "landing tone G4 (67) must sound");
  assert.ok(Math.abs(passingVoice!.gain - dbToGain(PASSING_NOTE_DB)) < 1e-4);
  assert.ok(
    Math.abs((landVoice!.startTime - passingVoice!.startTime) - PASSING_NOTE_SEC) < 1e-4,
    "passing tone must lead landing note by 1 sixteenth note (0.15 s)",
  );

  // 3. Double jump to adjacent layer 5 (A4 = 6) -> NO passing tone
  world.sounds.push("double_jump");
  mod.stepAfter!(world);
  fake.voices.length = 0;
  world.tick = 42; // dt = 16
  mod.onLand!(world, world.objects[5]);
  assert.ok(!fake.voices.some(v => Math.abs(v.gain - dbToGain(PASSING_NOTE_DB)) < 1e-4), "adjacent step must not emit passing tone");

  // 4. Same-layer repeat: land on layer 5 again -> repeats A4 (69), NO arpeggio!
  fake.voices.length = 0;
  world.tick = 58; // dt = 16
  mod.onLand!(world, world.objects[5]);
  assert.equal(mod.music.getLastMidi(), 69);
  assert.ok(fake.voices.some(v => v.midi === 69));

  // 5. Combo jumps: 3 consecutive jumps with dt <= 10 ticks -> all 4 notes in streak recorded as eighth notes (0.5 beats)!
  const comboStartIdx = mod.recorded.length;
  world.tick = 74; mod.onLand!(world, world.objects[0]); // start of streak (dt = 16 from 58)
  world.tick = 82; mod.onLand!(world, world.objects[1]); // combo 1 (dt = 8)
  world.tick = 90; mod.onLand!(world, world.objects[2]); // combo 2 (dt = 8)
  world.tick = 98; mod.onLand!(world, world.objects[3]); // combo 3 (dt = 8 -> triggers >= 3!)
  assert.equal(mod.getComboCount(), 3);
  for (let i = comboStartIdx; i < comboStartIdx + 4; i++) {
    assert.equal(mod.recorded[i].forcedBeats, 0.5, `combo note ${i} must be recorded as eighth note (0.5 beats)`);
  }

  // 6. Goal landing -> tonic C, chord C, thickened (+3 dB + weak high octave)
  fake.voices.length = 0;
  world.tick = 120;
  mod.onLand!(world, world.objects[7]);
  const goalMidi = mod.music.getLastMidi()!;
  assert.equal(goalMidi % 12, 0, "goal must sound tonic C");
  assert.equal(mod.music.getChord()!.name, "C", "goal must set chord C");
  assert.ok(fake.voices.some(v => v.midi === goalMidi && Math.abs(v.gain - dbToGain(ACCENT_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === goalMidi + 12 && Math.abs(v.gain - dbToGain(OCTAVE_DOUBLE_DB)) < 1e-4));
  assert.ok(fake.voices.some(v => v.midi === 48 && Math.abs(v.gain - dbToGain(ACCOMP_DB)) < 1e-4));

  // 7. Replay verifies passing tone (16th = 0.15 s), combo notes (8th = 0.3 s), and tonic ending
  mod.onClear!(world);
  const replay = mod.getBuiltReplay()!;
  assert.ok(replay.notes.some(n => Math.abs(n.durationSec - PASSING_NOTE_BEATS * REPLAY_BEAT_SEC) < 1e-4));
  assert.equal(replay.notes.filter(n => Math.abs(n.durationSec - 0.5 * REPLAY_BEAT_SEC) < 1e-4).length, 4);
  assert.equal(replay.notes[replay.notes.length - 1].midi % 12, 0, "replay must end on tonic C");

  player.dispose();
});

test("403 spring flyover plays ascending layers sequentially without re-sounding on landing", async () => {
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
    id: 403, stage: 3, kind: "climb", rows,
    side4: { mode: "ladder", ...layered },
  };
  const world = createWorld(rows);
  const mod = createLadderPlayMod(world, synthLevel, player, () => true);
  world.sideMod = mod;

  // Land on spring at layer 1
  const springObj = world.objects[1];
  world.player.x = springObj.x + 8;
  world.player.y = springObj.y + 1;
  world.player.py = springObj.y - 5;
  world.player.vy = 4;
  world.player.state = "fall";
  stepWorld(world, NO_INPUT);

  assert.equal(mod.isFlyoverActive(), true);
  assert.equal(mod.music.getLastLayer(), 1);

  // Step through spring ascent (vy = -13 rises ~94 units -> crosses layers 2, 3, 4!)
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

  // Landing on layer 4 (the exact last flown layer) must NOT re-sound layer 4
  fake.voices.length = 0;
  mod.onLand!(world, world.objects[4]);
  assert.equal(fake.voices.length, 0, "landing on last flown layer must not repeat its note");

  player.dispose();
});

test("403 7-degree colors match 402's 5 hues + green fa + purple si, higher octave brighter, functional clouds untinted", () => {
  // 402's 5 hues preserved identically for octave 4/5 MIDI notes
  assert.deepEqual(colorForLadderNote(60).rgb, colorForSongNote("do", 60).rgb);  // C4 red
  assert.deepEqual(colorForLadderNote(62).rgb, colorForSongNote("re", 62).rgb);  // D4 orange
  assert.deepEqual(colorForLadderNote(64).rgb, colorForSongNote("mi", 64).rgb);  // E4 yellow
  assert.deepEqual(colorForLadderNote(67).rgb, colorForSongNote("sol", 67).rgb); // G4 cyan
  assert.deepEqual(colorForLadderNote(69).rgb, colorForSongNote("la", 69).rgb);  // A4 blue

  // fa = green (g dominant), si = purple (b and r > g)
  const fa = colorForLadderNote(65);
  assert.ok(fa.rgb[1] > fa.rgb[0] && fa.rgb[1] > fa.rgb[2], "fa must be green");
  const si = colorForLadderNote(71);
  assert.ok(si.rgb[2] > si.rgb[1] && si.rgb[0] > si.rgb[1], "si must be purple");

  // Higher octave strictly brighter for all 7 degrees (including C4 < C5 < C6)
  for (const base of [60, 62, 64, 65, 67, 69, 71]) {
    assert.ok(
      colorForLadderNote(base + 12).luminance > colorForLadderNote(base).luminance,
      `MIDI ${base + 12} must be brighter than ${base}`,
    );
  }
  assert.ok(colorForLadderNote(84).luminance > colorForLadderNote(72).luminance, "C6 must be brighter than C5");

  // Functional clouds (spike, vanish, spring, moving, goal) are NOT tinted; ordinary clouds ARE tinted
  const rows: number[][] = [
    [52, 400, OBJECT.platform, MARKER.start], // ordinary -> tinted
    [52, 360, OBJECT.spring, 0],              // spring -> untinted
    [52, 320, OBJECT.vanish, 0],              // vanish -> untinted
    [52, 280, OBJECT.spike, 0],               // spike -> untinted
    [20, 240, OBJECT.platform, 90],           // moving -> untinted
    [52, 120, OBJECT.platform, MARKER.goal],  // goal -> untinted
  ];
  const synthLevel: SideLevel = {
    id: 403, stage: 3, kind: "climb", rows,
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

  // Verify side4.attach dispatches 401 to LadderPlayController
  side4.dispose();
  const attachedWorld = createWorld(level401.rows);
  side4.attach(attachedWorld, level401, { isMusicEnabled: () => true, isSfxEnabled: () => true }, fake.host);
  assert.ok(attachedWorld.sideMod, "side4.attach must install sideMod for 401");
  assert.equal((attachedWorld.sideMod as { layerCount?: number }).layerCount, 52);
  side4.dispose();
  player.dispose();
});

test("401 replay caps at 256, truncates to last 30 s with fade-in, ends on tonic C, and supports skip/replay UI", async () => {
  // 300 notes -> capped to 256, truncated to 30 s with fade-in, ends on tonic C
  const longRecorded = Array.from({ length: 300 }, (_, i) => ({
    tick: i * 14,
    midi: 64 + (i % 5),
    db: 0,
  }));
  const longReplay = buildFreeReplay(longRecorded);
  assert.ok(longReplay.notes.length <= MAX_RECORDED_NOTES);
  assert.equal(longReplay.totalSec, MAX_REPLAY_SEC);
  assert.equal(longReplay.fadeInSec, TRUNCATED_FADE_IN_SEC);
  assert.equal(longReplay.notes[longReplay.notes.length - 1].midi % 12, 0);

  // Interactive skip & centered replay button flow on clear screen
  const fake = createFakeHost();
  const player = new CloudMusicPlayer(fake.host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  await player.preload();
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
