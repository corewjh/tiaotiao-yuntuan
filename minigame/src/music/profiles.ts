// M3.5d Chunk 51: Per-stage music identity profiles for Cloud Song (401 / 402 / 403).
// Lives exclusively in subpkg_side4 (0 B in main package). All Hark-filled details & numbers: TODO(verify).
import type { SolfegeName } from "./harmony.ts";
import { SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";

export type CloudSongLevelId = 401 | 402 | 403;
/** M3.6 Chunk 59: 3 selectable moods decoupled from stage id (morning=C 116, rainy=Am 104, starry=G 126). */
export type CloudSongMoodId = "morning" | "rainy" | "starry";
export const CLOUD_SONG_MOOD_ORDER: readonly CloudSongMoodId[] = ["morning", "rainy", "starry"];
export const DEFAULT_CLOUD_SONG_MOOD: CloudSongMoodId = "morning";
export type SongChordName = "C" | "Am" | "F" | "G" | "Em" | "D";

export interface ChordVoicingDef {
  readonly name: SongChordName;
  /** Pitch classes (0..11) of the triad: [root, third, fifth]. */
  readonly pcs: readonly [number, number, number];
  /** Low-octave bass root (beat 1) & fifth (beat 3) MIDI notes. TODO(verify) */
  readonly bassRoot: number;
  readonly bassFifth: number;
  /** Low-octave open-fifth sustained pad MIDI pair (< C4 where possible, strictly in stage pentatonic). TODO(verify) */
  readonly padMidis: readonly [number, number];
}

export const CHORD_VOICINGS: Readonly<Record<SongChordName, ChordVoicingDef>> = {
  C:  { name: "C",  pcs: [0, 4, 7],  bassRoot: 48, bassFifth: 55, padMidis: [48, 55] }, // C3, G3
  Am: { name: "Am", pcs: [9, 0, 4],  bassRoot: 57, bassFifth: 52, padMidis: [45, 52] }, // A3/E3 bass, A2+E3 pad
  F:  { name: "F",  pcs: [5, 9, 0],  bassRoot: 53, bassFifth: 48, padMidis: [45, 52] }, // F3/C3 bass, A2+E3 pentatonic pad
  G:  { name: "G",  pcs: [7, 11, 2], bassRoot: 55, bassFifth: 50, padMidis: [43, 50] }, // G3/D3 bass, G2+D3 pad
  Em: { name: "Em", pcs: [4, 7, 11], bassRoot: 52, bassFifth: 59, padMidis: [52, 59] }, // E3, B3
  D:  { name: "D",  pcs: [2, 6, 9],  bassRoot: 50, bassFifth: 57, padMidis: [50, 57] }, // D3, A3 (no F# in pad)
};

/** Alternative all-pentatonic F-bar bass voicing (debug toggle IV低音 = "A", applies to stages with F chord). TODO(verify) */
export const F_BASS_ALL_PENTATONIC = { root: 57, fifth: 52 } as const; // A3, E3

export interface LevelMusicProfile {
  readonly levelId: CloudSongLevelId;
  readonly moodId: CloudSongMoodId;
  readonly moodName: string;
  readonly moodDescription: string;
  /** Primary card accent color for this mood (TODO(verify)). */
  readonly moodColor: string;
  /** Soft card tint fill for this mood (TODO(verify)). */
  readonly moodBg: string;
  readonly name: string;
  readonly modeName: string;
  /** 5 pentatonic pitch classes in degree order 0..4 (0 蓝, 1 绿, 2 黄, 3 橙, 4 粉). */
  readonly scalePcs: readonly [number, number, number, number, number];
  /** Scale tonic pitch class (401: C=0, 402: G=7, 403: A=9). */
  readonly tonicPc: number;
  /** Movable-do pitch class for solfege popups (401/403: C=0 so 403 A="la"; 402: G=7 so G="do"). TODO(verify) */
  readonly doPc: number;
  readonly bpm: number;
  readonly beatSec: number;
  readonly eighthSec: number;
  readonly sixteenthSec: number;
  readonly thirtySecondSec: number;
  /** Dotted-eighth DelayNode echo time = 0.75 * 60 / bpm. TODO(verify) */
  readonly delaySec: number;
  /** 4-bar chord cycle (1 chord per bar). */
  readonly chords: readonly [SongChordName, SongChordName, SongChordName, SongChordName];
  /** True when the chord cycle contains F (401, 403); false for 402. */
  readonly hasFChord: boolean;
  /** Low / Mid / High layer MIDI tables (degree 0..4 per layer, strictly inside [C4=60, A6=93]). TODO(verify) */
  readonly layerMidis: readonly [
    readonly [number, number, number, number, number],
    readonly [number, number, number, number, number],
    readonly [number, number, number, number, number],
  ];
  /** Sorted ascending unique in-scale MIDIs in [C4=60, A6=93]. */
  readonly scalePoolA6: readonly number[];
  /** Sorted ascending unique in-scale MIDIs in [C4=60, C6=84]. */
  readonly scalePoolC6: readonly number[];
  /** Block 52 #1: Tonic root + fifth drone MIDIs. TODO(verify) */
  readonly droneMidis: readonly [number, number];
  /** Block 52 #2: Per-layer climbing tonic root pluck MIDI. TODO(verify) */
  readonly layerRootMidi: number;
  /** Block 52 #6: Ending tonic arpeggio/chord MIDIs. TODO(verify) */
  readonly endingChord: readonly [number, number, number, number];
  /** Block 53 #1: Fixed 4-quarter-note intro motif (middle register, bar 1 of end-of-run song). TODO(verify) */
  readonly introMotif: readonly [number, number, number, number];
}

function buildScalePool(pcs: readonly number[], minMidi: number, maxMidi: number): readonly number[] {
  const out: number[] = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (pcs.includes(((m % 12) + 12) % 12)) out.push(m);
  }
  return out;
}

