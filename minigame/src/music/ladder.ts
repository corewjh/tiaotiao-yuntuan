// M3.4b §4 / M3.4c Chunk 14: Level 401 "Scale Ladder" (音阶天梯) pure music theory & state machine.
// Alternating A/B sequence phrases (12 layers per round, all starting at C4), fixed layer-pair chords,
// cycle-boundary and goal thickening, and perfect-4th+ (5 semitone) double-jump passing tones.
// Zero runtime imports from core or side*.
import { ACCOMP_DB, ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import { cMajorSolfege } from "./harmony.ts";
import { MAX_RECORDED_NOTES, MAX_REPLAY_SEC, REPLAY_BEAT_SEC, TRUNCATED_FADE_IN_SEC } from "./replay.ts";
import type { BuiltReplay } from "./replay.ts";
import { colorForSongNote } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";
import type { ReplayBassEvent, ReplayNote } from "./types.ts";

export const LADDER_CYCLE_LENGTH = 12; // slots 0..11 per round
export const LADDER_LAYER_MERGE_Y = 12;
export const LADDER_COMBO_MAX_TICKS = 10;
export const LADDER_COMBO_MIN_STREAK = 3;
export const LADDER_REPEAT_NORMAL_MAX = 2; // 1st-2nd same-layer landings: normal
export const LADDER_REPEAT_ORNAMENT_MAX = 6; // 3rd-6th: 0.25 beat, -6 dB ornament; 7th+: silent in replay
export const LADDER_REPEAT_ORNAMENT_DB = -6;
export const LADDER_FALL_DECAY1_DB = -6; // 2nd-3rd consecutive downward fall: -6 dB, 0.5 beat
export const LADDER_FALL_DECAY2_DB = -9; // 4th+ consecutive downward fall: -9 dB, 0.25 beat
export const LADDER_ROUND_BREATH_BEATS = 1; // 1-beat breath rest after each round's last note
export const LADDER_GOAL_BEATS = 2;
export const LADDER_BASS_FIFTH_DB = -12; // beat 2 fifth at -12 dB (rounds 0-1)
export const LADDER_CRESCENDO_ROOT_DB = -6; // M3.4d Chunk 19: rounds 2-3 & finale root at -6 dB
export const LADDER_CRESCENDO_FIFTH_DB = -9; // M3.4d Chunk 19: rounds 2-3 & finale fifth at -9 dB
export const PASSING_NOTE_MIN_SEMITONES = 5; // perfect 4th or wider (M3.4c Chunk 14)
export const PASSING_NOTE_BEATS = 0.25; // sixteenth note
export const PASSING_NOTE_SEC = REPLAY_BEAT_SEC * PASSING_NOTE_BEATS; // 0.15 s at BPM 100
export const PASSING_NOTE_DB = -3;
export const LADDER_FINALE_NOTES: readonly [number, number, number] = [72, 76, 79]; // 1' 3' 5' (C5, E5, G5)
export const LADDER_GOAL_MIDI = 84; // 1'' (C6) (M3.4d Chunk 17)

const C_MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;
const PC_TO_DEGREE: Record<number, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7,
};

export type LadderVariant = "A" | "B" | "C";
export type LadderChordName = "C" | "G" | "G7" | "Am" | "F";

export interface LadderChordDef {
  readonly name: LadderChordName;
  /** Root pitch class (0 = C, 5 = F, 7 = G, 9 = A). */
  readonly rootPc: number;
  /** Fifth pitch class (7 = G, 0 = C, 2 = D, 4 = E). */
  readonly fifthPc: number;
  /** Bass root MIDI for accompaniment (C3–A3 range). */
  readonly bassRootMidi: number;
  /** Bass fifth MIDI for 2-beat replay accompaniment (root + 7 semitones). */
  readonly bassFifthMidi: number;
  /** Chord tones as pitch classes (0..11). */
  readonly chordPcs: readonly number[];
  /** Live accompaniment voicing with lowest voice on the chord root. */
  readonly voicing: readonly number[];
}

