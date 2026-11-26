// M3.4f / M3.4g / M3.5: Cloud Song Muse-aligned music box engine (pure logic, zero core/side* runtime imports).
// All numeric parameters are design proposals: TODO(verify).
import { colorForSongNote } from "./harmony.ts";
import type { NoteVisualColor, SolfegeName } from "./harmony.ts";
import {
  CHORD_VOICINGS, degreeForMidiInProfile, F_BASS_ALL_PENTATONIC, getLevelMusicProfile,
  getMoodMusicProfile, isCloudSongMoodId, isInProfileScale, MOOD_MUSIC_PROFILE,
  moodIdForLegacyLevel, profileSolfegeForMidi,
} from "./profiles.ts";
import type { CloudSongMoodId, LevelMusicProfile, SongChordName } from "./profiles.ts";
import type { BuiltReplay } from "./replay.ts";
import { ACCENT_DB, midiToName, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import type { ReplayBassEvent, ReplayNote, ReplayPadEvent } from "./types.ts";

/** Bass root / fifth accompaniment gains in dB (shared by end-of-run & custom BGM song builder). TODO(verify) */
export const ACCOMP_ROOT_DB = -9;
export const ACCOMP_ARP_DB = -12;

/** C major pentatonic pitch classes: C=0, D=2, E=4, G=7, A=9 (never F=5 or B=11). */
export const PENTATONIC_PCS: readonly number[] = [0, 2, 4, 7, 9];

/** C4–C6 pentatonic (11 notes, used by M3.4f A/B/C and C6-cap mode). TODO(verify) */
export const MUSIC_BOX_PENTATONIC: readonly number[] = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

/** C4–A6 Muse pentatonic (15 notes: groups 4, 5, 6 up to A6=93 via playbackRate). TODO(verify) */
export const MUSIC_BOX_PENTATONIC_MUSE: readonly number[] = [
  60, 62, 64, 67, 69, // Group 4: C4 D4 E4 G4 A4
  72, 74, 76, 79, 81, // Group 5: C5 D5 E5 G5 A5
  84, 86, 88, 91, 93, // Group 6: C6 D6 E6 G6 A6
];

export const MUSE_MAX_MIDI_A6 = 93; // A6 (TODO(verify))
export const MUSE_MAX_MIDI_C6 = SAMPLE_MAX_MIDI; // C6 = 84 (TODO(verify))

/** Configurable 3-segment octave mapping for Muse Mode M (level height trisected into groups 4, 5, 6). TODO(verify) */
export const MUSE_OCTAVE_SEGMENTS: readonly [number, number, number] = [4, 5, 6];

/** Mode A 3-segment bands (M3.4f comparison mode). TODO(verify) */
export const MUSIC_BOX_BANDS: readonly (readonly number[])[] = [
  [60, 62, 64, 67, 69], // Seg 1: C4–A4
  [72, 74, 76, 79, 81], // Seg 2: C5–A5
  [76, 79, 81, 84],     // Seg 3: E5–C6
];

/** Mode C octave lookup by segment for the 5 pentatonic degrees [C, D, E, G, A] strictly within C4–C6. TODO(verify) */
const MODE_C_BANDS: readonly (readonly number[])[] = [
  [60, 62, 64, 67, 69],
  [72, 74, 76, 79, 81],
  [84, 74, 76, 79, 81],
];

const PENTATONIC_SOLFEGE: readonly SolfegeName[] = ["do", "re", "mi", "sol", "la"];
const PENTATONIC_DEGREE_NAMES: readonly string[] = ["C", "D", "E", "G", "A"];

/**
 * Muse color palette (DEV_SPEC M3.4g Chunk 33 #1, TODO(verify)):
 * 0 C = 天蓝 (Sky Blue), 1 D = 薄荷绿 (Mint Green), 2 E = 暖黄 (Warm Yellow),
 * 3 G = 橙 (Orange), 4 A = 粉 (Pink).
 */
export interface MuseDegreeVisual {
  readonly degree: number; // 0..4
  readonly noteLetter: string;
  readonly solfege: SolfegeName;
  readonly colorName: string;
  readonly rgb: readonly [number, number, number];
  readonly hex: string;
}

export const MUSE_DEGREE_COLORS: readonly MuseDegreeVisual[] = [
  { degree: 0, noteLetter: "C", solfege: "do",  colorName: "天蓝",   rgb: [94, 184, 248],  hex: "#5eb8f8" },
  { degree: 1, noteLetter: "D", solfege: "re",  colorName: "薄荷绿", rgb: [96, 214, 168],  hex: "#60d6a8" },
  { degree: 2, noteLetter: "E", solfege: "mi",  colorName: "暖黄",   rgb: [248, 212, 92],  hex: "#f8d45c" },
  { degree: 3, noteLetter: "G", solfege: "sol", colorName: "橙",     rgb: [248, 152, 74],  hex: "#f8984a" },
  { degree: 4, noteLetter: "A", solfege: "la",  colorName: "粉",     rgb: [244, 130, 178], hex: "#f482b2" },
];

/** 403 Tempo & snap grid constants (BPM 116; 32nd ≈ 65 ms, 16th ≈ 129 ms, 8th ≈ 259 ms). TODO(verify) */
export const MUSIC_BOX_BPM = 116;
export const MUSIC_BOX_BEAT_SEC = 60 / MUSIC_BOX_BPM;
export const MUSIC_BOX_EIGHTH_SEC = MUSIC_BOX_BEAT_SEC / 2;
export const MUSIC_BOX_16TH_SEC = MUSIC_BOX_BEAT_SEC / 4;
export const MUSIC_BOX_32ND_SEC = MUSIC_BOX_BEAT_SEC / 8;

/** On-beat reward tolerance (<= 40 ms to nearest 16th grid point -> +3 dB + upper pentatonic 3rd at -6 dB). TODO(verify) */
export const MUSIC_BOX_ON_BEAT_TOLERANCE_SEC = 0.04;
export const MUSIC_BOX_THIRD_DB = -6;

/** Vanishing cloud short-note envelope & level (live: ~120 ms -6 dB; end-of-run song: 180 ms -3 dB + reverb + click). TODO(verify) */
export const MUSIC_BOX_VANISH_DURATION_SEC = 0.12;
export const MUSIC_BOX_VANISH_FADE_SEC = 0.04;
export const MUSIC_BOX_VANISH_ONBEAT_FADE_SEC = 0.07;
export const MUSIC_BOX_VANISH_DB = -6;
export const MUSIC_BOX_SONG_VANISH_DURATION_SEC = 0.18;
export const MUSIC_BOX_SONG_VANISH_FADE_SEC = 0.06;
export const MUSIC_BOX_SONG_VANISH_DB = -3;

/** Spring cloud ascending pentatonic arpeggio (4 notes, 70 ms stagger, follows spring jump height ~104). TODO(verify) */
export const MUSIC_BOX_SPRING_ARP_COUNT = 4;
export const MUSIC_BOX_SPRING_STAGGER_SEC = 0.07;
export const MUSIC_BOX_SPRING_JUMP_HEIGHT = 104;

/** Same-cloud repeat anti-noise attenuation (-3 dB per repeat, floor -12 dB). TODO(verify) */
export const MUSIC_BOX_REPEAT_STEP_DB = -3;
export const MUSIC_BOX_REPEAT_MIN_DB = -12;

/** Muse ambient floor, per-layer root pluck, echo & BGM levels (403 only). TODO(verify) */
export const MUSIC_BOX_BGM_BASE_VOL = 0.55;
export const MUSIC_BOX_BGM_ATTEN_DB = -12;
export const MUSIC_BOX_DRONE_MIDIS: readonly number[] = [48]; // C3 tonic drone (Muse Chunk 33 #5)
export const MUSIC_BOX_DRONE_DB = -18;
export const MUSIC_BOX_LAYER_ROOT_MIDI = 48; // C3 pluck on each new highest cloud row
export const MUSIC_BOX_LAYER_ROOT_DB = -15;
export const MUSIC_BOX_LAYER_ROOT_DURATION_SEC = 0.22;
export const MUSIC_BOX_DELAY_SEC = MUSIC_BOX_BEAT_SEC * 0.75; // dotted eighth at 116 BPM ≈ 0.388 s
export const MUSIC_BOX_DELAY_FEEDBACK = 0.25;
export const MUSIC_BOX_DELAY_WET_DB = -12;

export type MusicBoxPitchMode = "M" | "A" | "B" | "C";
export type MusicBoxOctaveCap = "A6" | "C6";
export type MusicBoxSnapMode = "off" | "32nd" | "16th";
export type MusicBoxBgmMode = "original" | "-12db" | "mute";
export type MusicBoxIvBassMode = "F" | "A";
export type MusicBoxCloudKind = "normal" | "vanish" | "spring";

export interface MusicBoxSettings {
  pitchMode: MusicBoxPitchMode;
  octaveCap: MusicBoxOctaveCap;
  snapMode: MusicBoxSnapMode;
  bgmMode: MusicBoxBgmMode;
  droneEnabled: boolean;
  echoEnabled: boolean;
  ivBassMode: MusicBoxIvBassMode;
}

/** Muse-aligned default switches for Level 403 (DEV_SPEC M3.4g Chunks 33–34). TODO(verify) */
export function createDefaultMusicBoxSettings(): MusicBoxSettings {
  return {
    pitchMode: "M",
    octaveCap: "A6",
    snapMode: "16th",
    bgmMode: "mute",
    droneEnabled: true,
    echoEnabled: true,
    ivBassMode: "F",
  };
}

export function maxMidiForCap(cap: MusicBoxOctaveCap): number {
  return cap === "C6" ? MUSE_MAX_MIDI_C6 : MUSE_MAX_MIDI_A6;
}

export function pentatonicPoolForCap(cap: MusicBoxOctaveCap, profile?: LevelMusicProfile): readonly number[] {
  if (profile) return cap === "C6" ? profile.scalePoolC6 : profile.scalePoolA6;
  return cap === "C6" ? MUSIC_BOX_PENTATONIC : MUSIC_BOX_PENTATONIC_MUSE;
}

export function isPentatonicPc(midi: number): boolean {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return PENTATONIC_PCS.includes(pc);
}

export function isPentatonicInRange(midi: number, maxMidi = SAMPLE_MAX_MIDI): boolean {
  return midi >= SAMPLE_MIN_MIDI && midi <= maxMidi && isPentatonicPc(midi);
}

export function resolveMusicBoxProgress(y: number, startY: number, goalY: number): number {
  const span = Math.max(1, startY - goalY);
  return Math.max(0, Math.min(1, (startY - y) / span));
}

export function resolveMusicBoxSegment(progress: number): 0 | 1 | 2 {
  if (progress < 1 / 3) return 0;
  if (progress < 2 / 3) return 1;
  return 2;
}

/** Deterministic integer hash mapping cloud row index to pentatonic degree 0..4 (C, D, E, G, A). */
export function hashRowToPentatonicDegree(rowIndex: number): number {
  let h = (rowIndex + 1) * 2654435761;
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  h = (h >>> 16) ^ h;
  return ((h % 5) + 5) % 5;
}

/**
 * Assigns a fixed pentatonic degree 0..4 (C, D, E, G, A) to every landable cloud in 403
 * (normal=0, vanish=1, spring=3) sorted bottom-to-top then left-to-right, guaranteeing
 * adjacent clouds never share the same color/degree (DEV_SPEC M3.4g Chunk 33 #1).
 */
export function assignMuseCloudDegrees(rows: readonly (readonly number[])[]): Map<number, number> {
  const clouds: { rowIndex: number; x: number; y: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const type = rows[i][2];
    if (type === 0 || type === 1 || type === 3) {
      clouds.push({ rowIndex: i, x: rows[i][0], y: rows[i][1] });
    }
  }
  clouds.sort((a, b) => b.y - a.y || a.x - b.x || a.rowIndex - b.rowIndex);
  const map = new Map<number, number>();
  let prevDeg = -1;
  for (const c of clouds) {
    let deg = hashRowToPentatonicDegree(c.rowIndex);
    if (deg === prevDeg) deg = (deg + 1) % 5;
    map.set(c.rowIndex, deg);
    prevDeg = deg;
  }
  return map;
}

/** Returns the Muse color metadata for a pentatonic MIDI note or degree (0..4). */
export function museColorForDegree(degree: number): MuseDegreeVisual {
  return MUSE_DEGREE_COLORS[((degree % 5) + 5) % 5];
}

export function pentatonicDegreeForMidi(midi: number): number {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  const idx = PENTATONIC_PCS.indexOf(pc);
  return idx >= 0 ? idx : 0;
}

export function museColorForMidi(midi: number, profile?: LevelMusicProfile): MuseDegreeVisual {
  const deg = profile ? degreeForMidiInProfile(midi, profile) : pentatonicDegreeForMidi(midi);
  return museColorForDegree(deg);
}

export function museMidiForDegreeAndOctave(degree: number, octave: number, cap: MusicBoxOctaveCap = "A6"): number {
  const deg = ((degree % 5) + 5) % 5;
  let midi = (octave + 1) * 12 + PENTATONIC_PCS[deg];
  const maxMidi = maxMidiForCap(cap);
  while (midi > maxMidi) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}

/**
 * M3.5d Chunk 52 #4 (Hark 补, TODO(verify)): Key- and chord-aware harmony note strictly within the stage's pentatonic scale:
 * 1) Picks the lowest pitch > midi in the stage pentatonic pool (<= cap) belonging to chordName's triad.
 * 2) If none exists, picks the 2nd scale tone above midi (wrapping down an octave within the pool if above cap).
 * Never emits any pitch outside profile.scalePcs.
 */
export function resolveProfileHarmony(
  midi: number,
  profile: LevelMusicProfile,
  chordName?: SongChordName,
  cap: MusicBoxOctaveCap = "A6",
): number {
  const pool = pentatonicPoolForCap(cap, profile);
  const chord = CHORD_VOICINGS[chordName ?? profile.chords[0]];
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[i];
    if (candidate > midi && chord.pcs.includes(((candidate % 12) + 12) % 12)) {
      return candidate;
    }
  }
  // Fallback: 2nd scale tone above midi inside the stage's pentatonic pool
  let idx = pool.findIndex(m => m >= midi);
  if (idx < 0) idx = pool.length - 1;
  if (idx + 2 < pool.length) return pool[idx + 2];
  // Near top of range (e.g. G6 / A6): pick highest lower chord tone in pool, or 2nd degree an octave down
  for (let i = pool.length - 1; i >= 0; i--) {
    const candidate = pool[i];
    if (candidate < midi && chord.pcs.includes(((candidate % 12) + 12) % 12)) {
      return candidate;
    }
  }
  return pool[Math.max(0, idx - 3)];
}

