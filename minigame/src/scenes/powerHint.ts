import { TICK_MS } from "../core/constants.ts";
import type { CharacterId, World } from "../core/types.ts";

// TODO(verify): Review the 1 s banner, 180 ms entrance, 1.08× bounce and 28 px glow on device.
export const POWER_HINT = { duration: 1000, entrance: 180, fade: 200, peak: 1.08,
  glowWidth: 28, warning: 2000 } as const;
export const POWER_BANNER = { x: 84, y: 112, w: 600, h: 108 } as const;
export interface PowerEvent { type: "power"; character: CharacterId }
export interface PowerHint { character: CharacterId; elapsed: number }

export function powerHintEvent(world: Readonly<World>): PowerEvent | null {
  return world.sounds.includes("inv_get") ? { type: "power", character: world.character } : null;
}

export function advancePowerHint(hint: PowerHint, elapsed: number, paused: boolean) {
  if (!paused) hint.elapsed += Math.max(0, elapsed);
}

export function powerBannerTransform(elapsed: number) {
  const enter = Math.min(1, Math.max(0, elapsed / POWER_HINT.entrance));
  return { x: -768 * (1 - enter) ** 3,
    scale: 1 + (POWER_HINT.peak - 1) * Math.sin(enter * Math.PI),
    alpha: Math.max(0, Math.min(1, (POWER_HINT.duration - elapsed) / POWER_HINT.fade)) };
}

export function powerGlowAlpha(remaining: number, elapsed: number) {
  if (remaining <= 0) return 0;
  return remaining * TICK_MS <= POWER_HINT.warning ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed / 90)) : 1;
}
