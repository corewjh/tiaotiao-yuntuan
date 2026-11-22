// M3.3b block C: core no longer branches on side Boss names; each Boss declares its traits and pose table.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BossAnimation, registerBossPoses } from "../minigame/src/core/boss/animation.ts";
import { createArena, registerBossType } from "../minigame/src/core/boss/arena.ts";
import { GloomCloud } from "../minigame/src/core/boss/gloomCloud.ts";
import { FlipBeast } from "../minigame/src/core/boss/flipBeast.ts";
import { HorizontalBoss } from "../minigame/src/core/boss/horizontalBoss.ts";
import { ThunderCloud } from "../minigame/src/core/boss/thunderCloud.ts";
import { MARKER } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { World } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { RingBeast } from "../minigame/src/side3/ringBeast.ts";

const source = (path: string) => readFileSync(new URL(`../minigame/src/${path}`, import.meta.url), "utf8");

test("core files carry no side Boss names", () => {
  for (const path of ["core/world.ts", "core/boss/animation.ts", "core/boss/horizontalBoss.ts", "core/boss/arena.ts",
    "core/boss/boss.ts", "core/collide.ts", "render/arenaSky.ts", "render/boss.ts"]) {
    for (const id of ["thunder_cloud", "flip_beast", "ring_beast"]) {
      assert.ok(!source(path).includes(`"${id}"`), `${path} mentions ${id}`);
    }
  }
});

test("side Bosses declare the traits core used to infer from their names", () => {
  const thunder = new ThunderCloud();
  const flip = new FlipBeast();
  const ring = new RingBeast();
  const gloom = new GloomCloud();
  assert.deepEqual([thunder.ownsWeather, thunder.fightCameraTop, thunder.consumesGoal, thunder.ceilingRescue],
    [true, undefined, undefined, undefined]);
  assert.deepEqual([flip.ownsWeather, flip.fightCameraTop, flip.consumesGoal, flip.ceilingRescue], [undefined, true, true, true]);
  assert.deepEqual([ring.ownsWeather, ring.fightCameraTop, ring.consumesGoal, ring.ceilingRescue], [undefined, true, true, undefined]);
  assert.deepEqual([gloom.ownsWeather, gloom.fightCameraTop, gloom.consumesGoal, gloom.ceilingRescue, gloom.hudPrefix],
    [undefined, undefined, undefined, undefined, undefined]);
  assert.deepEqual([thunder.hudPrefix, flip.hudPrefix, ring.hudPrefix], [undefined, "ui_side2_boss_hp", "ui_side3_boss_hp"]);
  assert.deepEqual([thunder.arenaFocus, flip.arenaFocus, ring.arenaFocus], [[60, 0], [120, 0], [120, 0]]);
  for (const boss of [thunder, flip, ring]) assert.equal(boss.framesByAction, true);
  // Each side Boss ships its own pose table: action -> frame, with an empty hurt frame.
  for (const [boss, actions] of [[thunder, 3], [flip, 3], [ring, 4]] as const) {
    const poses = BossAnimation.body(boss.id, "idle");
    for (const [frame, action] of ["idle", "attack", "hurt", "defeat"].slice(0, actions).entries()) {
      poses.play(action);
      assert.equal(poses.frame, frame);
    }
    poses.play("hurt");
    assert.deepEqual(poses.boxes, []);
  }
});

// A made-up Boss in the shape a fourth side chapter would ship: no core edits needed.
class TestBeast extends HorizontalBoss {
  override readonly fightCameraTop = true;
  override readonly consumesGoal = true;
  constructor() { super("test_beast", 20); }
}
registerBossPoses("test_beast", {
  actions: { idle: { loop: true, steps: [[0, 1]] }, hurt: { loop: true, steps: [[1, 1]] } },
  frames: [{ boxes: [[[-20, -20, 40, 40]]] }, { boxes: [] }],
  groups: { 0: "body" },
});
registerBossType("test_beast", TestBeast);

function enterFight(world: World) {
  const goal = world.objects.find(obj => obj.param === MARKER.goal)!;
  Object.assign(world.player, { x: goal.x + 18, y: world.goal! - 2, py: world.goal! - 2, vy: 0, state: "fall" });
  for (let i = 0; i < 40 && world.arena?.phase !== "fight"; i++) stepWorld(world, NO_INPUT);
}

test("a new Boss class with declared traits gets the side-arena fight start without touching core", () => {
  const rows = [[52, 600, 0, -1], [52, 260, 0, 0], [52, 112, 0, -5]];
  for (const boss of ["test_beast", TestBeast] as const) {
    const world = createWorld(rows, () => 0, boss);
    world.player.blink = 999;
    enterFight(world);
    assert.equal(world.arena?.phase, "fight");
    assert.equal(world.camera, world.cameraTop);
    assert.ok(world.objects.filter(obj => obj.param === MARKER.goal).every(obj => obj.consumed));
  }
  assert.equal(createArena("test_beast")?.presentDuringClimb, false);
  assert.throws(() => createArena("nobody"), /no Boss: nobody/);
});
