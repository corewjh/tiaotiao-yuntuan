import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ThunderCloud } from "../minigame/src/core/boss/thunderCloud.ts";
import { collide } from "../minigame/src/core/collide.ts";
import { LAND_BASE, PLATFORM_OFFSET } from "../minigame/src/core/constants.ts";
import { spawnPlayer, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { Weather } from "../minigame/src/core/weather.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import type { SideLevel } from "../minigame/src/platform/side1.ts";

const levels: SideLevel[] = JSON.parse(readFileSync(new URL("../minigame/subpkg_side1/levels.json", import.meta.url), "utf8")).levels;
const arena = levels.find(level => level.id === 104)!;
const takeoff = PLATFORM_OFFSET + LAND_BASE;

class PatrolProbe extends ThunderCloud {
  bodyHit(player: Player) {
    return this.canReceiveContact(player) && this.canHitBody(player)
      && this.animation.boxes.some(box => box.kind === "body" && this.overlaps(player, box));
  }
}

function midPatrol() {
  const world = createWorld(arena.rows);
  const boss = new PatrolProbe();
  while (boss.x < 64) boss.step(world, false);
  assert.equal(boss.y, 32);
  return boss;
}

test("all four ground double jumps miss the patrolling thunder cloud even at exact x alignment", () => {
  const boss = midPatrol();
  // Both body frames contain the center column. Vertical separation here excludes every patrol x.
  for (const pose of ["idle", "attack"]) {
    boss.animation.play(pose);
    for (const character of [0, 1, 2, 3] as const) {
      for (let jump = 0; jump <= 44; jump++) {
        const player = spawnPlayer(boss.x, 112 + takeoff, character);
        for (let tick = 1; tick <= 60; tick++) {
          stepPlayer(player, tick === jump ? { ...NO_INPUT, pressJump: "M" } : NO_INPUT, tick);
          assert.equal(boss.bodyHit(player), false);
          if (player.y > 112 + takeoff) break;
        }
      }
    }
  }
});

test("an ordinary bounce from the middle cloud hits the thunder cloud at mid-patrol", () => {
  const boss = midPatrol();
  const player = spawnPlayer(64, 43 + takeoff);
  stepPlayer(player, NO_INPUT, 1);
  assert.ok(boss.bodyHit(player));
});

test("both saturated side clouds connect the arena floor to the saturated middle cloud and Boss", () => {
  const boss = midPatrol();
  for (const sideX of [18, 86]) {
    const world = createWorld(arena.rows);
    const clouds = world.objects.filter(obj => obj.y === 43 || obj.y === 78);
    assert.equal(clouds.length, 3);
    for (const cloud of clouds) cloud.y += 20;
    const side = clouds.find(c => c.x === sideX)!;
    const middle = clouds.find(c => c.x === 52)!;
    world.player = spawnPlayer(sideX + 12, 112 + takeoff);
    let target = side;
    let onMiddle = false, hit = false;
    for (let tick = 1; tick <= 90; tick++) {
      const dx = target.x + 12 - world.player.x;
      stepPlayer(world.player, { ...NO_INPUT, heldL: dx < -2, heldR: dx > 2 }, tick);
      collide(world);
      if (world.player.landed && world.player.y === target.y + takeoff) {
        if (target === middle) onMiddle = true;
        target = middle;
      }
      if (onMiddle && boss.bodyHit(world.player)) { hit = true; break; }
    }
    assert.ok(hit, `no hit via side cloud x=${sideX}`);
  }
});

test("Boss rain caps at 20 while stage 101 retains its 90-unit sink and both recover at 0.3", () => {
  for (const bossArena of [true, false]) {
    const level = bossArena ? arena : levels.find(level => level.id === 101)!;
    const world = createWorld(level.rows);
    if (bossArena) new ThunderCloud().step(world, false);
    else world.weather = new Weather(level.weather!);
    const weather = world.weather!;
    const cloud = world.objects.find(obj => obj.type === 0 && obj.param === 0
      && obj.y <= (bossArena ? 78 : weather.options.aboveY!))!;
    const base = cloud.y;
    for (let i = 0; i < 30; i++) weather.step(world.objects, 0, () => 0);
    weather.land(cloud);
    weather.step(world.objects, 0, () => 0);
    assert.equal(cloud.y, base + 1.2);
    for (let i = 0; i < 100; i++) weather.step(world.objects, 0, () => 0);
    assert.equal(cloud.y, base + (bossArena ? 20 : 90));
    weather.land(world.objects.find(obj => obj.param === -1)!);
    weather.step(world.objects, 0, () => 0);
    assert.equal(cloud.y, base + (bossArena ? 19.7 : 89.7));
  }
});