/**
 * Resolves the upper-third harmony note strictly within C major pentatonic (never F=5 or B=11):
 * C -> E (+4), D -> G (+5, replaces F), E -> G (+3), G -> C' (+5, replaces B), A -> C' (+3).
 * When a stage profile is provided (M3.5d Chunk 52), delegates to resolveProfileHarmony().
 */
export function resolvePentatonicThird(
  midi: number,
  cap: MusicBoxOctaveCap = "A6",
  profile?: LevelMusicProfile,
  chordName?: SongChordName,
): number {
  if (profile) return resolveProfileHarmony(midi, profile, chordName, cap);
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  const delta = pc === 0 ? 4 : pc === 2 ? 5 : pc === 4 ? 3 : pc === 7 ? 5 : pc === 9 ? 3 : 4;
  let third = midi + delta;
  const maxMidi = maxMidiForCap(cap);
  while (third > maxMidi) third -= 12;
  while (third < SAMPLE_MIN_MIDI) third += 12;
  return third;
}

/** M3.6d Chunk 65: Fixed compatibility value stored for octaveLayer (ignored on read; pitch comes from mood's registerMidis). */
export const FIXED_REGISTER_OCTAVE_LAYER: 0 | 1 | 2 = 1;

/** Resolves a degree (0..4) strictly inside `profile.registerMidis`, respecting octaveCap. */
export function midiForDegreeInMood(
  degree: number,
  profile: LevelMusicProfile,
  cap: MusicBoxOctaveCap = "A6",
): number {
  const deg = ((Math.round(degree) % 5) + 5) % 5;
  let midi = profile.registerMidis[deg];
  const maxMidi = maxMidiForCap(cap);
  while (midi > maxMidi) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}

/** Projects any MIDI pitch onto its matching scale degree inside `profile.registerMidis`. */
export function projectMidiToMoodRegister(
  midi: number,
  profile: LevelMusicProfile,
  cap: MusicBoxOctaveCap = "A6",
): number {
  const deg = degreeForMidiInProfile(midi, profile);
  return midiForDegreeInMood(deg, profile, cap);
}

/** Resolves the base pentatonic MIDI note for pitch mode M / A / B / C (M3.6d: Mode M uses mood's fixed registerMidis, ignoring height). */
export function resolveMusicBoxPitch(params: {
  readonly mode: MusicBoxPitchMode;
  readonly x: number;
  readonly y: number;
  readonly rowIndex: number;
  readonly startY: number;
  readonly goalY: number;
  readonly viewWidth?: number;
  readonly octaveCap?: MusicBoxOctaveCap;
  readonly fixedDegree?: number;
  readonly profile?: LevelMusicProfile;
}): number {
  const viewWidth = params.viewWidth ?? 128;
  const cap = params.octaveCap ?? "A6";
  const profile = params.profile ?? getLevelMusicProfile(401);

  if (params.mode === "M") {
    // M3.6d Chunk 65: Pitch is strictly bound to the active mood's 5-note registerMidis; height does not affect pitch.
    const deg = ((params.fixedDegree !== undefined ? params.fixedDegree : hashRowToPentatonicDegree(params.rowIndex)) % 5 + 5) % 5;
    return midiForDegreeInMood(deg, profile, cap);
  }

  const progress = resolveMusicBoxProgress(params.y, params.startY, params.goalY);
  const seg = resolveMusicBoxSegment(progress);

  if (params.mode === "B") {
    const pool = profile.scalePoolC6;
    const idx = Math.min(pool.length - 1, Math.floor(progress * pool.length));
    return pool[idx];
  }

  if (params.mode === "C") {
    const deg = hashRowToPentatonicDegree(params.rowIndex);
    return MODE_C_BANDS[seg][deg];
  }

  // Mode A (legacy M3.4f comparison mode): 3 height segments, horizontal position left-to-right picks within the segment band.
  const rawBand = params.profile
    ? [...profile.registerMidis].map(m => (m > SAMPLE_MAX_MIDI ? m - 12 : m)).sort((a, b) => a - b)
    : MUSIC_BOX_BANDS[seg];
  const xNorm = Math.max(0, Math.min(1, params.x / Math.max(1, viewWidth)));
  const bin = Math.min(rawBand.length - 1, Math.floor(xNorm * rawBand.length));
  return rawBand[bin];
}

