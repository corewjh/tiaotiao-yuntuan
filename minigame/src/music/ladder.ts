// M3.4b §4: Level 403 "Scale Ladder" (音阶天梯) pure music theory & state machine.
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import { cMajorSolfege, FREE_PROGRESSION, goalTonicMidi, sectionForY } from "./harmony.ts";
import type { FreeChordDef, FreeChordName } from "./harmony.ts";
import { REPLAY_BEAT_SEC } from "./replay.ts";
import { colorForSongNote } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";

export const LADDER_CYCLE_LENGTH = 12; // 1 2 3 4 5 6 7 1' 2' 3' 4' 5'
export const LADDER_LAYER_MERGE_Y = 12;
export const LADDER_COMBO_MAX_TICKS = 10;
export const LADDER_COMBO_MIN_STREAK = 3;
export const PASSING_NOTE_BEATS = 0.25; // sixteenth note
export const PASSING_NOTE_SEC = REPLAY_BEAT_SEC * PASSING_NOTE_BEATS; // 0.15 s at BPM 100
export const PASSING_NOTE_DB = -3;

const C_MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;
const PC_TO_DEGREE: Record<number, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7,
};

/** Section starting C-major diatonic offsets: bottom=do(C4), middle=mi(E4), top=sol(G4). */
export const LADDER_SECTION_START_DEGREE: readonly [0, 2, 4] = [0, 2, 4];

/** Degree -> chord fallback table (DEV_SPEC M3.4b §4): 1->C, 2->G, 3->Am, 4->F, 5->C, 6->F, 7->G. */
export const LADDER_DEGREE_CHORD: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7, FreeChordName>> = {
  1: "C",
  2: "G",
  3: "Am",
  4: "F",
  5: "C",
  6: "F",
  7: "G",
};

const CHORD_BY_NAME: Readonly<Record<FreeChordName, FreeChordDef>> = {
  C: FREE_PROGRESSION[0],
  G: FREE_PROGRESSION[1],
  Am: FREE_PROGRESSION[2],
  F: FREE_PROGRESSION[3],
};

