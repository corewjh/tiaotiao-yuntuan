import assert from "node:assert/strict";
import test from "node:test";
import { advancePowerHint, powerBannerLayout, powerBannerTransform, POWER_HINT, refreshPowerHint } from "../minigame/src/scenes/powerHint.ts";
import { clearFxGradients } from "../minigame/src/render/celebration.ts";
import { canvasMock } from "./helpers/canvas.ts";

const plays: { src: string; volume: number }[] = [], ended: (() => void)[] = [];
Object.defineProperty(globalThis, "wx", { configurable: true, value: {
  getStorageSync: (key: string) => key === "sfxEnabled" ? undefined : false,
  createInnerAudioContext: () => ({ src: "", volume: 1,
    onEnded(callback: () => void) { ended.push(callback); }, onError() {},
    play() { plays.push({ src: this.src, volume: this.volume }); }, pause() {}, stop() {} }),
} });
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { drawPowerBanner, drawPowerGlow, powerBannerParticleCount } = await import("../minigame/src/render/powerHint.ts");
Reflect.deleteProperty(globalThis, "wx");

const event = { type: "power" as const, character: 2 as const };

test("M2.8c: banner enters for 280 ms, holds 3000 ms, exits for 350 ms and fades only in the last 120 ms", () => {
  assert.equal(powerBannerTransform(0).x, -700);
  for (const [time, phase] of [[279, "enter"], [280, "hold"], [3279, "hold"], [3280, "exit"],
    [3629, "exit"], [3630, "done"]] as const) assert.equal(powerBannerTransform(time).phase, phase);
  assert.deepEqual(powerBannerTransform(1000), { phase: "hold", x: 0, scale: 1, alpha: 1 });
  assert.equal(powerBannerTransform(3510).alpha, 1);
  assert.ok(powerBannerTransform(3511).alpha < 1);
  assert.ok(powerBannerTransform(3629).alpha > 0);
  assert.equal(powerBannerTransform(3630).alpha, 0);
  let overshoot = 0;
  for (let i = 0; i <= 280; i++) overshoot = Math.max(overshoot, powerBannerTransform(i).x);
  assert.ok(overshoot > 700 * 0.055 && overshoot < 700 * 0.065);
  assert.equal(powerBannerTransform(140).scale, 1.06);
  const exit100 = powerBannerTransform(3380).x, exit200 = powerBannerTransform(3480).x;
  assert.ok(Math.abs(exit200 / exit100 - 8) < 1e-9);
  assert.ok(powerBannerTransform(3630).x + 84 > 768);
});

test("M2.8c: orb refresh preserves an entrance and resets a visible banner to a fresh hold", () => {
  const hint = refreshPowerHint(null, event);
  advancePowerHint(hint, 80, false);
  assert.equal(refreshPowerHint(hint, event), hint);
  assert.equal(hint.elapsed, 80);
  advancePowerHint(hint, 2200, false);
  const refreshed = refreshPowerHint(hint, event);
  assert.equal(refreshed, hint);
  assert.equal(hint.elapsed, 280);
  assert.equal(hint.glowElapsed, 0);
  assert.equal(powerBannerTransform(hint.elapsed).phase, "hold");
  assert.equal(advancePowerHint(hint, 2999, false), null);
  assert.equal(powerBannerTransform(hint.elapsed).phase, "hold");
  assert.equal(advancePowerHint(hint, 1, false), "boost");
  assert.equal(advancePowerHint(hint, 10, false), null);
  refreshPowerHint(hint, event);
  assert.equal(hint.elapsed, 280);
  advancePowerHint(hint, 3350, false);
  const fresh = refreshPowerHint(hint, event);
  assert.notEqual(fresh, hint);
  assert.equal(fresh.elapsed, 0);
});

test("M2.8c: pause freezes every banner clock, and the exit emits boost exactly once even across a long frame", () => {
  const hint = refreshPowerHint(null, event);
  advancePowerHint(hint, 3279, false);
  const before = structuredClone(hint);
  assert.equal(advancePowerHint(hint, 5000, true), null);
  assert.deepEqual(hint, before);
  assert.equal(advancePowerHint(hint, 1, false), "boost");
  for (const delta of [0, 1, 350, 5000]) assert.equal(advancePowerHint(hint, delta, false), null);
  const long = refreshPowerHint(null, event);
  assert.equal(advancePowerHint(long, 5000, false), "boost");
  assert.equal(advancePowerHint(long, 5000, false), null);
});

