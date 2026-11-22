import assert from "node:assert/strict";
import test from "node:test";
import { MARKER, OBJECT, WEATHER } from "../minigame/src/core/constants.ts";
import { createObject } from "../minigame/src/core/objects.ts";
import type { World } from "../minigame/src/core/types.ts";
import { Weather } from "../minigame/src/core/weather.ts";
import type { WeatherMode } from "../minigame/src/core/weather.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { BossFxState, FX1, FX1_DRAWS, FX1_MAX_DRAWS, afterglow, boltAlpha, boltWidth, create, flashAlpha, hitAlpha,
  hitRadius, meltGlow, meltProgress, splashAlpha, splashScale, warnGlow, windUpGlow } from "../minigame/src/fx/side1.ts";
import { drawWind } from "../minigame/src/render/wind.ts";
import { canvasMock } from "./helpers/canvas.ts";

const images = Array.from({ length: 6 }, () => ({ width: 40, height: 40 }) as HTMLImageElement);
const rows = [[52, 700, OBJECT.platform, MARKER.start], [52, 610, OBJECT.platform, MARKER.checkpoint]];

test("M3.2b-3: rain splash lives 9 ticks, grows and fades", () => {
  assert.ok(splashAlpha(0) > 0.9 && splashAlpha(9) === 0 && splashAlpha(-1) === 0);
  for (let age = 1; age < 9; age++) {
    assert.ok(splashAlpha(age) < splashAlpha(age - 1));
    assert.ok(splashScale(age) > splashScale(age - 1));
  }
});

test("M3.2b-3: sun glow ramps in over the exposure, is full while melting, and sparks follow the 17-tick melt", () => {
  const { exposureTicks, meltTicks } = WEATHER.sun;
  assert.equal(meltGlow(exposureTicks + meltTicks), 0);
  assert.equal(meltGlow(FX1.glowStart + 1), 0);
  let last = 0;
  for (let remaining = FX1.glowStart; remaining >= meltTicks; remaining--) {
    assert.ok(meltGlow(remaining) >= last);
    last = meltGlow(remaining);
  }
  assert.equal(meltGlow(meltTicks), 1);
  assert.equal(meltGlow(1), 1);
  assert.equal(meltProgress(meltTicks + 1), 0);
  assert.equal(meltProgress(meltTicks), 0);
  assert.ok(meltProgress(1) > 0.9);
});

test("M3.2b-3: the thunder warning is soft (≤ 0.5), starts 20 ticks out and stops at the strike", () => {
  assert.equal(warnGlow(21, 0), 0);
  assert.equal(warnGlow(0, 0), 0);
  let peak = 0;
  for (let until = 20; until >= 1; until--) for (let tick = 0; tick < 8; tick++) peak = Math.max(peak, warnGlow(until, tick));
  assert.ok(peak > 0.3 && peak <= 0.5);
  assert.ok(warnGlow(2, 1) > warnGlow(19, 1), "grows towards the strike");
});

test("M3.2b-3: the bolt flickers over two bright frames, then afterglow and a soft flash fade out", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(boltAlpha), [1, 0.4, 0.85, 0.3, 0]);
  assert.ok(boltAlpha(0) > boltAlpha(1) && boltAlpha(2) > boltAlpha(1) && boltAlpha(2) > boltAlpha(3));
  assert.ok(boltWidth(0) > boltWidth(3));
  assert.ok(afterglow(0) > 0.7 && afterglow(FX1.afterglowTicks) === 0);
  for (let age = 1; age < FX1.afterglowTicks; age++) assert.ok(afterglow(age) < afterglow(age - 1));
  assert.equal(flashAlpha(0), FX1.flashMax);
  assert.ok(flashAlpha(0) < 0.55, "softer than the old flat flash");
  assert.equal(flashAlpha(FX1.flashTicks), 0);
  assert.ok(flashAlpha(1) > flashAlpha(2));
});

