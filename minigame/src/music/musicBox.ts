// M3.4f Chunk 28: Level 403 "音乐盒" realtime pentatonic rules, snap grid, cloud signatures, and anti-noise.
// Zero runtime imports from core or side*. All numeric parameters are design proposals: TODO(verify).
import { ACCOMP_ARP_DB, ACCOMP_ROOT_DB } from "./accompaniment.ts";
import { colorForSongNote } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";
import type { BuiltReplay } from "./replay.ts";
import { ACCENT_DB, midiToName, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import type { ReplayBassEvent, ReplayNote } from "./types.ts";

/** C major pentatonic locked strictly to C4–C6 (11 pitches: C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6). TODO(verify) */
export const MUSIC_BOX_PENTATONIC: readonly number[] = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

/** Mode A 3-segment bands (progress in [0, 1/3), [1/3, 2/3), [2/3, 1]). TODO(verify) */
export const MUSIC_BOX_BANDS: readonly (readonly number[])[] = [
  [60, 62, 64, 67, 69], // Seg 1: C4–A4
  [72, 74, 76, 79, 81], // Seg 2: C5–A5
  [76, 79, 81, 84],     // Seg 3: E5–C6
];

/** Mode C octave lookup by segment for the 5 pentatonic degrees [C, D, E, G, A] strictly within C4–C6. TODO(verify) */
const MODE_C_BANDS: readonly (readonly number[])[] = [
  [60, 62, 64, 67, 69], // Seg 1: C4 D4 E4 G4 A4
  [72, 74, 76, 79, 81], // Seg 2: C5 D5 E5 G5 A5
  [84, 74, 76, 79, 81], // Seg 3: C6 D5 E5 G5 A5 (stays <= C6 while preserving exact pitch class)
];

const PENTATONIC_SOLFEGE: readonly SolfegeName[] = ["do", "re", "mi", "sol", "la"];

/** 403 Tempo & snap grid constants (BPM 116; 32nd ≈ 65 ms, 16th ≈ 129 ms, 8th ≈ 259 ms). TODO(verify) */
export const MUSIC_BOX_BPM = 116;
export const MUSIC_BOX_BEAT_SEC = 60 / MUSIC_BOX_BPM;
export const MUSIC_BOX_EIGHTH_SEC = MUSIC_BOX_BEAT_SEC / 2;
export const MUSIC_BOX_16TH_SEC = MUSIC_BOX_BEAT_SEC / 4;
export const MUSIC_BOX_32ND_SEC = MUSIC_BOX_BEAT_SEC / 8;

/** Vanishing cloud short-note envelope & level (live: ~120 ms -6 dB; end-of-run song: 180 ms -3 dB + reverb + click). TODO(verify) */
export const MUSIC_BOX_VANISH_DURATION_SEC = 0.12;
export const MUSIC_BOX_VANISH_FADE_SEC = 0.04;
export const MUSIC_BOX_VANISH_DB = -6;
export const MUSIC_BOX_SONG_VANISH_DURATION_SEC = 0.18;
export const MUSIC_BOX_SONG_VANISH_FADE_SEC = 0.06;
export const MUSIC_BOX_SONG_VANISH_DB = -3;

/** Spring cloud ascending pentatonic arpeggio (4 notes, 70 ms stagger, capped <= C6). TODO(verify) */
export const MUSIC_BOX_SPRING_ARP_COUNT = 4;
export const MUSIC_BOX_SPRING_STAGGER_SEC = 0.07;

/** Same-cloud repeat anti-noise attenuation (-3 dB per repeat, floor -12 dB). TODO(verify) */
export const MUSIC_BOX_REPEAT_STEP_DB = -3;
export const MUSIC_BOX_REPEAT_MIN_DB = -12;

/** Debug switch audio levels & effects (403 only). TODO(verify) */
export const MUSIC_BOX_BGM_BASE_VOL = 0.55;
export const MUSIC_BOX_BGM_ATTEN_DB = -12;
export const MUSIC_BOX_DRONE_MIDIS: readonly number[] = [48, 55]; // C3–G3 open fifth
export const MUSIC_BOX_DRONE_DB = -18;
export const MUSIC_BOX_DELAY_SEC = MUSIC_BOX_BEAT_SEC * 0.75; // dotted eighth at 116 BPM ≈ 0.388 s
export const MUSIC_BOX_DELAY_FEEDBACK = 0.25;
export const MUSIC_BOX_DELAY_WET_DB = -12;

export type MusicBoxPitchMode = "A" | "B" | "C";
export type MusicBoxSnapMode = "off" | "32nd" | "16th";
export type MusicBoxBgmMode = "original" | "-12db" | "mute";
export type MusicBoxCloudKind = "normal" | "vanish" | "spring";

export interface MusicBoxSettings {
  pitchMode: MusicBoxPitchMode;
  snapMode: MusicBoxSnapMode;
  bgmMode: MusicBoxBgmMode;
  droneEnabled: boolean;
  echoEnabled: boolean;
}

export function createDefaultMusicBoxSettings(): MusicBoxSettings {
  return {
    pitchMode: "A",
    snapMode: "off",
    bgmMode: "-12db",
    droneEnabled: false,
    echoEnabled: false,
  };
}

export function isPentatonicInRange(midi: number): boolean {
  return midi >= SAMPLE_MIN_MIDI && midi <= SAMPLE_MAX_MIDI && MUSIC_BOX_PENTATONIC.includes(midi);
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

/** Resolves the base pentatonic MIDI note in [C4, C6] for pitch mode A / B / C. */
export function resolveMusicBoxPitch(params: {
  readonly mode: MusicBoxPitchMode;
  readonly x: number;
  readonly y: number;
  readonly rowIndex: number;
  readonly startY: number;
  readonly goalY: number;
  readonly viewWidth?: number;
}): number {
  const viewWidth = params.viewWidth ?? 128;
  const progress = resolveMusicBoxProgress(params.y, params.startY, params.goalY);

  if (params.mode === "B") {
    const idx = Math.min(
      MUSIC_BOX_PENTATONIC.length - 1,
      Math.floor(progress * MUSIC_BOX_PENTATONIC.length),
    );
    return MUSIC_BOX_PENTATONIC[idx];
  }

  const seg = resolveMusicBoxSegment(progress);
  if (params.mode === "C") {
    const deg = hashRowToPentatonicDegree(params.rowIndex);
    return MODE_C_BANDS[seg][deg];
  }

  // Mode A: 3 height segments, horizontal position left-to-right picks within the segment band.
  const band = MUSIC_BOX_BANDS[seg];
  const xNorm = Math.max(0, Math.min(1, params.x / Math.max(1, viewWidth)));
  const bin = Math.min(band.length - 1, Math.floor(xNorm * band.length));
  return band[bin];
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
 * - streak >= 1: -3 dB per repeat down to -12 dB; alternates root and upper fifth (locked to C pentatonic C4–C6).
 */
export function resolveMusicBoxRepeat(baseMidi: number, repeatStreak: number): {
  readonly midi: number;
  readonly dbDelta: number;
} {
  if (repeatStreak <= 0) return { midi: baseMidi, dbDelta: 0 };
  const dbDelta = Math.max(MUSIC_BOX_REPEAT_MIN_DB, MUSIC_BOX_REPEAT_STEP_DB * repeatStreak);
  if (repeatStreak % 2 === 0) return { midi: baseMidi, dbDelta };

  // Odd repeats alternate to the fifth above root, staying strictly in C pentatonic [C4, C6].
  const exactFifth = baseMidi + 7;
  if (isPentatonicInRange(exactFifth)) return { midi: exactFifth, dbDelta };
  const idx = MUSIC_BOX_PENTATONIC.indexOf(baseMidi);
  if (idx >= 0 && idx + 3 < MUSIC_BOX_PENTATONIC.length) {
    return { midi: MUSIC_BOX_PENTATONIC[idx + 3], dbDelta };
  }
  const lowerIdx = Math.max(0, (idx >= 0 ? idx : 0) - 2);
  return { midi: MUSIC_BOX_PENTATONIC[lowerIdx], dbDelta };
}

/** Resolves up to 4 ascending pentatonic notes starting at baseMidi, omitting any note > C6 (84). */
export function resolveSpringArpeggio(baseMidi: number): readonly number[] {
  let startIdx = MUSIC_BOX_PENTATONIC.indexOf(baseMidi);
  if (startIdx < 0) {
    startIdx = 0;
    let best = Infinity;
    for (let i = 0; i < MUSIC_BOX_PENTATONIC.length; i++) {
      const dist = Math.abs(MUSIC_BOX_PENTATONIC[i] - baseMidi);
      if (dist < best) {
        best = dist;
        startIdx = i;
      }
    }
  }
  const out: number[] = [];
  for (let k = 0; k < MUSIC_BOX_SPRING_ARP_COUNT; k++) {
    const idx = startIdx + k;
    if (idx >= MUSIC_BOX_PENTATONIC.length) break;
    out.push(MUSIC_BOX_PENTATONIC[idx]);
  }
  return out;
}

/** Computes WebAudio trigger time for the 403 snap switch (off = 0 ms latency; 32nd/16th <= grid length). */
export function computeMusicBoxSnap(
  nowSec: number,
  anchorSec: number,
  snapMode: MusicBoxSnapMode,
): { readonly whenSec: number; readonly delaySec: number; readonly gridSec: number } {
  if (snapMode === "off") return { whenSec: nowSec, delaySec: 0, gridSec: 0 };
  const gridSec = snapMode === "32nd" ? MUSIC_BOX_32ND_SEC : MUSIC_BOX_16TH_SEC;
  const steps = Math.ceil((nowSec - anchorSec - 1e-9) / gridSec);
  const whenSec = Math.max(nowSec, anchorSec + Math.max(0, steps) * gridSec);
  return { whenSec, delaySec: Math.max(0, whenSec - nowSec), gridSec };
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
}

export function describeMusicBoxPitch(midi: number): { readonly noteName: string; readonly octave: number } {
  const full = midiToName(midi);
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(full);
  return {
    noteName: full,
    octave: match ? Number(match[2]) : 4,
  };
}

/** End-of-run composition constants (DEV_SPEC M3.4f Chunk 29). All design proposals: TODO(verify). */
export const MUSIC_BOX_SONG_SLOTS_PER_BAR = 8; // 8 eighth notes = 4 beats per bar
export const MUSIC_BOX_SONG_MAX_NOTES = 112;   // 14 bars (~29 s + ending chord ≈ 30 s schedule cap)
export const MUSIC_BOX_SONG_CHORDS = ["C", "Am", "F", "G"] as const;
export const MUSIC_BOX_ENDING_CHORD: readonly number[] = [60, 64, 67, 72]; // C4 E4 G4 C5
export const MUSIC_BOX_ENDING_TAIL_SLOTS = 4;  // 2 beats at 116 BPM (~1.03 s)
export const MUSIC_BOX_ENDING_FADE_DURATION_SEC = 1.4;
export const MUSIC_BOX_ENDING_FADE_TAIL_SEC = 0.7;

const MUSIC_BOX_BASS_VOICING: Readonly<Record<typeof MUSIC_BOX_SONG_CHORDS[number], {
  readonly root: number;
  readonly fifth: number;
}>> = {
  C:  { root: 48, fifth: 55 }, // C3, G3 (low octave pitch-down)
  Am: { root: 57, fifth: 52 }, // A3, E3 (low octave pitch-down)
  F:  { root: 53, fifth: 48 }, // F3, C3 (low octave pitch-down)
  G:  { root: 55, fifth: 50 }, // G3, D3 (low octave pitch-down)
};

export interface BuiltMusicBoxSong extends BuiltReplay {
  readonly bpm: number;
  readonly eighthSec: number;
  readonly barChords: readonly string[];
  readonly endingChord: readonly number[];
  readonly endingTimeSec: number;
  readonly truncated: boolean;
  readonly sourceNoteCount: number;
  readonly melodyNoteCount: number;
}

/**
 * Synthesizes the end-of-run 403 music-box song (DEV_SPEC M3.4f Chunk 29):
 * - Places recorded notes sequentially (ignoring original landing timestamps) onto the 116 BPM eighth-note grid
 * - 8 eighth notes per bar; chords cycle C, Am, F, G
 * - Beat 1 (slot 0) plays low-octave root; beat 3 (slot 4) plays low-octave fifth
 * - First melody note of each bar gets +3 dB accent; vanishing-cloud notes stay truncated (short: true)
 * - Ends on a C major triad + octave (C4 E4 G4 C5) with fade-out
 * - Caps very long runs (e.g. 200+ notes) to the last MUSIC_BOX_SONG_MAX_NOTES notes with fade-in
 */
export function buildMusicBoxSong(recorded: readonly MusicBoxRecordedNote[]): BuiltMusicBoxSong {
  const sourceNoteCount = recorded.length;
  const truncated = sourceNoteCount > MUSIC_BOX_SONG_MAX_NOTES;
  const slice = truncated ? recorded.slice(sourceNoteCount - MUSIC_BOX_SONG_MAX_NOTES) : recorded;
  const eighthSec = MUSIC_BOX_EIGHTH_SEC;

  const notes: ReplayNote[] = [];
  const bassEvents: ReplayBassEvent[] = [];
  const barChords: string[] = [];

  for (let i = 0; i < slice.length; i++) {
    const rec = slice[i];
    const barIndex = Math.floor(i / MUSIC_BOX_SONG_SLOTS_PER_BAR);
    const slotInBar = i % MUSIC_BOX_SONG_SLOTS_PER_BAR;
    const chordName = MUSIC_BOX_SONG_CHORDS[barIndex % MUSIC_BOX_SONG_CHORDS.length];
    const timeSec = i * eighthSec;

    if (slotInBar === 0) {
      barChords.push(chordName);
      bassEvents.push({
        timeSec,
        midi: MUSIC_BOX_BASS_VOICING[chordName].root,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: chordName,
      });
    } else if (slotInBar === 4) {
      bassEvents.push({
        timeSec,
        midi: MUSIC_BOX_BASS_VOICING[chordName].fifth,
        db: ACCOMP_ARP_DB,
        role: "fifth",
        chord: chordName,
      });
    }

    const solfege = musicBoxSolfege(rec.midi);
    const color = colorForSongNote(solfege, rec.midi).hex;
    notes.push({
      timeSec,
      durationSec: eighthSec,
      midi: rec.midi,
      db: slotInBar === 0 ? ACCENT_DB : (rec.short ? MUSIC_BOX_SONG_VANISH_DB : 0),
      reverb: true,
      label: solfege,
      color,
      hit: true,
      short: rec.short,
      shortDurationSec: rec.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : undefined,
      fadeOutSec: rec.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : undefined,
      click: rec.short ? true : undefined,
    });
  }

  // Final C major chord (C4 E4 G4 C5) on the next eighth-note grid point, fading out smoothly.
  const endingTimeSec = slice.length * eighthSec;
  notes.push({
    timeSec: endingTimeSec,
    durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec,
    midi: MUSIC_BOX_ENDING_CHORD[3], // C5 top voice
    db: 0,
    reverb: true,
    label: "do",
    color: colorForSongNote("do", MUSIC_BOX_ENDING_CHORD[3]).hex,
    hit: true,
    short: true,
    shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
    fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
    chord: MUSIC_BOX_ENDING_CHORD.slice(0, 3), // C4, E4, G4
    chordDb: -3,
  });

  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec;
  const fadeInSec = truncated ? 1.0 : 0;

  return {
    notes,
    bassEvents,
    totalSec,
    fadeInSec,
    title: "音乐盒成曲",
    subtitle: truncated ? `末 ${slice.length}/${sourceNoteCount} 个音` : `共 ${slice.length} 个音`,
    replayLabel: "重播这首",
    bpm: MUSIC_BOX_BPM,
    eighthSec,
    barChords,
    endingChord: MUSIC_BOX_ENDING_CHORD,
    endingTimeSec,
    truncated,
    sourceNoteCount,
    melodyNoteCount: slice.length,
  };
}
