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
export const LADDER_MAX_SAME_LAYER_REPEAT = 2; // M3.4c Chunk 15
export const LADDER_BASS_FIFTH_DB = -12; // M3.4c Chunk 15: beat 2 fifth at -12 dB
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
      octaveDouble: thickened && note.midi + 12 <= SAMPLE_MAX_MIDI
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
  readonly isPassing?: boolean;
  readonly isGoal?: boolean;
  readonly label?: string;
  readonly color?: string;
}

/**
 * M3.4c Chunk 15: Fixed-beat quantized replay builder for 401 Scale Ladder.
 * - Ignores real landing tick intervals:
 *   - Normal landing: 1 beat
 *   - Combo jump (3+ consecutive within 10 ticks) / spring flyover: 0.5 beat
 *   - Passing tone: 0.25 beat deducted from the end of the preceding note's slot (keeps beat grid aligned)
 *   - Round ending (slot 11, last landing before entering a higher round, or goal): 2 beats
 * - Deduplicates consecutive landings on the same layer to at most 2 (downward jumps kept).
 * - Generates a 2-beat aligned bass accompaniment timeline: beat 1 = chord root (-9 dB), beat 2 = chord fifth (-12 dB).
 * - BPM 100, capped at MAX_RECORDED_NOTES (256), truncated to last 30 s with fade-in when longer.
 */
export function buildLadderReplay(recorded: readonly LadderRecordedEvent[]): BuiltReplay {
  // Step 1: Deduplicate consecutive same-layer landings to at most LADDER_MAX_SAME_LAYER_REPEAT (2).
  // Downward jumps change layer so they are preserved. Passing notes stay paired with their landing.
  const deduped: LadderRecordedEvent[] = [];
  let lastLayer: number | null = null;
  let sameLayerRun = 0;
  for (let i = 0; i < recorded.length; i++) {
    const ev = recorded[i];
    if (ev.isPassing) {
      // Keep passing note only if a following non-passing landing exists and won't be dropped.
      const next = recorded[i + 1];
      if (!next || next.isPassing || (next.layer === lastLayer && sameLayerRun >= LADDER_MAX_SAME_LAYER_REPEAT)) {
        continue;
      }
      deduped.push(ev);
      continue;
    }
    if (ev.layer === lastLayer) {
      sameLayerRun++;
      if (sameLayerRun > LADDER_MAX_SAME_LAYER_REPEAT) continue;
    } else {
      lastLayer = ev.layer;
      sameLayerRun = 1;
    }
    deduped.push(ev);
  }

  const capped = deduped.length > MAX_RECORDED_NOTES
    ? deduped.slice(deduped.length - MAX_RECORDED_NOTES)
    : deduped;

  if (capped.length === 0) {
    const rootChord = LADDER_CHORDS.C;
    return {
      notes: [{
        timeSec: 0,
        durationSec: 2 * REPLAY_BEAT_SEC,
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
      totalSec: 2 * REPLAY_BEAT_SEC,
      fadeInSec: 0,
      title: "你的演奏",
    };
  }

  // Helper to locate the next non-passing landing after index `i`.
  const nextLandingAfter = (idx: number): LadderRecordedEvent | null => {
    for (let j = idx + 1; j < capped.length; j++) {
      if (!capped[j].isPassing) return capped[j];
    }
    return null;
  };

  // Step 2: Assign fixed quantized beats (0.25, 0.5, 1, 2) on a strict beat grid.
  const rawNotes: ReplayNote[] = [];
  const chordTimeline: { readonly beat: number; readonly chordName: LadderChordName }[] = [];
  let cursorBeat = 0;

  for (let i = 0; i < capped.length; i++) {
    const ev = capped[i];
    if (ev.isPassing) {
      // Deduct 0.25 beat from the preceding note's time slot so the target landing stays on the beat grid.
      const startBeat = rawNotes.length > 0 ? Math.max(0, cursorBeat - PASSING_NOTE_BEATS) : cursorBeat;
      if (rawNotes.length === 0) cursorBeat += PASSING_NOTE_BEATS;
      rawNotes.push({
        timeSec: startBeat * REPLAY_BEAT_SEC,
        durationSec: PASSING_NOTE_BEATS * REPLAY_BEAT_SEC,
        midi: ev.midi,
        db: ev.db,
        hit: true,
        label: ev.label ?? cMajorSolfege(ev.midi),
        color: ev.color ?? colorForLadderNote(ev.midi).hex,
      });
      continue;
    }

    const nextLanding = nextLandingAfter(i);
    const sameLayerFollows = nextLanding !== null && nextLanding.layer === ev.layer;
    const isRoundEnd = Boolean(ev.isGoal)
      || (!sameLayerFollows && (ev.slot === LADDER_CYCLE_LENGTH - 1 || (nextLanding !== null && nextLanding.round > ev.round)));
    const beats = isRoundEnd ? 2 : ev.isCombo ? 0.5 : 1;

    chordTimeline.push({ beat: cursorBeat, chordName: ev.chordName });
    rawNotes.push({
      timeSec: cursorBeat * REPLAY_BEAT_SEC,
      durationSec: beats * REPLAY_BEAT_SEC,
      midi: ev.midi,
      db: ev.db,
      hit: true,
      label: ev.label ?? cMajorSolfege(ev.midi),
      color: ev.color ?? colorForLadderNote(ev.midi).hex,
    });
    cursorBeat += beats;
  }

  // Keep melody events sorted chronologically (a passing note placed at cursorBeat - 0.25 sits after its predecessor).
  rawNotes.sort((a, b) => a.timeSec - b.timeSec);

  // Step 3: Build 2-beat bass accompaniment along the chord timeline:
  // beat 0, 2, 4... -> current chord root (-9 dB); beat 1, 3, 5... -> current chord fifth (-12 dB).
  const rawBass: ReplayBassEvent[] = [];
  const totalBeats = cursorBeat;
  let chordIdx = 0;
  for (let beat = 0; beat < totalBeats - 1e-6; beat += 1) {
    while (chordIdx + 1 < chordTimeline.length && chordTimeline[chordIdx + 1].beat <= beat + 1e-6) {
      chordIdx++;
    }
    const activeChordName = chordTimeline[chordIdx]?.chordName ?? "C";
    const chord = LADDER_CHORDS[activeChordName];
    const isRootBeat = beat % 2 === 0;
    rawBass.push({
      timeSec: beat * REPLAY_BEAT_SEC,
      midi: isRootBeat ? chord.bassRootMidi : chord.bassFifthMidi,
      db: isRootBeat ? ACCOMP_DB : LADDER_BASS_FIFTH_DB,
      role: isRootBeat ? "root" : "fifth",
      chord: chord.name,
    });
  }

  // Step 4: Truncate to last 30 s with fade-in when total duration > 30 s.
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
