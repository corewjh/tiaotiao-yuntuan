// M3.3b: Side 1 (Weather) gameplay module, bundled into minigame/subpkg_side1/side1.js and loaded with require().
// Same shape as side2.js / side3.js: version / bossClass / attach, plus create() for the M3.2b effect textures.
import { createBossFx } from "../bossFx/index.ts";
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import { create as createFx } from "../fx/side1.ts";
import type { Side1Hooks } from "../fx/side1.ts";
import { weatherHooks } from "./render.ts";
import { ThunderCloud } from "./thunderCloud.ts";
import { Weather } from "./weather.ts";
import type { WeatherOptions } from "./weather.ts";

import type { SideAttachContext } from "../platform/side.ts";

interface Side1Level { readonly kind: "climb" | "boss"; readonly weather?: WeatherOptions }

export const version = 1;
export { createBossFx, ThunderCloud, Weather };

let fx: Side1Hooks | undefined;

/** Builds the effect renderer from the loaded textures; without it the chapter draws the plain weather. */
export function create(images: readonly HTMLImageElement[]): Side1Hooks {
  fx = createFx(images);
  return fx;
}

export function dispose() {
  fx = undefined;
}

export function bossClass(level: Side1Level): BossClass | null {
  return level.kind === "boss" ? ThunderCloud : null;
}

export function attach(world: World, level: Side1Level, context?: SideAttachContext) {
  if (level.weather) world.weather = new Weather(level.weather);
  const hooks = weatherHooks(world, () => fx);
  let prevWarn = false;
  let prevMelting = new Set<object>();
  let lastZapTick = -1;
  world.sideMod = {
    ...hooks,
    stepAfter(w) {
      hooks.stepAfter?.(w);
      const wt = w.weather;
      const playFx = context?.playSideFx;
      if (!wt || !playFx) return;
      const warn = Boolean(wt.gust?.warning);
      if (warn && !prevWarn) playFx("s1_wind", 0.72);
      prevWarn = warn;
      // Detect thin clouds that just finished melting (removed from melting map while consumed)
      let melted = false;
      for (const obj of prevMelting) {
        if (!wt.melting.has(obj as never) && (obj as { consumed?: boolean }).consumed) { melted = true; break; }
      }
      if (melted) playFx("s1_melt", 0.78);
      prevMelting = new Set(wt.melting.keys());
      // Detect lightning strike landing on a cloud this tick
      if (wt.tick !== lastZapTick) {
        for (const strikeAt of wt.strikes.values()) {
          if (strikeAt === wt.tick) { lastZapTick = wt.tick; playFx("s1_zap", 0.85); break; }
        }
      }
    },
  };
}
