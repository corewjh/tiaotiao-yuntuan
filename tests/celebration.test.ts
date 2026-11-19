import assert from "node:assert/strict";
import test from "node:test";
import { canvasMock } from "./helpers/canvas.ts";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { createResultFx, skipResultFx } from "../minigame/src/scenes/resultFx.ts";
import { resultParticleCount } from "../minigame/src/scenes/resultCelebration.ts";
import type { Scene } from "../minigame/src/scenes/menu.ts";
Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawMenu, actionAt, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
const { CELEBRATION } = await import("../minigame/src/render/resultFx.ts");
const { victoryPose } = await import("../minigame/src/render/victory.ts");
Reflect.deleteProperty(globalThis, "wx");

test("celebration renders only for a clear, uses the active character and retains every button hitbox", () => {
  const score = scoreOnClear(0, 50, 300), fx = createResultFx(2);
  fastForwardSettlement(score); skipResultFx(fx, score);
  fx.time = 1400;
  const clear = { settlement: score, continuation: 2, fx };
  const sprites: string[] = [];
  let confetti = 0, trails = 0;
  const ctx = canvasMock({ fillRect() { confetti++; }, stroke() { trails++; } });
  const art = { panel() {}, sprite(_: unknown, key: string) { sprites.push(key); } } as never;
  for (const scene of ["clear", "gameover", "endlessResult"] as Scene[]) {
    sprites.length = 0;
    confetti = trails = 0;
    drawMenu(ctx, art, scene, 0, clear, "drag", false);
    assert.equal(sprites.some(key => key.startsWith("cheer_2_")), scene === "clear");
    assert.equal(sprites.includes("fx_star_0"), false);
    assert.equal(confetti > 0 && trails > 0, scene === "clear");
  }
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  assert.equal(actionAt("clear", 384, 730, bubbles, false, false, clear), 2);
  assert.equal(actionAt("clear", 230, 832, bubbles, false, false, clear), "retry");
  assert.equal(actionAt("clear", 538, 832, bubbles, false, false, clear), "select");
  assert.ok(resultParticleCount(fx, score) <= 120);
});

test("victory pose interpolates between logical ticks and returns to its resting transform", () => {
  const a = victoryPose(301, CELEBRATION.loop), b = victoryPose(309, CELEBRATION.loop);
  assert.notEqual(a.lift, b.lift);
  assert.notEqual(a.rotation, b.rotation);
  const end = victoryPose(CELEBRATION.loop, CELEBRATION.loop);
  assert.ok(Math.abs(end.lift) < 1e-9);
  assert.equal(end.sx, 1); assert.equal(end.sy, 1);
});
