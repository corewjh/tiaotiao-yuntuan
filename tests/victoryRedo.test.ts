import assert from "node:assert/strict";
import test from "node:test";
import { advanceSettlement, fastForwardSettlement, isScoreRolling, scoreOnClear } from "../minigame/src/core/score.ts";
import { advanceResultFx, createResultFx, resultCrownsReady, skipResultFx } from "../minigame/src/scenes/resultFx.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawMenu } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8c: gray crown slots appear immediately while the total still waits for score roll", () => {
  const score = scoreOnClear(100, 50, 250), fx = createResultFx();
  const sprites: string[] = [];
  const art = { panel() {}, sprite(_: unknown, name: string) { sprites.push(name); } } as never;
  drawMenu(canvasMock(), art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false);
  assert.equal(sprites.filter(name => name === "ui_crown_off").length, 3);
  assert.ok(!sprites.includes("ui_crown_on"));
  assert.ok(!sprites.includes("txt_total"));
});

test("M2.8c: friend reveal waits for both score and the last crown animation", () => {
  const score = scoreOnClear(100, 50, 250), fx = createResultFx();
  score.newFriend = 1;
  advanceResultFx(fx, score, 1350);
  assert.equal(resultCrownsReady(fx, score), false);
  while (isScoreRolling(score)) advanceSettlement(score);
  assert.equal(resultCrownsReady(fx, score), true);
  const earlyScore = scoreOnClear(100, 0, 300), earlyFx = createResultFx();
  advanceResultFx(earlyFx, earlyScore, 649);
  assert.equal(resultCrownsReady(earlyFx, earlyScore), false);
  advanceResultFx(earlyFx, earlyScore, 1);
  assert.equal(resultCrownsReady(earlyFx, earlyScore), true);
});

test("M2.8c: skipping finishes score and crowns together without later cues or settlement differences", () => {
  for (const kind of ["climb", "boss"] as const) {
    const natural = scoreOnClear(1234, 52, 180, kind), skipped = structuredClone(natural);
    const fx = createResultFx(), skipFx = createResultFx();
    const initial = structuredClone(natural);
    advanceResultFx(fx, natural, 1400);
    assert.deepEqual(natural, initial);
    while (isScoreRolling(natural) || natural.crownRevealTicks < natural.crowns * 4) advanceSettlement(natural);
    fastForwardSettlement(skipped);
    skipResultFx(skipFx, skipped);
    assert.deepEqual(advanceResultFx(skipFx, skipped, 10000), []);
    assert.equal(resultCrownsReady(skipFx, skipped), true);
    assert.deepEqual(skipped, natural);
  }
});
