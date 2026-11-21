import type { Settlement } from "../core/types.ts";
import { clamp01, easeOutBack, easeOutCubic, fxCount, noise } from "../render/celebration.ts";
import type { FxViewport } from "../render/celebration.ts";
import { RESULT_FX } from "./resultFx.ts";
import type { ResultFx } from "./resultFx.ts";

// [本作] TODO(verify): M2.8c result celebration, all render-time milliseconds and design pixels.
export const CELEBRATION = { particles: 40, rainLoop: 14, rainOpening: 3000, loop: 2400,
  characterWidth: 120 * 200 / 170, lift: 70, clearance: 220, footOffset: 206,
  panelEntrance: 220, cloudExit: 300, fireworkLife: 900, repeatStart: 4900, repeat: 3500 } as const;
export interface ResultLayout {
  panel: { x: number; y: number; w: number; h: number };
  character: { x: number; y: number; scale: number; position: "below" | "crown" };
  valueX: number;
  valueWidth: number;
  crownY: number;
}
export function resultLayout(panelHeight: number, crownY: number, view: FxViewport, gapBelow = 0): ResultLayout {
  const bottom = 207 + panelHeight;
  const roomBelow = view.y + view.height - bottom;
  const below = roomBelow >= CELEBRATION.clearance;
  const scale = below ? Math.min(1, (roomBelow - gapBelow) / CELEBRATION.clearance) : 1;
  return { panel: { x: 61, y: 207, w: 646, h: panelHeight }, crownY,
    character: { x: below ? 384 : 624, y: below ? bottom + gapBelow + CELEBRATION.footOffset * scale : crownY + 18, scale,
      position: below ? "below" : "crown" }, valueX: below ? 522 : 430, valueWidth: below ? 232 : 180 };
}
export function resultEntrance(fx: Pick<ResultFx, "time" | "cloudEntrance">) {
  const t = clamp01(fx.time / CELEBRATION.panelEntrance);
  return { alpha: t, scale: 0.92 + 0.08 * easeOutBack(t),
    cloud: fx.cloudEntrance ? 1 + easeOutCubic(clamp01(fx.time / CELEBRATION.cloudExit)) : 2 };
}
// [本作] TODO(verify): M2.8f F16. The loop is drawn 1200 ms ahead so the first crouch starts ~100 ms
// after the result appears and the first cheer jump lands with the first crowns, not 1.3 s later.
export const CHEER_LEAD = 1200;
export function resultCheerPose(time: number) {
  const t = Math.max(0, time) % CELEBRATION.loop;
  if (t < 1300) return { frame: 3, lift: Math.sin(t / 1300 * Math.PI * 2) * 3, sx: 1, sy: 1 };
  if (t < 1420) return { frame: 0, lift: 0, sx: 1, sy: 1 };
  if (t < 1700) return { frame: 1, lift: CELEBRATION.lift * easeOutCubic((t - 1420) / 280), sx: 1, sy: 1 };
  if (t < 1900) return { frame: 2, lift: CELEBRATION.lift, sx: 1, sy: 1 };
  if (t < 2120) return { frame: 2, lift: CELEBRATION.lift * (1 - ((t - 1900) / 220) ** 2), sx: 1, sy: 1 };
  const squash = 1 - easeOutCubic((t - 2120) / 280);
  return { frame: 3, lift: 0, sx: 1 + 0.12 * squash, sy: 1 - 0.1 * squash };
}
export interface Firework { at: number; x: number; y: number; count: number; color: number; crown?: boolean }
export function resultFireworks(fx: Readonly<ResultFx>, score?: Readonly<Settlement>, crownY = 616): Firework[] {
  const bursts: Firework[] = [
    { at: 300, x: 200, y: 150, count: 24, color: 0 },
    { at: 800, x: 568, y: 130, count: 24, color: 2 },
    { at: 1400, x: 384, y: 90, count: 24, color: 3 },
  ];
  const cycle = Math.floor((fx.time - CELEBRATION.repeatStart) / CELEBRATION.repeat);
  if (cycle >= 0) bursts.push({ at: CELEBRATION.repeatStart + cycle * CELEBRATION.repeat,
    x: 150 + noise(cycle + fx.seed) * 468, y: 70 + noise(cycle + fx.seed + 9) * 100, count: 16, color: cycle % 6 });
  if (score?.crowns === 3 && !fx.skipped) bursts.push({
    at: RESULT_FX.crownDelay + score.crowns * RESULT_FX.crownInterval,
    x: 384, y: crownY, count: 24, color: 1, crown: true,
  });
  return bursts.filter(burst => fx.time >= burst.at && fx.time < burst.at + CELEBRATION.fireworkLife);
}
export function resultParticleCount(fx: Readonly<ResultFx>, score: Readonly<Settlement>) {
  const rain = fxCount(fx.time < CELEBRATION.rainOpening ? CELEBRATION.particles : CELEBRATION.rainLoop, fx.quality);
  // M2.8f F12: each burst's 100 ms bloom counts as one more element.
  const sparks = resultFireworks(fx, score).reduce((sum, burst) => sum + fxCount(burst.count, fx.quality)
    + (fx.time - burst.at < 100 ? 1 : 0), 0);
  const activeCrown = !fx.skipped && fx.crownTime >= 0 && fx.crownTime < score.crowns * RESULT_FX.crownInterval;
  const flashAge = fx.crownTime - 2 * RESULT_FX.crownInterval;
  const flash = !fx.skipped && score.crowns === 3 && flashAge >= 0 && flashAge < RESULT_FX.flash ? 1 : 0;
  // Each crown also draws a halo; it shares the same active interval as its star burst.
  return rain + sparks + (activeCrown ? fxCount(RESULT_FX.stars, fx.quality) + 1 : 0) + flash;
}