export function musicBoxSolfege(midi: number): SolfegeName {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  switch (pc) {
    case 0: return "do";
    case 2: return "re";
    case 4: return "mi";
    case 7: return "sol";
    case 9: return "la";
    default: return "do";
  }
}

/** Debug Mode C cloud color (hashed pentatonic degree + octave brightness). */
export function colorForMusicBoxRow(rowIndex: number, y: number, startY: number, goalY: number): NoteVisualColor {
  const progress = resolveMusicBoxProgress(y, startY, goalY);
  const seg = resolveMusicBoxSegment(progress);
  const deg = hashRowToPentatonicDegree(rowIndex);
  const midi = MODE_C_BANDS[seg][deg];
  return colorForSongNote(PENTATONIC_SOLFEGE[deg], midi);
}

/**
 * Resolves the anti-noise repeat pitch & attenuation when landing repeatedly on the same cloud:
 * - streak 0 (first hit): root, 0 dB
 * - streak >= 1: -3 dB per repeat down to -12 dB; alternates root and upper fifth (locked to C pentatonic <= cap).
 */
export function resolveMusicBoxRepeat(
  baseMidi: number,
  repeatStreak: number,
  cap: MusicBoxOctaveCap = "C6",
  profile?: LevelMusicProfile,
): { readonly midi: number; readonly dbDelta: number } {
  if (repeatStreak <= 0) return { midi: baseMidi, dbDelta: 0 };
  const dbDelta = Math.max(MUSIC_BOX_REPEAT_MIN_DB, MUSIC_BOX_REPEAT_STEP_DB * repeatStreak);
  if (repeatStreak % 2 === 0) return { midi: baseMidi, dbDelta };

  const maxMidi = maxMidiForCap(cap);
  const pool = pentatonicPoolForCap(cap, profile);
  const exactFifth = baseMidi + 7;
  const fifthInScale = profile
    ? isInProfileScale(exactFifth, profile, maxMidi)
    : isPentatonicInRange(exactFifth, maxMidi);
  if (fifthInScale) return { midi: exactFifth, dbDelta };
  const idx = pool.indexOf(baseMidi);
  if (idx >= 0 && idx + 3 < pool.length) {
    return { midi: pool[idx + 3], dbDelta };
  }
  const lowerIdx = Math.max(0, (idx >= 0 ? idx : 0) - 2);
  return { midi: pool[lowerIdx], dbDelta };
}

/**
 * Resolves up to 4 ascending pentatonic notes starting at baseMidi, capped by octaveCap (A6 or C6).
 * When apexOctave is provided (spring jump bounce height), ensures the last note lands in apexOctave
 * whenever the bounce reaches a higher octave layer (DEV_SPEC M3.4g Chunk 33 #7).
 */
export function resolveSpringArpeggio(
  baseMidi: number,
  cap: MusicBoxOctaveCap = "C6",
  apexOctave?: number,
  profile?: LevelMusicProfile,
): readonly number[] {
  const pool = pentatonicPoolForCap(cap, profile);
  let startIdx = pool.indexOf(baseMidi);
  if (startIdx < 0) {
    startIdx = 0;
    let best = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const dist = Math.abs(pool[i] - baseMidi);
      if (dist < best) {
        best = dist;
        startIdx = i;
      }
    }
  }

  let endIdx = Math.min(pool.length - 1, startIdx + MUSIC_BOX_SPRING_ARP_COUNT - 1);
  if (apexOctave !== undefined) {
    const maxMidi = maxMidiForCap(cap);
    const apexMinMidi = Math.min(maxMidi, (apexOctave + 1) * 12);
    const apexFirstIdx = pool.findIndex(m => m >= apexMinMidi);
    if (apexFirstIdx > endIdx) {
      endIdx = apexFirstIdx;
    }
  }

  const span = endIdx - startIdx;
  if (span < MUSIC_BOX_SPRING_ARP_COUNT - 1) {
    return pool.slice(startIdx, endIdx + 1);
  }
  const out: number[] = [];
  for (let k = 0; k < MUSIC_BOX_SPRING_ARP_COUNT; k++) {
    const idx = k === MUSIC_BOX_SPRING_ARP_COUNT - 1
      ? endIdx
      : startIdx + Math.round((k * span) / (MUSIC_BOX_SPRING_ARP_COUNT - 1));
    if (out.length === 0 || pool[idx] > out[out.length - 1]) {
      out.push(pool[idx]);
    }
  }
  return out;
}

/** Computes WebAudio trigger time for the snap switch (off = 0 ms latency; 32nd/16th <= grid length at stage BPM). */
export function computeMusicBoxSnap(
  nowSec: number,
  anchorSec: number,
  snapMode: MusicBoxSnapMode,
  bpm = MUSIC_BOX_BPM,
): { readonly whenSec: number; readonly delaySec: number; readonly gridSec: number } {
  if (snapMode === "off") return { whenSec: nowSec, delaySec: 0, gridSec: 0 };
  const beatSec = 60 / bpm;
  const gridSec = snapMode === "32nd" ? beatSec / 8 : beatSec / 4;
  const steps = Math.ceil((nowSec - anchorSec - 1e-9) / gridSec);
  const whenSec = Math.max(nowSec, anchorSec + Math.max(0, steps) * gridSec);
  return { whenSec, delaySec: Math.max(0, whenSec - nowSec), gridSec };
}

/** Checks whether landing time nowSec is within <= 40 ms of the nearest 16th-note grid point at stage BPM. */
export function isMusicBoxOnBeat(nowSec: number, anchorSec: number, bpm = MUSIC_BOX_BPM): boolean {
  const sixteenthSec = 60 / bpm / 4;
  const nearestStep = Math.round((nowSec - anchorSec) / sixteenthSec);
  const nearestGrid = anchorSec + nearestStep * sixteenthSec;
  return Math.abs(nowSec - nearestGrid) <= MUSIC_BOX_ON_BEAT_TOLERANCE_SEC + 1e-9;
}

export interface MusicBoxRecordedNote {
  readonly midi: number;
  readonly noteName: string;
  readonly octave: number;
  readonly cloudKind: MusicBoxCloudKind;
  readonly landTimeSec: number;
  readonly startTimeSec: number;
  readonly delayMs: number;
  readonly heightUnits: number;
  readonly short: boolean;
  readonly onBeat?: boolean;
  /** Optional pre-quantized duration in eighth-note slots (1..4; used by customBgm v2 deserialization). TODO(verify) */
  readonly durationSlots?: MusicBoxDurationSlots;
  /** M3.6b Chunk 62: pentatonic degree (0..4), height octave layer (0..2), and mood active when recorded. */
  readonly degree?: number;
  readonly octaveLayer?: 0 | 1 | 2;
  readonly moodId?: CloudSongMoodId;
  /** M3.6f Chunk 71: runtime-only world coordinates of the cloud that emitted this note (not serialized to customBgm). */
  readonly cloudX?: number;
  readonly cloudY?: number;
}

export type MusicBoxDurationSlots = 1 | 2 | 3 | 4;
export const MUSIC_BOX_MIN_DURATION_SLOTS = 1; // eighth note (TODO(verify))
export const MUSIC_BOX_MAX_DURATION_SLOTS = 4; // half note (TODO(verify))
export const MUSIC_BOX_LAST_NOTE_SLOTS: MusicBoxDurationSlots = 2; // quarter note for final note (Hark 补, TODO(verify))

export function clampMusicBoxDurationSlots(raw: number): MusicBoxDurationSlots {
  const n = Math.max(MUSIC_BOX_MIN_DURATION_SLOTS, Math.min(MUSIC_BOX_MAX_DURATION_SLOTS, Math.round(raw)));
  return (n === 1 || n === 2 || n === 3 || n === 4 ? n : 1) as MusicBoxDurationSlots;
}

/**
 * Quantizes real inter-landing intervals into 1..4 eighth-note slots using stage BPM (DEV_SPEC M3.5d Chunk 54).
 * Final note defaults to 2 eighths (quarter note). Notes with explicit durationSlots keep their saved value.
 * Hark 补, TODO(verify).
 */
