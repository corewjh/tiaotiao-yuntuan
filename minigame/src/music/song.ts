// M3.4 / M3.4f: Generic authored-song helpers (pentatonic colors, chord voicings, avoidance pitch, song replay, thickening).
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB } from "./theory.ts";
import { REPLAY_BEAT_SEC } from "./replay.ts";
import type { BuiltReplay } from "./replay.ts";
import type { ReplayNote } from "./types.ts";

export type SolfegeName = "do" | "re" | "mi" | "fa" | "sol" | "la" | "si";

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

const ROOT_PC: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

const CHORD_INTERVALS: Record<string, readonly number[]> = {
  "":      [0, 4, 7],
  m:       [0, 3, 7],
  "7":     [0, 4, 7, 10],
  maj7:    [0, 4, 7, 11],
  m7:      [0, 3, 7, 10],
  add9:    [0, 4, 7, 2],
  madd9:   [0, 3, 7, 2],
  sus4:    [0, 5, 7],
  "7sus4": [0, 5, 7, 10],
  sus2:    [0, 2, 7],
  dim:     [0, 3, 6],
  dim7:    [0, 3, 6, 9],
  aug:     [0, 4, 8],
  "6":     [0, 4, 7, 9],
  m6:      [0, 3, 7, 9],
};

/** Parses any standard chord symbol into pitch classes + a root-bass voicing (or null if invalid). */
export function parseChordVoicing(name: string): SongChordVoicing | null {
  const preset = SONG_CHORDS[name];
  if (preset) return preset;
  const match = /^([A-G][#b]?)(.*)$/.exec(name.trim());
  if (!match) return null;
  const rootPc = ROOT_PC[match[1]];
  const intervals = CHORD_INTERVALS[match[2]];
  if (rootPc === undefined || !intervals) return null;
  const pcs = [...new Set(intervals.map(iv => (rootPc + iv) % 12))];
  const bass = 48 + rootPc; // C3..B3 root bass
  const upper = pcs.map(pc => {
    const midi = 60 + pc;
    return midi <= bass ? midi + 12 : midi;
  }).sort((a, b) => a - b);
  return { name, pcs, voicing: [bass, ...upper] };
}

export function resolveChordVoicing(name: string): SongChordVoicing {
  return parseChordVoicing(name) ?? SONG_CHORDS.F;
}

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
 * Diatonic hues (DEV_SPEC M3.4 §3 + M3.4b §4):
 * do = red, re = orange, mi = yellow, fa = green, sol = cyan, la = blue, si = purple.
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
  fa:  { low: [50, 148, 86],  mid: [90, 196, 126], high: [152, 234, 178] }, // green
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] }, // cyan
  la:  { low: [59, 98, 196],  mid: [108, 156, 242], high: [164, 198, 255] }, // blue
  si:  { low: [122, 74, 186], mid: [166, 118, 226], high: [208, 174, 252] }, // purple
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
  const chord = resolveChordVoicing(chordName);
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
  const chord = resolveChordVoicing(chordName);
  const inOctave: number[] = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes(((midi % 12) + 12) % 12)) inOctave.push(midi);
  }
  return inOctave[((stepIndex % inOctave.length) + inOctave.length) % inOctave.length];
}

export const SONG_SKIP_THRESHOLD = 0.4; // TODO(verify)

export interface SongReplayResult extends BuiltReplay {
  readonly hitCount: number;
  readonly totalNotes: number;
  readonly skipRate: number;
}

/**
 * Builds the 402 clear-screen replay strictly in original score durations at BPM 100 (M3.4d behavior):
 * - Hit / spring-flown notes: 0 dB + short reverb
 * - Skipped notes: silent rest (melody omitted, duration preserved, chord accompaniment plays normally)
 * - Skip rate > 40% -> title "原曲回放", subtitle "你奏出了 X/69 个音"
 * - Otherwise -> title "你的演奏"
 */
export function buildSongReplay(score: Readonly<SongScoreData>, hitIndices: ReadonlySet<number>): SongReplayResult {
  const beatSec = 60 / score.bpm || REPLAY_BEAT_SEC;
  const notes: ReplayNote[] = [];
  let prevBarHalf = "";

  for (const spec of score.notes) {
    const hit = hitIndices.has(spec.index);
    const halfKey = `${spec.bar}:${spec.beatInBar < 2 ? 0 : 1}`;
    const chord = halfKey !== prevBarHalf ? resolveChordVoicing(spec.chord).voicing : undefined;
    prevBarHalf = halfKey;
    const color = colorForSongNote(spec.solfege, spec.midi).hex;
    notes.push({
      timeSec: spec.beatOffset * beatSec,
      durationSec: spec.beats * beatSec,
      midi: spec.midi,
      db: 0,
      reverb: hit,
      label: spec.solfege,
      color,
      hit,
      rest: !hit,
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
    subtitle: highSkip ? `你奏出了 ${hitCount}/${totalNotes} 个音` : undefined,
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
