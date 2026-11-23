// M3.4 §3–4: Generic authored-song helpers (pentatonic colors, chord voicings, avoidance pitch, song replay).
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SKIPPED_REPLAY_DB } from "./theory.ts";
import { REPLAY_BEAT_SEC } from "./replay.ts";
import type { BuiltReplay } from "./replay.ts";
import type { ReplayNote } from "./types.ts";

export type SolfegeName = "do" | "re" | "mi" | "sol" | "la";

export interface SongChordVoicing {
  readonly name: string;
  readonly pcs: readonly number[];
  readonly voicing: readonly number[];
}

export interface SongNoteSpec {
  readonly index: number;
  readonly bar: number;
  readonly beatInBar: number;
  readonly beatOffset: number;
  readonly degree: string;
  readonly solfege: SolfegeName;
  readonly pitch: string;
  readonly midi: number;
  readonly beats: number;
  readonly chord: string;
  readonly thickened: boolean;
}

export interface SongBarSpec {
  readonly bar: number;
  readonly chords: readonly string[];
  readonly thickened: boolean;
}

export interface SongScoreData {
  readonly title: string;
  readonly key: string;
  readonly timeSignature: string;
  readonly bpm: number;
  readonly bars: readonly SongBarSpec[];
  readonly notes: readonly SongNoteSpec[];
}

export const SONG_CHORDS: Record<string, SongChordVoicing> = {
  F:      { name: "F",      pcs: [5, 9, 0],     voicing: [53, 60, 65, 69] },
  Dm:     { name: "Dm",     pcs: [2, 5, 9],     voicing: [50, 57, 62, 65] },
  Bbadd9: { name: "Bbadd9", pcs: [10, 2, 5, 0], voicing: [58, 60, 62, 65] },
  C:      { name: "C",      pcs: [0, 4, 7],     voicing: [48, 60, 64, 67] },
  Dm7:    { name: "Dm7",    pcs: [2, 5, 9, 0],  voicing: [50, 60, 62, 65] },
  Fadd9:  { name: "Fadd9",  pcs: [5, 9, 0, 7],  voicing: [53, 60, 65, 67] },
  Am7:    { name: "Am7",    pcs: [9, 0, 4, 7],  voicing: [57, 60, 64, 67] },
  C7sus4: { name: "C7sus4", pcs: [0, 5, 7, 10], voicing: [48, 58, 65, 67] },
  Gm7:    { name: "Gm7",    pcs: [7, 10, 2, 5], voicing: [55, 58, 62, 65] },
};

export interface NoteVisualColor {
  readonly rgb: readonly [number, number, number];
  readonly hex: string;
  readonly luminance: number;
}

