import assert from "node:assert/strict";
import test from "node:test";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { CAMERA_LINE, DEATH_MARGIN, FLIP, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { advanceObject, createObject, objectBox } from "../minigame/src/core/objects.ts";
import { canDoubleJump, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { StageObject, World } from "../minigame/src/core/types.ts";
import { stepWorld } from "../minigame/src/core/world.ts";
import { createFlipWorld } from "../tools/levels/side2World.ts";

const rows = [[52, 700, OBJECT.platform, MARKER.start], [52, 610, OBJECT.platform, MARKER.checkpoint]];
const jump = { ...NO_INPUT, pressJump: "M" } as const;

function approach(world: World, cloud: StageObject, withGravity: boolean) {
  const p = world.player;
  const direction = p.flip!.direction;
  const surface = direction === 1 ? cloud.y : cloud.y + objectBox(cloud.type).height;
  p.x = cloud.x + objectBox(cloud.type).width / 2;
  p.y = surface + 2 * direction;
  p.vy = 4 * direction * (withGravity ? 1 : -1);
  p.py = p.y - p.vy;
  p.state = withGravity ? "fall" : "rise";
  p.landed = false;
  collide(world, [cloud]);
}

test("inverse gravity mirrors the ordinary arc, double jump, and fall cap of 7", () => {
  const p = createFlipWorld(rows).player;
  const inverse = createFlipWorld(rows).player;
  p.y = inverse.y = 0;
  inverse.flip!.toggle();
  inverse.vy = 9;
  for (let tick = 1; tick <= 36; tick++) {
    const input = tick === 8 ? jump : NO_INPUT;
    assert.equal(canDoubleJump(inverse), canDoubleJump(p));
    assert.equal(stepPlayer(inverse, input, tick), tick === 8);
    stepPlayer(p, input, tick);
    assert.equal(inverse.y + p.y, 0);
    assert.equal(inverse.vy + p.vy, 0);
    assert.equal(inverse.state, p.state);
  }
  assert.equal(inverse.vy, -7);
});

test("flip clouds hover in place for 12 ticks, then run the 6-tick switch from tick 13, and can be reused", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  const cloud = createObject(52, 610, OBJECT.flipCloud, 0);
  const control = createFlipWorld(rows);
  world.camera = world.cameraTop = control.camera = control.cameraTop = 590;
  const plain = createObject(52, 610, OBJECT.platform, 0);
  const mash = { heldL: true, heldR: false, pressL: true, pressR: false, pressJump: "L" as const };
  for (const direction of [1, -1]) {
    assert.equal(p.flip!.direction, direction);
    approach(world, cloud, false);
    assert.equal(p.landed, false);
    p.flip!.advance(world.tick + FLIP.hoverTicks + FLIP.switchTicks);
    assert.equal(p.flip!.direction, direction);

    approach(world, cloud, true);
    approach(control, plain, true);
    assert.equal(p.landed, true);
    assert.equal(p.vx, 0);
    assert.equal(p.vy, 0);
    assert.equal(p.coast, 0);
    const hoverX = p.x;
    const hoverY = p.y;
    for (let elapsed = 1; elapsed <= FLIP.hoverTicks; elapsed++) {
      stepWorld(world, mash);
      assert.equal(p.x, hoverX);
      assert.equal(p.y, hoverY);
      assert.equal(p.vx, 0);
      assert.equal(p.vy, 0);
      assert.equal(p.flip!.direction, direction);
    }
    for (let elapsed = 1; elapsed <= FLIP.switchTicks; elapsed++) {
      stepWorld(world, NO_INPUT);
      stepWorld(control, NO_INPUT);
      assert.equal(p.y, control.player.y);
      assert.equal(p.vy, control.player.vy);
      assert.equal(p.flip!.direction, elapsed < FLIP.switchTicks ? direction : -direction);
    }
    control.player.flip!.toggle();
    assert.equal(cloud.consumed, false);
  }
});

test("changing gravity reclassifies the current fall using the preserved velocity", () => {
  const p = createFlipWorld(rows).player;
  p.state = "fall";
  p.heldGravity = 0;
  p.vy = 7;
  p.flip!.toggle();
  assert.equal(p.vy, 7);
  stepPlayer(p, NO_INPUT, 1);
  assert.equal(p.state, "rise");
  assert.equal(p.vy, 6);
  p.state = "fall";
  p.vy = -7;
  p.flip!.toggle();
  stepPlayer(p, NO_INPUT, 2);
  assert.equal(p.state, "rise");
  assert.equal(p.vy, -6);
});

test("inverted ordinary, spring and spike clouds bounce safely from below at 9, 13 and 9", () => {
  for (const [type, speed] of [[OBJECT.platform, 9], [OBJECT.spring, 13], [OBJECT.spike, 9]]) {
    const world = createFlipWorld(rows);
    world.player.flip!.toggle();
    const cloud = createObject(52, 610, type, 0);
    approach(world, cloud, true);
    assert.equal(world.player.landed, true);
    assert.equal(world.player.vy, speed);
    assert.ok(world.player.y > cloud.y);
  }
});

test("an inverted disappearing cloud bounces at 9, plays vanish SFX, shatters immediately, and disappears permanently", () => {
  const world = createFlipWorld(rows);
  world.player.flip!.toggle();
  const cloud = createObject(52, 610, OBJECT.vanish, 0);
  approach(world, cloud, true);
  assert.equal(world.player.vy, 9);
  assert.ok(cloud.vanish > 0, "immediately starts 3-frame shatter animation and disables collision");
  assert.ok(world.sounds.includes("vanish"), "triggers vanish SFX");
  for (let elapsed = 1; elapsed < 3; elapsed++) {
    advanceObject(cloud, 560);
    assert.equal(cloud.consumed, false);
  }
  advanceObject(cloud, 560);
  assert.equal(cloud.consumed, true);
});

test("inverted spikes hurt from above, scatter stars, and kill when no stars are held", () => {
  for (const startingStars of [12, 0]) {
    const world = createFlipWorld(rows);
    const p = world.player;
    const spike = createObject(52, 610, OBJECT.spike, 0);
    p.flip!.toggle();
    world.medals = startingStars;
    p.x = 64;
    p.y = 605;
    p.py = 601;
    p.vy = 4;
    collide(world, [spike]);
    assert.ok(world.sounds.includes("spike"));
    if (startingStars === 0) {
      assert.equal(p.state, "dead");
    } else {
      assert.equal(p.state, "hurt");
      assert.equal(p.vy, 6);
      assert.equal(p.blink, 50);
      assert.equal(world.medals, 2);
      assert.equal(world.coins.length, 10);
    }
  }
});

test("inverted gravity restores the upward-following camera that never descends", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  world.cameraTop = 0;
  p.flip!.toggle();
  p.x = 10;
  p.y = world.camera + VIEW * CAMERA_LINE;
  p.vy = -7;
  p.state = "fall";
  for (let frame = 0; frame < 5; frame++) {
    const before = world.camera;
    stepWorld(world, NO_INPUT);
    assert.equal(world.camera, Math.max(world.cameraTop, Math.min(before, p.y - VIEW * CAMERA_LINE)));
    assert.ok(world.camera < before);
  }
  const highCamera = world.camera;
  p.vy = 9;
  p.state = "rise";
  stepWorld(world, NO_INPUT);
  assert.equal(world.camera, highCamera);
});

