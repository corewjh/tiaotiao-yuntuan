import assert from "node:assert/strict";
import test from "node:test";
import data from "../data/levels24.json" with { type: "json" };
import { OBJECT } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { auditLevel, straightBoostHeights, TARGET_IDS } from "../tools/levels/star_reach.ts";

// Real core: rise straight up through a boost ring with one star dy units above the ring top.
function collectsAbove(dy: number) {
  const ringX = 40, ringY = 1000, star = objectBox(OBJECT.medal), ring = objectBox(OBJECT.boost);
  const starX = ringX + Math.floor(ring.width / 2) - Math.floor(star.width / 2);
  const world = createWorld([[0, 1300, 0, -1], [ringX, ringY, OBJECT.boost, 0], [starX, ringY - dy, OBJECT.medal, 0],
    [0, 400, 0, -5]], () => 0.5);
  Object.assign(world.player, { x: ringX + ring.width / 2, px: ringX + ring.width / 2, y: ringY + 12, py: ringY + 15,
    vy: -3, state: "rise", age: 5, heldGravity: 0, landed: false, previouslyLanded: false });
  world.camera = world.previousCamera = ringY - 60;
  const before = world.medals;
  for (let t = 0; t < 40 && world.medals === before; t++) stepWorld(world, NO_INPUT);
  return world.medals > before;
}

test("M2.8f S1: the straight-boost dead zone is exactly where the real core misses a column star", () => {
  const live = straightBoostHeights(200), dead = [];
  for (let dy = 0; dy <= 200; dy++) if (!live.has(dy)) dead.push(dy);
  assert.deepEqual(dead, [0, 1, 2, 3, 4, 5, 6, 24, 25, 43]);
  for (const dy of [4, 24, 25, 43, 9, 12, 30, 60, 120]) assert.equal(collectsAbove(dy), live.has(dy), `dy ${dy}`);
});

test("M2.8f S2: the camera model is never more generous than the geometry audit, and all eight levels stay >= 100", () => {
  for (const id of TARGET_IDS) {
    const level = data.levels.find(level => level.id === id)!;
    const camera = auditLevel(level), geometry = auditLevel(level, { camera: false });
    assert.ok(camera.reachable <= geometry.reachable);
    assert.ok(camera.reachable >= 100, `${id}: ${camera.reachable}`);
    assert.deepEqual(camera.unreachable, []);
  }
});
