import assert from "node:assert/strict";
import test from "node:test";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { advanceResultFx, createResultFx, skipResultFx, RESULT_FX } from "../minigame/src/scenes/resultFx.ts";
import { CELEBRATION, resultCheerPose, resultEntrance, resultFireworks, resultLayout, resultParticleCount } from "../minigame/src/scenes/resultCelebration.ts";
import { DEFAULT_FX_VIEW } from "../minigame/src/render/celebration.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawMenu, actionAt, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
const { drawResultBackdrop, drawResultNumber } = await import("../minigame/src/render/resultFx.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8c: only cleared results draw cheer frames and ribbon, with the same button hitboxes", () => {
  const score = scoreOnClear(0, 50, 300), fx = createResultFx(2);
  fastForwardSettlement(score); skipResultFx(fx, score);
  fx.time = 1000;
  const clear = { settlement: score, continuation: 2, fx };
  const sprites: string[] = [];
  const art = { panel() {}, sprite(_: unknown, key: string) { sprites.push(key); } } as never;
  for (const scene of ["clear", "gameover", "endlessResult"] as const) {
    sprites.length = 0;
    drawMenu(canvasMock(), art, scene, 0, clear, "drag", false);
    assert.equal(sprites.includes("cheer_2_3"), scene === "clear");
    assert.equal(sprites.includes("fx_ribbon"), scene === "clear");
    assert.equal(sprites.includes("fx_star_0"), false); // old 28-star background removed
    assert.equal(sprites.some(key => key.startsWith("p2_")), false);
  }
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  for (const height of [1024, 1136, 1280, 1440, 1660]) {
    drawMenu(canvasMock(), art, "clear", 0, clear, "drag", false, "normal", "mid", false,
      { x: 0, y: 0, width: 768, height });
    for (const [x, y, expected] of [[384, 730, 2], [230, 832, "retry"], [538, 832, "select"]] as const) {
      assert.equal(actionAt("clear", x, y, bubbles, false, false, clear), expected);
    }
  }
});

test("M2.8c: the panel pops in for 220 ms and only a preceding victory adds the 300 ms cloud exit", () => {
  const fx = createResultFx();
  assert.deepEqual(resultEntrance(fx), { alpha: 0, scale: 0.92, cloud: 2 });
  fx.cloudEntrance = true;
  assert.equal(resultEntrance(fx).cloud, 1);
  fx.time = 150;
  assert.ok(resultEntrance(fx).scale > 1);
  assert.ok(resultEntrance(fx).cloud > 1 && resultEntrance(fx).cloud < 2);
  fx.time = 220;
  assert.equal(resultEntrance(fx).scale, 1);
  assert.equal(resultEntrance(fx).alpha, 1);
  fx.time = 300;
  assert.equal(resultEntrance(fx).cloud, 2);
});

test("M2.8c: fireworks use the three opening cues, a gold three-crown burst, then small 3.5 s repeats", () => {
  const fx = createResultFx(), score = scoreOnClear(0, 50, 300);
  fx.seed = 123;
  fx.time = 299;
  assert.deepEqual(resultFireworks(fx, score), []);
  fx.time = 300;
  assert.deepEqual(resultFireworks(fx, score), [{ at: 300, x: 200, y: 150, count: 24, color: 0 }]);
  fx.time = 800;
  assert.equal(resultFireworks(fx, score).length, 2);
  fx.time = 1350;
  const gold = resultFireworks(fx, score).find(burst => burst.crown)!;
  assert.deepEqual([gold.x, gold.y, gold.count, gold.color], [384, 616, 24, 1]);
  fx.time = 1400;
  assert.equal(resultFireworks(fx, score).find(burst => burst.at === 1400)?.y, 90);
  fx.time = 4900;
  const small = resultFireworks(fx, score);
  assert.equal(small.length, 1); assert.equal(small[0].count, 16);
  fx.time = 5800;
  assert.deepEqual(resultFireworks(fx, score), []);
  fx.time = 8400;
  assert.equal(resultFireworks(fx, score)[0].at, 8400);
  fx.time = 1350; skipResultFx(fx, score);
  assert.equal(resultFireworks(fx, score).some(burst => burst.crown), false);
});

