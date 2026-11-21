import { OBJECT, VIEW, WEATHER } from "./constants.ts";
import { objectBox } from "./objects.ts";
import type { StageObject } from "./types.ts";

export type WeatherMode = "rain" | "sun" | "wind" | "lightning" | "windLightning";
export interface Shade {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export interface WeatherOptions {
  readonly mode: WeatherMode;
  readonly shade?: readonly Shade[];
  // The opening screen can be excluded without changing its platform types.
  readonly aboveY?: number;
}

interface RainCloud { readonly baseY: number; depth: number }
interface Gust { readonly direction: -1 | 1; readonly warning: boolean }

export class Weather {
  readonly options: WeatherOptions;
  tick = 0;
  gust: Gust | null = null;
  readonly rainClouds = new Map<StageObject, RainCloud>();
  readonly melting = new Map<StageObject, number>();
  readonly strikes = new Map<StageObject, number>();
  private lastCloud: StageObject | null = null;
  private readonly windOrigins = new Map<StageObject, number>();

  constructor(options: WeatherOptions) {
    this.options = options;
  }

  private eligible(cloud: StageObject) {
    // Spawn, flags and the goal row need fixed coordinates for their markers.
    return !cloud.consumed && cloud.param >= 0 && cloud.y <= (this.options.aboveY ?? Infinity);
  }

  private shaded(cloud: StageObject) {
    const { width, height } = objectBox(cloud.type);
    const x = cloud.x + width / 2, y = cloud.y + height / 2;
    return this.options.shade?.some(area => x >= area.x && x <= area.x + area.width
      && y >= area.y && y <= area.y + area.height) ?? false;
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
    } else if (this.options.mode === "sun" && cloud.type === OBJECT.thinCloud && this.eligible(cloud)
      && !this.melting.has(cloud) && !this.shaded(cloud)) {
      this.melting.set(cloud, WEATHER.sun.meltTicks);
    }
  }

  step(objects: readonly StageObject[], camera: number, random: () => number) {
    this.tick++;
    const { mode } = this.options;
    if (mode === "rain") this.stepRain();
    if (mode === "sun") this.stepSun();
    if (mode === "wind" || mode === "windLightning") this.stepWind(objects);
    if (mode === "lightning" || mode === "windLightning") this.stepLightning(objects, camera, random);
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
  }

  private stepRain() {
    const { sink, recover, maxDepth } = WEATHER.rain;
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

  private stepSun() {
    for (const [cloud, remaining] of this.melting) {
      if (cloud.consumed) {
        this.melting.delete(cloud);
      } else if (!this.shaded(cloud)) {
        if (remaining === 1) {
          cloud.consumed = true;
          this.melting.delete(cloud);
        } else {
          this.melting.set(cloud, remaining - 1);
        }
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
      if (!this.eligible(cloud) || (cloud.type !== OBJECT.platform && cloud.type !== OBJECT.thinCloud)) continue;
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

  private stepLightning(objects: readonly StageObject[], camera: number, random: () => number) {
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
    if (this.tick % interval !== 0) return;
    const { width, height } = objectBox(OBJECT.platform);
    const visible = objects.filter(cloud => cloud.type === OBJECT.platform && this.eligible(cloud)
      && !this.strikes.has(cloud) && cloud.x < VIEW && cloud.x + width > 0
      && cloud.y < camera + VIEW && cloud.y + height > camera);
    if (visible.length > 0) this.strikes.set(visible[Math.floor(random() * visible.length)], this.tick + warningTicks);
  }
}