export function quantizeLandingDurations(
  recorded: readonly MusicBoxRecordedNote[],
  eighthSec: number,
): readonly MusicBoxDurationSlots[] {
  const out: MusicBoxDurationSlots[] = [];
  for (let i = 0; i < recorded.length; i++) {
    const rec = recorded[i];
    if (rec.durationSlots !== undefined) {
      out.push(clampMusicBoxDurationSlots(rec.durationSlots));
      continue;
    }
    if (i === recorded.length - 1) {
      out.push(MUSIC_BOX_LAST_NOTE_SLOTS);
      continue;
    }
    const dtSec = Math.max(0, recorded[i + 1].landTimeSec - rec.landTimeSec);
    const rawSlots = eighthSec > 0 ? Math.round(dtSec / eighthSec) : 1;
    out.push(clampMusicBoxDurationSlots(rawSlots));
  }
  return out;
}

export function describeMusicBoxPitch(midi: number): { readonly noteName: string; readonly octave: number } {
  const full = midiToName(midi);
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(full);
  return {
    noteName: full,
    octave: match ? Number(match[2]) : 4,
  };
}

/** End-of-run composition constants (DEV_SPEC M3.4g Chunk 34). All design proposals: TODO(verify). */
export const MUSIC_BOX_SONG_SLOTS_PER_BAR = 8; // 8 eighth notes = 4 beats per bar
export const MUSIC_BOX_SONG_MAX_NOTES = 104;   // Max 104 notes per pass (TODO(verify))
export const MUSIC_BOX_SONG_MAX_BARS_PER_PASS = 32; // Max 32 bars (256 eighth slots) per pass (M3.5d Chunk 54, TODO(verify))
export const MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS = MUSIC_BOX_SONG_MAX_BARS_PER_PASS * MUSIC_BOX_SONG_SLOTS_PER_BAR;
export const MUSIC_BOX_SONG_MAX_SEC = 60;      // Hard scheduling ceiling for legacy 116-BPM test (TODO(verify))
export const MUSIC_BOX_SONG_PASS_GAP_SLOTS = 0; // M3.6c Chunk 64: single-pass song (no pass-2 gap)
/** M3.6g (2026-11-26 22:58 需求方：乐句卡之间间隔太长不连贯): cross-mood cards now join directly, no 1-beat transition. */
export const CARD_MOOD_GAP_BEATS = 0;
export const MUSIC_BOX_SONG_PAD_DB = -18;       // Per-bar open-fifth low-octave sustained pad (TODO(verify))
export const MUSIC_BOX_SONG_CHORDS = ["C", "Am", "F", "G"] as const;
export const MUSIC_BOX_ENDING_CHORD: readonly number[] = [60, 64, 67, 72]; // C4 E4 G4 C5
export const MUSIC_BOX_ENDING_ARP_STAGGER_SEC = 0.08;   // 80 ms per note for ending tonic arpeggio (Hark 补, TODO(verify))
export const MUSIC_BOX_ENDING_TAIL_SLOTS = 8;   // 4 beats for arpeggio fade + 2-3 dotted-8th echoes (TODO(verify))
export const MUSIC_BOX_ENDING_FADE_DURATION_SEC = 1.6; // TODO(verify)
export const MUSIC_BOX_ENDING_FADE_TAIL_SEC = 0.9;     // TODO(verify)
export const MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK = 0.42; // ~2-3 audible dotted-8th decays (TODO(verify))
export const MUSIC_BOX_SONG_ENDING_DELAY_WET_DB = -9;     // TODO(verify)
export const MUSIC_BOX_LIVE_MASTER_DB = -3.5;             // Live play master headroom (TODO(verify))
export const MUSIC_BOX_SONG_MASTER_DB = -6.0;             // End-of-run peak loudness target matching BGM (~-16 LUFS, TODO(verify))

type LegacySongChordName = typeof MUSIC_BOX_SONG_CHORDS[number];

const MUSIC_BOX_BASS_VOICING: Readonly<Record<LegacySongChordName, {
  readonly root: number;
  readonly fifth: number;
}>> = {
  C:  { root: 48, fifth: 55 }, // C3, G3 (low octave)
  Am: { root: 57, fifth: 52 }, // A3, E3 (low octave)
  F:  { root: 53, fifth: 48 }, // F3, C3 (low octave, Muse IV bass default)
  G:  { root: 55, fifth: 50 }, // G3, D3 (low octave)
};

const MUSIC_BOX_BASS_VOICING_IV_A: Readonly<Record<LegacySongChordName, {
  readonly root: number;
  readonly fifth: number;
}>> = {
  C:  { root: 48, fifth: 55 }, // C3, G3
  Am: { root: 57, fifth: 52 }, // A3, E3
  F:  { root: 57, fifth: 52 }, // A3, E3 (all-pentatonic IV bass debug toggle)
  G:  { root: 55, fifth: 50 }, // G3, D3
};

/**
 * Per-bar low-octave open-fifth sustained pad voicings (strictly C D E G A pentatonic, < 60).
 * Spec Chunk 34 #4: F bar uses A-E (pentatonic only — never F or B). TODO(verify)
 */
export const MUSIC_BOX_PAD_VOICING: Readonly<Record<LegacySongChordName, readonly [number, number]>> = {
  C:  [48, 55], // C3, G3
  Am: [45, 52], // A2, E3
  F:  [45, 52], // A2, E3 (pentatonic only!)
  G:  [43, 50], // G2, D3
};

export interface MusicBoxSongBarItem {
  readonly index: number;
  readonly midi: number;
  readonly noteName: string;
  readonly octave: number;
  readonly color: string;
  readonly cloudKind: MusicBoxCloudKind;
  readonly short: boolean;
  readonly onBeat: boolean;
  readonly heightUnits: number;
  /** Cumulative eighth-note slot offset within a single pass (0..totalMelodySlots-1). */
  readonly slotOffset: number;
  /** Quantized duration in eighth-note slots (1..4). TODO(verify) */
  readonly durationSlots: MusicBoxDurationSlots;
  /** Quantized duration in seconds (durationSlots * eighthSec). */
  readonly durationSec: number;
  readonly timeSec: number;
  readonly pass2TimeSec: number;
  /** M3.6b Chunk 62: optional owning phrase card index & mood. */
  readonly cardIndex?: number;
  readonly moodId?: CloudSongMoodId;
}

/** M3.6b Chunk 62: Maximum notes captured into a single phrase card. TODO(verify) */
export const PHRASE_CARD_MAX_NOTES = 8;
/** M3.6b Chunk 62 (Hark 补): Phrase-cloud capture chime using existing tonic sample. TODO(verify) */
export const PHRASE_CAPTURE_CHIME_DB = -2;
export const PHRASE_CAPTURE_CHIME_DURATION_SEC = 0.28;
export const PHRASE_CAPTURE_CHIME_FADE_SEC = 0.12;
/** M3.6b Chunk 62: Short release tail for single-card audition playback. TODO(verify) */
export const PHRASE_PREVIEW_TAIL_SEC = 0.35;

export interface PhraseCardNote {
  readonly midi: number;
  readonly degree: number;
  readonly octaveLayer: 0 | 1 | 2;
  readonly moodId: CloudSongMoodId;
  readonly cloudKind: MusicBoxCloudKind;
  readonly short: boolean;
  readonly onBeat: boolean;
  readonly noteName: string;
  readonly octave: number;
  /** M3.6f Chunk 71: runtime-only world coordinates of the cloud that emitted this note (not serialized to customBgm). */
  readonly cloudX?: number;
  readonly cloudY?: number;
}

export interface PhraseCard {
  readonly id: number;
  readonly moodId: CloudSongMoodId;
  readonly notes: readonly PhraseCardNote[];
}

export interface PhraseCardTiming {
  readonly cardIndex: number;
  readonly cardId: number;
  readonly moodId: CloudSongMoodId;
  readonly pass1StartSec: number;
  readonly pass1EndSec: number;
  readonly pass2StartSec: number;
  readonly pass2EndSec: number;
  readonly transitionPadSec?: number;
}

export interface BuildMusicBoxSongOptions {
  readonly ivBassMode?: MusicBoxIvBassMode;
  readonly octaveCap?: MusicBoxOctaveCap;
  readonly levelId?: number;
  readonly moodId?: CloudSongMoodId;
  readonly profile?: LevelMusicProfile;
}

export interface BuiltMusicBoxSong extends BuiltReplay {
  readonly bpm: number;
  readonly eighthSec: number;
  readonly barChords: readonly SongChordName[];
  readonly padEvents: readonly ReplayPadEvent[];
  readonly pass1Notes: readonly MusicBoxSongBarItem[];
  readonly passCount: number;
  readonly introDurationSec: number;
  readonly introNoteCount: number;
  readonly totalMelodySlots: number;
  readonly pass1DurationSec: number;
  readonly passGapSec: number;
  readonly pass2StartSec: number;
  readonly ivBassMode: MusicBoxIvBassMode;
  readonly masterDb: number;
  readonly endingChord: readonly number[];
  readonly endingTimeSec: number;
  readonly truncated: boolean;
  readonly sourceNoteCount: number;
  readonly melodyNoteCount: number;
  /** M3.6b Chunk 62/63: per-card playback timings & mood transition pad count when built from phrase cards. */
  readonly cardTimings?: readonly PhraseCardTiming[];
  readonly transitionPadCount?: number;
}

