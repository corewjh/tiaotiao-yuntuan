// M3.3b: Side 2 (Gravity Flip) gameplay module, bundled into minigame/subpkg_side2/side2.js and loaded with require().
// Same shape as side1.js / side3.js. The flip itself (GravityFlip) stays in core: it is part of the player physics
// and the collision order (see the M3.3b PR).
import { createBossFx } from "../bossFx/index.ts";
import type { BossClass } from "../core/boss/arena.ts";
import { GravityFlip } from "../core/flip.ts";
import type { World } from "../core/types.ts";
import { create as createFx } from "../fx/side2.ts";
import type { Side2Hooks } from "../fx/side2.ts";
import { createFlipClimbMod } from "./climbView.ts";
import { FlipBeast } from "./flipBeast.ts";
import { flipHooks } from "./render.ts";

import type { SideAttachContext } from "../platform/side.ts";

interface Side2Level { readonly kind: "climb" | "boss" }

export const version = 1;
export { createBossFx, FlipBeast };

let fx: Side2Hooks | undefined;

/** Builds the effect renderer from the loaded textures; without it the chapter draws the plain flip tint. */
export function create(images: readonly HTMLImageElement[]): Side2Hooks {
  fx = createFx(images);
  return fx;
}

export function dispose() {
  fx = undefined;
}

export function bossClass(level: Side2Level): BossClass | null {
  return level.kind === "boss" ? FlipBeast : null;
}

export function attach(world: World, _level: Side2Level, context?: SideAttachContext) {
  world.player.flip = new GravityFlip();
  const climb = createFlipClimbMod(world);
  const base = { ...climb, ...flipHooks(world, () => fx, () => climb.getHover(), w => climb.getGoalVisual(w)) };
  let prevDir: -1 | 1 = world.player.flip.direction;
  world.sideMod = {
    ...base,
    stepAfter(w) {
      base.stepAfter?.(w);
      const dir = w.player.flip?.direction;
      if (dir !== undefined && dir !== prevDir) {
        prevDir = dir;
        context?.playSideFx?.(dir === -1 ? "s2_flip_up" : "s2_flip_down", 0.85);
      }
    },
  };
}