function makeProfile(spec: {
  readonly levelId: CloudSongLevelId;
  readonly moodId: CloudSongMoodId;
  readonly moodName: string;
  readonly moodDescription: string;
  readonly moodColor: string;
  readonly moodBg: string;
  readonly name: string;
  readonly modeName: string;
  readonly scalePcs: readonly [number, number, number, number, number];
  readonly tonicPc: number;
  readonly doPc: number;
  readonly bpm: number;
  readonly chords: readonly [SongChordName, SongChordName, SongChordName, SongChordName];
  readonly layerMidis: readonly [
    readonly [number, number, number, number, number],
    readonly [number, number, number, number, number],
    readonly [number, number, number, number, number],
  ];
  readonly droneMidis: readonly [number, number];
  readonly layerRootMidi: number;
  readonly endingChord: readonly [number, number, number, number];
  readonly introMotif: readonly [number, number, number, number];
}): LevelMusicProfile {
  const beatSec = 60 / spec.bpm;
  return {
    ...spec,
    beatSec,
    eighthSec: beatSec / 2,
    sixteenthSec: beatSec / 4,
    thirtySecondSec: beatSec / 8,
    delaySec: beatSec * 0.75,
    hasFChord: spec.chords.includes("F"),
    scalePoolA6: buildScalePool(spec.scalePcs, SAMPLE_MIN_MIDI, 93),
    scalePoolC6: buildScalePool(spec.scalePcs, SAMPLE_MIN_MIDI, SAMPLE_MAX_MIDI),
  };
}

/**
 * Per-stage music profiles for Cloud Song (DEV_SPEC M3.5d Chunk 51).
 * Actual 3-layer pitch ranges (all strictly inside [C4=60, A6=93]): TODO(verify)
 * - 401 (C major pentatonic C D E G A, 116 BPM): Low C4–A4 (60–69), Mid C5–A5 (72–81), High C6–A6 (84–93).
 * - 402 (G major pentatonic G A B D E, 126 BPM): Low D4–B4 (62–71), Mid D5–B5 (74–83), High B5–A6 (83–93; B6 wrapped to B5).
 * - 403 (A minor pentatonic A C D E G, 104 BPM): Low C4–A4 (60–69), Mid C5–A5 (72–81), High C6–A6 (84–93).
 */
