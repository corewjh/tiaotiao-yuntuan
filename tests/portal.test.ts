import assert from "node:assert/strict";
import test from "node:test";
import { hurt } from "../minigame/src/core/collide.ts";
import { JUMP, LAND_BASE, MARKER, OBJECT, PATROL_SPEED, PLATFORM_OFFSET, VIEW } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { movingPortalPeriod, movingPortalX, PORTAL, PortalController } from "../minigame/src/side3/portal.ts";
import type { PortalPairDef } from "../minigame/src/side3/portal.ts";

function portalWorld(rows: number[][], defs: PortalPairDef[]) {
  const world = createWorld(rows);
  const portals = new PortalController(defs, world);
  world.sideMod = portals;
  return { world, portals };
}

function landOn(world: ReturnType<typeof createWorld>, rowIndex: number, vx = 0) {
  const obj = world.objects[rowIndex];
  const { width } = objectBox(obj.type);
  const p = world.player;
  p.x = p.px = obj.x + width / 2;
  p.y = p.py = obj.y + 1;
  p.vy = 2;
  p.vx = p.coast = vx;
  p.state = "fall";
  p.landed = false;
}

test("portal: bounces normally on entrance, teleports 3 ticks later with vy=-9, keeps vx, refreshes double jump", () => {
  const rows = [
    [20, 400, OBJECT.platform, MARKER.start],
    [80, 340, OBJECT.platform, 0], // exit (in screen)
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world, portals } = portalWorld(rows, [{ id: 1, color: 0, entryRow: 0, exitRow: 1 }]);
  const exit = world.objects[1];
  const exitCenterX = exit.x + objectBox(exit.type).width / 2;
  const exitSurfaceY = exit.y + PLATFORM_OFFSET + LAND_BASE;

  world.player.extraJumps = 1;
  landOn(world, 0, 4);
  stepWorld(world, { ...NO_INPUT, heldR: true }); // tick 1: lands & bounces normally, queues teleport at tick 4
  assert.equal(world.player.state, "rise");
  assert.equal(world.player.vy, JUMP.rise);
  assert.ok(portals.pending !== null && portals.pending.executeAt === world.tick + PORTAL.delayTicks);
  assert.ok(Math.abs(world.player.x - exitCenterX) > 20, "must not teleport immediately");

  stepWorld(world, { ...NO_INPUT, heldR: true }); // tick 2 (+1)
  assert.ok(portals.pending !== null);
  stepWorld(world, { ...NO_INPUT, heldR: true }); // tick 3 (+2)
  assert.ok(portals.pending !== null);

  stepWorld(world, { ...NO_INPUT, heldR: true }); // tick 4 (+3): teleports!
  assert.equal(portals.pending, null);
  assert.equal(world.player.x, exitCenterX);
  assert.equal(world.player.y, exitSurfaceY);
  assert.equal(world.player.vy, PORTAL.exitSpeed);
  assert.equal(world.player.vx, 4);
  assert.equal(world.player.extraJumps, 0);
  assert.equal(portals.flash?.color, 0);
  assert.equal(portals.flash?.remaining, PORTAL.flashTicks);
});

test("portal: pair cools down for 20 ticks, ignores exit landings and upward pass-through", () => {
  const rows = [
    [20, 400, OBJECT.platform, MARKER.start],
    [80, 350, OBJECT.platform, 0],
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world, portals } = portalWorld(rows, [{ id: 1, color: 1, entryRow: 0, exitRow: 1 }]);

  // Passing through entrance from below does not trigger
  const entry = world.objects[0];
  world.player.x = world.player.px = entry.x + 8;
  world.player.y = entry.y + 4;
  world.player.py = entry.y + 10;
  world.player.vy = -6;
  world.player.state = "rise";
  stepWorld(world, NO_INPUT);
  assert.equal(portals.pending, null);

  // Landing on exit bounces normally without queueing teleport
  landOn(world, 1);
  stepWorld(world, NO_INPUT);
  assert.equal(portals.pending, null);

  // Trigger portal once
  landOn(world, 0);
  stepWorld(world, NO_INPUT); // land
  for (let i = 0; i < PORTAL.delayTicks; i++) stepWorld(world, NO_INPUT);
  const teleportTick = world.tick;
  assert.equal(portals.pairs[0].cooldownUntil, teleportTick + PORTAL.cooldownTicks);

  // Re-land on tick +19 (still cooling down) -> no pending teleport
  while (world.tick < teleportTick + PORTAL.cooldownTicks - 2) {
    world.player.y = 350;
    world.player.vy = 0;
    stepWorld(world, NO_INPUT);
  }
  landOn(world, 0);
  stepWorld(world, NO_INPUT); // tick = teleportTick + 19
  assert.equal(world.tick, teleportTick + PORTAL.cooldownTicks - 1);
  assert.equal(portals.pending, null);

  // Re-land on tick +20 (cooldown expired) -> queues teleport
  landOn(world, 0);
  stepWorld(world, NO_INPUT); // tick = teleportTick + 20
  assert.equal(world.tick, teleportTick + PORTAL.cooldownTicks);
  assert.ok(portals.pending !== null);
});

