import assert from "node:assert/strict";
import test from "node:test";
import { bannerMotion, bannerTravel, POWER_BANNER, POWER_HINT, powerBannerTransform } from "../minigame/src/scenes/powerHint.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { BANNER_SHINE, drawPowerBanner } = await import("../minigame/src/render/powerHint.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8f F9: ghosts trail the real past positions and fade with speed", () => {
  const fast = bannerMotion(140);
  assert.equal(fast.speed, 1);
  assert.ok(fast.ghosts.every((dx, i) => dx < 0 && (i === 0 || dx < fast.ghosts[i - 1])), "trail behind on entry");
  let returning = 0;
  for (let t = 150; t < POWER_HINT.entrance; t++) {
    if (powerBannerTransform(t).x < powerBannerTransform(t - 24).x) { returning = t; break; }
  }
  assert.ok(returning > 0);
  assert.ok(bannerMotion(returning + 20).ghosts[0] > 0, "ghosts follow the overshoot back");
  assert.ok(bannerMotion(POWER_HINT.exitStart + 5).speed < 0.01);
  assert.equal(bannerMotion(POWER_HINT.exitStart + 250).speed, 1);
  assert.ok(bannerMotion(POWER_HINT.exitStart + 250).ghosts.every(dx => dx < 0));
});

test("M2.8f F19: wide screens start and finish the banner fully off the visible view", () => {
  const box = POWER_BANNER;
  assert.deepEqual(bannerTravel(box), { enter: -700, exit: 900 });
  assert.deepEqual(bannerTravel(box, { x: 0, width: 768 }), { enter: -700, exit: 900 });
  const wide = { x: -82, width: 932 }, travel = bannerTravel(box, wide);
  assert.ok(box.x + box.w + powerBannerTransform(0, travel).x <= wide.x);
  assert.ok(box.x + powerBannerTransform(POWER_HINT.duration, travel).x >= wide.x + wide.width);
});

test("M2.8f F10: the hold shine is a 450 ms glint followed by a 750 ms rest", () => {
  const shines = (holdTime: number) => {
    let count = 0;
    const ctx = canvasMock({ fillRect() { count++; } });
    drawPowerBanner(ctx, { sprite() {} } as never, { character: 0, elapsed: POWER_HINT.entrance + holdTime });
    return count;
  };
  assert.equal(shines(200), 1);
  assert.equal(shines(BANNER_SHINE.sweep + 100), 0);
  assert.equal(shines(BANNER_SHINE.period + 10), 1);
});