test("M2.8c: exit audio uses the existing boost file at 0.4 and pooled voices restore full volume for the next power", () => {
  plays.length = 0; ended.length = 0;
  const audio = createAudio();
  audio.play("boost", 2, POWER_HINT.exitVolume);
  ended[0]();
  audio.play("inv_get", 3);
  assert.deepEqual(plays, [{ src: "audio/sfx_boost.mp3", volume: 0.4 }, { src: "audio/sfx_power_3.mp3", volume: 1 }]);
});

test("M2.8c: ribbon motion draws four fading ghosts and six colored speed lines, while hold draws six stars", () => {
  const hint = refreshPowerHint(null, event), sprites: { key: string; alpha: number }[] = [];
  let lines = 0;
  const labels: string[] = [];
  const ctx = canvasMock({ stroke() { lines++; }, fillText(label) { labels.push(String(label)); } });
  const art = { sprite(c: CanvasRenderingContext2D, key: string) { sprites.push({ key, alpha: c.globalAlpha }); } } as never;
  // M2.8f F9 (authorized rewrite): ghosts now follow real past positions and fade with speed, so the
  // moving samples are 140 ms (fast entrance) and 3500 ms (fast exit, before the final fade) instead of 3300 ms (exit just started).
  for (const time of [140, 1000, 3500]) {
    hint.elapsed = time; sprites.length = 0; lines = 0;
    drawPowerBanner(ctx, art, hint);
    const moving = time !== 1000;
    assert.equal(sprites.filter(s => s.key === "fx_ribbon").length, moving ? 5 : 1);
    assert.equal(sprites.filter(s => s.key === "ui_char_2").length, moving ? 5 : 1);
    assert.equal(lines, moving ? 6 : 0);
    assert.equal(sprites.filter(s => s.key === "fx_star_0").length, moving ? 0 : 6);
    if (moving) assert.deepEqual(sprites.filter(s => s.key === "fx_ribbon").map(s => s.alpha), [0.06, 0.12, 0.22, 0.35, 1]);
  }
  for (const time of [3290, 279]) {
    hint.elapsed = time; sprites.length = 0; lines = 0;
    drawPowerBanner(ctx, art, hint);
    const ghosts = sprites.filter(s => s.key === "fx_ribbon").slice(0, -1);
    assert.ok(ghosts.every(s => s.alpha < 0.1), `ghosts fade near rest at ${time}`);
  }
  assert.ok(labels.includes("无敌！吸星星"));
  sprites.length = 0; hint.elapsed = 3630;
  drawPowerBanner(ctx, art, hint);
  assert.deepEqual(sprites, []);
});

test("M2.8c: upper banner clears the HUD and shifted pause bubble, staying above the central landing area", () => {
  for (const pauseBottom of [77, 100, 180, 260, 320]) {
    const box = powerBannerLayout(pauseBottom);
    const expansion = (POWER_HINT.peak - 1) * box.h / 2;
    assert.ok(box.y - expansion >= Math.max(76, pauseBottom) + 18);
    assert.ok(box.y + box.h + expansion < 512);
  }
});

test("M2.8c: edge glow preserves four strips and reuses gradients until its context size or character changes", () => {
  let gradients = 0;
  const rects: number[][] = [], base = canvasMock();
  const ctx = canvasMock({ createLinearGradient: (...args) => { gradients++; return base.createLinearGradient(...args); },
    fillRect: (...rect) => { rects.push(rect); } });
  const hint = refreshPowerHint(null, event);
  hint.elapsed = 5000;
  drawPowerGlow(ctx, hint, 100, 390, 844);
  const first = structuredClone(rects);
  drawPowerGlow(ctx, hint, 100, 390, 844);
  assert.equal(gradients, 4);
  assert.deepEqual(rects.slice(4), first);
  hint.character = 1;
  drawPowerGlow(ctx, hint, 100, 390, 844);
  assert.equal(gradients, 8);
  clearFxGradients(ctx);
  drawPowerGlow(ctx, hint, 100, 390, 844);
  assert.equal(gradients, 12);
});

test("M2.8c: low FPS halves banner particles, and no banner rendering uses blur or filter", () => {
  const hint = refreshPowerHint(null, event), art = { sprite() {} } as never;
  for (let i = 0; i < 20; i++) advancePowerHint(hint, 50, false);
  assert.equal(hint.quality?.reduced, true);
  const ctx = canvasMock();
  for (const property of ["shadowBlur", "filter"]) Object.defineProperty(ctx, property, { set() { throw new Error(property); } });
  for (let time = 0; time <= 3630; time++) {
    hint.elapsed = time;
    assert.ok(powerBannerParticleCount(hint) <= 5);
  }
  hint.elapsed = 140; drawPowerBanner(ctx, art, hint);
  hint.elapsed = 1000; drawPowerBanner(ctx, art, hint);
  drawPowerGlow(ctx, hint, 100, 390, 844);
});