test("M3.2b-3: Boss hit sparks spread for 14 ticks and the rain wind-up glow grows over 16", () => {
  assert.ok(hitRadius(13) > hitRadius(0) && hitAlpha(0) === 1 && hitAlpha(14) === 0 && hitAlpha(-1) === 0);
  assert.equal(windUpGlow(-1, 0), 0);
  assert.ok(windUpGlow(15, 1) > windUpGlow(2, 1));
  assert.ok(windUpGlow(16, 1) <= 0.55);
});

test("M3.2b-3: the Boss observer dates hits, wind-ups and bolts, and resets on a rebuilt Boss, world or rewind", () => {
  const world = createWorld(rows);
  const boss = { id: "thunder_cloud", hp: 10, x: 0, y: 0, px: 0, py: 0, rainWarning: false, boltAge: -1 };
  const state = new BossFxState();
  world.tick = 5; state.update(world, boss);
  assert.equal(state.hitTick < 0, true);
  boss.hp = 9; world.tick = 6; state.update(world, boss);
  assert.equal(state.hitTick, 6);
  boss.rainWarning = true; world.tick = 7; state.update(world, boss);
  world.tick = 9; state.update(world, boss);
  assert.equal(state.windUpTick, 7);
  boss.rainWarning = false; world.tick = 10; state.update(world, boss);
  assert.equal(state.windUpTick < 0, true);
  boss.boltAge = 0; world.tick = 11; state.update(world, boss);
  assert.equal(state.boltTick, 11);
  // A revive builds a new Boss: nothing carries over, and its restored hp is not a "hit".
  const rebuilt = { ...boss, hp: 10, boltAge: -1 };
  world.tick = 12; state.update(world, rebuilt);
  assert.equal(state.hitTick < 0 && state.boltTick < 0 && state.windUpTick < 0, true);
  rebuilt.hp = 8; world.tick = 3; state.update(world, rebuilt);
  assert.equal(state.hitTick < 0, true, "a rewind resets before observing");
});

function mockWorld(mode: WeatherMode, boss?: object) {
  const world = createWorld(rows);
  world.weather = new Weather({ mode });
  world.weather.tick = 100;
  world.arena = boss ? { phase: "fight", boss } as unknown as World["arena"] : null;
  return world;
}
function counting() {
  const stats = { draws: 0, fills: 0, depth: 0, log: [] as string[] };
  const ctx = canvasMock({
    save() { stats.depth++; }, restore() { stats.depth--; },
    drawImage(...args: unknown[]) { stats.draws++; stats.log.push(args.slice(1).map(v => Number(v).toFixed(2)).join(",")); },
    fillRect() { stats.fills++; },
  } as Partial<CanvasRenderingContext2D>);
  return { ctx, stats };
}

test("M3.2b-3: every mode stays within its drawImage budget and the combined worst case is ≤ 40", () => {
  assert.ok(FX1_MAX_DRAWS <= 40, `${FX1_MAX_DRAWS}`);
  const hooks = create(images);
  const { ctx, stats } = counting();
  const rain = mockWorld("rain");
  rain.weather!.splash = { x: 60, y: 90, tick: 98 };
  hooks.draw(ctx, rain.weather!, 0, 100.5);
  assert.ok(stats.draws > 20 && stats.draws <= FX1_DRAWS.rain, `rain ${stats.draws}`);
  stats.draws = 0;
  const sun = mockWorld("sun");
  for (let i = 0; i < 8; i++) sun.weather!.melting.set(createObject(10 + i * 4, 40 + i * 6, OBJECT.thinCloud, 0), 10);
  hooks.draw(ctx, sun.weather!, 0, 100);
  assert.ok(stats.draws > 8 && stats.draws <= FX1_DRAWS.sun, `sun ${stats.draws}`);
  stats.draws = 0;
  const storm = mockWorld("lightning");
  storm.weather!.strikes.set(createObject(30, 60, OBJECT.platform, 0), 100);
  storm.weather!.strikes.set(createObject(80, 90, OBJECT.platform, 0), 110);
  hooks.draw(ctx, storm.weather!, 0, 100);
  assert.ok(stats.draws > 0 && stats.draws <= FX1_DRAWS.lightning, `lightning ${stats.draws}`);
  stats.draws = 0;
  const boss = { id: "thunder_cloud", hp: 10, x: 60, y: 30, px: 60, py: 30, rainWarning: true, boltAge: 5 };
  const arena = mockWorld("rain", boss);
  arena.tick = 50;
  hooks.bossDraw(ctx, arena, 0, 0);
  boss.hp = 9; arena.tick = 51;
  hooks.bossDraw(ctx, arena, 0, 0.5);
  assert.ok(stats.draws > 0 && stats.draws <= FX1_DRAWS.boss + 1, `boss ${stats.draws}`);
  assert.equal(stats.depth, 0);
});

