import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_EXIT_FRAMES } from "../minigame/src/core/boss/arena.ts";
import { FINISH_FRAMES } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createEndlessWorld, createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import { stepPlay } from "../minigame/src/scenes/play.ts";
import { advanceVictory, beginVictory, skipVictory, VICTORY } from "../minigame/src/scenes/victory.ts";

function crossing() {
  const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]], () => 0.5);
  Object.assign(world.player, { x: 12, y: 93, py: 93, state: "rise", vy: -3, heldGravity: 0 });
  world.camera = world.previousCamera = 40;
  world.seconds = 246;
  world.medals = 52;
  world.score = 800;
  stepWorld(world, NO_INPUT);
  return world;
}

test("normal victory locks input, keeps the stopped clock and matches skipped settlement field for field", () => {
  const normal = crossing(), skipped = crossing();
  const controls = new Controller();
  const cue = beginVictory(normal)!;
  assert.ok(cue);
  controls.keyDown({ code: "KeyD" });
  for (let i = 0; i < FINISH_FRAMES; i++) stepPlay(normal, controls, true);
  skipVictory(skipped);
  assert.deepEqual(normal.settlement, skipped.settlement);
  assert.equal(normal.player.x, 12);
  assert.equal(normal.seconds, 246);
  assert.equal(skipped.seconds, 246);
  assert.equal(advanceVictory(cue, VICTORY.duration - 1, normal), false);
  assert.equal(advanceVictory(cue, 1, normal), true);
});

test("the Boss clear event after exit also starts victory, while endless never does", () => {
  const boss = createWorld([[0, 600, 0, -1]], () => 0.5, "dandelion");
  const arena = boss.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  arena.boss = new arena.create("normal");
  Object.defineProperty(arena.boss, "exited", { get: () => true });
  arena.exitFrames = BOSS_EXIT_FRAMES - 1;
  Object.assign(boss.player, { state: "standing", y: 580, vy: 0 });
  stepWorld(boss, NO_INPUT);
  assert.equal(boss.result, "clear");
  assert.equal(beginVictory(boss)?.boss, true);
  const snapshot = structuredClone(boss.settlement);
  skipVictory(boss);
  assert.deepEqual(boss.settlement, snapshot);
  const endless = createEndlessWorld(42);
  endless.sounds.push("clear");
  assert.equal(beginVictory(endless), null);
});

test("victory uses render elapsed time, waits for settlement and freezes when paused", () => {
  const world = crossing(), cue = beginVictory(world)!;
  world.paused = true;
  advanceVictory(cue, 500, world);
  assert.equal(cue.elapsed, 0);
  world.paused = false;
  assert.equal(advanceVictory(cue, VICTORY.duration - 1, world), false);
  skipVictory(world);
  assert.equal(advanceVictory(cue, 0, world), false);
  assert.equal(advanceVictory(cue, 1, world), true);
  assert.ok(VICTORY.particles <= 40);
});
