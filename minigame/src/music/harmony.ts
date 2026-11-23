// M3.4 / M3.4c: Shared C-major solfege helper and deterministic PRNG (for offline level designers).
// Zero runtime imports from core or side*.
import type { SolfegeName } from "./song.ts";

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