test("M3.2b-3: bolts, halos and flashes are deterministic, use no Math.random and are cleared with the weather on revive", () => {
  const record = () => {
    const hooks = create(images);
    const world = mockWorld("windLightning");
    world.weather!.strikes.set(createObject(30, 60, OBJECT.platform, 0), 101);
    world.weather!.strikes.set(createObject(80, 90, OBJECT.platform, 0), 99);
    const { ctx, stats } = counting();
    const random = Math.random;
    Math.random = () => { throw new Error("Math.random used"); };
    try {
      hooks.draw(ctx, world.weather!, 12, 100.25);
      hooks.flash(ctx, world.weather!);
    } finally { Math.random = random; }
    assert.equal(stats.depth, 0);
    assert.ok(stats.draws > 0 && stats.fills === 1, "warning halo, afterglow and the soft flash");
    return stats.log;
  };
  assert.deepEqual(record(), record());
  // Losing a life builds a fresh Weather (no strikes): nothing is left to draw.
  const hooks = create(images);
  const { ctx, stats } = counting();
  const fresh = new Weather({ mode: "lightning" });
  hooks.draw(ctx, fresh, 0, 1);
  hooks.flash(ctx, fresh);
  assert.equal(stats.draws + stats.fills, 0);
});

test("M3.2b-3: the soft flash is only drawn for ticks 0–3 after a strike and scales with the caller's alpha", () => {
  const hooks = create(images);
  const world = mockWorld("lightning");
  world.weather!.strikes.set(createObject(30, 60, OBJECT.platform, 0), 100);
  const alphas: number[] = [];
  for (const tick of [100, 101, 103, 104, 99]) {
    world.weather!.tick = tick;
    let alpha = 0;
    const ctx = canvasMock({ fillRect() { alpha = this.globalAlpha ?? 0; } } as Partial<CanvasRenderingContext2D>);
    ctx.globalAlpha = 0.5;
    hooks.flash(ctx, world.weather!);
    alphas.push(alpha);
  }
  assert.ok(Math.abs(alphas[0] - FX1.flashMax * 0.5) < 1e-9);
  assert.ok(alphas[1] < alphas[0] && alphas[2] < alphas[1] && alphas[2] > 0);
  assert.equal(alphas[3], 0);
  assert.equal(alphas[4], 0);
});

test("M3.2b-3: the wind gust keeps its image counts but fades with a smooth curve", () => {
  const wind = Array.from({ length: 5 }, () => ({ width: 50, height: 10 } as HTMLImageElement));
  const alphaAt = (tick: number) => {
    let first = -1;
    const ctx = canvasMock({ drawImage() { if (first < 0) first = this.globalAlpha ?? 0; } } as Partial<CanvasRenderingContext2D>);
    drawWind(ctx, wind, tick, 768, 1024);
    return first;
  };
  const linear = 0.46 * 0.25;
  assert.ok(alphaAt(175) < linear * 0.8, "eased tail is below the old linear fade");
  assert.ok(Math.abs(alphaAt(175) - 0.46 * (0.25 * 0.25 * (3 - 0.5))) < 1e-9);
  assert.ok(alphaAt(179) < alphaAt(175) && alphaAt(175) < alphaAt(165));
});
