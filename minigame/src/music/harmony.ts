// M3.4 / M3.4c: Shared C-major chord definitions, solfege helpers, and deterministic PRNG (for offline designers).
// Zero runtime imports from core or side*.
import type { SolfegeName } from "./song.ts";

export type FreeChordName = "C" | "G" | "Am" | "F";

export interface FreeChordDef {
  readonly name: FreeChordName;
  /** Root pitch class (0 = C, 5 = F, 7 = G, 9 = A). */
  readonly rootPc: number;
  /** Chord tones as pitch classes (0..11). */
  readonly chordPcs: readonly number[];
  /** Accompaniment voicing with lowest note on the chord root. */
  readonly voicing: readonly number[];
}

export const FREE_PROGRESSION: readonly FreeChordDef[] = [
  { name: "C",  rootPc: 0, chordPcs: [0, 4, 7],  voicing: [48, 60, 64, 67] },
  { name: "G",  rootPc: 7, chordPcs: [7, 11, 2], voicing: [55, 59, 62, 67] },
  { name: "Am", rootPc: 9, chordPcs: [9, 0, 4],  voicing: [57, 60, 64, 69] },
  { name: "F",  rootPc: 5, chordPcs: [5, 9, 0],  voicing: [53, 57, 60, 65] },
] as const;

const PC_TO_C_SOLFEGE: Record<number, SolfegeName> = {
  0: "do", 2: "re", 4: "mi", 5: "fa", 7: "sol", 9: "la", 11: "si",
};

export function cMajorSolfege(midi: number): SolfegeName {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return PC_TO_C_SOLFEGE[pc] ?? "do";
}

/** Deterministic PRNG (mulberry32) used by offline level designers and tests. */
export function mulberry32(seed: number): () => number {
  let state = (seed | 0) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sectionForY(y: number, startY: number, goalY: number): 0 | 1 | 2 {
  const span = Math.max(1, startY - goalY);
  const ratio = Math.max(0, Math.min(0.999999, (startY - y) / span));
  return Math.min(2, Math.floor(ratio * 3)) as 0 | 1 | 2;
}

/** Nearest tonic C that is >= C5 (72) and inside [72, 84], tie -> higher. */
export function goalTonicMidi(prevMidi: number): number {
  return Math.abs(84 - prevMidi) <= Math.abs(72 - prevMidi) ? 84 : 72;
}
