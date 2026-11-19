import { FINISH_FRAMES } from "../core/constants.ts";
import { NO_INPUT } from "../core/types.ts";
import type { CharacterId, World } from "../core/types.ts";
import { stepWorld } from "../core/world.ts";
import { clamp01, easeInOut, updateFxQuality } from "../render/celebration.ts";
import type { FxQuality } from "../render/celebration.ts";

// [本作] TODO(verify): M2.8c render-time timeline; never changes finishing or settlement.
export const VICTORY = { duration: 2150, cloudStart: 1700, cloudDuration: 450, skipDuration: 250,
  zoom: 1.08, zoomDuration: 1400, particles: 36, stars: 12 } as const;
export interface Victory {
  elapsed: number;
  character: CharacterId;
  boss: boolean;
  skipElapsed: number | null;
  quality: FxQuality;
}

export function beginVictory(world: Readonly<World>): Victory | null {
  if (world.endless || !world.sounds.includes("clear")) return null;
  return { elapsed: 0, character: world.character, boss: world.arena !== null,
    skipElapsed: null, quality: { slow: 0, reduced: false } };
}

export function advanceVictory(victory: Victory, elapsed: number, world: Readonly<World>) {
  if (!world.paused) {
    const delta = Math.max(0, elapsed);
    updateFxQuality(victory.quality, delta);
    if (victory.skipElapsed === null) victory.elapsed = Math.min(VICTORY.duration, victory.elapsed + delta);
    else victory.skipElapsed = Math.min(VICTORY.skipDuration, victory.skipElapsed + delta);
  }
  const complete = victory.skipElapsed === null ? victory.elapsed >= VICTORY.duration : victory.skipElapsed >= VICTORY.skipDuration;
  return complete && world.settlement !== null;
}

export function victoryCloudProgress(victory: Readonly<Victory>) {
  return easeInOut(victory.skipElapsed === null
    ? clamp01((victory.elapsed - VICTORY.cloudStart) / VICTORY.cloudDuration)
    : clamp01(victory.skipElapsed / VICTORY.skipDuration));
}

export function requestVictorySkip(victory: Victory, world: World) {
  if (victory.skipElapsed !== null) return;
  victory.skipElapsed = 0;
  skipVictory(world);
}

export function skipVictory(world: World) {
  // Preserve the exact finishing path and all settlement fields, including its stopped clock.
  for (let i = 0; i < FINISH_FRAMES && world.result === "finishing"; i++) stepWorld(world, NO_INPUT);
}
