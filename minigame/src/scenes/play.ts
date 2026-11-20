import type { World } from "../core/types.ts";
import { isWorldFrozen, stepWorld } from "../core/world.ts";
import { NO_INPUT } from "../core/types.ts";
import type { Controller } from "../input/controller.ts";

export function stepPlay(world: World, controls: Controller, inputLocked = false) {
  const player = world.player;
  const frozen = isWorldFrozen(world);
  stepWorld(world, inputLocked || frozen ? NO_INPUT : controls.take(player, world.tick + 1, world.modifiers));
  if (!frozen && isWorldFrozen(world)) controls.reset();
  if (world.player !== player) controls.reset();
}
