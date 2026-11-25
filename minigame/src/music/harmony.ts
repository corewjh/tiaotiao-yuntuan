// M3.4 / M3.5: Shared solfege, color helpers, and deterministic PRNG (for musicBox & offline level designers).
// Zero runtime imports from core or side*.

export type SolfegeName = "do" | "re" | "mi" | "fa" | "sol" | "la" | "si";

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

const PENTATONIC_BASE_RGB: Record<SolfegeName, {
  readonly low: readonly [number, number, number];
  readonly mid: readonly [number, number, number];
  readonly high: readonly [number, number, number];
}> = {
  do:  { low: [178, 52, 66],  mid: [228, 86, 98],  high: [255, 148, 156] },
  re:  { low: [190, 96, 30],  mid: [242, 147, 57], high: [255, 192, 118] },
  mi:  { low: [192, 154, 28], mid: [245, 207, 66], high: [255, 232, 134] },
  fa:  { low: [50, 148, 86],  mid: [90, 196, 126], high: [152, 234, 178] },
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] },
  la:  { low: [59, 98, 196],  mid: [108, 156, 242], high: [164, 198, 255] },
  si:  { low: [122, 74, 186], mid: [166, 118, 226], high: [208, 174, 252] },
};

/** Neutral tint for non-Muse comparison modes A & B (soft cloud-silver). */
export const NEUTRAL_CLOUD_COLOR = rgbToColor(204, 212, 228);

export function colorForSongNote(solfege: SolfegeName, midi: number): NoteVisualColor {
  const entry = PENTATONIC_BASE_RGB[solfege];
  const [r, g, b] = midi < 65 ? entry.low : midi >= 72 ? entry.high : entry.mid;
  return rgbToColor(r, g, b);
}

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