export function ladderChordByName(name: FreeChordName): FreeChordDef {
  return CHORD_BY_NAME[name];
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
 * 7-degree color mapping (DEV_SPEC M3.4b §4):
 * 1 red, 2 orange, 3 yellow, 4 green, 5 cyan, 6 blue, 7 purple; higher octave is strictly brighter.
 * Reuses 402's exact 5 colors (do/re/mi/sol/la) and adds fa (green) and si (purple).
 */
export function colorForLadderNote(midi: number): NoteVisualColor {
  const solfege = cMajorSolfege(midi);
  if (midi >= SAMPLE_MAX_MIDI && solfege === "do") {
    // C6 (84): strictly brighter red than C5 (72) while keeping C4/C5 identical to 402.
    const [r, g, b] = [255, 188, 194];
    const hex = `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
    return { rgb: [r, g, b], hex, luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  return colorForSongNote(solfege, midi);
}

export interface LadderLayerNote {
  readonly layer: number;
  readonly slot: number;
  readonly section: 0 | 1 | 2;
  readonly midi: number;
  readonly degree: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly solfege: SolfegeName;
  readonly color: NoteVisualColor;
}

/**
 * Computes the deterministic pitch and visual attributes for a cloud layer:
 * - slot = layer mod 12 maps to 12 ascending C-major scale steps (1..5')
 * - Section 0 starts at C4 (do), Section 1 at E4 (mi), Section 2 at G4 (sol)
 * - Any pitch exceeding C6 (84) drops by octaves until <= C6.
 */
export function ladderNoteForLayer(
  layer: number,
  layerY: number,
  startY: number,
  goalY: number,
): LadderLayerNote {
  const section = sectionForY(layerY, startY, goalY);
  const slot = ((layer % LADDER_CYCLE_LENGTH) + LADDER_CYCLE_LENGTH) % LADDER_CYCLE_LENGTH;
  const startStep = LADDER_SECTION_START_DEGREE[section];
  let midi = cMajorDiatonicToMidi(startStep + slot);
  while (midi > SAMPLE_MAX_MIDI) midi -= 12;
  const degree = cMajorDegree(midi);
  const solfege = cMajorSolfege(midi);
  return {
    layer,
    slot,
    section,
    midi,
    degree,
    solfege,
    color: colorForLadderNote(midi),
  };
}

/**
 * Auto-harmonizer (DEV_SPEC M3.4b §4):
 * - When `forceC` is true (cycle boundary or goal), switches to C.
 * - Otherwise keeps `currentChord` if it already contains `midi`'s pitch class.
 * - Otherwise selects from 1->C, 2->G, 3->Am, 4->F, 5->C, 6->F, 7->G.
 * Guarantees that `midi` is always a chord tone of the returned chord.
 */
export function selectLadderChord(
  currentChord: FreeChordDef | null,
  midi: number,
  forceC = false,
): { readonly chord: FreeChordDef; readonly changed: boolean } {
  if (forceC) {
    const chord = CHORD_BY_NAME.C;
    return { chord, changed: currentChord?.name !== chord.name };
  }
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  if (currentChord && currentChord.chordPcs.includes(pc)) {
    return { chord: currentChord, changed: false };
  }
  const degree = cMajorDegree(midi);
  const next = CHORD_BY_NAME[LADDER_DEGREE_CHORD[degree]];
  return { chord: next, changed: currentChord?.name !== next.name };
}

/**
 * Computes the diatonic passing tone between `prevMidi` and `targetMidi` for a double-jump landing.
 * Returns null when the two pitches are identical or adjacent diatonic degrees (|diff| <= 1).
 */
export function computePassingToneMidi(prevMidi: number | null, targetMidi: number): number | null {
  if (prevMidi === null) return null;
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
  readonly midi: number;
  readonly degree: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly solfege: SolfegeName;
  readonly color: NoteVisualColor;
  readonly chord: FreeChordDef;
  readonly chordChanged: boolean;
  readonly cycleBoundary: boolean;
  readonly thickened: boolean;
  readonly melodyDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number } | null;
  readonly passingMidi: number | null;
}

export interface LadderMusicSnapshot {
  readonly currentChord: FreeChordName | null;
  readonly lastLayer: number | null;
  readonly lastMidi: number | null;
}

/** Stateful music logic for 403 Scale Ladder (deterministic, checkpoint-restorable). */
export class LadderMusicState {
  private readonly startY: number;
  private readonly goalY: number;
  private readonly layerYs: readonly number[];
  private currentChord: FreeChordDef | null = null;
  private lastLayer: number | null = null;
  private lastMidi: number | null = null;

  constructor(startY: number, goalY: number, layerYs: readonly number[]) {
    this.startY = startY;
    this.goalY = goalY;
    this.layerYs = layerYs;
  }

  getChord(): FreeChordDef | null {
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
    this.currentChord = snap.currentChord ? CHORD_BY_NAME[snap.currentChord] : null;
    this.lastLayer = snap.lastLayer;
    this.lastMidi = snap.lastMidi;
  }

  noteForLayer(layer: number): LadderLayerNote {
    const clamped = Math.max(0, Math.min(this.layerYs.length - 1, layer));
    const layerY = this.layerYs[clamped] ?? this.startY;
    return ladderNoteForLayer(layer, layerY, this.startY, this.goalY);
  }

  landLayer(layer: number, doubleJumped = false): LadderLandOutcome {
    const note = this.noteForLayer(layer);
    const cycleBoundary = layer > 0
      && layer % LADDER_CYCLE_LENGTH === 0
      && this.lastLayer !== null
      && this.lastLayer < layer;
    const thickened = cycleBoundary;
    const { chord, changed } = selectLadderChord(this.currentChord, note.midi, cycleBoundary);
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, note.midi) : null;

    this.currentChord = chord;
    this.lastLayer = layer;
    this.lastMidi = note.midi;

    return {
      layer,
      midi: note.midi,
      degree: note.degree,
      solfege: note.solfege,
      color: note.color,
      chord,
      chordChanged: changed,
      cycleBoundary,
      thickened,
      melodyDb: thickened ? ACCENT_DB : 0,
      octaveDouble: thickened ? { midi: note.midi + 12, db: OCTAVE_DOUBLE_DB } : null,
      passingMidi,
    };
  }

  landGoal(doubleJumped = false): LadderLandOutcome {
    const midi = goalTonicMidi(this.lastMidi ?? SAMPLE_MIN_MIDI);
    const { chord, changed } = selectLadderChord(this.currentChord, midi, true);
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, midi) : null;
    const color = colorForLadderNote(midi);

    this.currentChord = chord;
    this.lastLayer = this.layerYs.length - 1;
    this.lastMidi = midi;

    return {
      layer: this.lastLayer,
      midi,
      degree: 1,
      solfege: "do",
      color,
      chord,
      chordChanged: changed,
      cycleBoundary: false,
      thickened: true,
      melodyDb: ACCENT_DB,
      octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB },
      passingMidi,
    };
  }
}
