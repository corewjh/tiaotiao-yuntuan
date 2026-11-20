import assert from "node:assert/strict";
import test from "node:test";
import { advanceSettlement, fastForwardSettlement, isScoreRolling, scoreOnClear } from "../minigame/src/core/score.ts";
import { advanceResultFx, createResultFx, RESULT_FX, revealAge, skipResultFx, SKIPPED_AT } from "../minigame/src/scenes/resultFx.ts";
import { CELEBRATION } from "../minigame/src/scenes/resultCelebration.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { crownBand, crownDrop, crownScale, drawResultBackdrop, drawResultCrowns, RAIN, rainPiece, ROLL_COLOR, totalPop } =
  await import("../minigame/src/render/resultFx.ts");
const { drawMenu } = await import("../minigame/src/scenes/menu.ts");
const { resultLayout } = await import("../minigame/src/scenes/resultCelebration.ts");
Reflect.deleteProperty(globalThis, "wx");

const VIEW = { x: 0, y: -197, width: 768, height: 1662 };

test("M2.8f F8: crowns drop and spring with easeOutBack to ~1.3x, landing at exactly 1", () => {
  assert.equal(crownScale(0), 0);
  const samples = Array.from({ length: 351 }, (_, age) => crownScale(age));
  const peak = Math.max(...samples), at = samples.indexOf(peak);
  assert.ok(peak > 1.28 && peak < 1.32 && at > 150 && at < 190, `peak ${peak} at ${at}`);
  assert.equal(crownScale(RESULT_FX.crownInterval), 1);
  assert.equal(crownDrop(0), -28);
  assert.equal(crownDrop(RESULT_FX.crownInterval / 2) + 0, 0);
});

test("M2.8f F8/F17: a taller effect band while the total is hidden, soft stars and breathing after a skip", () => {
  const score = scoreOnClear(100, 50, 30), fx = createResultFx();
  score.crowns = 3; // presentation-only: exercise the three-crown breath
  assert.ok(isScoreRolling(score));
  const rects: number[][] = [], stars: number[][] = [];
  const art = { sprite(c: CanvasRenderingContext2D, key: string, x: number, y: number, w?: number) {
    if (key === "fx_star_0") stars.push([y, c.globalAlpha]);
    if (key === "ui_crown_on") stars.push([-1, w ?? 0]);
  } } as never;
  const ctx = canvasMock({ rect: (...r: number[]) => { rects.push(r); } });
  fx.time = 300 + 200; fx.crownTime = 200;
  drawResultCrowns(ctx, art, fx, score, 384, 616);
  const band = crownBand(616, false);
  assert.deepEqual([band.top, band.bottom], [536, 676]);
  assert.ok(rects.some(r => r[1] === 536 && r[3] === 140));
  for (const [y, alpha] of stars.filter(s => s[0] >= 0)) assert.ok(alpha === 0 || (y > 536 && y < 676));
  assert.deepEqual(crownBand(616, true), { top: 586, bottom: 646 });

  fastForwardSettlement(score); skipResultFx(fx, score);
  const widths = [0, 400].map(time => {
    stars.length = 0; fx.time = 5000 + time;
    drawResultCrowns(canvasMock(), art, fx, score, 384, 616);
    return stars.filter(s => s[0] === -1).map(s => s[1]);
  });
  assert.equal(widths[0].length, 3);
  assert.notDeepEqual(widths[0], widths[1]);
});

test("M2.8f F11: opening rain pieces fall at their own speeds and the 14-piece loop fades in", () => {
  const fx = { time: 1500, seed: 7 };
  const speeds = Array.from({ length: 40 }, (_, i) => rainPiece(i, 40, true, { ...fx, time: 1600 }, VIEW).y - rainPiece(i, 40, true, fx, VIEW).y);
  assert.ok(Math.max(...speeds) - Math.min(...speeds) > 10, "not a lockstep sheet");
  for (let i = 0; i < 40; i++) {
    assert.equal(rainPiece(i, 40, true, { ...fx, time: 2999 }, VIEW).alpha === 0 || rainPiece(i, 40, true, { ...fx, time: 2999 }, VIEW).y > VIEW.y + VIEW.height, true);
    assert.equal(rainPiece(i, 40, true, { ...fx, time: RAIN.exitEarliest - 1 }, VIEW).alpha, 0.75);
  }
  for (let i = 0; i < 14; i++) {
    assert.equal(rainPiece(i, 14, false, { ...fx, time: CELEBRATION.rainOpening }, VIEW).alpha, 0);
    assert.equal(rainPiece(i, 14, false, { ...fx, time: CELEBRATION.rainOpening + RAIN.loopFade }, VIEW).alpha, 0.4);
  }
});

test("M2.8f F12: each firework is one stroke plus one fill after a short bloom", () => {
  const fx = createResultFx(); fx.time = 330;
  let strokes = 0, fills = 0;
  const ctx = canvasMock({ stroke() { strokes++; }, fill() { fills++; }, fillRect() {} });
  drawResultBackdrop(ctx, fx, VIEW, resultLayout(700, 616, VIEW));
  assert.equal(strokes, 1);
  assert.ok(fills >= 2); // bloom disc + one batched spark fill (round confetti pieces add more)
});

test("M2.8f F13/F15: totals pop only after a natural roll; fast-forward reveals the final state", () => {
  assert.equal(totalPop(0), 1.3);
  assert.equal(totalPop(240), 1);
  const score = scoreOnClear(100, 50, 30), fx = createResultFx();
  score.newFriend = 1;
  let time = 0;
  while (isScoreRolling(score)) { advanceSettlement(score); advanceResultFx(fx, score, 60); time += 60; }
  advanceResultFx(fx, score, 0);
  assert.equal(fx.rolledAt, time);
  assert.ok(revealAge(fx, fx.rolledAt) === 0);
  for (let i = 0; i < 40 && fx.friendAt === null; i++) advanceResultFx(fx, score, 60);
  assert.ok(fx.friendAt !== null && fx.friendAt > 0);

  const skipped = scoreOnClear(100, 50, 30), sfx = createResultFx();
  skipped.newFriend = 1;
  advanceResultFx(sfx, skipped, 200);
  fastForwardSettlement(skipped); skipResultFx(sfx, skipped);
  advanceResultFx(sfx, skipped, 16);
  assert.equal(sfx.rolledAt, SKIPPED_AT);
  assert.equal(sfx.friendAt, SKIPPED_AT);
  assert.equal(revealAge(sfx, sfx.rolledAt), Infinity);
});

test("M2.8f F13: rolling values are amber, settled values return to ink", () => {
  const score = scoreOnClear(100, 50, 30), fx = createResultFx();
  const colors = new Map<string, string>();
  const ctx = canvasMock({ fillText(label: string) { colors.set(String(label), String(ctx.fillStyle)); } });
  const art = { panel() {}, sprite() {} } as never;
  advanceSettlement(score);
  drawMenu(ctx, art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false, "normal", "mid", false, VIEW);
  assert.equal(colors.get(`${score.shownMedals} × 100`), ROLL_COLOR);
  assert.equal(colors.get(String(score.shownTimeBonus)), ROLL_COLOR);
  fastForwardSettlement(score); skipResultFx(fx, score);
  colors.clear();
  drawMenu(ctx, art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false, "normal", "mid", false, VIEW);
  assert.equal(colors.get(String(score.total)), "#171c44");
  assert.equal(colors.get(`${score.medals} × 100`), "#171c44");
});
