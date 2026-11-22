// M3.1 weather mechanic (moved from core/weather.ts in M3.3b; ships in subpkg_side1/side1.js).
import { OBJECT, VIEW, WEATHER } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import type { StageObject } from "../core/types.ts";
import { registerWeather } from "../core/weatherHook.ts";

export type WeatherMode = "rain" | "sun" | "wind" | "lightning" | "windLightning";
export interface WeatherOptions {
  readonly mode: WeatherMode;
  // The opening screen can be excluded without changing its platform types.
  readonly rainSinkMax?: number;
  readonly lightningAboveY?: number;
  readonly aboveY?: number;
}

interface RainCloud { readonly baseY: number; depth: number }
interface Gust { readonly direction: -1 | 1; readonly warning: boolean }

export function isWindCloud(type: number) {
  return type === OBJECT.platform || type === OBJECT.vanish || type === OBJECT.spring || type === OBJECT.thinCloud;
}

export class Weather {
  readonly options: WeatherOptions;
  tick = 0;
  gust: Gust | null = null;
  readonly rainClouds = new Map<StageObject, RainCloud>();
  readonly melting = new Map<StageObject, number>();
  readonly strikes = new Map<StageObject, number>();
  splash: { x: number; y: number; tick: number } | null = null;
  private lightningTicks = 0;
  private lastCloud: StageObject | null = null;
  private readonly windOrigins = new Map<StageObject, number>();

  constructor(options: WeatherOptions) {
    this.options = options;
  }

  /** A lost life rebuilds the level weather from its options (dry clouds, first gust again). */
  restart(): Weather {
    return new Weather(this.options);
  }

  private eligible(cloud: StageObject) {
    // Spawn, flags and the goal row need fixed coordinates for their markers.
    return !cloud.consumed && cloud.param >= 0 && cloud.y <= (this.options.aboveY ?? Infinity);
  }

  private visible(cloud: StageObject, camera: number) {
    const { width, height } = objectBox(cloud.type);
    return cloud.x < VIEW && cloud.x + width > 0 && cloud.y < camera + VIEW && cloud.y + height > camera;
  }

  springFlicker(cloud: StageObject) {
    const elapsed = this.tick - (this.strikes.get(cloud) ?? Infinity);
    return elapsed >= WEATHER.lightning.springTicks - WEATHER.lightning.flickerTicks
      && elapsed < WEATHER.lightning.springTicks;
  }

  land(cloud: StageObject) {
    if (this.options.mode === "rain") {
      if (this.rainClouds.has(cloud)) {
        this.lastCloud = cloud;
      } else if (cloud.type === OBJECT.platform && this.eligible(cloud)) {
        this.lastCloud = cloud;
        this.rainClouds.set(cloud, { baseY: cloud.y, depth: 0 });
      } else {
        this.lastCloud = null;
      }
      if (this.lastCloud) this.splash = { x: cloud.x + objectBox(cloud.type).width / 2, y: cloud.y, tick: this.tick };
    } else if (this.options.mode === "sun" && cloud.type === OBJECT.thinCloud && this.eligible(cloud)) {
      const { meltTicks } = WEATHER.sun;
      this.melting.set(cloud, Math.min(this.melting.get(cloud) ?? meltTicks, meltTicks));
    }
  }

  step(objects: readonly StageObject[], camera: number, random: () => number, playerY = camera + VIEW) {
    this.tick++;
    const { mode } = this.options;
    if (mode === "rain") this.stepRain();
    if (mode === "sun") this.stepSun(objects, camera);
    if (mode === "wind" || mode === "windLightning") this.stepWind(objects);
    if (mode === "lightning" || mode === "windLightning") this.stepLightning(objects, camera, random, playerY);
  }

  stop() {
    for (const [cloud, rain] of this.rainClouds) cloud.py = cloud.y = rain.baseY;
    for (const [cloud, originalX] of this.windOrigins) {
      cloud.px = cloud.x = cloud.patrolX ?? originalX;
      delete cloud.patrolX;
    }
    for (const cloud of this.strikes.keys()) {
      if (cloud.type !== OBJECT.spring) continue;
      cloud.type = OBJECT.platform;
      cloud.pressed = 0;
    }
    this.rainClouds.clear();
    this.windOrigins.clear();
    this.strikes.clear();
    this.melting.clear();
    this.gust = this.lastCloud = null;
    this.splash = null;
  }

