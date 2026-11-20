import { FINISH_FRAMES } from "../core/constants.ts";
import { NO_INPUT } from "../core/types.ts";
import type { CharacterId, World } from "../core/types.ts";
import { stepWorld } from "../core/world.ts";
import { clamp01, easeInQuad, updateFxQuality } from "../render/celebration.ts";
import type { FxQuality } from "../render/celebration.ts";

// [本作] TODO(verify): M2.8c render-time timeline; never changes finishing or settlement.
export const VICTORY = { duration: 2150, cloudStart: 1700, cloudDuration: 450, skipDuration: 250,
  zoom: 1.08, zoomDuration: 1400, particles: 36, stars: 12 } as const;
export interface Victory {
  elapsed: number;
  character: CharacterId;
  boss: boolean;
  skipElapsed: number | null;
  /** Natural cloud clock (0..1) when skipped; the fast curtain continues from here. M2.8f F2. */
  skipFrom: number;
  quality: FxQuality;
}

export function beginVictory(world: Readonly<World>): Victory | null {
  if (world.endless || !world.sounds.includes("clear")) return null;
  return { elapsed: 0, character: world.character, boss: world.arena !== null,
    skipElapsed: null, skipFrom: 0, quality: { slow: 0, reduced: false } };
}

export function advanceVictory(victory: Victory, elapsed: number, world: Readonly<World>) {
  if (!world.paused) {
    const delta = Math.max(0, elapsed);
    updateFxQuality(victory.quality, delta);
    if (victory.skipElapsed === null) victory.elapsed = Math.min(VICTORY.duration, victory.elapsed + delta);
    else victory.skipElapsed = Math.min(skipLength(victory), victory.skipElapsed + delta);
  }
  const complete = victory.skipElapsed === null ? victory.elapsed >= VICTORY.duration : victory.skipElapsed >= skipLength(victory);
  return complete && world.settlement !== null;
}

// [本作] TODO(verify): a skip keeps the curtain's current position and only speeds up the rest,
// M2.8f F1: the curtain accelerates in (easeIn) and the result page carries it out with easeOut.
// so a late skip never drops the clouds or takes longer than the natural remainder (M2.8f F2).
const naturalCloudClock = (victory: Readonly<Victory>) => clamp01((victory.elapsed - VICTORY.cloudStart) / VICTORY.cloudDuration);
export function skipLength(victory: Readonly<Victory>) { return VICTORY.skipDuration * (1 - victory.skipFrom); }

export function victoryCloudProgress(victory: Readonly<Victory>) {
  if (victory.skipElapsed === null) return easeInQuad(naturalCloudClock(victory));
  const length = skipLength(victory);
  const t = length <= 0 ? 1 : clamp01(victory.skipElapsed / length);
  return easeInQuad(victory.skipFrom + (1 - victory.skipFrom) * t);
}

export function requestVictorySkip(victory: Victory, world: World) {
  if (victory.skipElapsed !== null) return;
  victory.skipFrom = naturalCloudClock(victory);
  victory.skipElapsed = 0;
  skipVictory(world);
}

export function skipVictory(world: World) {
  // Preserve the exact finishing path and all settlement fields, including its stopped clock.
  for (let i = 0; i < FINISH_FRAMES && world.result === "finishing"; i++) stepWorld(world, NO_INPUT);
}
