import { FINISH_FRAMES } from "../core/constants.ts";
import { NO_INPUT } from "../core/types.ts";
import type { CharacterId, World } from "../core/types.ts";
import { stepWorld } from "../core/world.ts";

// TODO(verify): Review 1.8 s, 1.1× push-in and the final 250 ms fade on device.
export const VICTORY = { duration: 1800, fade: 250, zoom: 1.1, particles: 28 } as const;
export interface Victory {
  elapsed: number;
  character: CharacterId;
  boss: boolean;
}

export function beginVictory(world: Readonly<World>): Victory | null {
  if (world.endless || !world.sounds.includes("clear")) return null;
  return { elapsed: 0, character: world.character, boss: world.arena !== null };
}

export function advanceVictory(victory: Victory, elapsed: number, world: Readonly<World>) {
  if (!world.paused) victory.elapsed = Math.min(VICTORY.duration, victory.elapsed + Math.max(0, elapsed));
  return victory.elapsed >= VICTORY.duration && world.settlement !== null;
}

export function skipVictory(world: World) {
  // Preserve the exact finishing path and all settlement fields, including its stopped clock.
  for (let i = 0; i < FINISH_FRAMES && world.result === "finishing"; i++) stepWorld(world, NO_INPUT);
}
