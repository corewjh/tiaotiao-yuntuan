import assert from "node:assert/strict";
import test from "node:test";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { clearButtonStyle, ENTRANCE, logoBounce, pageSlide, panelPop, resultTapBlocked, selectEntrance } from "../minigame/src/scenes/entrance.ts";
import { advanceResultFx, createResultFx, skipResultFx } from "../minigame/src/scenes/resultFx.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawMenu } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8f F18: select, page, logo and panel entrances finish within 240 ms", () => {
  const start = selectEntrance(0), end = selectEntrance(240);
  assert.ok(Math.abs(start.titleY + 40) < 1e-9);
  assert.deepEqual(start.cards.map(card => card.alpha), [0, 0, 0]);
  assert.equal(end.done, true);
  assert.ok(Math.abs(end.titleY) < 1e-9 && end.portrait === 1);
  assert.deepEqual(end.cards.map(card => [card.dy, card.alpha]), [[0, 1], [0, 1], [0, 1]]);
  assert.equal(selectEntrance(239).done, false);
  assert.equal(pageSlide(0, -1).dx, -ENTRANCE.slideDistance);
  assert.deepEqual(pageSlide(200, 1), { dx: 0, alpha: 1, done: true });
  assert.ok(Math.abs(logoBounce(0) - 0.86) < 1e-9);
  assert.equal(logoBounce(240), 1);
  assert.equal(panelPop(0).alpha, 0); assert.ok(Math.abs(panelPop(0).scale - 0.92) < 1e-9);
  assert.deepEqual(panelPop(220), { alpha: 1, scale: 1, done: true });
  assert.ok(Math.max(ENTRANCE.title, ENTRANCE.pop, ENTRANCE.slide, 2 * ENTRANCE.cardStagger + ENTRANCE.card) <= 240);
});

test("M2.8f F18: the game-over panel pops in, and a finished entrance adds no canvas state", () => {
  const art = { panel() {}, sprite() {} } as never;
  let saves = 0, alphaAtPanel = -1;
  const ctx = canvasMock({ save() { saves++; } });
  const tracking = { panel() { alphaAtPanel = ctx.globalAlpha; }, sprite() {} } as never;
  drawMenu(ctx, tracking, "gameover", 0, null, "drag", false, "normal", "mid", false, undefined, 0);
  assert.equal(alphaAtPanel, 0);
  saves = 0;
  drawMenu(canvasMock({ save() { saves++; } }), art, "gameover", 0, null, "drag", false);
  assert.equal(saves, 0);
});

test("M2.8f F14: clear buttons rise in after the panel, stay dim until tappable, then pop once", () => {
  assert.equal(clearButtonStyle(0, 0, false, Infinity, false).alpha, 0);
  const rising = clearButtonStyle(2, ENTRANCE.buttonDelay + 2 * ENTRANCE.buttonStagger + 100, false, Infinity, false);
  assert.ok(rising.alpha > 0 && rising.alpha < ENTRANCE.dimAlpha && rising.dy !== 0);
  const dim = clearButtonStyle(0, 1000, false, Infinity, false);
  assert.deepEqual([dim.alpha, Math.abs(dim.dy) < 1e-9, dim.scale], [ENTRANCE.dimAlpha, true, 1]);
  assert.ok(clearButtonStyle(0, 1000, true, 100, false).scale > 1.05);
  assert.equal(clearButtonStyle(0, 1000, true, ENTRANCE.readyPop, false).scale, 1);
  assert.deepEqual(clearButtonStyle(1, 0, true, Infinity, true), { dy: 0, alpha: 1, scale: 1 });

  const score = scoreOnClear(100, 50, 60), fx = createResultFx();
  const alphas: number[] = [];
  const ctx = canvasMock();
  const art = { panel() {}, sprite(c: CanvasRenderingContext2D, key: string) { if (key === "txt_next_level") alphas.push(c.globalAlpha); } } as never;
  advanceResultFx(fx, score, 1000);
  drawMenu(ctx, art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false);
  fastForwardSettlement(score); skipResultFx(fx, score); advanceResultFx(fx, score, 16);
  drawMenu(ctx, art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false);
  assert.equal(alphas[0], ENTRANCE.dimAlpha);
  assert.equal(alphas[1], 1);
});

test("M2.8f G4 (not wired yet): the 400 ms result cooldown helper only covers game over and endless result", () => {
  assert.equal(resultTapBlocked("gameover", 399), true);
  assert.equal(resultTapBlocked("endlessResult", 0), true);
  assert.equal(resultTapBlocked("gameover", 400), false);
  assert.equal(resultTapBlocked("clear", 0), false);
});
