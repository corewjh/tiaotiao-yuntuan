// M3.3b-E: Side 3 (portal) effect textures and their timing curves. [本作] all parameters TODO(verify).
// Positions and alpha come only from the simulation tick, the render alpha and world state (no random numbers,
// no per-frame allocation); full-screen flashes stay ≤ 0.2. Textures: tools/gen_side3_fx.ts.
/** Texture order shared by the generator, the chapter table (art.fxFiles) and create(). */
export const FX3_FILES = [
  "fx3_swirl_0", "fx3_swirl_1", "fx3_swirl_2", "fx3_halo_0", "fx3_halo_1", "fx3_halo_2",
  "fx3_ring_0", "fx3_ring_1", "fx3_ring_2", "fx3_arrow_0", "fx3_arrow_1", "fx3_arrow_2",
  "fx3_mote", "fx3_spark", "fx3_streak", "fx3_shadow",
] as const;

export const FX3 = {
  swirlSpin: 0.14,       // rad per tick, outer layer (inner layer turns back at 0.65×)
  suctionMotes: 5,
  suctionPeriod: 28,     // ticks for a mote to fall from the rim into the core
  suctionRadius: 46,     // px
  linkMotes: 5,
  linkPeriod: 36,
  ghostCount: 4,         // moving-entrance afterimages
  ghostStep: 3,          // ticks between afterimages
  collapseTicks: 10,     // entrance shrinks after a teleport
  burstTicks: 12,        // exit ring burst
  trailTicks: 8,         // short streaks under the launched player
  burstSparks: 6,
  phaseTicks: 30,        // Boss phase-change ring (equals the 30-tick grace)
  phaseFlashTicks: 6,
  phaseFlashMax: 0.18,   // full-screen, never stacked with the teleport flash
  maxShotGlows: 16,
} as const;

export interface Side3Fx {
  readonly textures: number;
  readonly swirl: readonly HTMLImageElement[];
  readonly halo: readonly HTMLImageElement[];
  readonly ring: readonly HTMLImageElement[];
  readonly arrow: readonly HTMLImageElement[];
  readonly mote: HTMLImageElement;
  readonly spark: HTMLImageElement;
  readonly streak: HTMLImageElement;
  readonly shadow: HTMLImageElement;
}

export function create(images: readonly HTMLImageElement[]): Side3Fx {
  const [s0, s1, s2, h0, h1, h2, r0, r1, r2, a0, a1, a2, mote, spark, streak, shadow] = images;
  return { textures: images.length, swirl: [s0, s1, s2], halo: [h0, h1, h2], ring: [r0, r1, r2], arrow: [a0, a1, a2],
    mote, spark, streak, shadow };
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

/** 0..1 phase of suction mote `index` at time `t` (0 = on the rim, 1 = swallowed). */
export function suctionPhase(t: number, index: number) {
  const p = t / FX3.suctionPeriod + index / FX3.suctionMotes;
  return p - Math.floor(p);
}
/** Mote alpha: fades in on the rim, out in the core. */
export function suctionAlpha(phase: number) { return Math.sin(Math.PI * clamp(phase)) * 0.9; }

/** Entrance scale after a teleport: collapses to 0.35 and grows back over collapseTicks. */
export function collapseScale(age: number) {
  if (age < 0 || age >= FX3.collapseTicks) return 1;
  return 0.35 + 0.65 * smooth(age / FX3.collapseTicks);
}
/** The collapsing ring: radius shrinks from 1 to 0.15 and fades. */
export function collapseRing(age: number) {
  return age < 0 || age >= FX3.collapseTicks ? 0 : 1 - age / FX3.collapseTicks;
}
/** Exit burst ring radius in px and its alpha. */
export function burstRadius(age: number) { return 26 + 120 * (1 - (1 - clamp(age / FX3.burstTicks)) ** 2); }
export function burstAlpha(age: number) { return age < 0 || age >= FX3.burstTicks ? 0 : (1 - age / FX3.burstTicks) ** 1.5; }
export function trailAlpha(age: number) { return age < 0 || age >= FX3.trailTicks ? 0 : 1 - age / FX3.trailTicks; }

/** Boss phase change: expanding ring (px) and a short full-screen tint ≤ phaseFlashMax. */
export function phaseRingRadius(age: number) { return 40 + 9 * age; }
export function phaseRingAlpha(age: number) { return age < 0 || age >= FX3.phaseTicks ? 0 : (1 - age / FX3.phaseTicks) ** 1.3; }
export function phaseFlashAlpha(age: number) {
  return age < 0 || age >= FX3.phaseFlashTicks ? 0 : FX3.phaseFlashMax * (1 - age / FX3.phaseFlashTicks);
}

/** Door-shadow telegraph growth 0..1 from the remaining warning ticks. */
export function telegraphGrowth(remaining: number, total: number) { return smooth(1 - remaining / total); }

// M3.3f §3: Ring Beast's three role rings (canvas only, no textures).
export const RING_FX = {
  radius: 30,            // px, entry ring
  innerSpin: 0.12,       // rad per tick, inner pattern (cooling turns at 40%)
  burstTicks: 12,        // exit-cloud appear / vanish light-dot burst
  burstDots: 10,         // ≤ 2 bursts at once → ≤ 20 dots
  burstReach: 46,        // px
} as const;

/** Washed-out but still light version of a ring colour for the shared cooldown (no darkening). */
export function softenColor(hex: string, amount = 0.62) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const light = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const gray = light + (255 - light) * 0.25; // keep the gray bright
  const out = rgb.map(c => Math.round(c + (gray - c) * amount));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

/** 0..1 breathing of the upward exit target ring. */
export function exitBreath(t: number) { return 0.5 + 0.5 * Math.sin(t * 0.22); }

/** Light-dot burst: progress 0..1 for an age in ticks, or -1 when inactive. */
export function ringBurstProgress(age: number) {
  return age < 0 || age >= RING_FX.burstTicks ? -1 : age / RING_FX.burstTicks;
}
