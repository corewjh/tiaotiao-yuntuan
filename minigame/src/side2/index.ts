// M3.3b: Side 2 (Gravity Flip) gameplay module. Same shape as subpkg_side3/side3.js (version / bossClass / attach).
// The flip itself stays in core (it is part of the player physics and collision order); see the M3.3b PR.
import type { BossClass } from "../core/boss/arena.ts";
import { FlipBeast } from "../core/boss/flipBeast.ts";
import { GravityFlip } from "../core/flip.ts";
import type { World } from "../core/types.ts";

interface Side2Level { readonly kind: "climb" | "boss" }

export const version = 1;

function bossClass(level: Side2Level): BossClass | null {
  return level.kind === "boss" ? FlipBeast : null;
}

function attach(world: World, _level: Side2Level) {
  world.player.flip = new GravityFlip();
}

export const side2 = { version, bossClass, attach };