test("bouncing 15 below the inverted bottom edge survives and returns while 25 below is fatal", () => {
  const safe = createFlipWorld(rows);
  const sp = safe.player;
  const camera = safe.camera;
  sp.flip!.toggle();
  sp.state = "rise";
  sp.y = camera + VIEW + 15;
  sp.vy = 0;
  sp.heldGravity = 0;
  stepWorld(safe, NO_INPUT);
  assert.equal(safe.camera, camera);
  assert.notEqual(sp.state, "dead");
  for (let frame = 0; frame < 20 && sp.y > camera + VIEW; frame++) {
    stepWorld(safe, NO_INPUT);
    assert.notEqual(sp.state, "dead");
  }
  assert.ok(sp.y <= camera + VIEW);

  const fatal = createFlipWorld(rows);
  const fp = fatal.player;
  fp.flip!.toggle();
  fp.state = "rise";
  fp.y = fatal.camera + VIEW + 25;
  fp.vy = 0;
  fp.heldGravity = 0;
  stepWorld(fatal, NO_INPUT);
  assert.equal(fp.state, "dead");
});

test("crossing the top edge under inverted gravity is non-fatal with no wall or cloud", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  world.camera = world.cameraTop = 580;
  p.flip!.toggle();
  p.y = world.camera + 2;
  p.vy = -7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(p.y < world.camera);
  assert.notEqual(p.state, "dead");
  assert.equal(world.arenaCloud, null);
});

