import { OBJECT, TICK_MS, VIEW } from "./core/constants.ts";
import { createObject, objectBox } from "./core/objects.ts";
import type { StageObject, World, WorldMod } from "./core/types.ts";

const STAR = objectBox(OBJECT.medal);
const LIFETIME = 3000 / TICK_MS;
// [本作] TODO(verify) M3.3c §6. Fan out briefly, then keep falling at pickup speed.
const SPREAD_TICKS = 12;
const SPREAD_SPEED = 0.75;
const FALL_SPEED = 0.5;

interface Drop {
  star: StageObject;
  spawnedAt: number;
  vx: number;
}

const activeDrops = new WeakMap<World, { objects: StageObject[]; drops: Drop[] }>();

export function dropBossStars(world: World, x: number, y: number) {
  let state = activeDrops.get(world);
  if (state?.objects !== world.objects) {
    state = { objects: world.objects, drops: [] };
    activeDrops.set(world, state);
  }
  for (let offset = -2; offset <= 2; offset++) {
    const star = createObject(x - STAR.width / 2, y - STAR.height / 2, OBJECT.medal, 0);
    world.objects.push(star);
    state.drops.push({ star, spawnedAt: world.tick, vx: offset * SPREAD_SPEED });
  }
}

function stepBossStars(world: World) {
  const state = activeDrops.get(world);
  if (!state) return;
  if (state.objects !== world.objects) {
    activeDrops.delete(world);
    return;
  }
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const { star, spawnedAt, vx } = state.drops[i];
    const age = world.tick - spawnedAt;
    if (star.consumed || age >= LIFETIME) {
      star.consumed = true;
      state.drops.splice(i, 1);
      continue;
    }
    if (age <= SPREAD_TICKS) star.x = Math.max(0, Math.min(VIEW - STAR.width, star.x + vx));
    star.y += FALL_SPEED;
  }
}

/** Move ordinary medal objects before normal collision, including the Boss exit and death animations. */
export function attachBossStarDrops(mod: WorldMod) {
  const stepBefore = mod.stepBefore;
  mod.stepBefore = function (world) {
    stepBefore?.call(this, world);
    stepBossStars(world);
  };
}
