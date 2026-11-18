import assert from "node:assert/strict";
import test from "node:test";
import { DEATH_MARGIN, FALL_CAP, VIEW } from "../minigame/src/core/constants.ts";
import { spawnPlayer, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import { stepPlay } from "../minigame/src/scenes/play.ts";

const SCALE = { design: 0.5, world: 3 };
const point = (clientX: number, identifier = 1, clientY = 150) => ({ identifier, clientX, clientY });
const resting = (x: number) => spawnPlayer(x, 300);
// The low setting preserves the original finger-to-target mapping used by these fixtures.
const lowSensitivity = () => new Controller("drag", true, "low");

test("released targets settle without any reversal at both starting tick parities", () => {
  for (const side of [-1, 1]) {
    for (const distance of [7, 8, 9, 10, 12, 15, 20, 30, 40]) {
      for (const firstTick of [1, 2]) {
        const controls = lowSensitivity();
        const player = spawnPlayer(side < 0 ? 80 : 48, 300);
        const target = player.x + side * distance;
        const fingerX = 180 + side * distance * 2;
        const name = `offset ${side * distance}, first tick ${firstTick}`;
        controls.start(point(180), 0, player.x, SCALE);
        controls.move(point(fingerX));
        controls.end(point(fingerX), 60);
        assert.equal(controls.targetX, target, name);
        const initialX = player.x;
        let flips = 0;
        let stoppedX = player.x;
        for (let frame = 0; frame < 150; frame++) {
          const tick = firstTick + frame;
          const facing = player.facing;
          stepPlayer(player, controls.take(player, tick), tick);
          if (facing !== player.facing) flips++;
          if (frame === 99) stoppedX = player.x;
          if (frame >= 100) assert.equal(player.x, stoppedX, name);
        }
        assert.equal(flips, 0, name);
        assert.notEqual(player.x, initialX, name);
        assert.ok(Math.abs(player.x - target) <= 6, name);
        assert.ok(player.vx === 0, name);
      }
    }
  }
});

test("slow drags settle without reversing after the finger stops", () => {
  for (const speed of [0.25, 0.5, 0.75]) {
    const controls = lowSensitivity();
    const player = spawnPlayer(48, 300);
    controls.start(point(180), 0, player.x, SCALE);
    for (let tick = 1; tick <= 40; tick++) {
      controls.move(point(180 + 2 * (8 + speed * tick)));
      stepPlayer(player, controls.take(player, tick), tick);
    }
    const target = 56 + speed * 40;
    let flips = 0;
    let stoppedX = player.x;
    for (let tick = 41; tick <= 200; tick++) {
      const facing = player.facing;
      stepPlayer(player, controls.take(player, tick), tick);
      if (player.facing !== facing) flips++;
      if (tick === 150) stoppedX = player.x;
      if (tick > 150) assert.equal(player.x, stoppedX, `speed ${speed}`);
    }
    assert.equal(flips, 0, `speed ${speed}`);
    assert.ok(Math.abs(player.x - target) <= 6, `speed ${speed}`);
    assert.ok(player.vx === 0, `speed ${speed}`);
  }
});

test("a target 40 units to the left stops within the start band without reversing after release", () => {
  const controls = lowSensitivity();
  const player = spawnPlayer(80, 300);
  assert.equal(controls.scheme, "drag");
  controls.start(point(180), 0, player.x, SCALE);
  assert.equal(controls.targetX, null);
  controls.move(point(100));
  controls.end(point(100), 60);
  const target = controls.targetX;
  assert.equal(target, 40);

  for (let tick = 1; tick <= 30; tick++) {
    const input = controls.take(player, tick);
    assert.equal(input.heldR || input.pressR, false);
    assert.equal(input.pressJump, null);
    const x = player.x;
    stepPlayer(player, input, tick);
    assert.ok(player.x <= x);
  }
  assert.ok(Math.abs(target - player.x) <= 4);
  assert.ok(player.vx === 0);
});

test("a held finger's seeded ±6 design-pixel jitter causes no facing change after arrival", () => {
  const controls = lowSensitivity();
  const player = spawnPlayer(80, 300);
  controls.start(point(180), 0, player.x, SCALE);
  controls.move(point(99));
  for (let tick = 1; tick <= 30; tick++) stepPlayer(player, controls.take(player, tick), tick);
  assert.ok(Math.abs(player.x - 39.5) <= 2);
  assert.ok(player.vx === 0);
  let seed = 6418;
  let flips = 0;
  for (let tick = 31; tick <= 110; tick++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const jitter = seed % 13 - 6;
    controls.move(point(99 + jitter * SCALE.design));
    const facing = player.facing;
    stepPlayer(player, controls.take(player, tick), tick);
    if (facing !== player.facing) flips++;
  }
  assert.equal(flips, 0);
});

test("a target moving one unit per tick settles after it stops", () => {
  for (const initialGap of [8, 10, 14.5, 15, 21.5, 22]) {
    const controls = lowSensitivity();
    // Keep the entire path clear of the hard screen edge so acceleration is the only variable.
    const player = spawnPlayer(16, 300);
    const initialX = player.x;
    controls.start(point(180), 0, player.x, SCALE);
    let starts = 0;
    for (let tick = 1; tick <= 80; tick++) {
      controls.move(point(180 + 2 * (initialGap + tick)));
      assert.equal(controls.targetX, initialX + initialGap + tick);
      const input = controls.take(player, tick);
      assert.equal(input.heldL, false);
      if (input.pressR) starts++;
      stepPlayer(player, input, tick);
    }
    assert.ok(starts > 0);
    const target = initialX + initialGap + 80;
    for (let tick = 81; tick <= 130; tick++) {
      const x = player.x;
      stepPlayer(player, controls.take(player, tick), tick);
      assert.ok(player.x >= x);
    }
    assert.ok(Math.abs(player.x - target) <= 6);
    assert.ok(player.vx === 0);
  }
});

test("target movement is accumulated from the last accepted game-unit value", () => {
  const controls = lowSensitivity();
  controls.start(point(180), 0, 64, SCALE);
  controls.move(point(200));
  assert.equal(controls.targetX, 74);
  controls.move(point(201));
  assert.equal(controls.targetX, 74);
  controls.move(point(202));
  assert.equal(controls.targetX, 75);
});

test("a tap queues one L, R or M jump from held movement and leaves the target alone", () => {
  for (const [movement, jump] of [[-80, "L"], [80, "R"], [0, "M"]] as const) {
    const controls = new Controller();
    const player = resting(64);
    if (movement) {
      controls.start(point(180), 0, player.x, SCALE);
      controls.move(point(180 + movement));
      controls.end(point(180 + movement), 10);
    }
    controls.take(player, 1);
    const target = controls.targetX;
    controls.start(point(180, 2), 20, player.x, SCALE);
    assert.equal(controls.take(player, 2).pressJump, null);
    controls.end(point(181.5, 2, 152), 199); // (3, 4) design pixels, 179 ms.
    assert.equal(controls.targetX, target);
    assert.equal(controls.take(player, 3).pressJump, jump);
    assert.equal(controls.take(player, 4).pressJump, null);
  }
});

test("tap distance and duration are strict, and cancel or a second finger cannot queue a jump", () => {
  const controls = new Controller();
  const player = resting(64);
  controls.start(point(180), 0, player.x, SCALE);
  controls.start(point(150, 2), 1, player.x, SCALE);
  controls.move(point(240, 2));
  controls.end(point(150, 2), 30);
  assert.equal(controls.targetX, null);
  assert.deepEqual(controls.take(player, 1), NO_INPUT);
  controls.move(point(183)); // Exactly six design pixels is neither a drag nor a tap.
  controls.end(point(180), 40);
  assert.equal(controls.targetX, null);
  assert.deepEqual(controls.take(player, 2), NO_INPUT);

  controls.start(point(180), 100, player.x, SCALE);
  controls.end(point(180), 280);
  assert.deepEqual(controls.take(player, 3), NO_INPUT);
  controls.start(point(180), 300, player.x, SCALE);
  controls.cancel(1);
  controls.end(point(180), 320);
  assert.deepEqual(controls.take(player, 4), NO_INPUT);
});

test("dragging past each edge reanchors the target for immediate reverse movement and never taps", () => {
  const controls = lowSensitivity();
  const player = resting(64);
  controls.start(point(180), 0, player.x, SCALE);
  controls.move(point(250));
  assert.equal<number | null>(controls.targetX, 99);
  controls.move(point(0));
  assert.ok(controls.targetX === 0);
  controls.move(point(2));
  assert.equal(controls.targetX, 1);
  controls.move(point(300));
  assert.equal(controls.targetX, VIEW);
  controls.move(point(298));
  assert.equal(controls.targetX, VIEW - 1);
  controls.end(point(298), 40);
  assert.equal(controls.take(player, 1).pressJump, null);
  assert.equal(controls.targetX, VIEW - 1);
});

test("a tap also supplies the input for the invincible third jump", () => {
  const controls = new Controller();
  const player = spawnPlayer(64, 300);
  player.vy = 0;
  player.invincible = 60;
  controls.start(point(180), 0, player.x, SCALE);
  controls.end(point(180), 30);
  assert.equal(stepPlayer(player, controls.take(player, 1), 1), true);
  assert.equal(stepPlayer(player, controls.take(player, 2), 2), false);
  controls.start(point(180), 100, player.x, SCALE);
  controls.end(point(180), 130);
  assert.equal(stepPlayer(player, controls.take(player, 3), 3), true);
  assert.equal(player.extraJumps, 2);
});

test("switching schemes clears the target, pressed inputs and any finger from either scheme", () => {
  const controls = new Controller();
  const player = resting(64);
  controls.start(point(180), 0, player.x, SCALE);
  controls.move(point(240));
  controls.take(player, 1);
  controls.keyDown({ code: "KeyW" });
  controls.setScheme("wheel");
  controls.move(point(240));
  controls.end(point(240), 60);
  assert.equal(controls.targetX, null);
  assert.deepEqual(controls.take(player, 2), NO_INPUT);
  controls.start(point(180, 2), 100, player.x, SCALE);
  controls.move(point(180, 2, 110));
  controls.setScheme("drag");
  controls.end(point(180, 2), 130);
  assert.equal(controls.joystick.id, null);
  assert.deepEqual(controls.take(player, 3), NO_INPUT);
  controls.start(point(180, 3), 140, player.x, SCALE);
  controls.end(point(180, 3), 150);
  assert.equal(controls.take(player, 4).pressJump, "M");
});

test("the play step clears the target and finger when the player respawns", () => {
  const world = createWorld([[50, 600, 0, -1], [0, 92, 0, -5]]);
  const controls = new Controller();
  const player = world.player;
  controls.start(point(180), 0, player.x, SCALE);
  controls.move(point(220));
  assert.notEqual(controls.targetX, null);
  player.state = "dead";
  player.vy = FALL_CAP;
  player.y = world.camera + VIEW + DEATH_MARGIN;
  stepPlay(world, controls);
  assert.notEqual(world.player, player);
  controls.move(point(260));
  controls.end(point(260), 60);
  assert.equal(controls.targetX, null);
  assert.deepEqual(controls.take(world.player, world.tick + 1), NO_INPUT);
});

test("low, middle and high drags cross the stage in about 512, 307 and 219 design pixels", () => {
  const defaultControls = new Controller();
  assert.equal(defaultControls.dragSensitivity, "mid");
  for (const [controls, fullTravel] of [[lowSensitivity(), 512], [defaultControls, 307],
    [new Controller("drag", true, "high"), 219]] as const) {
    for (const startX of [0, VIEW]) {
      const direction = startX === 0 ? 1 : -1;
      const endpoint = VIEW - startX;
      for (const offset of [-2, 2]) {
        controls.reset();
        controls.start(point(180), 0, startX, SCALE);
        controls.move(point(180 + direction * (fullTravel + offset) * SCALE.design));
        assert.equal(controls.targetX === endpoint, offset > 0);
      }
    }
  }
});

test("changing sensitivity takes effect on the next press and survives switching control schemes", () => {
  const controls = lowSensitivity();
  controls.start(point(180), 0, 48, SCALE);
  controls.move(point(192));
  assert.equal(controls.targetX, 54);
  controls.setDragSensitivity("high");
  controls.end(point(204), 60);
  assert.equal(controls.targetX, 60);
  controls.start(point(180), 100, 48, SCALE);
  controls.move(point(192));
  assert.equal(controls.targetX, 74);
  controls.setScheme("wheel");
  controls.setScheme("drag");
  assert.equal(controls.dragSensitivity, "high");
  controls.start(point(180), 200, 48, SCALE);
  controls.move(point(192));
  assert.equal(controls.targetX, 62);
});

test("drag starts beyond six design pixels and only moves a resting player beyond four game units", () => {
  const player = resting(64);
  const controls = new Controller();
  controls.start(point(180), 0, player.x, SCALE);
  controls.move(point(183));
  assert.equal<number | null>(controls.targetX, null);
  controls.move(point(183.25));
  assert.ok(controls.targetX !== null);
  player.x = controls.targetX - 4;
  assert.equal(controls.take(player, 2).heldR, false);
  player.x -= 0.25;
  assert.equal(controls.take(player, 4).pressR, true);
  controls.end(point(183.25), 60);
  assert.equal(controls.take(player, 5).pressJump, null);
});

test("drag sensitivity defaults to mid and all three stored values round-trip", async () => {
  const stored = new Map<string, unknown>();
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    getStorageSync: (key: string) => stored.get(key),
    setStorageSync: (key: string, value: unknown) => stored.set(key, value),
  } });
  try {
    const { loadDragSensitivity, saveDragSensitivity } = await import("../minigame/src/platform/storage.ts");
    assert.equal(loadDragSensitivity(), "mid");
    for (const setting of ["low", "high", "mid"] as const) {
      saveDragSensitivity(setting);
      assert.equal(stored.get("dragSensitivity"), setting);
      assert.equal(loadDragSensitivity(), setting);
    }
    stored.set("dragSensitivity", "unknown");
    assert.equal(loadDragSensitivity(), "mid");
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});

