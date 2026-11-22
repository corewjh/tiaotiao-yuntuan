// M3.3b: Side 1 (Weather) gameplay module, bundled into minigame/subpkg_side1/side1.js and loaded with require().
// Same shape as side2.js / side3.js: version / bossClass / attach, plus create() for the M3.2b effect textures.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import { create as createFx } from "../fx/side1.ts";
import type { Side1Hooks } from "../fx/side1.ts";
import { attachBossStarDrops } from "../sideBossStars.ts";
import { weatherHooks } from "./render.ts";
import { ThunderCloud } from "./thunderCloud.ts";
import { Weather } from "./weather.ts";
import type { WeatherOptions } from "./weather.ts";

interface Side1Level { readonly kind: "climb" | "boss"; readonly weather?: WeatherOptions }

export const version = 1;
export { ThunderCloud, Weather };

let fx: Side1Hooks | undefined;

/** Builds the effect renderer from the loaded textures; without it the chapter draws the plain weather. */
export function create(images: readonly HTMLImageElement[]): Side1Hooks {
  fx = createFx(images);
  return fx;
}

export function bossClass(level: Side1Level): BossClass | null {
  return level.kind === "boss" ? ThunderCloud : null;
}

export function attach(world: World, level: Side1Level) {
  if (level.weather) world.weather = new Weather(level.weather);
  const hooks = weatherHooks(world, () => fx);
  if (level.kind === "boss") attachBossStarDrops(hooks);
  world.sideMod = hooks;
}
