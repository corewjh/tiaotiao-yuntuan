// M3.4e Chunk 23: Level 401 16-slot chord-tone melody sequence & steady C-Am-F-G accompaniment helpers.
// Replaces M3.4c/M3.4d Scale Ladder phrases, rotation, finale, passing tones, and personal-tempo quantization.
// Zero runtime imports from core or side*.
import { ACCOMP_ARP_DB, ACCOMP_ROOT_DB } from "./accompaniment.ts";
import { cMajorSolfege } from "./harmony.ts";
import { colorForSongNote, resolveChordVoicing } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";

/** Offline layer merge threshold in world units (used by tools/levels/design_side4.ts). */
export const LADDER_LAYER_MERGE_Y = 12;

/** Steady 4-bar accompaniment progression for 401 (does not wait for player). */
export const SLOT_PROGRESSION: readonly (readonly string[])[] = [["C"], ["Am"], ["F"], ["G"]];

/** 16-slot repeating chord-tone index sequence (DEV_SPEC M3.4e Chunk 23 #3). */
export const SLOT_SEQUENCE: readonly number[] = [
  0, 1, 2, 3,
  2, 3, 4, 5,
  4, 5, 6, 5,
  4, 3, 2, 1,
];

export const SLOT_CYCLE_LENGTH = SLOT_SEQUENCE.length; // 16

/** Round crescendo accompaniment levels for rounds 2+ and goal (from M3.4d Chunk 19). */
export const SLOT_CRESCENDO_ROOT_DB = -6;
export const SLOT_CRESCENDO_ARP_DB = -9;

/**
 * 7-degree color mapping (1 red, 2 orange, 3 yellow, 4 green, 5 cyan, 6 blue, 7 purple; higher octave brighter).
 * Used for solfege popups, replay ribbon colors, and fallback layer colors.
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

/** Returns all sorted MIDI chord tones of chordName within [minMidi, maxMidi] (default C4-C6). */
export function chordTonesInRange(
  chordName: string,
  minMidi = SAMPLE_MIN_MIDI,
  maxMidi = SAMPLE_MAX_MIDI,
): number[] {
  const pcs = resolveChordVoicing(chordName).pcs;
  const tones: number[] = [];
  for (let midi = minMidi; midi <= maxMidi; midi++) {
    if (pcs.includes(((midi % 12) + 12) % 12)) tones.push(midi);
  }
  return tones;
}

/** Returns the highest root pitch of chordName <= maxMidi (C->C6=84, Am->A5=81, F->F5=77, G->G5=79). */
export function highestChordRootInRange(
  chordName: string,
  minMidi = SAMPLE_MIN_MIDI,
  maxMidi = SAMPLE_MAX_MIDI,
): number {
  const rootPc = resolveChordVoicing(chordName).pcs[0] ?? 0;
  for (let midi = maxMidi; midi >= minMidi; midi--) {
    if (((midi % 12) + 12) % 12 === rootPc) return midi;
  }
  return maxMidi;
}

/** Accompaniment root/arpeggio dB levels by 16-slot round (rounds 0-1: -9/-12 dB; rounds 2+ & goal: -6/-9 dB). */
export function slotAccompanimentLevels(round: number, isGoal = false): {
  readonly rootDb: number;
  readonly arpDb: number;
} {
  if (isGoal || round >= 2) {
    return { rootDb: SLOT_CRESCENDO_ROOT_DB, arpDb: SLOT_CRESCENDO_ARP_DB };
  }
  return { rootDb: ACCOMP_ROOT_DB, arpDb: ACCOMP_ARP_DB };
}

export interface SlotNoteOutcome {
  readonly landingIndex: number;
  readonly round: number;
  readonly slot: number;
  readonly r: number;
  readonly chord: string;
  readonly midi: number;
  readonly solfege: SolfegeName;
  readonly color: NoteVisualColor;
  readonly melodyDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number } | null;
  readonly levels: { readonly rootDb: number; readonly arpDb: number };
}

/**
 * Resolves the melody pitch, round 2+ high-octave doubling (<= C6 only), and accompaniment crescendo level
 * for the given 0-based landing index and active accompaniment chord at the sounding timestamp.
 */
export function resolveSlotNote(landingIndex: number, chordName: string): SlotNoteOutcome {
  const safeIdx = Math.max(0, Math.floor(landingIndex));
  const round = Math.floor(safeIdx / SLOT_CYCLE_LENGTH);
  const slot = safeIdx % SLOT_CYCLE_LENGTH;
  const r = SLOT_SEQUENCE[slot];
  const tones = chordTonesInRange(chordName);
  const midi = tones[Math.min(r, tones.length - 1)] ?? SAMPLE_MIN_MIDI;
  const octaveDouble = round >= 1 && midi + 12 <= SAMPLE_MAX_MIDI
    ? { midi: midi + 12, db: OCTAVE_DOUBLE_DB }
    : null;
  return {
    landingIndex: safeIdx,
    round,
    slot,
    r,
    chord: chordName,
    midi,
    solfege: cMajorSolfege(midi),
    color: colorForLadderNote(midi),
    melodyDb: 0,
    octaveDouble,
    levels: slotAccompanimentLevels(round, false),
  };
}

export interface GoalSlotOutcome {
  readonly chord: string;
  readonly midi: number;
  readonly solfege: SolfegeName;
  readonly color: NoteVisualColor;
  readonly melodyDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number };
  readonly levels: { readonly rootDb: number; readonly arpDb: number };
}

/** Resolves the 401 goal note: highest root of active chord <= C6, thickened (+3 dB + octave double in C4-C6). */
export function resolveGoalSlotNote(chordName: string): GoalSlotOutcome {
  const midi = highestChordRootInRange(chordName);
  const doubleMidi = midi + 12 <= SAMPLE_MAX_MIDI ? midi + 12 : midi - 12;
  return {
    chord: chordName,
    midi,
    solfege: cMajorSolfege(midi),
    color: colorForLadderNote(midi),
    melodyDb: ACCENT_DB,
    octaveDouble: { midi: doubleMidi, db: OCTAVE_DOUBLE_DB },
    levels: slotAccompanimentLevels(0, true),
  };
}
