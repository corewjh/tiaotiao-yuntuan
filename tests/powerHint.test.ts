import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { advancePowerHint, powerBannerTransform, powerGlowAlpha, powerHintEvent, POWER_BANNER, POWER_HINT } from "../minigame/src/scenes/powerHint.ts";
import { canvasMock } from "./helpers/canvas.ts";
const played: string[] = [];
Object.defineProperty(globalThis, "wx", { configurable: true, value: {
  getStorageSync: (key: string) => key === "sfxEnabled" ? undefined : false,
  createInnerAudioContext: () => ({ src: "", onEnded() {}, onError() {},
    play() { played.push(this.src); }, pause() {}, stop() {} }),
} });
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { drawPowerBanner, drawPowerGlow } = await import("../minigame/src/render/powerHint.ts");
Reflect.deleteProperty(globalThis, "wx");

test("orb pickup emits the existing event and the presentation carries the active character and correct power file", () => {
  const audio = createAudio();
  for (const character of [0, 1, 2, 3] as const) {
    const world = createWorld([[0, 115, 0, -1], [55, 65, 9, 0]], () => 0.5, null, character);
    Object.assign(world.player, { x: 64, y: 80, py: 80, state: "rise", vy: -1 });
    world.camera = 0;
    stepWorld(world, NO_INPUT);
    const event = powerHintEvent(world);
    assert.deepEqual(event, { type: "power", character });
    assert.equal(world.player.invincible, 160);
    assert.equal(world.paused, false);
    audio.play("inv_get", character);
    assert.equal(played.at(-1), `audio/sfx_power_${character}.mp3`);
    assert.ok(readFileSync(new URL(`../minigame/${played.at(-1)}`, import.meta.url)).length <= 15 * 1024);
    stepWorld(world, NO_INPUT);
    assert.equal(powerHintEvent(world), null);
  }
  assert.ok(!played.includes("audio/sfx_inv_get.mp3"));
});

test("banner elapsed time freezes on pause and warning glow flashes only in the last two seconds", () => {
  const hint = { character: 1 as const, elapsed: 0 };
  advancePowerHint(hint, 95, false);
  const before = powerBannerTransform(hint.elapsed);
  advancePowerHint(hint, 5000, true);
  assert.equal(hint.elapsed, 95);
  assert.deepEqual(powerBannerTransform(hint.elapsed), before);
  advancePowerHint(hint, 8, false);
  assert.notDeepEqual(powerBannerTransform(hint.elapsed), before);
  assert.equal(powerGlowAlpha(34, 100), 1);
  assert.notEqual(powerGlowAlpha(33, 100), powerGlowAlpha(33, 300));
  assert.equal(powerGlowAlpha(0, 300), 0);
  // M2.8c extends the hold; the final visible millisecond is 3629.
  assert.equal(powerBannerTransform(1000).alpha, 1);
  assert.equal(powerBannerTransform(1500).alpha, 1);
  assert.ok(powerBannerTransform(3629).alpha > 0);
  assert.equal(powerBannerTransform(3630).alpha, 0);
  assert.equal(powerBannerTransform(4000).alpha, 0);
});

test("the upper banner expires while the four edge strips last for invincibility", () => {
  const labels: string[] = [], rects: number[][] = [];
  const ctx = canvasMock({ fillText: line => { labels.push(String(line)); },
    fillRect: (x, y, w, h) => { rects.push([x, y, w, h]); } });
  const art = { panel() {}, sprite() {} } as never;
  const hint = { character: 3 as const, elapsed: 250 };
  drawPowerBanner(ctx, art, hint);
  assert.ok(labels.includes("无敌！追踪光弹"));
  assert.ok(POWER_BANNER.y + POWER_BANNER.h * POWER_HINT.peak < 512);
  for (const elapsed of [1000, 1500, 3629]) {
    labels.length = 0;
    hint.elapsed = elapsed;
    drawPowerBanner(ctx, art, hint);
    assert.ok(labels.includes("无敌！追踪光弹"));
  }
  for (const elapsed of [3630, 3631, 5000]) {
    labels.length = 0;
    hint.elapsed = elapsed;
    drawPowerBanner(ctx, art, hint);
    assert.deepEqual(labels, []);
  }
  rects.length = 0; // Keep the existing four-edge assertions independent of the ribbon shine.
  drawPowerGlow(ctx, hint, 100, 390, 844);
  assert.equal(rects.length, 4);
  assert.ok(rects.every(([, , w, h]) => w <= POWER_HINT.glowWidth || h <= POWER_HINT.glowWidth));
});