export function buildMusicBoxSong(
  recorded: readonly MusicBoxRecordedNote[],
  options: BuildMusicBoxSongOptions = {},
): BuiltMusicBoxSong {
  const profile = options.profile ?? getMoodMusicProfile(options.moodId, options.levelId);
  const ivBassMode: MusicBoxIvBassMode = options.ivBassMode ?? "F";
  const octaveCap: MusicBoxOctaveCap = options.octaveCap ?? "A6";
  const eighthSec = profile.eighthSec;
  const sourceNoteCount = recorded.length;
  const truncated = sourceNoteCount > MUSIC_BOX_SONG_MAX_NOTES;
  const slice = truncated ? recorded.slice(sourceNoteCount - MUSIC_BOX_SONG_MAX_NOTES) : recorded;
  // M3.5e Chunk 56: uniform 1 eighth note per melody note at each stage's BPM (reverts Chunk 54 variable intervals). TODO(verify)
  const totalMelodySlots = slice.length;

  // M3.6c Chunk 64: single-pass end-of-run song (intro -> 1 pass -> ending; no pass 2, no inter-pass gap, no pass-2 thirds).
  const passCount = slice.length > 0 ? 1 : 0;
  // M3.5d Chunk 53: Bar 1 fixed 4-quarter-note intro motif. TODO(verify)
  const introDurationSec = slice.length > 0 ? MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec : 0;
  const introNoteCount = slice.length > 0 ? profile.introMotif.length : 0;
  const pass1DurationSec = totalMelodySlots * eighthSec;
  const passGapSec = 0;
  const endingTimeSec = passCount > 0 ? introDurationSec + pass1DurationSec : 0;
  // M3.6c Chunk 64 #4: keep pass2StartSec equal to endingTimeSec for backward type compatibility.
  const pass2StartSec = endingTimeSec;
  const barCount = totalMelodySlots > 0 ? Math.ceil(totalMelodySlots / MUSIC_BOX_SONG_SLOTS_PER_BAR) : 0;

  const notes: ReplayNote[] = [];
  const bassEvents: ReplayBassEvent[] = [];
  const padEvents: ReplayPadEvent[] = [];
  const barChords: SongChordName[] = [];
  const pass1Notes: MusicBoxSongBarItem[] = [];

  // Emit Bar-1 fixed intro motif (4 quarter notes = 2 eighths each) paired with chord[0] bass & sustained pad.
  // Plays strictly once before Pass 1; player melody begins at Bar 2 with chord progression restarted from chord[0].
  if (slice.length > 0) {
    const introChord: SongChordName = profile.chords[0];
    const introVoicing = CHORD_VOICINGS[introChord];
    const introBassRoot = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : introVoicing.bassRoot;
    const introBassFifth = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : introVoicing.bassFifth;
    bassEvents.push(
      {
        timeSec: 0,
        midi: introBassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: introChord,
        pass: 1,
      },
      {
        timeSec: 4 * eighthSec,
        midi: introBassFifth,
        db: ACCOMP_ARP_DB,
        role: "fifth",
        chord: introChord,
        pass: 1,
      },
    );
    padEvents.push({
      timeSec: 0,
      durationSec: introDurationSec,
      midis: introVoicing.padMidis,
      db: MUSIC_BOX_SONG_PAD_DB,
      chord: introChord,
      pass: 1,
    });
    const quarterSec = 2 * eighthSec;
    for (let k = 0; k < profile.introMotif.length; k++) {
      const introMidi = profile.introMotif[k];
      notes.push({
        timeSec: k * quarterSec,
        durationSec: quarterSec,
        midi: introMidi,
        db: k === 0 ? ACCENT_DB : 0, // beat-1 accent +3 dB, TODO(verify)
        reverb: true,
        label: profileSolfegeForMidi(introMidi, profile),
        color: museColorForMidi(introMidi, profile).hex,
        hit: true,
        harmony: null,
        pass: 1,
      });
    }
  }

  if (passCount > 0) {
    const passNum = 1 as const;
    const passOffsetSec = introDurationSec;
    const passEndSec = passOffsetSec + pass1DurationSec;

    // Harmony, bass, and sustained pads change strictly by bar time (every 8 eighth slots).
    for (let b = 0; b < barCount; b++) {
      const barStartSlot = b * MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const barTimeSec = passOffsetSec + barStartSlot * eighthSec;
      const chordName: SongChordName = profile.chords[b % profile.chords.length];
      const voicing = CHORD_VOICINGS[chordName];
      const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
      const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;
      barChords.push(chordName);
      bassEvents.push({
        timeSec: barTimeSec,
        midi: bassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: chordName,
        pass: passNum,
      });
      const remainingInPass = Math.max(eighthSec, passEndSec - barTimeSec);
      const padDurationSec = Math.min(MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec, remainingInPass);
      padEvents.push({
        timeSec: barTimeSec,
        durationSec: padDurationSec,
        midis: voicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: chordName,
        pass: passNum,
      });
      if (barStartSlot + 4 < totalMelodySlots) {
        bassEvents.push({
          timeSec: passOffsetSec + (barStartSlot + 4) * eighthSec,
          midi: bassFifth,
          db: ACCOMP_ARP_DB,
          role: "fifth",
          chord: chordName,
          pass: passNum,
        });
      }
    }

    for (let i = 0; i < slice.length; i++) {
      const rec = slice[i];
      const slotOffset = i;
      const durationSlots: MusicBoxDurationSlots = 1;
      const durationSec = eighthSec;
      const barIndex = Math.floor(slotOffset / MUSIC_BOX_SONG_SLOTS_PER_BAR);
      const slotInBar = slotOffset % MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const chordName: SongChordName = profile.chords[barIndex % profile.chords.length];
      const timeSec = passOffsetSec + slotOffset * eighthSec;
      // M3.6d Chunk 65: Every melody note resolves strictly inside the mood's fixed 5-note registerMidis.
      const midi = rec.degree !== undefined
        ? midiForDegreeInMood(rec.degree, profile, octaveCap)
        : projectMidiToMoodRegister(rec.midi, profile, octaveCap);
      const desc = describeMusicBoxPitch(midi);

      const solfege = profileSolfegeForMidi(midi, profile);
      const color = museColorForMidi(midi, profile).hex;
      const isDownbeat = slotInBar === 0;
      const db = isDownbeat ? ACCENT_DB : (rec.short ? MUSIC_BOX_SONG_VANISH_DB : 0);
      // M3.6c Chunk 64: single-pass song — bar-downbeat notes keep chord-in-scale harmony (-6 dB); no pass-2 thirds.
      const harmony = isDownbeat
        ? { midi: resolveProfileHarmony(midi, profile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB }
        : null;

      notes.push({
        timeSec,
        durationSec,
        midi,
        db,
        reverb: true,
        label: solfege,
        color,
        hit: true,
        short: rec.short,
        shortDurationSec: rec.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : undefined,
        fadeOutSec: rec.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : undefined,
        harmony,
        pass: passNum,
        sourceIndex: i,
      });

      pass1Notes.push({
        index: i,
        midi,
        noteName: desc.noteName,
        octave: desc.octave,
        color,
        cloudKind: rec.cloudKind,
        short: rec.short,
        onBeat: Boolean(rec.onBeat),
        heightUnits: rec.heightUnits,
        slotOffset,
        durationSlots,
        durationSec,
        timeSec,
        pass2TimeSec: endingTimeSec,
      });
    }
  }

  // M3.5d Chunk 52 #6: Ending tonic arpeggio + DelayNode echo (401 C-E-G-C, 402 G-B-D-G, 403 A-C-E-A). TODO(verify)
  for (let k = 0; k < profile.endingChord.length; k++) {
    const endMidi = profile.endingChord[k];
    const isTop = k === profile.endingChord.length - 1;
    notes.push({
      timeSec: endingTimeSec + k * MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
      durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec,
      midi: endMidi,
      db: isTop ? 0 : -3,
      reverb: true,
      label: profileSolfegeForMidi(endMidi, profile),
      color: museColorForMidi(endMidi, profile).hex,
      hit: true,
      short: true,
      shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
      fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
      sendToDelay: true,
    });
  }

  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec;
  const fadeInSec = truncated ? 1.0 : 0;

  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount,
    introDurationSec,
    introNoteCount,
    totalMelodySlots,
    pass1DurationSec,
    passGapSec,
    pass2StartSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec,
    title: "音乐盒成曲",
    subtitle: truncated ? `末 ${slice.length}/${sourceNoteCount} 个音` : `共 ${slice.length} 个音`,
    replayLabel: "重播这首",
    bpm: profile.bpm,
    eighthSec,
    barChords,
    endingChord: profile.endingChord,
    endingTimeSec,
    truncated,
    sourceNoteCount,
    melodyNoteCount: slice.length,
  };
}