function rgbToColor(r: number, g: number, b: number): NoteVisualColor {
  const hex = `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { rgb: [r, g, b], hex, luminance };
}

/**
 * Pentatonic hues (DEV_SPEC M3.4 §3):
 * do = red, re = orange, mi = yellow, sol = cyan, la = blue.
 * Same degree in different octaves is distinguished by brightness (low octave darker, high octave brighter).
 */
const PENTATONIC_BASE_RGB: Record<SolfegeName, {
  readonly low: readonly [number, number, number];
  readonly mid: readonly [number, number, number];
  readonly high: readonly [number, number, number];
}> = {
  do:  { low: [178, 52, 66],  mid: [228, 86, 98],  high: [255, 148, 156] }, // red
  re:  { low: [190, 96, 30],  mid: [242, 147, 57], high: [255, 192, 118] }, // orange
  mi:  { low: [192, 154, 28], mid: [245, 207, 66], high: [255, 232, 134] }, // yellow
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] }, // cyan
  la:  { low: [59, 98, 196],  mid: [108, 156, 242], high: [164, 198, 255] }, // blue
};

/** Neutral tint for non-main-path clouds (soft cloud-silver). */
export const NEUTRAL_CLOUD_COLOR = rgbToColor(204, 212, 228);

export function colorForSongNote(solfege: SolfegeName, midi: number): NoteVisualColor {
  const entry = PENTATONIC_BASE_RGB[solfege];
  // Low octave (< F4=65) darker, middle octave (65..71) mid, high octave (>= C5=72) brighter.
  const [r, g, b] = midi < 65 ? entry.low : midi >= 72 ? entry.high : entry.mid;
  return rgbToColor(r, g, b);
}

/**
 * Picks a chord tone inside C4–C5 ([60, 72]) avoiding within ±2 semitones of the current melody pitch.
 * Used for non-main-path cloud landings in 402 (DEV_SPEC M3.4 §3: -9 dB, no progress advance).
 */
export function pickAvoidanceChordTone(chordName: string, melodyMidi: number, stepIndex = 0): number {
  const chord = SONG_CHORDS[chordName] ?? SONG_CHORDS.F;
  const inOctave: number[] = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes(((midi % 12) + 12) % 12)) inOctave.push(midi);
  }
  const safe = inOctave.filter(midi => Math.abs(midi - melodyMidi) > 2);
  const pool = safe.length > 0 ? safe : inOctave;
  return pool[((stepIndex % pool.length) + pool.length) % pool.length];
}

/** Picks a single tone from the current chord in C4–C5 for re-landing / stepping back (no advance). */
export function pickRepeatChordTone(chordName: string, stepIndex = 0): number {
  const chord = SONG_CHORDS[chordName] ?? SONG_CHORDS.F;
  const inOctave: number[] = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes(((midi % 12) + 12) % 12)) inOctave.push(midi);
  }
  return inOctave[((stepIndex % inOctave.length) + inOctave.length) % inOctave.length];
}

export const SONG_SKIP_THRESHOLD = 0.4;

export interface SongReplayResult extends BuiltReplay {
  readonly hitCount: number;
  readonly totalNotes: number;
  readonly skipRate: number;
}

/**
 * Builds the 402 clear-screen replay strictly in original score durations at BPM 100:
 * - Hit notes: 0 dB + short reverb
 * - Skipped notes: -12 dB, no reverb
 * - Skip rate > 40% -> title "原曲回放", subtitle "你踩了 X/69 个音"
 * - Otherwise -> title "你的演奏"
 */
export function buildSongReplay(score: Readonly<SongScoreData>, hitIndices: ReadonlySet<number>): SongReplayResult {
  const beatSec = 60 / score.bpm || REPLAY_BEAT_SEC;
  const notes: ReplayNote[] = [];
  let prevBarHalf = "";

  for (const spec of score.notes) {
    const hit = hitIndices.has(spec.index);
    const halfKey = `${spec.bar}:${spec.beatInBar < 2 ? 0 : 1}`;
    const chord = halfKey !== prevBarHalf ? (SONG_CHORDS[spec.chord]?.voicing ?? SONG_CHORDS.F.voicing) : undefined;
    prevBarHalf = halfKey;
    const color = colorForSongNote(spec.solfege, spec.midi).hex;
    notes.push({
      timeSec: spec.beatOffset * beatSec,
      durationSec: spec.beats * beatSec,
      midi: spec.midi,
      db: hit ? 0 : SKIPPED_REPLAY_DB,
      reverb: hit,
      label: spec.solfege,
      color,
      hit,
      chord,
    });
  }

  const last = score.notes[score.notes.length - 1];
  const totalSec = last ? (last.beatOffset + last.beats) * beatSec : 0;
  const totalNotes = score.notes.length;
  const hitCount = score.notes.filter(n => hitIndices.has(n.index)).length;
  const skipRate = totalNotes > 0 ? (totalNotes - hitCount) / totalNotes : 0;
  const highSkip = skipRate > SONG_SKIP_THRESHOLD;

  return {
    notes,
    totalSec,
    fadeInSec: 0,
    title: highSkip ? "原曲回放" : "你的演奏",
    subtitle: highSkip ? `你踩了 ${hitCount}/${totalNotes} 个音` : undefined,
    hitCount,
    totalNotes,
    skipRate,
  };
}

/** Thickening helper for * bars in 402 (+3 dB + weak high octave). */
export function songNoteGain(thickened: boolean, midi: number): {
  readonly melodyDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number } | null;
} {
  if (!thickened) return { melodyDb: 0, octaveDouble: null };
  return { melodyDb: ACCENT_DB, octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB } };
}
