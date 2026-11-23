// M3.4: Pure pitch, dB-gain, and landing sound helpers. Only type-imports core.
import type { WorldSound } from "../core/types.ts";

export const SAMPLE_MIN_MIDI = 60; // C4
export const SAMPLE_MAX_MIDI = 84; // C6
/** Accompaniment level relative to melody (DEV_SPEC M3.4 §1: -9 dB). */
export const ACCOMP_DB = -9;
/** Phrase accent boost (DEV_SPEC M3.4 §2/§3: +3 dB). */
export const ACCENT_DB = 3;
/** Weak octave doubling level used on accented sections. */
export const OCTAVE_DOUBLE_DB = -9;
/** Skipped melody note level during 402 replay (DEV_SPEC M3.4 §4: -12 dB). */
export const SKIPPED_REPLAY_DB = -12;

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const NAME_TO_SEMITONE: Record<string, number> = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6,
  G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};

/** Converts decibels relative to full melody level (0 dB -> 1.0) into linear gain. */
export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/** Resolves the nearest sampled semitone in [C4, C6] and playbackRate ratio for any MIDI pitch. */
export function resolveSample(sampleDir: string, midi: number): {
  readonly path: string;
  readonly sampleMidi: number;
  readonly rate: number;
} {
  const sampleMidi = Math.max(SAMPLE_MIN_MIDI, Math.min(SAMPLE_MAX_MIDI, Math.round(midi)));
  const rate = Math.pow(2, (midi - sampleMidi) / 12);
  return { path: `${sampleDir}/n${sampleMidi}.mp3`, sampleMidi, rate };
}

export function midiToName(midi: number): string {
  const rounded = Math.round(midi);
  const semitone = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES[semitone]}${octave}`;
}

export function nameToMidi(name: string): number {
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(name.trim());
  if (!match) throw new RangeError(`Invalid note name: ${name}`);
  const semitone = NAME_TO_SEMITONE[match[1]];
  if (semitone === undefined) throw new RangeError(`Unknown pitch class: ${match[1]}`);
  return (Number(match[2]) + 1) * 12 + semitone;
}

/**
 * Replaces ordinary cloud landing "jump" cues in world.sounds when music is enabled.
 * Other sounds ("spring", "double_jump", "medal", "enemy_hit", etc.) are preserved untouched.
 * When music is disabled, "jump" stays in world.sounds so the default jump SFX plays normally.
 */
export function replaceLandingJump(sounds: WorldSound[], musicEnabled: boolean): boolean {
  if (!musicEnabled) return false;
  let replaced = false;
  for (let i = sounds.length - 1; i >= 0; i--) {
    if (sounds[i] === "jump") {
      sounds.splice(i, 1);
      replaced = true;
    }
  }
  return replaced;
}