/** M3.5 Chunk 43: max serialized byte size for customBgm storage record (~2 KB). TODO(verify) */
export const CUSTOM_BGM_MAX_BYTES = 2048;

/**
 * M3.5d Chunk 55: customBgm tuple v2 carries quantized durationSlots (1..4 eighths).
 * Legacy v1 3-tuples (missing 4th field) remain fully supported and default to durationSlots = 1 (Hark 补, TODO(verify)).
 */
export type CustomBgmTupleV2 = readonly [number, 0 | 1 | 2, 0 | 1, MusicBoxDurationSlots];
export type CustomBgmTuple = readonly [number, 0 | 1 | 2, 0 | 1] | CustomBgmTupleV2;

export interface SerializedCustomBgmCard {
  readonly moodId: CloudSongMoodId;
  readonly count: number;
}

export interface SerializedCustomBgm {
  readonly levelId: number;
  readonly moodId: CloudSongMoodId;
  readonly savedAt: number;
  readonly notes: readonly CustomBgmTupleV2[];
  /** M3.6b Chunk 62: optional phrase-card boundaries & per-card moods in current card order. */
  readonly cards?: readonly SerializedCustomBgmCard[];
}

function encodeCloudKind(kind: MusicBoxCloudKind): 0 | 1 | 2 {
  return kind === "vanish" ? 1 : kind === "spring" ? 2 : 0;
}

function decodeCloudKind(code: number): MusicBoxCloudKind {
  return code === 1 ? "vanish" : code === 2 ? "spring" : "normal";
}

/**
 * M3.6b Chunk 62 + M3.6d Chunk 65: Captures up to the last 8 notes recorded since `fromIndex` into a PhraseCard.
 * Stores degree, fixed compatibility octaveLayer (1), and recording mood; pitches stay inside the mood's registerMidis.
 * Returns null if zero new notes were recorded since the previous capture.
 */
export function capturePhraseCard(
  recorded: readonly MusicBoxRecordedNote[],
  fromIndex: number,
  cardId: number,
  activeMoodId: CloudSongMoodId,
): PhraseCard | null {
  const start = Math.max(0, fromIndex);
  if (start >= recorded.length) return null;
  const fresh = recorded.slice(start);
  const picked = fresh.length > PHRASE_CARD_MAX_NOTES
    ? fresh.slice(fresh.length - PHRASE_CARD_MAX_NOTES)
    : fresh;
  const notes: PhraseCardNote[] = picked.map(rec => {
    const noteMood = rec.moodId ?? activeMoodId;
    const noteProfile = MOOD_MUSIC_PROFILE[noteMood];
    const degree = rec.degree !== undefined ? ((rec.degree % 5) + 5) % 5 : degreeForMidiInProfile(rec.midi, noteProfile);
    const midi = midiForDegreeInMood(degree, noteProfile);
    const desc = describeMusicBoxPitch(midi);
    return {
      midi,
      degree,
      octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
      moodId: noteMood,
      cloudKind: rec.cloudKind,
      short: rec.short,
      onBeat: Boolean(rec.onBeat),
      noteName: desc.noteName,
      octave: desc.octave,
      ...(rec.cloudX !== undefined && rec.cloudY !== undefined ? { cloudX: rec.cloudX, cloudY: rec.cloudY } : {}),
    };
  });
  return { id: cardId, moodId: activeMoodId, notes };
}