test("M2.8c: result cheer keeps its resting, crouch, rise, apex, fall and recovery boundaries", () => {
  assert.equal(resultCheerPose(0).frame, 3);
  assert.ok(Math.abs(resultCheerPose(325).lift - 3) < 1e-8);
  assert.equal(resultCheerPose(1299).frame, 3);
  assert.equal(resultCheerPose(1300).frame, 0);
  assert.equal(resultCheerPose(1420).frame, 1);
  assert.equal(resultCheerPose(1700).frame, 2);
  assert.equal(resultCheerPose(1700).lift, 70);
  assert.equal(resultCheerPose(1899).lift, 70);
  assert.equal(resultCheerPose(2120).frame, 3);
  assert.equal(resultCheerPose(2120).sx, 1.12);
  assert.equal(resultCheerPose(2120).sy, 0.9);
  assert.deepEqual(resultCheerPose(2400), resultCheerPose(0));
});

test("M2.8c: every 1024..1660 height keeps the character outside number, crown and button text areas", () => {
  for (let height = 1024; height <= 1660; height++) {
    for (const [panelHeight, crownY, buttonTop] of [[700, 616, 684], [765, 616, 684], [805, 616, 684],
      [668, 667, 734], [726, 667, 734], [782, 667, 734]]) {
      const layout = resultLayout(panelHeight, crownY, { x: 0, y: 0, width: 768, height });
      const p = layout.character, halfWidth = CELEBRATION.characterWidth * 0.56;
      if (p.position === "below") {
        assert.ok(p.y - 70 - 120 - 3 > layout.panel.y + layout.panel.h);
        assert.ok(p.y + 13 <= height);
      } else {
        assert.ok(p.x - halfWidth > layout.valueX + layout.valueWidth / 2);
        assert.ok(p.x - halfWidth > 520); // crown burst clip ends at x=520
        assert.ok(p.x + halfWidth <= 707);
        assert.ok(p.y + 10 < crownY + 32); // hint text begins below this band
        assert.ok(p.y + 13 < buttonTop);
      }
    }
  }
});

test("M2.8c: fireworks and confetti are clipped outside the panel and long values fit the reserved number column", () => {
  const fx = createResultFx(), rects: number[][] = [], labels: { x: number; font: string }[] = [];
  fx.time = 1400;
  const layout = resultLayout(700, 616, DEFAULT_FX_VIEW);
  const ctx = canvasMock({ rect: (...rect) => { rects.push(rect); },
    fillText(_label, x) { labels.push({ x, font: this.font ?? "" }); } });
  drawResultBackdrop(ctx, fx, DEFAULT_FX_VIEW, layout);
  assert.deepEqual(rects, [[0, 0, 768, 207], [0, 207, 61, 700], [707, 207, 61, 700], [0, 907, 768, 117]]);
  drawResultNumber(ctx, "999999999999999999", 558, 43, layout);
  assert.equal(labels[0].x, 430);
  const size = Number(labels[0].font.match(/([\d.]+)px/)![1]);
  assert.ok(size / 43 * ctx.measureText("999999999999999999").width <= layout.valueWidth + 1e-8);
});

test("M2.8c: combined result particles stay within 120, halve for low FPS and freeze with the scene", () => {
  const score = scoreOnClear(0, 50, 300), fx = createResultFx();
  const before = structuredClone(fx);
  advanceResultFx(fx, score, 1000, true);
  assert.deepEqual(fx, before);
  for (let time = 0; time <= 30000; time++) {
    fx.time = time; fx.crownTime = time - RESULT_FX.crownDelay;
    assert.ok(resultParticleCount(fx, score) <= 120);
    fx.quality.reduced = true;
    assert.ok(resultParticleCount(fx, score) <= 60);
    fx.quality.reduced = false;
  }
  fx.time = 0;
  for (let i = 0; i < 20; i++) advanceResultFx(fx, score, 50);
  assert.equal(fx.quality.reduced, true);
  const longTime = createResultFx(); longTime.time = 4000;
  assert.equal(resultParticleCount(longTime, score), 14);
});
