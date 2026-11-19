import type { World } from "../core/types.ts";
import { stepWorld } from "../core/world.ts";
import { NO_INPUT } from "../core/types.ts";
import type { Controller } from "../input/controller.ts";

export function stepPlay(world: World, controls: Controller, inputLocked = false) {
  const player = world.player;
  stepWorld(world, inputLocked ? NO_INPUT : controls.take(player, world.tick + 1));
  if (world.player !== player) controls.reset();
}