export const LEVEL_MUSIC_PROFILE: Readonly<Record<CloudSongLevelId, LevelMusicProfile>> = {
  401: makeProfile({
    levelId: 401,
    moodId: "morning",
    moodName: "清晨",
    moodDescription: "明亮轻快 · 阳光穿过薄云", // TODO(verify)
    moodColor: "#4daef2", // TODO(verify)
    moodBg: "rgba(94, 184, 248, 0.20)", // TODO(verify)
    name: "B · 白云起音",
    modeName: "C 大调五声",
    scalePcs: [0, 2, 4, 7, 9], // C D E G A
    tonicPc: 0,
    doPc: 0, // C = do
    bpm: 116,
    chords: ["C", "Am", "F", "G"],
    layerMidis: [
      [60, 62, 64, 67, 69], // Low: C4 D4 E4 G4 A4
      [72, 74, 76, 79, 81], // Mid: C5 D5 E5 G5 A5
      [84, 86, 88, 91, 93], // High: C6 D6 E6 G6 A6
    ],
    droneMidis: [48, 55],          // C3 + G3 (TODO(verify))
    layerRootMidi: 48,             // C3 (TODO(verify))
    endingChord: [60, 64, 67, 72], // C4 E4 G4 C5 (TODO(verify))
    introMotif: [72, 76, 79, 81],  // C5 E5 G5 A5 (TODO(verify))
  }),
  402: makeProfile({
    levelId: 402,
    moodId: "starry",
    moodName: "星空",
    moodDescription: "清澈灵动 · 星光在云端闪烁", // TODO(verify)
    moodColor: "#8b66d9", // TODO(verify)
    moodBg: "rgba(139, 102, 217, 0.20)", // TODO(verify)
    name: "G · 高云逐响",
    modeName: "G 大调五声",
    scalePcs: [7, 9, 11, 2, 4], // G A B D E
    tonicPc: 7,
    doPc: 7, // G = do
    bpm: 126,
    chords: ["G", "Em", "C", "D"],
    layerMidis: [
      [67, 69, 71, 62, 64], // Low: G4 A4 B4 D4 E4 (range D4–B4)
      [79, 81, 83, 74, 76], // Mid: G5 A5 B5 D5 E5 (range D5–B5)
      [91, 93, 83, 86, 88], // High: G6 A6 B5 D6 E6 (range B5–A6, B6 wrapped to B5 <= A6)
    ],
    droneMidis: [55, 62],          // G3 + D4 (TODO(verify))
    layerRootMidi: 55,             // G3 (TODO(verify))
    endingChord: [67, 71, 74, 79], // G4 B4 D5 G5 (TODO(verify))
    introMotif: [67, 71, 74, 76],  // G4 B4 D5 E5 (TODO(verify))
  }),
  403: makeProfile({
    levelId: 403,
    moodId: "rainy",
    moodName: "雨天",
    moodDescription: "温柔微凉 · 细雨轻敲云层", // TODO(verify)
    moodColor: "#5c7bc9", // TODO(verify)
    moodBg: "rgba(92, 123, 201, 0.20)", // TODO(verify)
    name: "M · 漫云成曲",
    modeName: "A 小调五声",
    scalePcs: [9, 0, 2, 4, 7], // A C D E G
    tonicPc: 9,
    doPc: 0, // C = do -> A displays as "la" (Hark 补, TODO(verify))
    bpm: 104,
    chords: ["Am", "F", "C", "G"],
    layerMidis: [
      [69, 60, 62, 64, 67], // Low: A4 C4 D4 E4 G4 (range C4–A4)
      [81, 72, 74, 76, 79], // Mid: A5 C5 D5 E5 G5 (range C5–A5)
      [93, 84, 86, 88, 91], // High: A6 C6 D6 E6 G6 (range C6–A6)
    ],
    droneMidis: [45, 52],          // A2 + E3 (TODO(verify))
    layerRootMidi: 57,             // A3 (TODO(verify))
    endingChord: [69, 72, 76, 81], // A4 C5 E5 A5 (TODO(verify))
    introMotif: [69, 72, 76, 79],  // A4 C5 E5 G5 (TODO(verify))
  }),
};

/** M3.6 Chunk 59: Mood-keyed music profiles (morning=401 C major 116, rainy=403 A minor 104, starry=402 G major 126). */
export const MOOD_MUSIC_PROFILE: Readonly<Record<CloudSongMoodId, LevelMusicProfile>> = {
  morning: LEVEL_MUSIC_PROFILE[401],
  rainy: LEVEL_MUSIC_PROFILE[403],
  starry: LEVEL_MUSIC_PROFILE[402],
};

export function isCloudSongMoodId(value: unknown): value is CloudSongMoodId {
  return value === "morning" || value === "rainy" || value === "starry";
}

/** Legacy save mapping (M3.6 Chunk 59 #4): 401 -> morning, 402 -> starry, 403 -> rainy. */
export function moodIdForLegacyLevel(levelId?: number): CloudSongMoodId {
  if (levelId === 402) return "starry";
  if (levelId === 403) return "rainy";
  return "morning";
}

/** Resolves a Cloud Song music profile from moodId (preferred) or legacy levelId fallback. */
export function getMoodMusicProfile(moodId?: unknown, legacyLevelId?: number): LevelMusicProfile {
  if (isCloudSongMoodId(moodId)) return MOOD_MUSIC_PROFILE[moodId];
  return MOOD_MUSIC_PROFILE[moodIdForLegacyLevel(legacyLevelId)];
}

/** Returns the music profile for a Cloud Song level id (defaults to 401 when unknown). */
export function getLevelMusicProfile(levelId?: number): LevelMusicProfile {
  return MOOD_MUSIC_PROFILE[moodIdForLegacyLevel(levelId)];
}

/** Returns degree index 0..4 inside profile.scalePcs for a given MIDI pitch (defaults to 0). */
export function degreeForMidiInProfile(midi: number, profile: LevelMusicProfile): number {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  const idx = profile.scalePcs.indexOf(pc);
  return idx >= 0 ? idx : 0;
}

/** Movable-do solfege name for a MIDI pitch in a stage profile (401/403: C=do so A="la"; 402: G=do). TODO(verify) */
export function profileSolfegeForMidi(midi: number, profile: LevelMusicProfile): SolfegeName {
  const rel = (((Math.round(midi) - profile.doPc) % 12) + 12) % 12;
  switch (rel) {
    case 0: return "do";
    case 2: return "re";
    case 4: return "mi";
    case 7: return "sol";
    case 9: return "la";
    default: return "do";
  }
}

/** Checks whether midi belongs to the stage profile's pentatonic scale within [C4, maxMidi]. */
export function isInProfileScale(midi: number, profile: LevelMusicProfile, maxMidi = 93): boolean {
  const rounded = Math.round(midi);
  if (rounded < SAMPLE_MIN_MIDI || rounded > maxMidi) return false;
  const pc = ((rounded % 12) + 12) % 12;
  return profile.scalePcs.includes(pc);
}
