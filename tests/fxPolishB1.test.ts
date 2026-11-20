import assert from "node:assert/strict";
import test from "node:test";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { advanceVictory, beginVictory, requestVictorySkip, VICTORY, victoryCloudProgress } from "../minigame/src/scenes/victory.ts";
import { playOverlays } from "../minigame/src/scenes/playOverlay.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { CHEER_STAGE, cheerStage, drawVictory } = await import("../minigame/src/render/victory.ts");
Reflect.deleteProperty(globalThis, "wx");

function crossing() {
  const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]], () => 0.5);
  Object.assign(world.player, { x: 12, y: 93, py: 93, state: "rise", vy: -3, heldGravity: 0 });
  world.camera = world.previousCamera = 40;
  world.seconds = 246; world.medals = 52; world.score = 800;
  stepWorld(world, NO_INPUT);
  return world;
}

test("M2.8f F2: a late skip continues the rising curtain and never outlasts the natural remainder", () => {
  for (const at of [1700, 1850, 2000, 2100, 2149]) {
    const world = crossing(), cue = beginVictory(world)!;
    advanceVictory(cue, at, world);
    const before = victoryCloudProgress(cue);
    requestVictorySkip(cue, world);
    assert.ok(Math.abs(victoryCloudProgress(cue) - before) < 1e-9, `no drop at ${at}`);
    let previous = before, spent = 0;
    while (!advanceVictory(cue, 1, world)) {
      spent++;
      assert.ok(victoryCloudProgress(cue) >= previous - 1e-12);
      previous = victoryCloudProgress(cue);
    }
    spent++;
    assert.equal(victoryCloudProgress(cue), 1);
    assert.ok(spent <= Math.max(1, VICTORY.duration - at), `skip at ${at} took ${spent} ms`);
  }
});

test("M2.8f F2: an early skip still uses exactly the 250 ms fast curtain", () => {
  const world = crossing(), cue = beginVictory(world)!;
  advanceVictory(cue, 900, world);
  requestVictorySkip(cue, world);
  assert.equal(cue.skipFrom, 0);
  assert.equal(advanceVictory(cue, 249, world), false);
  assert.equal(advanceVictory(cue, 1, world), true);
});

test("M2.8f F3: the cheer glides from the last player spot to centre stage during the crouch", () => {
  const from = { x: 120, y: 300 };
  assert.deepEqual(cheerStage(200, from), { x: 120, y: 300, width: CHEER_STAGE.startWidth });
  const mid = cheerStage(275, from);
  assert.ok(mid.x > 120 && mid.x < 384 && mid.y > 300 && mid.y < 650);
  assert.deepEqual(cheerStage(350, from), { x: 384, y: 650, width: 200 });
  assert.deepEqual(cheerStage(900), { x: 384, y: 650, width: 200 });
  // 132 px frame width makes the visible cheer the same 112 px height as the in-game sprite.
  assert.ok(Math.abs(CHEER_STAGE.startWidth * 170 / 200 - 112) < 1e-9);

  const world = crossing(), cue = beginVictory(world)!;
  const placed: number[][] = [];
  const art = { background() {}, sprite(c: CanvasRenderingContext2D, key: string, x: number, y: number, w?: number) {
    if (key.startsWith("cheer_")) placed.push([x, y, w ?? 0]);
  } } as never;
  const translations: number[][] = [];
  const ctx = canvasMock({ translate: (x: number, y: number) => { translations.push([x, y]); } });
  const still = { backdrop() {}, player: { x: 120, y: 300, frame: "player_rise_0", facing: 1, invincible: false } };
  cue.elapsed = 200;
  drawVictory(ctx, art, cue, "morning", undefined, still);
  assert.deepEqual(placed, [[0, 0, CHEER_STAGE.startWidth]]);
  assert.ok(translations.some(([x, y]) => x === 120 && y === 300));
});

test("M2.8f F4/F5: controls and power overlays draw only in live play", () => {
  assert.deepEqual(playOverlays("playing", false, false), { pauseBubble: true, joystick: true, glow: true, banner: true });
  assert.deepEqual(playOverlays("playing", true, false), { pauseBubble: true, joystick: true, glow: true, banner: false });
  for (const overlays of [playOverlays("playing", false, true), playOverlays("gameover", false, false), playOverlays("clear", false, false)]) {
    assert.deepEqual(overlays, { pauseBubble: false, joystick: false, glow: false, banner: false });
  }
});
