import assert from "node:assert/strict";
import test from "node:test";
import { cloudCurtainBody, CLOUD, drawCloudCurtain } from "../minigame/src/render/celebration.ts";
import { createResultFx } from "../minigame/src/scenes/resultFx.ts";
import { CHEER_LEAD, resultEntrance, resultLayout } from "../minigame/src/scenes/resultCelebration.ts";
import { VICTORY, victoryCloudProgress } from "../minigame/src/scenes/victory.ts";
import type { Victory } from "../minigame/src/scenes/victory.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawResultCharacter } = await import("../minigame/src/render/resultFx.ts");
Reflect.deleteProperty(globalThis, "wx");

const VIEWS = [{ x: 0, y: 0, width: 768, height: 1024 }, { x: 0, y: -52, width: 768, height: 1366 },
  { x: 0, y: -197, width: 768, height: 1662 }, { x: -82, y: -29, width: 932, height: 1243 }];
const solidCover = (view: typeof VIEWS[number], progress: number) => {
  const body = cloudCurtainBody(view, progress);
  return body.top - 24 <= view.y && body.bottom + 24 >= view.y + view.height;
};
const cue = (elapsed: number): Victory => ({ elapsed, character: 0, boss: false, skipElapsed: null, skipFrom: 0,
  quality: { slow: 0, reduced: false } });

test("M2.8f F1: the solid cream body fills the screen only around the handoff frame", () => {
  for (const view of VIEWS) {
    let blank = 0;
    for (let t = VICTORY.cloudStart; t <= VICTORY.duration; t++) if (solidCover(view, victoryCloudProgress(cue(t)))) blank++;
    const fx = createResultFx(); fx.cloudEntrance = true;
    for (let t = 0; t <= 300; t++) { fx.time = t; if (solidCover(view, resultEntrance(fx).cloud)) blank++; }
    assert.ok(blank <= 20, `blank ${blank} ms for ${view.height}`); // was ~240 ms with the old curtain
    assert.equal(solidCover(view, 1), true);
  }
});

test("M2.8f F1: easeIn entry, easeOut exit, and the result panel is revealed while it pops in", () => {
  assert.ok(victoryCloudProgress(cue(VICTORY.cloudStart + 225)) < 0.3);
  const fx = createResultFx(); fx.cloudEntrance = true;
  fx.time = 100;
  assert.ok(resultEntrance(fx).cloud > 1.6);
  const view = VIEWS[2], layout = resultLayout(700, 616, view);
  const lowest = (time: number) => { fx.time = time; const b = cloudCurtainBody(view, resultEntrance(fx).cloud); return b.bottom + b.reach; };
  assert.ok(lowest(100) < layout.panel.y + layout.panel.h, "panel bottom visible by 100 ms");
  assert.ok(lowest(160) < layout.panel.y, "whole panel visible by 160 ms, before the 220 ms pop ends");
});

test("M2.8f F1: both edges are scalloped and a paler back layer rims every puff", () => {
  const view = VIEWS[2], arcs: { y: number; r: number; color: string }[] = [];
  const ctx = canvasMock({ arc(_x: number, y: number, r: number) { arcs.push({ y, r, color: String(ctx.fillStyle) }); } });
  drawCloudCurtain(ctx, view, 1.5);
  const body = cloudCurtainBody(view, 1.5);
  const near = (edge: number) => arcs.filter(a => Math.abs(a.y - edge) <= CLOUD.radius);
  assert.ok(near(body.top).length >= 18 && near(body.bottom).length >= 18);
  const front = arcs.filter(a => a.color === CLOUD.front), back = arcs.filter(a => a.color === CLOUD.backColor);
  assert.equal(front.length, back.length);
  const rowSize = front.length / 2;
  for (let i = 0; i < rowSize; i++) {
    assert.ok(back[i].y - back[i].r < front[i].y - front[i].r, "rim shows above the leading puff");
    const j = i + rowSize;
    assert.ok(back[j].y + back[j].r > front[j].y + front[j].r, "rim shows below the trailing puff");
  }
});

test("M2.8f F16: the result cheer crouches right after the curtain, then keeps the old loop", () => {
  const frames = (time: number) => {
    const fx = createResultFx(1); fx.time = time;
    const keys: string[] = [];
    const art = { sprite(_: unknown, key: string) { keys.push(key); } } as never;
    drawResultCharacter(canvasMock(), art, fx, resultLayout(700, 616, VIEWS[2]));
    return keys;
  };
  assert.equal(CHEER_LEAD, 1200);
  assert.deepEqual(frames(0), ["cheer_1_3"]);
  assert.deepEqual(frames(150), ["cheer_1_0"]);
  assert.deepEqual(frames(400), ["cheer_1_1"]);
  assert.deepEqual(frames(1000), ["cheer_1_3"]);
});