export const LADDER_CHORDS: Readonly<Record<LadderChordName, LadderChordDef>> = {
  C:  { name: "C",  rootPc: 0, fifthPc: 7, bassRootMidi: 48, bassFifthMidi: 55, chordPcs: [0, 4, 7],     voicing: [48, 60, 64, 67] },
  G:  { name: "G",  rootPc: 7, fifthPc: 2, bassRootMidi: 55, bassFifthMidi: 62, chordPcs: [7, 11, 2],    voicing: [55, 59, 62, 67] },
  G7: { name: "G7", rootPc: 7, fifthPc: 2, bassRootMidi: 55, bassFifthMidi: 62, chordPcs: [7, 11, 2, 5], voicing: [55, 59, 62, 65] },
  Am: { name: "Am", rootPc: 9, fifthPc: 4, bassRootMidi: 57, bassFifthMidi: 64, chordPcs: [9, 0, 4],     voicing: [57, 60, 64, 69] },
  F:  { name: "F",  rootPc: 5, fifthPc: 0, bassRootMidi: 53, bassFifthMidi: 60, chordPcs: [5, 9, 0],     voicing: [53, 57, 60, 65] },
};

/**
 * M3.4d Chunk 17 three 12-slot phrases in C major (1 = C4 = 60, 1' = C5 = 72, 1'' = C6 = 84):
 * - A (3rds sequence):  1 3 | 2 4 | 3 5 | 4 6 | 5 7 | 6 1'
 * - B (arpeggio rise):  1 5 | 3 6 | 4 1' | 5 2' | 6 3' | 4' 5'
 * - C (descending):     1' 6 | 5 3 | 4 2 | 3 1 | 2 7 | 1 3
 */
export const LADDER_PHRASES: Readonly<Record<LadderVariant, readonly number[]>> = {
  A: [60, 64, 62, 65, 64, 67, 65, 69, 67, 71, 69, 72],
  B: [60, 67, 64, 69, 65, 72, 67, 74, 69, 76, 77, 79],
  C: [72, 69, 67, 64, 65, 62, 64, 60, 62, 71, 60, 64],
};

/** Fixed layer-pair chords for slots (0,1), (2,3), (4,5), (6,7), (8,9), (10,11). */
export const LADDER_PAIR_CHORDS: Readonly<Record<LadderVariant, readonly LadderChordName[]>> = {
  A: ["C", "G7", "C", "F", "G", "Am"],
  B: ["C", "Am", "F", "G", "Am", "G7"],
  C: ["Am", "C", "G7", "C", "G", "C"],
};

/** Round rotation order (M3.4d Chunk 17): round 0 -> A, 1 -> C, 2 -> B, 3 -> C. */
export const LADDER_ROUND_ROTATION: readonly LadderVariant[] = ["A", "C", "B", "C"];

export function ladderVariantForRound(round: number): LadderVariant {
  const idx = ((Math.floor(round) % LADDER_ROUND_ROTATION.length) + LADDER_ROUND_ROTATION.length)
    % LADDER_ROUND_ROTATION.length;
  return LADDER_ROUND_ROTATION[idx];
}

export function ladderChordByName(name: LadderChordName): LadderChordDef {
  return LADDER_CHORDS[name];
}

/** Converts a C-major diatonic step index (0 = C4, 7 = C5, 14 = C6) to MIDI. */
export function cMajorDiatonicToMidi(step: number): number {
  const oct = Math.floor(step / 7);
  const deg = ((step % 7) + 7) % 7;
  return SAMPLE_MIN_MIDI + oct * 12 + C_MAJOR_OFFSETS[deg];
}