/** Pure immutable helper for reordering phrase cards via horizontal drag. */
export function reorderPhraseCards(
  cards: readonly PhraseCard[],
  fromIndex: number,
  toIndex: number,
): PhraseCard[] {
  if (
    fromIndex === toIndex
    || fromIndex < 0 || fromIndex >= cards.length
    || toIndex < 0 || toIndex >= cards.length
  ) {
    return [...cards];
  }
  const next = [...cards];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/** M3.6d Chunk 65: Every phrase card note resolves strictly inside its card mood's 5-note registerMidis. */
function resolveCardNoteMidi(note: PhraseCardNote, cardProfile: LevelMusicProfile, octaveCap: MusicBoxOctaveCap): number {
  return midiForDegreeInMood(note.degree, cardProfile, octaveCap);
}

/**
 * M3.6b Chunk 62: Builds a 1-pass audition playback for a single phrase card (up to 8 uniform eighth notes
 * in the card's mood tempo, key, and tonic chord accompaniment). TODO(verify)
 */
export function buildPhraseCardPreviewSong(
  card: PhraseCard,
  options: { readonly ivBassMode?: MusicBoxIvBassMode; readonly octaveCap?: MusicBoxOctaveCap } = {},
): BuiltMusicBoxSong {
  const profile = MOOD_MUSIC_PROFILE[card.moodId];
  const ivBassMode: MusicBoxIvBassMode = options.ivBassMode ?? "F";
  const octaveCap: MusicBoxOctaveCap = options.octaveCap ?? "A6";
  const eighthSec = profile.eighthSec;
  const chordName: SongChordName = profile.chords[0];
  const voicing = CHORD_VOICINGS[chordName];
  const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
  const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;

  const notes: ReplayNote[] = [];
  const bassEvents: ReplayBassEvent[] = [];
  const padEvents: ReplayPadEvent[] = [];
  const pass1Notes: MusicBoxSongBarItem[] = [];

  const n = card.notes.length;
  const pass1DurationSec = n * eighthSec;
  if (n > 0) {
    bassEvents.push({
      timeSec: 0,
      midi: bassRoot,
      db: ACCOMP_ROOT_DB,
      role: "root",
      chord: chordName,
      pass: 1,
    });
    if (n > 4) {
      bassEvents.push({
        timeSec: 4 * eighthSec,
        midi: bassFifth,
        db: ACCOMP_ARP_DB,
        role: "fifth",
        chord: chordName,
        pass: 1,
      });
    }
    padEvents.push({
      timeSec: 0,
      durationSec: pass1DurationSec,
      midis: voicing.padMidis,
      db: MUSIC_BOX_SONG_PAD_DB,
      chord: chordName,
      pass: 1,
    });
  }

  for (let i = 0; i < n; i++) {
    const item = card.notes[i];
    const midi = resolveCardNoteMidi(item, profile, octaveCap);
    const desc = describeMusicBoxPitch(midi);
    const timeSec = i * eighthSec;
    const isDownbeat = i === 0;
    const db = isDownbeat ? ACCENT_DB : (item.short ? MUSIC_BOX_SONG_VANISH_DB : 0);
    const color = museColorForMidi(midi, profile).hex;
    const harmony = isDownbeat
      ? { midi: resolveProfileHarmony(midi, profile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB }
      : null;

    notes.push({
      timeSec,
      durationSec: eighthSec,
      midi,
      db,
      reverb: true,
      label: profileSolfegeForMidi(midi, profile),
      color,
      hit: true,
      short: item.short,
      shortDurationSec: item.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : undefined,
      fadeOutSec: item.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : undefined,
      harmony,
      pass: 1,
      sourceIndex: i,
    });

    pass1Notes.push({
      index: i,
      midi,
      noteName: desc.noteName,
      octave: desc.octave,
      color,
      cloudKind: item.cloudKind,
      short: item.short,
      onBeat: item.onBeat,
      heightUnits: 0,
      slotOffset: i,
      durationSlots: 1,
      durationSec: eighthSec,
      timeSec,
      pass2TimeSec: timeSec,
      cardIndex: 0,
      moodId: card.moodId,
    });
  }

  const totalSec = n > 0 ? pass1DurationSec + PHRASE_PREVIEW_TAIL_SEC : 0;
  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount: n > 0 ? 1 : 0,
    introDurationSec: 0,
    introNoteCount: 0,
    totalMelodySlots: n,
    pass1DurationSec,
    passGapSec: 0,
    pass2StartSec: totalSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec: 0,
    title: "乐句试听",
    subtitle: `${profile.moodName} · ${n} 音`,
    replayLabel: "试听",
    bpm: profile.bpm,
    eighthSec,
    barChords: n > 0 ? [chordName] : [],
    endingChord: profile.endingChord,
    endingTimeSec: totalSec,
    truncated: false,
    sourceNoteCount: n,
    melodyNoteCount: n,
  };
}

/**
 * M3.6b Chunk 62 & 63 + M3.6c Chunk 64: Builds the single-pass end-of-run composition from ordered PhraseCards:
 * - Bar-1 intro uses the FIRST card's mood.
 * - Single pass: each card plays once in its own mood (key, BPM, chord cycle, bass, open-fifth pads, downbeat harmony).
 * - Between any two adjacent cards with DIFFERENT moods (Chunk 63, Hark 补, TODO(verify)), inserts
 *   a 1-beat sustained tonic chord pad in the new mood with no gradual tempo ramp.
 * - Ending tonic arpeggio uses the LAST card's mood.
 */
export function buildSongFromPhraseCards(
  cards: readonly PhraseCard[],
  options: BuildMusicBoxSongOptions = {},
): BuiltMusicBoxSong {
  const nonEmpty = cards.filter(c => c.notes.length > 0);
  if (nonEmpty.length === 0) {
    return buildMusicBoxSong([], options);
  }
  const ivBassMode: MusicBoxIvBassMode = options.ivBassMode ?? "F";
  const octaveCap: MusicBoxOctaveCap = options.octaveCap ?? "A6";
  const firstProfile = MOOD_MUSIC_PROFILE[nonEmpty[0].moodId];
  const lastProfile = MOOD_MUSIC_PROFILE[nonEmpty[nonEmpty.length - 1].moodId];

  const introDurationSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * firstProfile.eighthSec;
  const introNoteCount = firstProfile.introMotif.length;
  const passGapSec = 0;

  const notes: ReplayNote[] = [];
  const bassEvents: ReplayBassEvent[] = [];
  const padEvents: ReplayPadEvent[] = [];
  const barChords: SongChordName[] = [];
  const pass1Items: {
    index: number;
    midi: number;
    noteName: string;
    octave: number;
    color: string;
    cloudKind: MusicBoxCloudKind;
    short: boolean;
    onBeat: boolean;
    slotOffset: number;
    durationSec: number;
    timeSec: number;
    pass2TimeSec: number;
    cardIndex: number;
    moodId: CloudSongMoodId;
  }[] = [];
  const cardTimingDraft: {
    cardIndex: number;
    cardId: number;
    moodId: CloudSongMoodId;
    pass1StartSec: number;
    pass1EndSec: number;
    pass2StartSec: number;
    pass2EndSec: number;
    transitionPadSec?: number;
  }[] = nonEmpty.map((c, idx) => ({
    cardIndex: idx,
    cardId: c.id,
    moodId: c.moodId,
    pass1StartSec: 0,
    pass1EndSec: 0,
    pass2StartSec: 0,
    pass2EndSec: 0,
  }));

  // 1. Bar-1 intro in the first card's mood (Pass 1 only)
  const introChord: SongChordName = firstProfile.chords[0];
  const introVoicing = CHORD_VOICINGS[introChord];
  const introBassRoot = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : introVoicing.bassRoot;
  const introBassFifth = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : introVoicing.bassFifth;
  bassEvents.push(
    { timeSec: 0, midi: introBassRoot, db: ACCOMP_ROOT_DB, role: "root", chord: introChord, pass: 1 },
    { timeSec: 4 * firstProfile.eighthSec, midi: introBassFifth, db: ACCOMP_ARP_DB, role: "fifth", chord: introChord, pass: 1 },
  );
  padEvents.push({
    timeSec: 0,
    durationSec: introDurationSec,
    midis: introVoicing.padMidis,
    db: MUSIC_BOX_SONG_PAD_DB,
    chord: introChord,
    pass: 1,
  });
  const introQuarterSec = 2 * firstProfile.eighthSec;
  for (let k = 0; k < firstProfile.introMotif.length; k++) {
    const introMidi = firstProfile.introMotif[k];
    notes.push({
      timeSec: k * introQuarterSec,
      durationSec: introQuarterSec,
      midi: introMidi,
      db: k === 0 ? ACCENT_DB : 0,
      reverb: true,
      label: profileSolfegeForMidi(introMidi, firstProfile),
      color: museColorForMidi(introMidi, firstProfile).hex,
      hit: true,
      harmony: null,
      pass: 1,
    });
  }

  let cursorSec = introDurationSec;
  let transitionPadCount = 0;

  // 2. Single pass across ordered phrase cards (M3.6c Chunk 64: no pass 2, no inter-pass gap, no pass-2 thirds)
  const passNum = 1 as const;
  const passStart = cursorSec;
  let noteCursor = 0;
  let moodBarIndex = 0;
  let prevMoodId: CloudSongMoodId | null = null;

  for (let c = 0; c < nonEmpty.length; c++) {
    const card = nonEmpty[c];
    const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
    const eighthSec = cardProfile.eighthSec;

    if (CARD_MOOD_GAP_BEATS > 0 && prevMoodId !== null && prevMoodId !== card.moodId) {
      // M3.6b Chunk 63 (Hark 补, TODO(verify)): 1-beat tonic chord pad transition in new mood, no tempo ramp.
      const transChord = cardProfile.chords[0];
      const transVoicing = CHORD_VOICINGS[transChord];
      const transDur = cardProfile.beatSec * CARD_MOOD_GAP_BEATS;
      padEvents.push({
        timeSec: cursorSec,
        durationSec: transDur,
        midis: transVoicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: transChord,
        pass: passNum,
      });
      cardTimingDraft[c].transitionPadSec = cursorSec;
      transitionPadCount++;
      cursorSec += transDur;
      moodBarIndex = 0;
    } else if (prevMoodId === null || prevMoodId !== card.moodId) {
      moodBarIndex = 0;
    }
    prevMoodId = card.moodId;

    const cardStartSec = cursorSec;
    const cardBars = Math.ceil(card.notes.length / MUSIC_BOX_SONG_SLOTS_PER_BAR);
    const cardDurSec = card.notes.length * eighthSec;

    for (let b = 0; b < cardBars; b++) {
      const barStartIdx = b * MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const barTimeSec = cardStartSec + barStartIdx * eighthSec;
      const chordName: SongChordName = cardProfile.chords[(moodBarIndex + b) % cardProfile.chords.length];
      const voicing = CHORD_VOICINGS[chordName];
      const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
      const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;
      barChords.push(chordName);
      bassEvents.push({
        timeSec: barTimeSec,
        midi: bassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: chordName,
        pass: passNum,
      });
      const remainingInCard = Math.max(eighthSec, cardStartSec + cardDurSec - barTimeSec);
      padEvents.push({
        timeSec: barTimeSec,
        durationSec: Math.min(MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec, remainingInCard),
        midis: voicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: chordName,
        pass: passNum,
      });
      if (barStartIdx + 4 < card.notes.length) {
        bassEvents.push({
          timeSec: cardStartSec + (barStartIdx + 4) * eighthSec,
          midi: bassFifth,
          db: ACCOMP_ARP_DB,
          role: "fifth",
          chord: chordName,
          pass: passNum,
        });
      }
    }

    for (let j = 0; j < card.notes.length; j++) {
      const item = card.notes[j];
      const midi = resolveCardNoteMidi(item, cardProfile, octaveCap);
      const desc = describeMusicBoxPitch(midi);
      const localBar = Math.floor(j / MUSIC_BOX_SONG_SLOTS_PER_BAR);
      const slotInBar = j % MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const chordName: SongChordName = cardProfile.chords[(moodBarIndex + localBar) % cardProfile.chords.length];
      const timeSec = cardStartSec + j * eighthSec;
      const color = museColorForMidi(midi, cardProfile).hex;
      const isDownbeat = slotInBar === 0;
      const db = isDownbeat ? ACCENT_DB : (item.short ? MUSIC_BOX_SONG_VANISH_DB : 0);
      const harmony = isDownbeat
        ? { midi: resolveProfileHarmony(midi, cardProfile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB }
        : null;

      notes.push({
        timeSec,
        durationSec: eighthSec,
        midi,
        db,
        reverb: true,
        label: profileSolfegeForMidi(midi, cardProfile),
        color,
        hit: true,
        short: item.short,
        shortDurationSec: item.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : undefined,
        fadeOutSec: item.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : undefined,
        harmony,
        pass: passNum,
        sourceIndex: noteCursor,
      });

      pass1Items.push({
        index: noteCursor,
        midi,
        noteName: desc.noteName,
        octave: desc.octave,
        color,
        cloudKind: item.cloudKind,
        short: item.short,
        onBeat: item.onBeat,
        slotOffset: noteCursor,
        durationSec: eighthSec,
        timeSec,
        pass2TimeSec: 0,
        cardIndex: c,
        moodId: card.moodId,
      });
      noteCursor++;
    }

    moodBarIndex += cardBars;
    cursorSec = cardStartSec + cardDurSec;
    cardTimingDraft[c].pass1StartSec = cardStartSec;
    cardTimingDraft[c].pass1EndSec = cursorSec;
  }

  const pass1DurationSec = cursorSec - passStart;
  // 3. Ending tonic arpeggio in the LAST card's mood
  const endingTimeSec = cursorSec;
  const pass2StartSec = endingTimeSec;
  for (const timing of cardTimingDraft) {
    timing.pass2StartSec = endingTimeSec;
    timing.pass2EndSec = endingTimeSec;
  }
  for (let k = 0; k < lastProfile.endingChord.length; k++) {
    const endMidi = lastProfile.endingChord[k];
    const isTop = k === lastProfile.endingChord.length - 1;
    notes.push({
      timeSec: endingTimeSec + k * MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
      durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * lastProfile.eighthSec,
      midi: endMidi,
      db: isTop ? 0 : -3,
      reverb: true,
      label: profileSolfegeForMidi(endMidi, lastProfile),
      color: museColorForMidi(endMidi, lastProfile).hex,
      hit: true,
      short: true,
      shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
      fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
      sendToDelay: true,
    });
  }

  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * lastProfile.eighthSec;
  const pass1Notes: MusicBoxSongBarItem[] = pass1Items.map(item => ({
    index: item.index,
    midi: item.midi,
    noteName: item.noteName,
    octave: item.octave,
    color: item.color,
    cloudKind: item.cloudKind,
    short: item.short,
    onBeat: item.onBeat,
    heightUnits: 0,
    slotOffset: item.slotOffset,
    durationSlots: 1,
    durationSec: item.durationSec,
    timeSec: item.timeSec,
    pass2TimeSec: endingTimeSec,
    cardIndex: item.cardIndex,
    moodId: item.moodId,
  }));

  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount: 1,
    introDurationSec,
    introNoteCount,
    totalMelodySlots: pass1Notes.length,
    pass1DurationSec,
    passGapSec,
    pass2StartSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec: 0,
    title: "音乐盒成曲",
    subtitle: `${nonEmpty.length} 张乐句卡 · ${pass1Notes.length} 音`,
    replayLabel: "重播这首",
    bpm: firstProfile.bpm,
    eighthSec: firstProfile.eighthSec,
    barChords,
    endingChord: lastProfile.endingChord,
    endingTimeSec,
    truncated: false,
    sourceNoteCount: pass1Notes.length,
    melodyNoteCount: pass1Notes.length,
    cardTimings: cardTimingDraft,
    transitionPadCount,
  };
}

/**
 * M3.6b Chunk 62: Serializes ordered phrase cards into a compact customBgm payload (<= 2 KB)
 * storing flattened note tuples in card order alongside per-card mood & count metadata.
 * Fully compatible with CustomBgmRecord and legacy single-mood saves. TODO(verify)
 */
export function serializeCustomBgmFromCards(
  cards: readonly PhraseCard[],
  levelId: number,
  savedAt = Date.now(),
  maxBytes = CUSTOM_BGM_MAX_BYTES,
): SerializedCustomBgm {
  const nonEmpty = cards.filter(c => c.notes.length > 0);
  if (nonEmpty.length === 0) {
    return { levelId, moodId: moodIdForLegacyLevel(levelId), savedAt, notes: [] };
  }
  const moodId = nonEmpty[0].moodId;
  const tuples: CustomBgmTupleV2[] = [];
  const cardMetas: { moodId: CloudSongMoodId; count: number }[] = [];
  for (const card of nonEmpty) {
    const startLen = tuples.length;
    for (const note of card.notes) {
      if (tuples.length >= MUSIC_BOX_SONG_MAX_NOTES) break;
      tuples.push([
        Math.round(note.midi),
        encodeCloudKind(note.cloudKind),
        note.onBeat ? 1 : 0,
        1,
      ]);
    }
    const added = tuples.length - startLen;
    if (added > 0) cardMetas.push({ moodId: card.moodId, count: added });
  }
  while (
    tuples.length > 1
    && JSON.stringify({ enabled: true, levelId, moodId, savedAt, notes: tuples, cards: cardMetas }).length > maxBytes
  ) {
    tuples.pop();
    const lastMeta = cardMetas[cardMetas.length - 1];
    if (lastMeta) {
      lastMeta.count--;
      if (lastMeta.count <= 0) cardMetas.pop();
    }
  }
  return { levelId, moodId, savedAt, notes: tuples, cards: cardMetas };
}

/**
 * M3.6b Chunk 62 & 63: Reconstructs ordered PhraseCard[] from a saved customBgm record when `cards` metadata
 * is present. Returns null for legacy saves without `cards` so callers fall back seamlessly to deserializeCustomBgmNotes.
 */
export function deserializeCustomBgmCards(record: {
  readonly levelId?: number;
  readonly moodId?: unknown;
  readonly notes: readonly CustomBgmTuple[];
  readonly cards?: readonly { readonly moodId: string; readonly count: number }[];
}): PhraseCard[] | null {
  if (!Array.isArray(record.cards) || record.cards.length === 0) return null;
  const fallbackMood = getMoodMusicProfile(record.moodId, record.levelId).moodId;
  const out: PhraseCard[] = [];
  let cursor = 0;
  for (let c = 0; c < record.cards.length; c++) {
    const meta = record.cards[c];
    if (!meta || typeof meta.count !== "number" || meta.count <= 0) continue;
    const cardMood: CloudSongMoodId = isCloudSongMoodId(meta.moodId) ? meta.moodId : fallbackMood;
    const cardProfile = MOOD_MUSIC_PROFILE[cardMood];
    const cardNotes: PhraseCardNote[] = [];
    const end = Math.min(record.notes.length, cursor + Math.floor(meta.count));
    for (; cursor < end; cursor++) {
      const entry = record.notes[cursor];
      if (!Array.isArray(entry) || typeof entry[0] !== "number" || !Number.isFinite(entry[0])) continue;
      const rawMidi = Math.round(entry[0]);
      const degree = degreeForMidiInProfile(rawMidi, cardProfile);
      const midi = midiForDegreeInMood(degree, cardProfile);
      const cloudKind = decodeCloudKind(entry[1]);
      const onBeat = entry[2] === 1;
      const desc = describeMusicBoxPitch(midi);
      cardNotes.push({
        midi,
        degree,
        octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
        moodId: cardMood,
        cloudKind,
        short: cloudKind === "vanish",
        onBeat,
        noteName: desc.noteName,
        octave: desc.octave,
      });
    }
    if (cardNotes.length > 0) {
      out.push({ id: out.length + 1, moodId: cardMood, notes: cardNotes });
    }
  }
  return out.length > 0 ? out : null;
}

/**
 * Serializes a run's recorded melody into a compact customBgm payload:
 * keeps up to the last MUSIC_BOX_SONG_MAX_NOTES (104) notes and enforces JSON size <= CUSTOM_BGM_MAX_BYTES (2 KB).
 * M3.5e Chunk 56: uniform 1-eighth rhythm (v2 duration slot saved as 1 and ignored on rebuild).
 * M3.6 Chunk 59: records moodId alongside levelId; falls back to legacy levelId mapping if moodId omitted. TODO(verify)
 */
export function serializeCustomBgm(
  recorded: readonly MusicBoxRecordedNote[],
  levelId: number,
  savedAt = Date.now(),
  maxBytes = CUSTOM_BGM_MAX_BYTES,
  moodId?: CloudSongMoodId,
): SerializedCustomBgm {
  const resolvedMood: CloudSongMoodId = isCloudSongMoodId(moodId) ? moodId : moodIdForLegacyLevel(levelId);
  const slice = recorded.length > MUSIC_BOX_SONG_MAX_NOTES
    ? recorded.slice(recorded.length - MUSIC_BOX_SONG_MAX_NOTES)
    : recorded;

  const tuples: CustomBgmTupleV2[] = slice.map(rec => [
    Math.round(rec.midi),
    encodeCloudKind(rec.cloudKind),
    rec.onBeat ? 1 : 0,
    1,
  ]);
  while (tuples.length > 1 && JSON.stringify({ enabled: true, levelId, moodId: resolvedMood, savedAt, notes: tuples }).length > maxBytes) {
    tuples.shift();
  }
  return { levelId, moodId: resolvedMood, savedAt, notes: tuples };
}

/**
 * Reconstructs MusicBoxRecordedNote[] from a saved customBgm tuple array (v2 4-tuples or legacy v1 3-tuples).
 * M3.5e Chunk 56 + M3.6 Chunk 59: resolves profile from moodId (when present) or legacy levelId mapping;
 * ignores any stored v2 duration field and always reconstructs as uniform 1 eighth at the profile's BPM. TODO(verify)
 */
export function deserializeCustomBgmNotes(
  tuples: readonly CustomBgmTuple[],
  levelId?: number,
  moodId?: unknown,
): MusicBoxRecordedNote[] {
  const profile = getMoodMusicProfile(moodId, levelId);
  const out: MusicBoxRecordedNote[] = [];
  for (let i = 0; i < tuples.length; i++) {
    const entry = tuples[i];
    if (!Array.isArray(entry) || typeof entry[0] !== "number" || !Number.isFinite(entry[0])) continue;
    const rawMidi = Math.round(entry[0]);
    const degree = degreeForMidiInProfile(rawMidi, profile);
    const midi = midiForDegreeInMood(degree, profile);
    const cloudKind = decodeCloudKind(entry[1]);
    const onBeat = entry[2] === 1;
    const desc = describeMusicBoxPitch(midi);
    const tSec = out.length * profile.eighthSec;
    out.push({
      midi,
      noteName: desc.noteName,
      octave: desc.octave,
      cloudKind,
      landTimeSec: tSec,
      startTimeSec: tSec,
      delayMs: 0,
      heightUnits: 0,
      short: cloudKind === "vanish",
      onBeat,
      durationSlots: 1,
      degree,
      octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
      moodId: profile.moodId,
    });
  }
  return out;
}
