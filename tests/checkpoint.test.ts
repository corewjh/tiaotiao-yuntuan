import assert from "node:assert/strict";
import test from "node:test";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { CHECKPOINT_CAMERA_LINE, DEATH_MARGIN, FALL_CAP, INITIAL_SECONDS, LAND_BASE, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { scatterMedals, setComboLabel } from "../minigame/src/core/effects.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { addMedal, scoreOnClear } from "../minigame/src/core/score.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { CheckpointSnapshot, World } from "../minigame/src/core/types.ts";
import { createEndlessWorld, createWorld, stepWorld } from "../minigame/src/core/world.ts";

function fixture(boss = false) {
  return createWorld([[0, 600, 0, -1], [40, 400, 0, -2], [51, 401, 6, 0], [70, 200, 0, -3],
    [81, 201, 6, 0], [90, 350, 7, 0], [80, 300, 10, 0], [20, 310, 5, 0], [0, 92, 0, -5]],
  () => 0.5, boss ? "dandelion" : null);
}
function totals(world: World): CheckpointSnapshot {
  return { medals: world.medals, score: world.score, seconds: world.seconds, extraLifeAwarded: world.extraLifeAwarded };
}
function landAt(world: World, marker: number) {
  const platform = world.objects.find(obj => obj.type === OBJECT.platform && obj.param === marker)!;
  Object.assign(world.player, { x: platform.x + objectBox(platform.type).width / 2, y: platform.y + 1,
    py: platform.y - 1, state: "fall", vy: 1, landed: false });
  collide(world, [platform]);
}
function die(world: World) {
  enterDeath(world);
  Object.assign(world.player, { y: world.camera + VIEW + DEATH_MARGIN + 1, vy: FALL_CAP });
  stepWorld(world, NO_INPUT);
}

test("M2.8d: first checkpoint landing snapshots exactly the four specified fields, and death restores them", () => {
  const world = fixture();
  Object.assign(world, { medals: 37, score: 8800, seconds: 221, extraLifeAwarded: false });
  const saved = totals(world);
  landAt(world, MARKER.checkpoint);
  assert.deepEqual(world.checkpointSnapshots[-2], saved);
  assert.deepEqual(Object.keys(world.checkpointSnapshots[-2]!).sort(), ["extraLifeAwarded", "medals", "score", "seconds"]);
  Object.assign(world, { medals: 58, score: 19000, seconds: 184, extraLifeAwarded: true });
  die(world);
  assert.deepEqual(totals(world), saved);
  assert.equal(world.lives, 2);
  assert.equal(world.checkpoint, MARKER.checkpoint);
});

test("M2.8d: repeat checkpoint landings and reloaded platform objects never overwrite the first snapshot", () => {
  const world = fixture();
  Object.assign(world, { medals: 17, score: 1200, seconds: 258 });
  landAt(world, MARKER.checkpoint);
  const saved = world.checkpointSnapshots[-2]!;
  Object.assign(world, { medals: 44, score: 4500, seconds: 230 });
  landAt(world, MARKER.checkpoint);
  assert.equal(world.checkpointSnapshots[-2], saved);
  die(world);
  Object.assign(world, { medals: 48, score: 9900, seconds: 220 });
  landAt(world, MARKER.checkpoint);
  assert.equal(world.checkpointSnapshots[-2], saved);
  die(world);
  assert.deepEqual(totals(world), saved);
});

test("M2.8d: a new checkpoint has its own first snapshot and returning to -2 preserves both records", () => {
  const world = fixture();
  Object.assign(world, { medals: 12, score: 100, seconds: 290 });
  landAt(world, MARKER.checkpoint);
  const lower = world.checkpointSnapshots[-2]!;
  Object.assign(world, { medals: 32, score: 5600, seconds: 240 });
  landAt(world, MARKER.upperCheckpoint);
  const upper = world.checkpointSnapshots[-3]!;
  assert.notEqual(upper, lower);
  Object.assign(world, { medals: 42, score: 6600, seconds: 210 });
  landAt(world, MARKER.checkpoint);
  assert.equal(world.checkpointSnapshots[-2], lower);
  assert.equal(world.checkpointSnapshots[-3], upper);
  die(world);
  assert.deepEqual(totals(world), lower);
});

test("M2.8d: dying before any checkpoint keeps the original start reset and award eligibility", () => {
  const world = fixture();
  Object.assign(world, { medals: 58, score: 12000, seconds: 112, extraLifeAwarded: true });
  die(world);
  assert.deepEqual(totals(world), { medals: 0, score: 0, seconds: INITIAL_SECONDS, extraLifeAwarded: false });
  assert.equal(world.checkpoint, MARKER.start);
  assert.deepEqual(world.checkpointSnapshots, {});
  assert.equal(world.lastCheckpointSnapshot, null);
});

test("M2.8d: awarded flags cannot award another life, while unawarded flags restore their original eligibility", () => {
  for (const alreadyAwarded of [true, false]) {
    const world = fixture();
    Object.assign(world, { medals: alreadyAwarded ? 50 : 49, extraLifeAwarded: alreadyAwarded, lives: 4 });
    landAt(world, MARKER.checkpoint);
    for (let life = 0; life < 2; life++) {
      const before = world.lives;
      addMedal(world); addMedal(world);
      assert.equal(world.lives, before + (alreadyAwarded ? 0 : 1));
      die(world);
      assert.equal(world.medals, alreadyAwarded ? 50 : 49);
      assert.equal(world.extraLifeAwarded, alreadyAwarded);
      assert.equal(world.lives, before - (alreadyAwarded ? 1 : 0));
    }
  }
});

test("M2.8d: respawn still reloads all objects, clears combos and scatter, and uses the same marker and camera", () => {
  const world = fixture();
  Object.assign(world, { medals: 25, score: 4300, seconds: 250 });
  landAt(world, MARKER.checkpoint);
  const objects = world.objects;
  for (const obj of objects) { obj.consumed = true; obj.used = true; obj.vanish = 20; }
  world.medalChain = 5; world.enemyChain = 2;
  setComboLabel(world, 4000); scatterMedals(world, 4);
  assert.equal(world.coins.length, 4);
  die(world);
  assert.notEqual(world.objects, objects);
  assert.ok(world.objects.every(obj => !obj.consumed && !obj.used && obj.vanish === 0));
  assert.deepEqual([world.medalChain, world.enemyChain, world.combo, world.coins.length], [0, 0, null, 0]);
  assert.deepEqual([world.player.x, world.player.y], [52, 400 + LAND_BASE]);
  const expectedCamera = Math.max(world.cameraTop, 400 - VIEW * CHECKPOINT_CAMERA_LINE);
  assert.equal(world.camera, expectedCamera);
  assert.equal(world.previousCamera, expectedCamera);
});

test("M2.8d: Boss fight respawn prefers the -3 snapshot and preserves the existing HP session", () => {
  const world = fixture(true);
  Object.assign(world, { medals: 12, score: 800, seconds: 270 }); landAt(world, MARKER.checkpoint);
  Object.assign(world, { medals: 52, score: 7800, seconds: 199, extraLifeAwarded: true });
  landAt(world, MARKER.upperCheckpoint);
  const saved = world.checkpointSnapshots[-3]!;
  landAt(world, MARKER.checkpoint); // -3 must still take precedence over the most recently visited -2
  const arena = world.arena!;
  arena.phase = "fight"; arena.frames = 1; arena.boss = new arena.create(); arena.boss.hp = 20;
  Object.assign(world, { medals: 1, score: 99, seconds: 77, extraLifeAwarded: false });
  die(world);
  assert.equal(world.checkpoint, MARKER.upperCheckpoint);
  assert.deepEqual(totals(world), saved);
  assert.equal(world.player.y, 200 + LAND_BASE);
  assert.equal(world.session.bossHp, 20);
  assert.equal(arena.phase, "climb");
  assert.equal(arena.boss, null);
});

test("M2.8d: a forced Boss -3 without a landing uses the latest snapshot, or the original reset if none exists", () => {
  for (const hasSnapshot of [true, false]) {
    const world = fixture(true);
    Object.assign(world, { medals: 23, score: 4200, seconds: 245, extraLifeAwarded: true });
    if (hasSnapshot) landAt(world, MARKER.checkpoint);
    const expected = hasSnapshot ? totals(world) : { medals: 0, score: 0, seconds: 300, extraLifeAwarded: false };
    world.arena!.phase = "fight";
    Object.assign(world, { medals: 2, score: 100, seconds: 111, extraLifeAwarded: false });
    die(world);
    assert.equal(world.checkpoint, MARKER.upperCheckpoint);
    assert.deepEqual(totals(world), expected);
    assert.equal(world.checkpointSnapshots[-3], undefined);
    landAt(world, MARKER.upperCheckpoint);
    assert.deepEqual(world.checkpointSnapshots[-3], expected);
  }
});

test("M2.8d: restored holdings and clock feed the unchanged crown and time-bonus calculation", () => {
  const world = fixture();
  Object.assign(world, { medals: 52, score: 7800, seconds: 199, extraLifeAwarded: true });
  landAt(world, MARKER.checkpoint);
  const expected = scoreOnClear(world.score, world.medals, world.seconds);
  Object.assign(world, { medals: 3, score: 100, seconds: 90 }); die(world);
  assert.deepEqual(scoreOnClear(world.score, world.medals, world.seconds), expected);
  assert.equal(expected.crowns, 3);
  assert.equal(expected.timeBonus, 1900);
  assert.equal(expected.total, 7800 + 5200 + 1900);
});

test("M2.8d: new level sessions have no snapshots and endless death keeps its existing totals and result", () => {
  const world = fixture(); landAt(world, MARKER.checkpoint);
  const fresh = fixture();
  assert.deepEqual(fresh.checkpointSnapshots, {});
  assert.equal(fresh.lastCheckpointSnapshot, null);
  const endless = createEndlessWorld(42);
  Object.assign(endless, { medals: 7, score: 900 }); die(endless);
  assert.equal(endless.result, "gameover");
  assert.equal(endless.medals, 7); assert.equal(endless.score, 900); assert.equal(endless.seconds, 0);
  assert.equal(endless.endless?.result?.medals, 7);
  assert.equal(endless.endless?.result?.score, 900);
  assert.deepEqual(endless.checkpointSnapshots, {});
  assert.equal(endless.lastCheckpointSnapshot, null);
});