test("falling through the normal-gravity bottom boundary after a flip is still fatal", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  p.flip!.toggle();
  p.flip!.toggle();
  p.y = world.camera + VIEW + DEATH_MARGIN - 1;
  p.vy = 7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(p.state, "dead");
});

test("checkpoint and spawn respawns restore normal gravity and cancel queued flips", () => {
  for (const marker of [MARKER.start, MARKER.checkpoint]) {
    const world = createFlipWorld(rows);
    const p = world.player;
    if (marker === MARKER.checkpoint) approach(world, world.objects[1], true);
    p.flip!.toggle();
    p.flip!.queue(world.tick);
    enterDeath(world);
    p.y = world.camera + VIEW + DEATH_MARGIN + 1;
    p.vy = 7;
    stepWorld(world, NO_INPUT);
    assert.equal(world.lives, 2);
    assert.equal(world.checkpoint, marker);
    assert.equal(world.player.y, (marker === MARKER.start ? 700 : 610) + 2);
    assert.equal(world.player.flip!.direction, 1);
    world.player.flip!.advance(world.tick + 10);
    assert.equal(world.player.flip!.direction, 1);
    assert.equal(world.player.vy, -9);
  }
});

test("inverted gravity removes goal cloud collision and kills when crossing the goal line; normal gravity clears", () => {
  const finishRows = [
    [52, 360, OBJECT.platform, MARKER.start],
    [52, 280, OBJECT.platform, MARKER.checkpoint],
    [4, 128, OBJECT.platform, MARKER.goal],
    [28, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.platform, MARKER.goal],
    [76, 128, OBJECT.platform, MARKER.goal],
    [100, 128, OBJECT.platform, MARKER.goal],
  ];
  const world = createFlipWorld(finishRows);
  const p = world.player;
  // Pass directly through the goal cloud band under inverted gravity without colliding.
  p.flip!.toggle();
  p.x = 64;
  p.y = 136;
  p.vy = -5;
  p.heldGravity = 0;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(p.landed, false);
  assert.equal(p.y, 131);
  assert.equal(world.result, "playing");
  assert.notEqual(p.state, "dead");

  // Crossing the goal line (p.y < 128) while inverted triggers normal death (not clear).
  stepWorld(world, NO_INPUT);
  assert.ok(p.y < 128);
  assert.equal(p.state, "dead");
  assert.equal(world.result, "playing");
  assert.ok(!world.sounds.includes("clear"));

  // Under normal gravity, crossing and landing on the 5-cloud goal row clears normally.
  const normal = createFlipWorld(finishRows);
  Object.assign(normal.player, { x: 64, y: 126, vy: -2, state: "rise" });
  stepWorld(normal, NO_INPUT);
  assert.equal(normal.result, "finishing");
  for (let i = 0; i < 30 && normal.player.state !== "standing"; i++) stepWorld(normal, NO_INPUT);
  assert.equal(normal.player.state, "standing");
});

test("restoring normal gravity while overlapping the goal row keeps it intangible until the player exits", () => {
  const finishRows = [
    [52, 360, OBJECT.platform, MARKER.start],
    [4, 128, OBJECT.platform, MARKER.goal],
    [28, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.platform, MARKER.goal],
    [76, 128, OBJECT.platform, MARKER.goal],
    [100, 128, OBJECT.platform, MARKER.goal],
  ];
  const world = createFlipWorld(finishRows);
  const p = world.player;
  const goalClouds = () => world.objects.filter(obj => obj.param === MARKER.goal);
  // Enter inverted gravity first so the goal row becomes intangible.
  p.flip!.toggle();
  p.x = 64;
  p.y = 134;
  p.vy = 0;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(goalClouds().every(obj => obj.consumed));

  // Flip back to normal gravity while still overlapping [128, 137].
  p.flip!.toggle();
  p.y = 132;
  p.vy = 2;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  // Must NOT land/stick inside the goal cloud while still overlapping.
  assert.equal(p.landed, false);
  assert.ok(goalClouds().every(obj => obj.consumed));
  assert.equal(world.result, "playing");

  // Once the player falls completely below the goal row (p.y - height >= 137), goal clouds solidify again.
  for (let i = 0; i < 15 && goalClouds().some(obj => obj.consumed); i++) stepWorld(world, NO_INPUT);
  assert.ok(goalClouds().every(obj => !obj.consumed));
  assert.equal(world.goal, 128);
});
