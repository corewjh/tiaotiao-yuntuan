import type { World } from "../core/types.ts";
import { stepWorld } from "../core/world.ts";
import type { Controller } from "../input/controller.ts";

export function stepPlay(world: World, controls: Controller) {
  const player = world.player;
  stepWorld(world, controls.take(player, world.tick + 1));
  if (world.player !== player) controls.reset();
}
