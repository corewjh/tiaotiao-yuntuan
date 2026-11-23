// M3.4b §4 / M3.4c Chunk 14: Level 401 "Scale Ladder" (音阶天梯) pure music theory & state machine.
// Alternating A/B sequence phrases (12 layers per round, all starting at C4), fixed layer-pair chords,
// cycle-boundary and goal thickening, and perfect-4th+ (5 semitone) double-jump passing tones.
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import { cMajorSolfege } from "./harmony.ts";
import { REPLAY_BEAT_SEC } from "./replay.ts";
import { colorForSongNote } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";

export const LADDER_CYCLE_LENGTH = 12; // slots 0..11 per round
export const LADDER_LAYER_MERGE_Y = 12;
export const LADDER_COMBO_MAX_TICKS = 10;
export const LADDER_COMBO_MIN_STREAK = 3;
export const PASSING_NOTE_MIN_SEMITONES = 5; // perfect 4th or wider (M3.4c Chunk 14)
export const PASSING_NOTE_BEATS = 0.25; // sixteenth note
export const PASSING_NOTE_SEC = REPLAY_BEAT_SEC * PASSING_NOTE_BEATS; // 0.15 s at BPM 100
export const PASSING_NOTE_DB = -3;
export const LADDER_GOAL_MIDI = 72; // 1' (C5)

const C_MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;
const PC_TO_DEGREE: Record<number, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7,
};

export type LadderVariant = "A" | "B";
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
 * M3.4c Chunk 14 alternating 12-slot phrases in C major (1 = C4 = 60, 1' = C5 = 72):
 * - A (3rds sequence, rounds 0, 2, 4...): 1 3 2 4 3 5 4 6 5 7 6 1'
 * - B (arpeggio rise, rounds 1, 3, 5...): 1 5 3 6 4 1' 5 2' 6 3' 4' 5'
 */
export const LADDER_PHRASES: Readonly<Record<LadderVariant, readonly number[]>> = {
  A: [60, 64, 62, 65, 64, 67, 65, 69, 67, 71, 69, 72],
  B: [60, 67, 64, 69, 65, 72, 67, 74, 69, 76, 77, 79],
};

/** Fixed layer-pair chords for slots (0,1), (2,3), (4,5), (6,7), (8,9), (10,11). */
export const LADDER_PAIR_CHORDS: Readonly<Record<LadderVariant, readonly LadderChordName[]>> = {
  A: ["C", "G7", "C", "F", "G", "Am"],
  B: ["C", "Am", "F", "G", "Am", "G7"],
};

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
}

/**
 * Computes the deterministic pitch, chord, and color for a cloud layer (M3.4c Chunk 14):
 * - round = floor(layer / 12): even rounds use phrase A, odd rounds use phrase B (no section shift).
 * - slot = layer mod 12 reads the phrase note; pair = floor(slot / 2) selects the fixed layer-pair chord.
 */
export function ladderNoteForLayer(layer: number): LadderLayerNote {
  const safeLayer = Math.max(0, Math.floor(layer));
  const round = Math.floor(safeLayer / LADDER_CYCLE_LENGTH);
  const slot = safeLayer % LADDER_CYCLE_LENGTH;
  const variant: LadderVariant = round % 2 === 0 ? "A" : "B";
  const midi = LADDER_PHRASES[variant][slot];
  const pairIndex = Math.floor(slot / 2);
  const chord = LADDER_CHORDS[LADDER_PAIR_CHORDS[variant][pairIndex]];
  const degree = cMajorDegree(midi);
  const solfege = cMajorSolfege(midi);
  return {
    layer: safeLayer,
    round,
    variant,
    slot,
    midi,
    degree,
    solfege,
    chord,
    color: colorForLadderNote(midi),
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
  private currentChord: LadderChordDef | null = null;
  private lastLayer: number | null = null;
  private lastMidi: number | null = null;

  constructor(layerCount: number) {
    this.layerCount = Math.max(1, layerCount);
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
    return ladderNoteForLayer(layer);
  }

  landLayer(layer: number, doubleJumped = false): LadderLandOutcome {
    const note = this.noteForLayer(layer);
    const cycleBoundary = layer > 0
      && note.slot === 0
      && this.lastLayer !== null
      && this.lastLayer < layer;
    const thickened = cycleBoundary;
    const chord = cycleBoundary ? LADDER_CHORDS.C : note.chord;
    const chordChanged = this.currentChord?.name !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, note.midi) : null;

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
      octaveDouble: thickened ? { midi: note.midi + 12, db: OCTAVE_DOUBLE_DB } : null,
      passingMidi,
    };
  }

  landGoal(doubleJumped = false): LadderLandOutcome {
    const midi = LADDER_GOAL_MIDI; // 1' (C5 = 72)
    const chord = LADDER_CHORDS.C;
    const chordChanged = this.currentChord?.name !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, midi) : null;
    const color = colorForLadderNote(midi);
    const goalLayer = this.layerCount - 1;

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
      octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB },
      passingMidi,
    };
  }
}
