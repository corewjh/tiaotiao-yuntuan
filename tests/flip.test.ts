import assert from "node:assert/strict";
import test from "node:test";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { CAMERA_LINE, DEATH_MARGIN, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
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

test("flip clouds only trigger from the gravity-facing side, six ticks after bouncing, and can be reused", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  const cloud = createObject(52, 610, OBJECT.flipCloud, 0);
  const control = createFlipWorld(rows);
  world.camera = world.cameraTop = control.camera = control.cameraTop = 590;
  const plain = createObject(52, 610, OBJECT.platform, 0);
  for (const direction of [1, -1]) {
    assert.equal(p.flip!.direction, direction);
    approach(world, cloud, false);
    assert.equal(p.landed, false);
    p.flip!.advance(world.tick + 6);
    assert.equal(p.flip!.direction, direction);

    approach(world, cloud, true);
    approach(control, plain, true);
    assert.equal(p.landed, true);
    assert.equal(p.vy, -9 * direction);
    for (let elapsed = 1; elapsed <= 6; elapsed++) {
      stepWorld(world, NO_INPUT);
      stepWorld(control, NO_INPUT);
      assert.equal(p.y, control.player.y);
      assert.equal(p.vy, control.player.vy);
      assert.equal(p.flip!.direction, elapsed < 6 ? direction : -direction);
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

test("an inverted disappearing cloud bounces at 9 and remains for 48 ticks before disappearing", () => {
  const world = createFlipWorld(rows);
  world.player.flip!.toggle();
  const cloud = createObject(52, 610, OBJECT.vanish, 0);
  approach(world, cloud, true);
  assert.equal(world.player.vy, 9);
  for (let elapsed = 1; elapsed < 49; elapsed++) {
    advanceObject(cloud, 560);
    assert.equal(cloud.consumed, false);
    assert.equal(cloud.vanish, 0);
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

test("the camera stays still during an inverted fall and a bounce below the bottom edge returns safely", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  p.flip!.toggle();
  p.y = world.camera + 20;
  p.vy = -7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(world.camera, world.previousCamera);
  const camera = world.camera;
  p.state = "rise";
  p.y = camera + VIEW - 2;
  p.vy = 9;
  stepWorld(world, NO_INPUT);
  assert.equal(world.camera, camera);
  assert.notEqual(p.state, "dead");
  assert.ok(p.y > camera + VIEW);
  for (let frame = 0; frame < 30 && p.y > camera + VIEW; frame++) {
    stepWorld(world, NO_INPUT);
    assert.notEqual(p.state, "dead");
  }
  assert.ok(p.y <= camera + VIEW);
});

test("falling past the camera top under inverted gravity is fatal", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  p.flip!.toggle();
  p.y = world.camera + 2;
  p.vy = -7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.ok(p.y < world.camera);
  assert.equal(p.state, "dead");
});

test("hitting a cloud underside raises the inverted camera to the mirrored follow line", () => {
  const world = createFlipWorld(rows);
  const p = world.player;
  const cloud = world.objects[1];
  const camera = world.camera;
  p.flip!.toggle();
  p.y = cloud.y + objectBox(cloud.type).height + 4;
  p.vy = -7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(p.landed, true);
  assert.equal(p.vy, 9);
  assert.ok(world.camera < camera);
  assert.equal(world.camera, p.y - VIEW * (1 - CAMERA_LINE));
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