test("a reverse target gives one fresh press even while coasting, outside the restart band", () => {
  for (const sign of [-1, 1]) {
    const controls = lowSensitivity();
    const player = resting(64);
    player.vx = sign * 4;
    controls.start(point(180), 0, player.x, SCALE);
    controls.move(point(180 - sign * 10)); // exactly five game units
    assert.deepEqual(controls.take(player, 1), NO_INPUT);
    controls.move(point(180 - sign * 40));
    const snapshot = controls.take(player, 2);
    assert.equal(sign > 0 ? snapshot.pressL : snapshot.pressR, true);
    stepPlayer(player, snapshot, 2);
    assert.equal(player.vx, -sign * 2);
    const next = controls.take(player, 3);
    assert.equal(next.pressL || next.pressR, false);
  }
});

test("diagonal excursions and returned upward swipes cannot become release taps", () => {
  for (const [dx, dy] of [[2.5, 2.5], [0, -13], [0, 12]]) {
    const controls = lowSensitivity();
    const p = resting(64);
    controls.start(point(180), 0, p.x, SCALE);
    controls.move(point(180 + dx, 1, 150 + dy));
    controls.end(point(180), 100);
    assert.deepEqual(controls.take(p, 1), NO_INPUT);
  }
});

test("diagonal motion exactly six design pixels cannot tap", () => {
  const controls = lowSensitivity();
  const p = resting(64);
  controls.start(point(180), 0, p.x, { design: 5, world: 30 });
  controls.end(point(198, 1, 174), 179); // (18, 24) / 5 has length 6.
  assert.deepEqual(controls.take(p, 1), NO_INPUT);
});

