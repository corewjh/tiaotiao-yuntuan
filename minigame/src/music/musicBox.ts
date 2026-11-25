// M3.4f Chunk 28: Level 403 "音乐盒" realtime pentatonic rules, snap grid, cloud signatures, and anti-noise.
// Zero runtime imports from core or side*. All numeric parameters are design proposals: TODO(verify).
import { colorForSongNote } from "./song.ts";
import type { NoteVisualColor, SolfegeName } from "./song.ts";
import { midiToName, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";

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

/** Vanishing cloud short-note envelope & level (~120 ms truncated + fadeout, -6 dB). TODO(verify) */
export const MUSIC_BOX_VANISH_DURATION_SEC = 0.12;
export const MUSIC_BOX_VANISH_FADE_SEC = 0.04;
export const MUSIC_BOX_VANISH_DB = -6;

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
