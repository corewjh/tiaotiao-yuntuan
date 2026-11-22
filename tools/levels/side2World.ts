import type { BossId } from "../../minigame/src/core/boss/animation.ts";
import type { LevelSession } from "../../minigame/src/core/session.ts";
import type { CharacterId, LevelRows, World } from "../../minigame/src/core/types.ts";
import { createWorld } from "../../minigame/src/core/world.ts";
import { attach } from "../../minigame/src/side2/index.ts";

/** Builds a test or designer world with the same hooks as the game. */
export function createFlipWorld(rows: LevelRows, options: {
  random?: () => number; boss?: BossId; character?: CharacterId; session?: LevelSession;
} = {}): World {
  const world = createWorld(rows, options.random, options.boss, options.character, options.session);
  attach(world, { kind: options.boss ? "boss" : "climb" });
  return world;
}