test("same-direction coast resumes strictly beyond its predicted endpoint plus one", () => {
  for (const sign of [-1, 1]) {
    for (const [tick, coastStop] of [[1, 12], [2, 9]]) {
      for (const extra of [0, 1, 2]) {
        const controls = lowSensitivity();
        const p = resting(64);
        p.vx = p.coast = sign * 3;
        controls.start(point(180), 0, p.x, SCALE);
        controls.move(point(180 + sign * 2 * (coastStop + extra)));
        const input = controls.take(p, tick);
        assert.equal(sign > 0 ? input.pressR : input.pressL, extra === 2);
      }
    }
  }
});

test("continued drag forecasts the hurt speed limit and restores the normal forecast on recovery", () => {
  for (const tick of [1, 2]) {
    const controls = lowSensitivity();
    const p = resting(64);
    p.state = "hurt";
    controls.start(point(180), 0, p.x, SCALE);
    controls.move(point(200)); // ten units away
    stepPlayer(p, controls.take(p, tick), tick);
    assert.equal(p.vx, 2);
    assert.equal(controls.take(p, tick + 1).heldR, true);
    p.state = "rise";
    assert.equal(controls.take(p, tick + 2).heldR, false);
  }
});

test("compare start bands 4 and 3 for a four-unit correction on both tick parities", async () => {
  const { Drag } = await import("../minigame/src/input/drag.ts");
  for (const firstTick of [1, 2]) {
    for (const band of [4, 3]) {
      const drag = new Drag();
      const p = resting(64);
      drag.targetX = 68;
      let reversals = 0;
      let firstMove = 0;
      for (let i = 0; i < 20; i++) {
        const previous = drag.direction;
        drag.update(p, firstTick + i, band);
        const right = drag.direction === "R";
        if (drag.direction === "L") reversals++;
        stepPlayer(p, { ...NO_INPUT, heldR: right, pressR: right && previous !== "R" }, firstTick + i);
        if (p.vx && !firstMove) firstMove = i + 1;
      }
      assert.equal(firstMove, band === 4 ? 0 : firstTick === 2 ? 1 : 2);
      assert.equal(68 - p.x, band === 4 ? 4 : 0);
      assert.equal(reversals, 0);
      assert.equal(p.vx, 0);
    }
  }
});