test("portal: blink and invincible can teleport, while hurt during the 3-tick delay cancels teleport", () => {
  const rows = [
    [20, 400, OBJECT.platform, MARKER.start],
    [80, 340, OBJECT.platform, 0],
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world, portals } = portalWorld(rows, [{ id: 1, color: 2, entryRow: 0, exitRow: 1 }]);
  world.medals = 10;

  // Hurt during 3-tick delay cancels pending teleport
  landOn(world, 0);
  stepWorld(world, NO_INPUT);
  assert.ok(portals.pending !== null);
  hurt(world);
  assert.equal(portals.pending, null);
  for (let i = 0; i < PORTAL.delayTicks; i++) stepWorld(world, NO_INPUT);
  assert.ok(Math.abs(world.player.x - (world.objects[1].x + objectBox(OBJECT.platform).width / 2)) > 20);

  // Blinking and invincible can still teleport
  world.player.blink = 20;
  world.player.invincible = 20;
  landOn(world, 0);
  stepWorld(world, NO_INPUT);
  assert.ok(portals.pending !== null);
  for (let i = 0; i < PORTAL.delayTicks; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.player.x, world.objects[1].x + objectBox(OBJECT.platform).width / 2);
});

test("portal: cross-screen teleport snaps camera in 3 ticks to lower third and never descends", () => {
  const rows = [
    [20, 500, OBJECT.platform, MARKER.start],
    [70, 320, OBJECT.platform, 0], // 180 units (~1.4 screens) above entry -> off-screen
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world, portals } = portalWorld(rows, [{ id: 1, color: 0, entryRow: 0, exitRow: 1 }]);
  const startCam = world.camera;
  assert.ok(world.objects[1].y < startCam, "exit must start above camera");

  landOn(world, 0);
  stepWorld(world, NO_INPUT);
  for (let i = 0; i < PORTAL.delayTicks; i++) stepWorld(world, NO_INPUT);
  assert.ok(portals.cameraSnap !== null);
  const expectedTarget = Math.max(world.cameraTop, Math.min(startCam, world.objects[1].y - VIEW * PORTAL.cameraExitFraction));
  assert.equal(portals.cameraSnap!.target, expectedTarget);

  let prev = world.camera;
  for (let i = 0; i < PORTAL.cameraSnapTicks; i++) {
    stepWorld(world, NO_INPUT);
    assert.ok(world.camera <= prev, "camera must only rise");
    prev = world.camera;
  }
  assert.equal(portals.cameraSnap, null);
  assert.ok(Math.abs(world.camera - expectedTarget) < 1e-6);

  // Lower exit (already below lower third of camera) must never push camera downward
  const camAfter = world.camera;
  const rows2 = [
    [20, 320, OBJECT.platform, MARKER.start],
    [70, 310, OBJECT.platform, 0],
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world: w2, portals: p2 } = portalWorld(rows2, [{ id: 1, color: 0, entryRow: 0, exitRow: 1 }]);
  const initialCam2 = w2.camera;
  landOn(w2, 0);
  stepWorld(w2, NO_INPUT);
  for (let i = 0; i < PORTAL.delayTicks; i++) stepWorld(w2, NO_INPUT);
  assert.equal(p2.cameraSnap, null);
  assert.ok(w2.camera <= initialCam2);
  assert.ok(camAfter < startCam);
});

test("portal: moving entrance uses PATROL_SPEED over configured range with deterministic period while exit stays fixed", () => {
  const range = PORTAL.moveRange;
  const period = movingPortalPeriod(range);
  assert.equal(PORTAL.moveSpeed, PATROL_SPEED);
  assert.equal(period, Math.round((2 * range) / PATROL_SPEED));
  assert.equal(movingPortalX(20, range, 0), 20);
  assert.equal(movingPortalX(20, range, period / 2), 20 + range);
  assert.equal(movingPortalX(20, range, period), 20);

  const rows = [
    [20, 400, OBJECT.platform, MARKER.start],
    [70, 340, OBJECT.platform, 0],
    [20, 50, OBJECT.platform, MARKER.goal],
  ];
  const { world } = portalWorld(rows, [{ id: 1, color: 0, entryRow: 0, exitRow: 1, moveRange: range, moveOriginX: 20 }]);
  const exitX = world.objects[1].x;
  for (let t = 1; t <= period; t++) {
    world.player.y = 350;
    world.player.vy = 0;
    stepWorld(world, NO_INPUT);
    assert.equal(world.objects[0].x, movingPortalX(20, range, world.tick));
    assert.equal(world.objects[1].x, exitX);
  }
  assert.equal(world.objects[0].x, 20);
});