/** Converts a C-major MIDI pitch to its diatonic step index (0 = C4 = 60). */
export function midiToCMajorDiatonic(midi: number): number {
  const rounded = Math.round(midi);
  const oct = Math.floor((rounded - SAMPLE_MIN_MIDI) / 12);
  const pc = ((rounded % 12) + 12) % 12;
  const deg = (PC_TO_DEGREE[pc] ?? 1) - 1;
  return oct * 7 + deg;
}

/** C-major scale degree (1..7) for a MIDI pitch. */
export function cMajorDegree(midi: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return PC_TO_DEGREE[pc] ?? 1;
}

/**
 * 7-degree color mapping:
 * 1 red, 2 orange, 3 yellow, 4 green, 5 cyan, 6 blue, 7 purple; higher octave is strictly brighter.
 * Reuses 402's exact 5 colors (do/re/mi/sol/la) and adds fa (green) and si (purple).
 */
export function colorForLadderNote(midi: number): NoteVisualColor {
  const solfege = cMajorSolfege(midi);
  if (midi >= SAMPLE_MAX_MIDI && solfege === "do") {
    const [r, g, b] = [255, 188, 194];
    const hex = `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
    return { rgb: [r, g, b], hex, luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  return colorForSongNote(solfege, midi);
}

export interface LadderLayerNote {
  readonly layer: number;
  readonly round: number;
  readonly variant: LadderVariant;
  readonly slot: number;
  readonly midi: number;
  readonly degree: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly solfege: SolfegeName;
  readonly chord: LadderChordDef;
  readonly color: NoteVisualColor;
  readonly isFinale: boolean;
  readonly isGoal: boolean;
}

/**
 * Computes the deterministic pitch, chord, and color for a cloud layer (M3.4d Chunk 17):
 * - If `climbLayerCount` is provided (default 51 for 1-1's 52 layers):
 *   - The last 3 climb layers (`climbLayerCount - 3 .. climbLayerCount - 1`) play finale 1' 3' 5' (C5, E5, G5) with chord C.
 *   - Layer >= `climbLayerCount` (goal) plays 1'' (C6 = 84) with chord C.
 * - Earlier layers rotate rounds as A -> C -> B -> C (12 layers per round, slots 0..11, pair chords).
 */
export function ladderNoteForLayer(layer: number, climbLayerCount?: number): LadderLayerNote {
  const safeLayer = Math.max(0, Math.floor(layer));
  const round = Math.floor(safeLayer / LADDER_CYCLE_LENGTH);
  const slot = safeLayer % LADDER_CYCLE_LENGTH;
  const variant = ladderVariantForRound(round);

  if (climbLayerCount !== undefined && safeLayer >= climbLayerCount) {
    const midi = LADDER_GOAL_MIDI;
    return {
      layer: safeLayer,
      round,
      variant,
      slot,
      midi,
      degree: 1,
      solfege: "do",
      chord: LADDER_CHORDS.C,
      color: colorForLadderNote(midi),
      isFinale: false,
      isGoal: true,
    };
  }

  if (climbLayerCount !== undefined && climbLayerCount >= 3 && safeLayer >= climbLayerCount - 3) {
    const finaleIdx = safeLayer - (climbLayerCount - 3);
    const midi = LADDER_FINALE_NOTES[finaleIdx];
    return {
      layer: safeLayer,
      round,
      variant,
      slot,
      midi,
      degree: cMajorDegree(midi),
      solfege: cMajorSolfege(midi),
      chord: LADDER_CHORDS.C,
      color: colorForLadderNote(midi),
      isFinale: true,
      isGoal: false,
    };
  }

  const midi = LADDER_PHRASES[variant][slot];
  const pairIndex = Math.floor(slot / 2);
  const chord = LADDER_CHORDS[LADDER_PAIR_CHORDS[variant][pairIndex]];
  return {
    layer: safeLayer,
    round,
    variant,
    slot,
    midi,
    degree: cMajorDegree(midi),
    solfege: cMajorSolfege(midi),
    chord,
    color: colorForLadderNote(midi),
    isFinale: false,
    isGoal: false,
  };
}

/**
 * Computes the diatonic passing tone for a double-jump landing (M3.4c Chunk 14):
 * - Only inserted when |targetMidi - prevMidi| >= 5 semitones (perfect 4th or wider).
 * - Always picks a C-major scale neighbor strictly between prevMidi and targetMidi.
 */
export function computePassingToneMidi(prevMidi: number | null, targetMidi: number): number | null {
  if (prevMidi === null) return null;
  if (Math.abs(targetMidi - prevMidi) < PASSING_NOTE_MIN_SEMITONES) return null;
  const dPrev = midiToCMajorDiatonic(prevMidi);
  const dTarget = midiToCMajorDiatonic(targetMidi);
  const diff = dTarget - dPrev;
  if (Math.abs(diff) <= 1) return null;
  const passingStep = dTarget - Math.sign(diff);
  let midi = cMajorDiatonicToMidi(passingStep);
  while (midi > SAMPLE_MAX_MIDI) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}

/** Returns accompaniment root/fifth dB levels for a round or finale (M3.4d Chunk 19 crescendo). */
export function ladderAccompanimentLevels(round: number, isFinaleOrGoal = false): {
  readonly rootDb: number;
  readonly fifthDb: number;
} {
  if (isFinaleOrGoal || round >= 2) {
    return { rootDb: LADDER_CRESCENDO_ROOT_DB, fifthDb: LADDER_CRESCENDO_FIFTH_DB };
  }
  return { rootDb: ACCOMP_DB, fifthDb: LADDER_BASS_FIFTH_DB };
}

export interface LadderLandOutcome {
  readonly layer: number | null;
  readonly round: number | null;
  readonly slot: number | null;
  readonly midi: number;
  readonly degree: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly solfege: SolfegeName;
  readonly color: NoteVisualColor;
  readonly chord: LadderChordDef;
  readonly chordChanged: boolean;
  readonly cycleBoundary: boolean;
  readonly thickened: boolean;
  readonly melodyDb: number;
  readonly accompDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number } | null;
  readonly passingMidi: number | null;
}

export interface LadderMusicSnapshot {
  readonly currentChord: LadderChordName | null;
  readonly lastLayer: number | null;
  readonly lastMidi: number | null;
}

/** Stateful music logic for 401 Scale Ladder (deterministic, checkpoint-restorable). */
export class LadderMusicState {
  private readonly layerCount: number;
  private readonly climbLayerCount: number;
  private currentChord: LadderChordDef | null = null;
  private lastLayer: number | null = null;
  private lastMidi: number | null = null;

  constructor(layerCount: number, climbLayerCount?: number) {
    this.layerCount = Math.max(1, layerCount);
    this.climbLayerCount = climbLayerCount ?? Math.max(0, this.layerCount - 1);
  }

  getChord(): LadderChordDef | null {
    return this.currentChord;
  }

  getLastLayer(): number | null {
    return this.lastLayer;
  }

  getLastMidi(): number | null {
    return this.lastMidi;
  }

  snapshot(): LadderMusicSnapshot {
    return {
      currentChord: this.currentChord?.name ?? null,
      lastLayer: this.lastLayer,
      lastMidi: this.lastMidi,
    };
  }

  restore(snap?: LadderMusicSnapshot) {
    if (!snap) {
      this.currentChord = null;
      this.lastLayer = null;
      this.lastMidi = null;
      return;
    }
    this.currentChord = snap.currentChord ? LADDER_CHORDS[snap.currentChord] : null;
    this.lastLayer = snap.lastLayer;
    this.lastMidi = snap.lastMidi;
  }

  noteForLayer(layer: number): LadderLayerNote {
    return ladderNoteForLayer(layer, this.climbLayerCount);
  }

  landLayer(layer: number, doubleJumped = false): LadderLandOutcome {
    const note = this.noteForLayer(layer);
    const cycleBoundary = !note.isFinale
      && !note.isGoal
      && layer > 0
      && note.slot === 0
      && this.lastLayer !== null
      && this.lastLayer < layer;
    const thickened = cycleBoundary;
    // M3.4d Chunk 17: cycle boundaries use their variant's first chord (e.g. Am for C), still thickened.
    const chord = note.chord;
    const chordChanged = this.currentChord?.name !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, note.midi) : null;
    // M3.4d Chunk 19: rounds 2 & 3 (B and second C) add weak high-octave doubling when <= C6 (84).
    const inCrescendoRound = !note.isFinale && !note.isGoal && (note.round === 2 || note.round === 3);
    const wantsHighOctave = thickened || inCrescendoRound;
    const accompDb = ladderAccompanimentLevels(note.round, note.isFinale || note.isGoal).rootDb;

    this.currentChord = chord;
    this.lastLayer = layer;
    this.lastMidi = note.midi;

    return {
      layer,
      round: note.round,
      slot: note.slot,
      midi: note.midi,
      degree: note.degree,
      solfege: note.solfege,
      color: note.color,
      chord,
      chordChanged,
      cycleBoundary,
      thickened,
      melodyDb: thickened ? ACCENT_DB : 0,
      accompDb,
      octaveDouble: wantsHighOctave && note.midi + 12 <= SAMPLE_MAX_MIDI
        ? { midi: note.midi + 12, db: OCTAVE_DOUBLE_DB }
        : null,
      passingMidi,
    };
  }

  landGoal(doubleJumped = false): LadderLandOutcome {
    const midi = LADDER_GOAL_MIDI; // 1'' (C6 = 84)
    const chord = LADDER_CHORDS.C;
    const chordChanged = this.currentChord?.name !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, midi) : null;
    const color = colorForLadderNote(midi);
    const goalLayer = this.layerCount - 1;
    const accompDb = ladderAccompanimentLevels(Math.floor(goalLayer / LADDER_CYCLE_LENGTH), true).rootDb;

    this.currentChord = chord;
    this.lastLayer = goalLayer;
    this.lastMidi = midi;

    return {
      layer: goalLayer,
      round: Math.floor(goalLayer / LADDER_CYCLE_LENGTH),
      slot: goalLayer % LADDER_CYCLE_LENGTH,
      midi,
      degree: 1,
      solfege: "do",
      color,
      chord,
      chordChanged,
      cycleBoundary: false,
      thickened: true,
      melodyDb: ACCENT_DB,
      accompDb,
      // Keep octave thickening within C4-C6 sample ceiling (double C5 under C6).
      octaveDouble: { midi: midi - 12, db: OCTAVE_DOUBLE_DB },
      passingMidi,
    };
  }
}

export interface LadderRecordedEvent {
  readonly tick: number;
  readonly layer: number;
  readonly round: number;
  readonly slot: number;
  readonly midi: number;
  readonly db: number;
  readonly chordName: LadderChordName;
  isCombo?: boolean;
  readonly isFlyover?: boolean;
  readonly isPassing?: boolean;
  readonly isFinale?: boolean;
  readonly isGoal?: boolean;
  readonly label?: string;
  readonly color?: string;
}

/** Computes the median of a non-empty numeric array, or null when empty. */
export function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Quantizes an ordinary landing interval against the player's median interval `m` (M3.4d Chunk 18). */
export function quantizeOrdinaryBeats(dtTicks: number, medianTicks: number): 0.5 | 1 | 2 {
  if (dtTicks < 0.75 * medianTicks) return 0.5;
  if (dtTicks < 1.5 * medianTicks) return 1;
  return 2;
}

/**
 * M3.4d Chunk 18: Personal-tempo quantized replay builder for 401 Scale Ladder.
 * - Computes median interval `m` of ordinary landings (excluding combo, passing, spring flyover).
 *   Ordinary landing duration: < 0.75m -> 0.5 beat, < 1.5m -> 1 beat, >= 1.5m -> 2 beats.
 * - Combo jumps & spring flyovers -> 0.5 beat; passing tones -> 0.25 beat deducted from preceding note slot.
 * - Does not pad to full bars; inserts a 1-beat breath rest after each round's final note.
 * - Same-layer consecutive repeats: 1st–2nd normal, 3rd–6th -> 0.25 beat / -6 dB ornament, 7th+ silent in replay.
 * - Consecutive downward falls (layer < prevLayer): 2nd–3rd -> -6 dB / 0.5 beat, 4th+ -> -9 dB / 0.25 beat;
 *   resets to normal once climbing upward.
 * - Goal note -> 2 beats.
 * - 2-beat bass accompaniment (beat 1 root, beat 2 fifth); BPM 100, cap 256 notes, max 30 s with fade-in.
 */
export function buildLadderReplay(recorded: readonly LadderRecordedEvent[]): BuiltReplay {
  if (recorded.length === 0) {
    const rootChord = LADDER_CHORDS.C;
    return {
      notes: [{
        timeSec: 0,
        durationSec: LADDER_GOAL_BEATS * REPLAY_BEAT_SEC,
        midi: LADDER_GOAL_MIDI,
        db: 0,
        hit: true,
        label: "do",
        color: colorForLadderNote(LADDER_GOAL_MIDI).hex,
      }],
      bassEvents: [
        { timeSec: 0, midi: rootChord.bassRootMidi, db: ACCOMP_DB, role: "root", chord: "C" },
        { timeSec: REPLAY_BEAT_SEC, midi: rootChord.bassFifthMidi, db: LADDER_BASS_FIFTH_DB, role: "fifth", chord: "C" },
      ],
      totalSec: LADDER_GOAL_BEATS * REPLAY_BEAT_SEC,
      fadeInSec: 0,
      title: "你的演奏",
    };
  }

  // Step 1: Collect consecutive landing intervals for median calculation (excluding combo, passing, spring flyover).
  const landingIndices: number[] = [];
  for (let i = 0; i < recorded.length; i++) {
    if (!recorded[i].isPassing) landingIndices.push(i);
  }
  const landingDtByIndex = new Map<number, number>();
  const ordinaryIntervals: number[] = [];
  for (let k = 0; k < landingIndices.length - 1; k++) {
    const curIdx = landingIndices[k];
    const nextIdx = landingIndices[k + 1];
    const cur = recorded[curIdx];
    const next = recorded[nextIdx];
    const dt = Math.max(1, next.tick - cur.tick);
    landingDtByIndex.set(curIdx, dt);
    if (!cur.isCombo && !cur.isFlyover && !cur.isPassing) {
      ordinaryIntervals.push(dt);
    }
  }
  const medianTicks = computeMedian(ordinaryIntervals) ?? 15;

  // Step 2: Classify every event (same-layer repeat ornament/silence, consecutive fall decay, quantized beats).
  interface PreparedItem {
    readonly ev: LadderRecordedEvent;
    readonly beats: number;
    readonly db: number;
    readonly addBreathAfter: boolean;
  }

  const prepared: PreparedItem[] = [];
  let lastLandingLayer: number | null = null;
  let sameLayerRun = 0;
  let fallStreak = 0;

  // Pre-compute next kept non-passing landing lookahead by running classification first on landings.
  interface ClassifiedLanding {
    readonly index: number;
    readonly ev: LadderRecordedEvent;
    readonly beats: number;
    readonly db: number;
    readonly silent: boolean;
  }
  const classifiedByIndex = new Map<number, ClassifiedLanding>();
  const soundingLandings: ClassifiedLanding[] = [];

  for (const idx of landingIndices) {
    const ev = recorded[idx];
    if (lastLandingLayer === null) {
      sameLayerRun = 1;
      fallStreak = 0;
    } else if (ev.layer === lastLandingLayer) {
      sameLayerRun++;
    } else if (ev.layer < lastLandingLayer) {
      sameLayerRun = 1;
      fallStreak++;
    } else {
      sameLayerRun = 1;
      fallStreak = 0;
    }
    lastLandingLayer = ev.layer;

    // Same-layer 7th+ landing: silent in replay.
    if (sameLayerRun > LADDER_REPEAT_ORNAMENT_MAX) {
      classifiedByIndex.set(idx, { index: idx, ev, beats: 0, db: ev.db, silent: true });
      continue;
    }

    let beats: number;
    let db = ev.db;

    if (ev.isGoal) {
      beats = LADDER_GOAL_BEATS;
    } else if (sameLayerRun > LADDER_REPEAT_NORMAL_MAX) {
      // 3rd-6th same-layer repeat: 1/4 beat, -6 dB ornament
      beats = 0.25;
      db = ev.db + LADDER_REPEAT_ORNAMENT_DB;
    } else if (fallStreak >= 4) {
      // 4th+ consecutive downward fall: -9 dB, 1/4 beat
      beats = 0.25;
      db = ev.db + LADDER_FALL_DECAY2_DB;
    } else if (fallStreak >= 2) {
      // 2nd-3rd consecutive downward fall: -6 dB, 1/2 beat
      beats = 0.5;
      db = ev.db + LADDER_FALL_DECAY1_DB;
    } else if (ev.isCombo || ev.isFlyover) {
      beats = 0.5;
    } else {
      const dt = landingDtByIndex.get(idx);
      beats = dt !== undefined ? quantizeOrdinaryBeats(dt, medianTicks) : 1;
    }

    const item: ClassifiedLanding = { index: idx, ev, beats, db, silent: false };
    classifiedByIndex.set(idx, item);
    soundingLandings.push(item);
  }

  // Map each sounding landing index to the next sounding landing (for round-end 1-beat breath detection).
  const nextSoundingByIndex = new Map<number, ClassifiedLanding | null>();
  for (let k = 0; k < soundingLandings.length; k++) {
    nextSoundingByIndex.set(soundingLandings[k].index, soundingLandings[k + 1] ?? null);
  }

  for (let i = 0; i < recorded.length; i++) {
    const ev = recorded[i];
    if (ev.isPassing) {
      const nextLanding = classifiedByIndex.get(i + 1);
      if (!nextLanding || nextLanding.silent) continue;
      prepared.push({ ev, beats: PASSING_NOTE_BEATS, db: ev.db, addBreathAfter: false });
      continue;
    }
    const cls = classifiedByIndex.get(i);
    if (!cls || cls.silent) continue;
    const nextSound = nextSoundingByIndex.get(i) ?? null;
    const sameLayerFollows = nextSound !== null && nextSound.ev.layer === ev.layer;
    const addBreathAfter = !ev.isGoal
      && !ev.isFinale
      && nextSound !== null
      && !sameLayerFollows
      && (ev.slot === LADDER_CYCLE_LENGTH - 1 || nextSound.ev.round > ev.round || Boolean(nextSound.ev.isFinale));
    prepared.push({ ev, beats: cls.beats, db: cls.db, addBreathAfter });
  }

  const capped = prepared.length > MAX_RECORDED_NOTES
    ? prepared.slice(prepared.length - MAX_RECORDED_NOTES)
    : prepared;

  // Step 3: Lay out notes on beat timeline (passing notes deducted from preceding slot; 1-beat breath after round end).
  const rawNotes: ReplayNote[] = [];
  const chordTimeline: { readonly beat: number; readonly chordName: LadderChordName; readonly round: number; readonly isFinale: boolean }[] = [];
  let cursorBeat = 0;

  for (const item of capped) {
    const { ev, beats, db, addBreathAfter } = item;
    if (ev.isPassing) {
      const startBeat = rawNotes.length > 0 ? Math.max(0, cursorBeat - PASSING_NOTE_BEATS) : cursorBeat;
      if (rawNotes.length === 0) cursorBeat += PASSING_NOTE_BEATS;
      rawNotes.push({
        timeSec: startBeat * REPLAY_BEAT_SEC,
        durationSec: PASSING_NOTE_BEATS * REPLAY_BEAT_SEC,
        midi: ev.midi,
        db,
        hit: true,
        label: ev.label ?? cMajorSolfege(ev.midi),
        color: ev.color ?? colorForLadderNote(ev.midi).hex,
      });
      continue;
    }

    chordTimeline.push({ beat: cursorBeat, chordName: ev.chordName, round: ev.round, isFinale: Boolean(ev.isFinale || ev.isGoal) });
    const roundOctaveDouble = !ev.isFinale && !ev.isGoal && (ev.round === 2 || ev.round === 3)
      && ev.midi + 12 <= SAMPLE_MAX_MIDI
      ? { midi: ev.midi + 12, db: OCTAVE_DOUBLE_DB }
      : null;
    rawNotes.push({
      timeSec: cursorBeat * REPLAY_BEAT_SEC,
      durationSec: beats * REPLAY_BEAT_SEC,
      midi: ev.midi,
      db,
      hit: true,
      octaveDouble: roundOctaveDouble,
      label: ev.label ?? cMajorSolfege(ev.midi),
      color: ev.color ?? colorForLadderNote(ev.midi).hex,
    });
    cursorBeat += beats;
    if (addBreathAfter) {
      cursorBeat += LADDER_ROUND_BREATH_BEATS;
    }
  }

  rawNotes.sort((a, b) => a.timeSec - b.timeSec);

  // Step 4: Build 2-beat bass accompaniment along the chord timeline with round crescendo:
  // rounds 0-1: root -9 dB / fifth -12 dB; rounds 2-3 & finale/goal: root -6 dB / fifth -9 dB.
  const rawBass: ReplayBassEvent[] = [];
  const totalBeats = cursorBeat;
  let chordIdx = 0;
  for (let beat = 0; beat < totalBeats - 1e-6; beat += 1) {
    while (chordIdx + 1 < chordTimeline.length && chordTimeline[chordIdx + 1].beat <= beat + 1e-6) {
      chordIdx++;
    }
    const active = chordTimeline[chordIdx];
    const chord = LADDER_CHORDS[active?.chordName ?? "C"];
    const levels = ladderAccompanimentLevels(active?.round ?? 0, Boolean(active?.isFinale));
    const isRootBeat = beat % 2 === 0;
    rawBass.push({
      timeSec: beat * REPLAY_BEAT_SEC,
      midi: isRootBeat ? chord.bassRootMidi : chord.bassFifthMidi,
      db: isRootBeat ? levels.rootDb : levels.fifthDb,
      role: isRootBeat ? "root" : "fifth",
      chord: chord.name,
    });
  }

  // Step 5: Truncate to last 30 s with fade-in when total duration > 30 s.
  let notes = rawNotes;
  let bassEvents = rawBass;
  let totalSec = totalBeats * REPLAY_BEAT_SEC;
  let fadeInSec = 0;
  if (totalSec > MAX_REPLAY_SEC) {
    const cutoff = totalSec - MAX_REPLAY_SEC;
    notes = rawNotes
      .filter(n => n.timeSec >= cutoff - 1e-6)
      .map(n => ({ ...n, timeSec: Math.max(0, n.timeSec - cutoff) }));
    bassEvents = rawBass
      .filter(b => b.timeSec >= cutoff - 1e-6)
      .map(b => ({ ...b, timeSec: Math.max(0, b.timeSec - cutoff) }));
    totalSec = MAX_REPLAY_SEC;
    fadeInSec = TRUNCATED_FADE_IN_SEC;
  }

  return { notes, bassEvents, totalSec, fadeInSec, title: "你的演奏" };
}