  private stepRain() {
    const { sink, recover } = WEATHER.rain;
    const maxDepth = this.options.rainSinkMax ?? WEATHER.rain.maxDepth;
    for (const [cloud, rain] of this.rainClouds) {
      if (cloud.consumed) {
        this.rainClouds.delete(cloud);
        if (this.lastCloud === cloud) this.lastCloud = null;
        continue;
      }
      const change = cloud === this.lastCloud ? sink : -recover;
      // Round tenths before clamping so both exact limits are reached on time.
      rain.depth = Math.max(0, Math.min(maxDepth, Math.round((rain.depth + change) * 10) / 10));
      cloud.y = rain.baseY + rain.depth;
      if (rain.depth === 0) this.rainClouds.delete(cloud);
    }
  }

  private stepSun(objects: readonly StageObject[], camera: number) {
    const { exposureTicks, meltTicks } = WEATHER.sun;
    for (const [cloud, remaining] of this.melting) {
      if (cloud.consumed || remaining === 1) {
        cloud.consumed = true;
        this.melting.delete(cloud);
      } else this.melting.set(cloud, remaining - 1);
    }
    for (const cloud of objects) {
      if (cloud.type === OBJECT.thinCloud && this.eligible(cloud) && !this.melting.has(cloud) && this.visible(cloud, camera)) {
        this.melting.set(cloud, exposureTicks + meltTicks);
      }
    }
  }

  private stepWind(objects: readonly StageObject[]) {
    const { interval, duration, warningTicks, speed } = WEATHER.wind;
    const cycle = Math.floor(this.tick / interval);
    const phase = this.tick % interval;
    const active = cycle > 0 && phase < duration;
    const warning = phase >= interval - warningTicks;
    const direction = (cycle + Number(warning)) % 2 === 1 ? 1 : -1;
    this.gust = active || warning ? { direction, warning } : null;
    if (!active) return;
    for (const cloud of objects) {
      if (!isWindCloud(cloud.type) || !this.eligible(cloud)) continue;
      if (!this.windOrigins.has(cloud)) this.windOrigins.set(cloud, cloud.x);
      // Keep a moving cloud's patrol phase independent of its wind displacement.
      if (cloud.param > 0) cloud.patrolX ??= cloud.x;
      cloud.x += direction * speed;
      const width = objectBox(cloud.type).width;
      if (cloud.x > VIEW || cloud.x < -width) {
        cloud.x += (cloud.x > VIEW ? -1 : 1) * (VIEW + width);
        cloud.px = cloud.x;
      }
    }
  }

  private stepLightning(objects: readonly StageObject[], camera: number, random: () => number, playerY: number) {
    const { interval, warningTicks, springTicks } = WEATHER.lightning;
    for (const [cloud, strikeAt] of this.strikes) {
      if (cloud.consumed || this.tick === strikeAt + springTicks) {
        if (cloud.type === OBJECT.spring) {
          cloud.type = OBJECT.platform;
          cloud.pressed = 0;
        }
        this.strikes.delete(cloud);
      } else if (this.tick === strikeAt) {
        cloud.type = OBJECT.spring;
        cloud.sink = 0;
      }
    }
    if (this.lightningTicks === 0 && playerY >= (this.options.lightningAboveY ?? Infinity)) return;
    if (++this.lightningTicks % interval !== 0 || playerY >= (this.options.lightningAboveY ?? Infinity)) return;
    const above: StageObject[] = [], remaining: StageObject[] = [];
    for (const cloud of objects) {
      if (cloud.type !== OBJECT.platform || !this.eligible(cloud) || this.strikes.has(cloud)
          || !this.visible(cloud, camera)) continue;
      const pool = cloud.y >= playerY - VIEW && cloud.y < playerY ? above : remaining;
      pool.push(cloud);
    }
    for (let i = 0; i < 2; i++) {
      const pool = above.length ? above : remaining;
      if (!pool.length) break;
      const index = Math.floor(random() * pool.length);
      this.strikes.set(pool[index], this.tick + warningTicks);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
  }
}

registerWeather(options => new Weather(options));
