import assert from "node:assert/strict";
import test from "node:test";
import { canDoubleJump, spawnPlayer, startBounce, stepPlayer } from "../minigame/src/core/player.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { ControlScheme } from "../minigame/src/input/controller.ts";

const SCALE = { design: 0.5, world: 3 };
const point = (clientX: number, clientY: number) => ({ identifier: 1, clientX, clientY });
const pushUp = (controls: Controller, x: number) => {
  controls.start(point(160, 150), 0, x, SCALE);
  controls.move(controls.scheme === "drag" ? point(272, 130) : point(200, 85));
};

for (const scheme of ["drag", "wheel"] satisfies ControlScheme[]) {
  test(`${scheme}: holding up waits for the first eligible tick and triggers once per takeoff`, () => {
    const controls = new Controller(scheme);
    const player = spawnPlayer(64, 300);
    assert.equal(controls.autoDoubleJump, true);
    pushUp(controls, player.x);
    for (let takeoff = 0; takeoff < 2; takeoff++) {
      let jumps = 0;
      for (let tick = 1; tick <= 24; tick++) {
        const available = canDoubleJump(player);
        const input = controls.take(player, takeoff * 24 + tick);
        assert.equal(input.pressJump !== null, available);
        if (takeoff === 0 && available) assert.equal(input.pressJump, "R");
        if (stepPlayer(player, input, takeoff * 24 + tick)) jumps++;
      }
      assert.equal(jumps, 1);
      startBounce(player, "rise");
    }
  });

  test(`${scheme}: holding up stays manual when automatic jumping is off`, () => {
    const controls = new Controller(scheme, false);
    const player = spawnPlayer(64, 300);
    pushUp(controls, player.x);
    const first = controls.take(player, 1);
    assert.equal(first.pressJump, scheme === "wheel" ? "R" : null);
    assert.equal(stepPlayer(player, first, 1), false);
    for (let tick = 2; tick <= 20; tick++) {
      const input = controls.take(player, tick);
      assert.equal(input.pressJump, null);
      assert.equal(stepPlayer(player, input, tick), false);
    }
    assert.equal(canDoubleJump(player), true);
  });

  test(`${scheme}: one continuous push uses both invincible jump windows`, () => {
    const controls = new Controller(scheme);
    const player = spawnPlayer(64, 300);
    player.invincible = 80;
    pushUp(controls, player.x);
    let accepted = 0;
    for (let tick = 1; tick <= 28; tick++) {
      const input = controls.take(player, tick);
      assert.equal(input.pressJump !== null, canDoubleJump(player));
      if (stepPlayer(player, input, tick)) accepted++;
    }
    assert.equal(accepted, 2);
    assert.equal(player.extraJumps, 2);
  });
}

test("drag up uses 24/12 design-pixel hysteresis, leaves the horizontal target alone, and permits third jump", () => {
  const controls = new Controller();
  const player = spawnPlayer(64, 300);
  player.invincible = 80;
  player.vy = 0;
  controls.start(point(160, 150), 0, player.x, SCALE);
  controls.move(point(160, 138)); // Exactly 24 design pixels.
  assert.equal(controls.take(player, 1).pressJump, null);
  controls.move(point(160, 137)); // First push, then retreat within the hysteresis band.
  controls.move(point(160, 144));
  assert.equal(controls.targetX, null);
  assert.equal(stepPlayer(player, controls.take(player, 2), 2), true);
  assert.equal(player.extraJumps, 1);
  controls.move(point(160, 145)); // Less than 12 design pixels.
  for (let tick = 3; tick <= 10; tick++) {
    const input = controls.take(player, tick);
    assert.equal(input.pressJump, null);
    stepPlayer(player, input, tick);
  }
  assert.equal(canDoubleJump(player), true);
  controls.move(point(160, 136));
  const third = controls.take(player, 11);
  assert.equal(third.pressJump, "M");
  assert.equal(stepPlayer(player, third, 11), true);
  assert.equal(player.extraJumps, 2);
  assert.equal(controls.take(player, 12).pressJump, null);
  assert.equal(controls.targetX, null);
});

test("automatic double jump reads and writes a boolean and defaults to on", async () => {
  const stored = new Map<string, unknown>();
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    getStorageSync: (key: string) => stored.get(key),
    setStorageSync: (key: string, value: unknown) => stored.set(key, value),
  } });
  try {
    const { loadAutoDoubleJump, saveAutoDoubleJump } = await import("../minigame/src/platform/storage.ts");
    assert.equal(loadAutoDoubleJump(), true);
    saveAutoDoubleJump(false);
    assert.equal(stored.get("autoDoubleJump"), false);
    assert.equal(loadAutoDoubleJump(), false);
    saveAutoDoubleJump(true);
    assert.equal(stored.get("autoDoubleJump"), true);
    assert.equal(loadAutoDoubleJump(), true);
    stored.set("autoDoubleJump", "false");
    assert.equal(loadAutoDoubleJump(), true);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
