import assert from "node:assert/strict";
import test from "node:test";
import { ThunderCloud } from "../minigame/src/core/boss/thunderCloud.ts";
import { enterDeath } from "../minigame/src/core/collide.ts";
import { DEATH_MARGIN, FALL_CAP, VIEW } from "../minigame/src/core/constants.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Difficulty, World } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

function fight(difficulty: Difficulty = "normal", random = () => 0) {
  const world = createWorld([[52, 400, 0, -1], [30, 322, 0, -3], [52, 112, 0, -5], [28, 76, 0, 0]],
    random, "thunder_cloud", undefined, new LevelSession(difficulty));
  const boss = new world.arena!.create(difficulty) as ThunderCloud;
  Object.assign(world.arena!, { phase: "fight", frames: 1, boss });
  world.camera = 0;
  world.player.blink = 50;
  return { world, boss };
}

function advance(world: World, boss: ThunderCloud, frames = 1) {
  for (let frame = 0; frame < frames; frame++) {
    world.weather?.step(world.objects, world.camera, world.random);
    boss.step(world, true);
  }
}

test("Thunder Cloud reuses the x32–96 patrol and warns for 16 ticks before a vertical rain shot", () => {
  for (const [difficulty, waiting, speed, random] of [["normal", 32, 4, 0], ["easy", 120, 3, 0.999]] as const) {
    const { world, boss } = fight(difficulty, () => random);
    advance(world, boss);
    assert.equal(world.weather?.options.mode, "rain");
    while (boss.x === 32) advance(world, boss);
    assert.ok(boss.x > 32 && boss.x <= 96);
    assert.equal(boss.y, 48);
    advance(world, boss, waiting - 2);
    assert.equal(boss.rainWarning, false);
    advance(world, boss);
    assert.equal(boss.rainWarning, true);
    advance(world, boss, 15);
    assert.equal(boss.projectiles.length, 0);
    advance(world, boss);
    const [shot] = boss.projectiles;
    assert.equal(shot.kind, "raindrop");
    assert.equal(shot.x, boss.x);
    const { x, y } = shot;
    advance(world, boss);
    assert.equal(shot.x, x);
    assert.equal(shot.y - y, speed);
    Object.assign(world.player, { x: shot.x + 8, y: shot.y, state: "rise" });
    assert.equal(shot.hits(world.player), difficulty === "normal");
  }
});

test("Thunder Cloud switches at one-third thresholds, clears prior weather, and preserves live projectiles", () => {
  const { world, boss } = fight();
  const cloud = world.objects[3];
  advance(world, boss);
  world.weather!.land(cloud);
  advance(world, boss, 125);
  const rain = boss.projectiles.find(shot => shot.kind === "raindrop");
  assert.ok(rain);
  assert.ok(cloud.y > 76);
  const rainY = rain.y;
  boss.hp = 40;
  boss.step(world, true);
  assert.equal(boss.rainWarning, false);
  assert.equal(world.weather?.options.mode, "wind");
  assert.equal(world.weather!.tick, 0);
  assert.equal(cloud.y, 76);
  assert.equal(rain.y, rainY + 4);
  assert.ok(boss.projectiles.includes(rain));

  advance(world, boss, 95);
  assert.deepEqual(world.weather!.gust, { direction: 1, warning: true });
  assert.equal(boss.projectiles.length, 0);
  advance(world, boss, 24);
  assert.equal(boss.projectiles.length, 0);
  advance(world, boss);
  const [whirlwind] = boss.projectiles;
  assert.equal(whirlwind.kind, "whirlwind");
  assert.ok(cloud.x > 28);
  const windX = whirlwind.x;

  boss.hp = 20;
  boss.step(world, true);
  assert.equal(world.weather?.options.mode, "lightning");
  assert.equal(world.weather!.gust, null);
  assert.equal(cloud.x, 28);
  assert.equal(whirlwind.x, windX + 4);
  advance(world, boss, 150);
  assert.equal(boss.projectiles.length, 0);
  assert.equal(world.weather!.strikes.size, 1);
  advance(world, boss, 20);
  assert.equal(cloud.type, 3);
  boss.hp = 0;
  boss.step(world, true);
  assert.equal(world.weather, null);
  assert.equal(cloud.type, 0);
});

test("Thunder Cloud keeps HP across a life and starts the corresponding weather from tick zero", () => {
  const { world, boss } = fight("easy");
  boss.hp = 20;
  advance(world, boss, 40);
  assert.equal(world.weather?.options.mode, "wind");
  enterDeath(world);
  Object.assign(world.player, { y: VIEW + DEATH_MARGIN + 1, vy: FALL_CAP });
  stepWorld(world, NO_INPUT);
  assert.equal(world.checkpoint, -3);
  assert.equal(world.session.bossHp, 20);
  assert.equal(world.weather, null);
  // The rebuilt arena starts climbing without the previous fight's weather.
  assert.equal(world.arena?.phase, "climb");
  const restored = new ThunderCloud("easy");
  restored.hp = world.session.bossHp!;
  advance(world, restored);
  assert.equal((world as World).weather?.options.mode, "wind");
  assert.equal((world as World).weather!.tick, 0);
  restored.hp = 10;
  advance(world, restored);
  assert.equal((world as World).weather?.options.mode, "lightning");
});
