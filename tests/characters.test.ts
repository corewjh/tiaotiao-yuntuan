import assert from "node:assert/strict";
import test from "node:test";
import { Lightning } from "../minigame/src/core/boss/projectile.ts";
import type { BossId } from "../minigame/src/core/boss/animation.ts";
import { CHARACTER, DEATH_MARGIN, FALL_CAP, VIEW } from "../minigame/src/core/constants.ts";
import { canDoubleJump, spawnPlayer, startBounce, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { CharacterId, LevelRows } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

function powerWorld(character: CharacterId, objects: LevelRows, boss: BossId | null = null) {
  const world = createWorld([[0, 115, 0, -1], ...objects], () => 0.5, boss, character);
  Object.assign(world.player, { x: 64, y: 64, state: "standing", invincible: 10, landed: false });
  world.camera = 0;
  return world;
}

test("all four takeoff speeds follow the same rule except invincible Pink's ordinary bounce", () => {
  for (const character of Object.values(CHARACTER)) {
    for (const invincible of [0, 10]) {
      const p = spawnPlayer(64, 80, character);
      p.invincible = invincible;
      startBounce(p, "rise");
      assert.equal(p.vy, character === CHARACTER.pink && invincible ? -11 : -9);
      startBounce(p, "spring");
      assert.equal(p.vy, -13);
      startBounce(p, "boost");
      assert.equal(p.vy, -19);
    }
  }

  const world = powerWorld(CHARACTER.pink, [[54, 82, 0, 0]]);
  Object.assign(world.player, { y: 79, state: "fall", vy: 4 });
  stepWorld(world, NO_INPUT);
  assert.deepEqual([world.player.state, world.player.vy, world.player.landed], ["rise", -11, true]);
});

test("all characters can double jump once and only invincible White can jump a third time", () => {
  const press = { ...NO_INPUT, pressJump: "M" as const };
  for (const character of Object.values(CHARACTER)) {
    for (const invincible of [0, 1]) {
      const p = spawnPlayer(64, 80, character);
      Object.assign(p, { state: "fall", vy: 2, invincible });
      assert.equal(stepPlayer(p, press, 1), true);
      assert.deepEqual([p.extraJumps, p.vy], [1, -5]);
      p.vy = 1;
      const third = character === CHARACTER.white && invincible > 0;
      assert.equal(canDoubleJump(p), third);
      assert.equal(stepPlayer(p, press, 2), third);
      if (third) assert.deepEqual([p.extraJumps, p.vy], [2, -7]);
      p.vy = 1;
      assert.equal(canDoubleJump(p), false);
    }
  }
});

test("Lazy pulls stars toward the feet by its component steps and keeps the normal pickup rule", () => {
  for (const character of Object.values(CHARACTER)) {
    const world = powerWorld(character, [[0, 32, 7, 0]]);
    const star = world.objects[1];
    stepWorld(world, NO_INPUT);
    assert.deepEqual([star.x, star.y], character === CHARACTER.lazy ? [9, 36] : [0, 32]);
  }

  const world = powerWorld(CHARACTER.lazy, [[64, 72, 7, 0]]);
  const star = world.objects[1];
  Object.assign(world.player, { state: "fall", vy: 1 });
  stepWorld(world, NO_INPUT);
  assert.equal(star.y, 63);
  assert.equal(star.consumed, true);
  assert.equal(world.medals, 1);
  assert.deepEqual(world.sounds, ["medal"]);
});

test("Lazy magnet honors both inclusive view limits and ignores consumed stars and expired invincibility", () => {
  const top = 12 - 2 - 21 * 128 / 320;
  const world = powerWorld(CHARACTER.lazy, [
    [20, top - 0.1, 7, 0], [20, top, 7, 0], [20, 132, 7, 0], [20, 132.5, 7, 0], [20, 40, 7, 0],
  ]);
  const stars = world.objects.slice(1);
  stars[4].consumed = true;
  stepWorld(world, NO_INPUT);
  assert.deepEqual(stars.map(star => star.y), [top - 0.1, top + 9, 123, 132.5, 40]);
  world.player.invincible = 1;
  stepWorld(world, NO_INPUT);
  assert.deepEqual(stars.map(star => star.y), [top - 0.1, top + 9, 123, 132.5, 40]);
});

test("Egg locks once, steers at four units per tick after invincibility, and knocks away without chain score", () => {
  const world = powerWorld(CHARACTER.egg, [[100, 74, 14, 0]]);
  const enemy = world.objects[1];
  world.player.invincible = 2;
  stepWorld(world, NO_INPUT);
  assert.equal(world.curseShots.length, 1);
  assert.deepEqual(world.sounds, ["curse_fire"]);
  const shot = world.curseShots[0];
  assert.deepEqual([shot.px, shot.py, shot.x, shot.y], [64, 64, 68, 66]);
  assert.equal(shot.target, enemy);
  stepWorld(world, NO_INPUT);
  assert.equal(world.player.invincible, 0);
  assert.deepEqual(world.sounds, []);
  assert.deepEqual([shot.x, shot.y], [72, 68]);
  for (let tick = 0; tick < 20 && !enemy.hit; tick++) stepWorld(world, NO_INPUT);
  assert.deepEqual(enemy.hit, { age: 0, vx: 3, vy: -12 });
  assert.equal(world.curseShots.length, 0);
  assert.deepEqual([world.score, world.enemyChain, ...world.sounds], [0, 0, "enemy_hit"]);
  enemy.hit = null;
  world.player.invincible = 10;
  stepWorld(world, NO_INPUT);
  assert.equal(enemy.curseLocked, true);
  assert.equal(world.curseShots.length, 0);
});

test("Egg uses the enemy-specific vertical lock range", () => {
  const top = 12.8 - 2 - 52 * 128 / 320;
  const world = powerWorld(CHARACTER.egg, [[100, top, 14, 0], [100, top - 0.1, 14, 0],
    [100, 128, 14, 0], [100, 129, 14, 0]]);
  stepWorld(world, NO_INPUT);
  assert.deepEqual(world.objects.slice(1).map(enemy => enemy.curseLocked), [true, false, true, false]);
});

test("Egg locks summoned minions and does not lock a Boss body or its shots", () => {
  const world = powerWorld(CHARACTER.egg, [], "gloom_cloud");
  const arena = world.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  const boss = arena.boss = new arena.create();
  boss.projectiles.push(new Lightning(88, 36, 0));
  stepWorld(world, NO_INPUT);
  assert.equal(world.curseShots.length, 3);
  assert.deepEqual(world.sounds, ["curse_fire", "curse_fire", "curse_fire"]);
  assert.deepEqual(world.curseShots.map(shot => shot.target), boss.minions);
  assert.equal(boss.projectiles.length, 1);
  assert.equal(boss.hp, 60);
});

test("respawn preserves the role and clears its shots and the old enemy lock", () => {
  const world = powerWorld(CHARACTER.egg, [[100, 74, 14, 0]]);
  const oldEnemy = world.objects[1];
  stepWorld(world, NO_INPUT);
  assert.equal(oldEnemy.curseLocked, true);
  assert.equal(world.curseShots.length, 1);
  Object.assign(world.player, { state: "dead", y: world.camera + VIEW + DEATH_MARGIN, vy: FALL_CAP });
  stepWorld(world, NO_INPUT);
  assert.equal(world.character, CHARACTER.egg);
  assert.equal(world.player.character, CHARACTER.egg);
  assert.equal(world.curseShots.length, 0);
  assert.notEqual(world.objects[1], oldEnemy);
  assert.equal(world.objects[1].curseLocked, false);
});
