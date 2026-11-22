// M3.3b: Side 1 (Weather) gameplay module. Same shape as subpkg_side3/side3.js (version / bossClass / attach).
// Still bundled into the main package: see the M3.3b PR for why it is not required from subpkg_side1 yet.
import type { BossClass } from "../core/boss/arena.ts";
import { ThunderCloud } from "../core/boss/thunderCloud.ts";
import type { World } from "../core/types.ts";
import { Weather } from "../core/weather.ts";
import type { WeatherOptions } from "../core/weather.ts";

interface Side1Level { readonly kind: "climb" | "boss"; readonly weather?: WeatherOptions }

export const version = 1;

function bossClass(level: Side1Level): BossClass | null {
  return level.kind === "boss" ? ThunderCloud : null;
}

function attach(world: World, level: Side1Level) {
  if (level.weather) world.weather = new Weather(level.weather);
}

export const side1 = { version, bossClass, attach };
