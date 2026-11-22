import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { collide } from "../minigame/src/core/collide.ts";
import { LAND_WINDOW, OBJECT } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import type { Difficulty, World } from "../minigame/src/core/types.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import * as side1 from "../minigame/src/side1/index.ts";
import * as side2 from "../minigame/src/side2/index.ts";
import * as side3 from "../minigame/src/side3/index.ts";
import { bossApproach } from "../tools/levels/design_side1.ts";
import { auditClimb, buildClimb } from "../tools/levels/design_side2.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";

const modules = [side1, side2, side3] as const;
const stages = modules.map((_, index) => {
  const file = new URL(`../minigame/subpkg_side${index + 1}/levels.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, "utf8")) as { levels: SideLevel[] }).levels[3];
});
const medals = (world: World) => world.objects.filter(obj => obj.type === OBJECT.medal);
const STAR = objectBox(OBJECT.medal);

function fight(index: number, difficulty: Difficulty) {
  const level = stages[index];
  const mod = modules[index];
  const BossClass = mod.bossClass(level)!;
  const world = createWorld(level.rows, () => 0.5, BossClass, 0, new LevelSession(difficulty));
  mod.attach(world, level);
  const boss = new BossClass(difficulty);
  const arena = world.arena!;
  arena.boss = boss;
  arena.phase = "fight";
  arena.frames = 1;
  world.camera = world.cameraTop;
  const tick = (fighting = false) => {
    world.tick++;
    boss.step(world, fighting);
  };
  for (let i = 0; i < 60; i++) tick();
  if (index === 2) tick(true);
  const hit = () => {
    const player = world.player;
    const direction = player.flip ? -1 : 1;
    if (player.flip) player.flip.direction = -1;
    Object.assign(player, { x: boss.x, y: boss.y, py: boss.y + 4 * direction, state: "rise", landed: false, blink: 0 });
    const hp = boss.hp;
    tick(true);
    assert.equal(boss.hp, hp - 10);
    assert.equal(player.blink, 0);
  };
  return { world, boss, hit, tick };
}

for (const [index, stage] of stages.entries()) {
  test(`Boss ${stage.id} drops exactly five collectible stars through a full clear on each difficulty`, () => {
    const approach = index === 0 ? auditLevel(bossApproach(stage)).reachable
      : index === 1 ? auditClimb(stage, buildClimb(4)).report.reachable : 0;
    assert.equal(approach, index === 2 ? 0 : 100);
    for (const difficulty of ["normal", "easy"] as const) {
      const { world, boss, hit, tick } = fight(index, difficulty);
      const starting = medals(world).length;
      assert.equal(starting, index === 2 ? 14 : stage.rows.filter(row => row[2] === OBJECT.medal).length);
      let dropped = 0, phaseStars = index === 2 ? starting : 0;
      while (boss.hp > 0) {
        const hp = boss.hp;
        const previous = medals(world);
        hit();
        const additions = medals(world).slice(previous.length);
        const stock = index === 2 && boss.hp > 0
          && Math.ceil(boss.hp * 3 / boss.maxHp) < Math.ceil(hp * 3 / boss.maxHp) ? 14 : 0;
        assert.equal(additions.length, 5 + stock);
        assert.ok(previous.every(star => world.objects.includes(star) && !star.consumed));
        dropped += additions.length - stock;
        phaseStars += stock;
        while (boss.hurtAge !== null) tick();
      }
      const theoretical: number = approach + dropped + phaseStars;
      assert.equal(dropped, difficulty === "normal" ? 30 : 20);
      assert.equal(phaseStars, index === 2 ? 42 : 0);
      assert.ok(theoretical >= 60);
      if (index === 2) assert.equal(theoretical, difficulty === "normal" ? 72 : 62);
      assert.equal(world.medals, 0);
      assert.equal(world.player.blink, 0);
    }
  });
}

test("dropped stars spread from the hit, keep falling, use the normal landing window and expire after 50 ticks", () => {
  const { world, hit } = fight(0, "normal");
  const start = world.objects.length;
  hit();
  const spawnedAt = world.tick;
  const drops = world.objects.slice(start);
  assert.equal(drops.length, 5);
  assert.ok(drops.every(star => star.type === OBJECT.medal && star.x === drops[2].x && star.y === drops[2].y));
  const startY = drops[2].y;
  const moveTo = (age: number) => {
    while (world.tick < spawnedAt + age) {
      world.tick++;
      world.sideMod?.stepBefore?.(world);
    }
  };
  moveTo(12);
  assert.ok(drops[0].x < drops[2].x && drops[2].x < drops[4].x);
  assert.ok(drops.every(star => star.y > startY));
  const spread = drops.map(star => star.x);
  moveTo(20);
  assert.deepEqual(drops.map(star => star.x), spread);
  const target = drops[2];
  Object.assign(world.player, { x: target.x + STAR.width / 2, y: target.y + LAND_WINDOW, state: "fall" });
  collide(world, [target]);
  assert.equal(world.medals, 0);
  world.player.y--;
  collide(world, [target]);
  assert.equal(world.medals, 1);
  assert.equal(target.consumed, true);
  moveTo(49);
  assert.ok(drops.filter(star => star !== target).every(star => !star.consumed));
  moveTo(50);
  assert.ok(drops.every(star => star.consumed));
});

test("304 replaces slots crossed by an active ring at phase start and retains uncollected older stars", () => {
  const { world, boss, tick } = fight(2, "normal");
  const original = medals(world);
  assert.equal(original.length, 14);
  assert.ok(original.every(star => star.y > side3.RING_BEAST.exitY + objectBox(OBJECT.platform).height));
  world.player.x = 96;
  world.player.y = 90;
  while (boss.projectiles.length === 0 && world.tick <= 110) tick();
  assert.equal(boss.projectiles.length, 1);
  assert.equal(boss.projectiles[0].x, 96);
  boss.hp = 40;
  world.player.x = 0;
  tick(true);
  const added = medals(world).slice(original.length);
  assert.equal(added.length, 14);
  assert.ok(added.every(star => Math.abs(star.x + STAR.width / 2 - 96) >= 12));
  assert.ok(original.every(star => !star.consumed && world.objects.includes(star)));
});
