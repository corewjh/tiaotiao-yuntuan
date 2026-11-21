import assert from "node:assert/strict";
import test from "node:test";
import { drawWind } from "../minigame/src/render/wind.ts";

test("wind warning fades in from upwind, then both layers and eight particles fade out within 20 ticks", () => {
  const images = Array.from({ length: 5 }, () => ({ width: 50, height: 10 } as HTMLImageElement));
  function sample(tick: number) {
    const draws: { image: HTMLImageElement; alpha: number; x: number }[] = [];
    const ctx = { globalAlpha: 1, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      drawImage(image: HTMLImageElement, x: number) { draws.push({ image, x, alpha: this.globalAlpha }); } };
    drawWind(ctx as unknown as CanvasRenderingContext2D, images, tick, 768, 1024);
    return draws;
  }
  assert.equal(sample(95).length, 0);
  const early = sample(96), late = sample(119);
  assert.ok(early.every(draw => draw.image === images[0] && draw.x < 0));
  assert.ok(early[0].alpha < late[0].alpha);
  assert.equal(sample(120).length, 16);
  assert.ok(sample(179)[0].alpha < sample(160)[0].alpha);
  assert.equal(sample(180).length, 0);
});
