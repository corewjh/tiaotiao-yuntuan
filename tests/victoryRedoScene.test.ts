import assert from "node:assert/strict";
import test from "node:test";
import { FINISH_FRAMES } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { advanceVictory, beginVictory, requestVictorySkip, skipVictory, victoryCloudProgress, VICTORY } from "../minigame/src/scenes/victory.ts";
import { canvasMock } from "./helpers/canvas.ts";
import { DEFAULT_FX_VIEW, drawCloudCurtain, FX_LIMIT } from "../minigame/src/render/celebration.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { cheerPose, drawVictory, victoryParticleCount, victoryTitle } = await import("../minigame/src/render/victory.ts");
Reflect.deleteProperty(globalThis, "wx");

function crossing() {
  const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]], () => 0.5);
  Object.assign(world.player, { x: 12, y: 93, py: 93, state: "rise", vy: -3, heldGravity: 0 });
  world.camera = world.previousCamera = 40;
  world.seconds = 246; world.medals = 52; world.score = 800;
  stepWorld(world, NO_INPUT);
  return world;
}

test("M2.8c: natural victory covers with clouds at 2150 ms and skipped victory uses exactly 250 ms", () => {
  const world = crossing(), cue = beginVictory(world)!;
  skipVictory(world);
  advanceVictory(cue, 1700, world);
  assert.equal(victoryCloudProgress(cue), 0);
  assert.equal(advanceVictory(cue, 449, world), false);
  assert.ok(victoryCloudProgress(cue) < 1);
  assert.equal(advanceVictory(cue, 1, world), true);
  assert.equal(victoryCloudProgress(cue), 1);

  const skipped = crossing(), fastCue = beginVictory(skipped)!;
  requestVictorySkip(fastCue, skipped);
  assert.equal(fastCue.skipElapsed, 0);
  assert.equal(victoryCloudProgress(fastCue), 0);
  assert.equal(advanceVictory(fastCue, 249, skipped), false);
  requestVictorySkip(fastCue, skipped); // repeated touches cannot restart or finish the curtain
  assert.equal(fastCue.skipElapsed, 249);
  assert.equal(advanceVictory(fastCue, 1, skipped), true);
  assert.equal(victoryCloudProgress(fastCue), 1);
  assert.deepEqual(skipped.settlement, world.settlement);
});

test("M2.8c: every skip point preserves the complete settlement, and both cloud clocks freeze during pause", () => {
  for (const steps of [0, 3, 15, 28, 33]) {
    const natural = crossing(), skipped = crossing(), cue = beginVictory(skipped)!;
    for (let i = 0; i < FINISH_FRAMES; i++) stepWorld(natural, NO_INPUT);
    for (let i = 0; i < steps; i++) stepWorld(skipped, NO_INPUT);
    advanceVictory(cue, steps * 60, skipped);
    requestVictorySkip(cue, skipped);
    assert.deepEqual(skipped.settlement, natural.settlement);
    skipped.paused = true;
    const before = structuredClone(cue);
    advanceVictory(cue, 500, skipped);
    assert.deepEqual(cue, before);
  }
});

test("M2.8c: cheer uses the four poses and reaches a 90 px apex and a 150 ms landing recovery", () => {
  assert.equal(cheerPose(149).frame, 0);
  assert.equal(cheerPose(150).frame, 1);
  assert.equal(cheerPose(450).frame, 2);
  assert.equal(cheerPose(450).lift, 90);
  assert.equal(cheerPose(699).lift, 90);
  assert.equal(cheerPose(900).frame, 3);
  assert.equal(cheerPose(900).sx, 1.12);
  assert.equal(cheerPose(900).sy, 0.9);
  assert.equal(cheerPose(1050).sx, 1);
  assert.equal(cheerPose(1050).sy, 1);
});

test("M2.8c: last-frame backdrop stays frozen, Boss title uses txt_defeat and gradients are reused", () => {
  const world = crossing(), cue = beginVictory(world)!;
  const sprites: string[] = [];
  const art = { background() {}, sprite(_: unknown, key: string) { sprites.push(key); } } as never;
  let frozenDraws = 0, gradients = 0;
  const base = canvasMock();
  const ctx = canvasMock({ createRadialGradient: (...args) => { gradients++; return base.createRadialGradient(...args); } });
  const still = { backdrop() { frozenDraws++; }, player: { x: 72, y: 416, frame: "player_rise_0", facing: 1, invincible: false } };
  drawVictory(ctx, art, cue, "morning", DEFAULT_FX_VIEW, still);
  assert.ok(sprites.includes("player_rise_0"));
  assert.ok(!sprites.some(key => key.startsWith("cheer_")));
  cue.elapsed = 500; cue.boss = true;
  sprites.length = 0;
  drawVictory(ctx, art, cue, "morning", DEFAULT_FX_VIEW, still);
  assert.ok(sprites.includes("cheer_0_1"));
  assert.ok(sprites.includes("txt_defeat"));
  assert.ok(!sprites.includes("txt_summit"));
  const count = gradients;
  cue.elapsed = 600;
  drawVictory(ctx, art, cue, "morning", DEFAULT_FX_VIEW, still);
  assert.equal(gradients, count);
  assert.equal(frozenDraws, 3);
  assert.equal(victoryTitle({ boss: false }), "txt_summit");
});

test("M2.8c: particles stay under 120 and halve after one continuous second below 40 FPS", () => {
  const world = crossing(), cue = beginVictory(world)!;
  for (let i = 0; i < 19; i++) advanceVictory(cue, 50, world);
  assert.equal(cue.quality.reduced, false);
  advanceVictory(cue, 50, world);
  assert.equal(cue.quality.reduced, true);
  assert.ok(victoryParticleCount(cue) <= 43);
  const normal = beginVictory(crossing())!;
  for (let t = 0; t <= VICTORY.duration; t++) {
    normal.elapsed = t;
    assert.ok(victoryParticleCount(normal) <= FX_LIMIT);
  }
});

test("M2.8c: the cloud curtain is opaque over the full short and tall viewport at handoff", () => {
  for (const height of [1024, 1280, 1440, 1660]) {
    let covered = false;
    const view = { x: 0, y: 0, width: 768, height };
    const ctx = canvasMock({ fillRect(x, y, w, h) { if (x <= 0 && y <= 0 && x + w >= 768 && y + h >= height) covered = true; } });
    drawCloudCurtain(ctx, view, 1);
    assert.equal(covered, true);
  }
});