test("fixed targets never overshoot, and outward pulls during coast restart and settle within the four-unit start band", () => {
  for (const firstTick of [1, 2]) {
    for (const sign of [-1, 1]) {
      for (const offset of [20, 32, 34, 36, 38, 40]) {
        const controls = lowSensitivity();
        const p = resting(64);
        const finger = (distance: number) => point(180 + sign * distance * 2);
        controls.start(finger(0), 0, p.x, SCALE);
        controls.move(finger(20));
        let pulled = false;
        let resumed = false;
        let coasting = false;
        for (let tick = firstTick; tick < firstTick + 60; tick++) {
          const extend = coasting && !pulled && offset > 20;
          if (extend) {
            controls.move(finger(offset));
            pulled = true;
          }
          const input = controls.take(p, tick);
          if (pulled && p.vx !== 0 && (sign > 0 ? input.pressR : input.pressL)) resumed = true;
          stepPlayer(p, input, tick);
          assert.ok(sign * (p.x - 64) <= (pulled ? offset : 20));
          assert.ok(sign * p.vx >= 0);
          coasting = !input.heldR && !input.heldL && p.vx !== 0;
        }
        assert.equal(resumed, offset > 20);
        assert.equal(Math.abs(p.vx), 0);
        if (pulled) assert.ok(Math.abs(64 + sign * offset - p.x) <= 4,
          `first tick ${firstTick}, offset ${sign * offset}, stopped at ${p.x}`);
      }
    }
  }
});
