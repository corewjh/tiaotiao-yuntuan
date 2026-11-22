import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { ENTRY_FRAME } from "../minigame/src/core/boss/arena.ts";
import { FlipBeast } from "../minigame/src/core/boss/flipBeast.ts";
import { CHARACTER, DEATH_MARGIN, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET,
  PLAYER_BOX_PIXELS, VIEW } from "../minigame/src/core/constants.ts";
import { GravityFlip } from "../minigame/src/core/flip.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { spawnPlayer, startBounce, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { CharacterId, Player } from "../minigame/src/core/types.ts";
import { stepWorld } from "../minigame/src/core/world.ts";
import { auditClimb, buildClimb } from "../tools/levels/design_side2.ts";
import type { FlipStage } from "../tools/levels/design_side2.ts";
import { createFlipWorld } from "../tools/levels/side2World.ts";

const { levels } = JSON.parse(readFileSync(new URL("../minigame/subpkg_side2/levels.json", import.meta.url), "utf8")) as
  { levels: FlipStage[] };
const stage = levels.find(level => level.id === 204)!;
const floor = VIEW - objectBox(OBJECT.platform).height + PLATFORM_OFFSET + LAND_BASE;

class PatrolProbe extends FlipBeast {
  mayHit(player: Player) { return this.canHitBody(player); }
  bodyHit(player: Player) {
    return this.canReceiveContact(player) && this.canHitBody(player)
      && this.animation.boxes.some(box => box.kind === "body" && this.overlaps(player, box));
  }
}

function midPatrol() {
  const boss = new PatrolProbe();
  const world = createFlipWorld(stage.rows);
  for (let tick = 0; boss.x < 64 && tick < 150; tick++) boss.step(world, false);
  assert.equal(boss.x, 64);
  assert.equal(boss.y, 28);
  return { boss, world };
}

function flight(boss: PatrolProbe, character: CharacterId, direction: 1 | -1, jumpAt: number) {
  const origin = direction === 1 ? floor : 0;
  const p = spawnPlayer(boss.x, origin, character);
  p.flip = new GravityFlip();
  if (direction === -1) p.flip.toggle();
  startBounce(p, "rise");
  let hit = false, extent = 0, head = Math.floor(origin * BOSS_PIXELS_Y);
  for (let tick = 1; tick <= 60; tick++) {
    stepPlayer(p, tick === jumpAt ? { ...NO_INPUT, pressJump: "M" } : NO_INPUT, tick);
    if (boss.mayHit(p)) {
      const boxes = PLAYER_BOX_PIXELS[p.state];
      const height = boxes[p.age % boxes.length][1];
      const edge = Math.floor(p.y * BOSS_PIXELS_Y) - height * direction;
      extent = Math.max(extent, (origin - p.y) * direction);
      head = direction === 1 ? Math.min(head, edge) : Math.max(head, edge);
      hit ||= boss.bodyHit(p);
    }
    if ((p.y - origin) * direction > 0) break;
  }
  return { hit, extent, head };
}

test("the patrol body is out of reach of every normal floor double jump and reachable from the inverted ceiling", () => {
  const { boss } = midPatrol();
  for (const pose of ["idle", "attack"]) {
    boss.animation.play(pose);
    const [{ y, height }] = boss.animation.boxes;
    assert.deepEqual([boss.y * BOSS_PIXELS_Y + y, boss.y * BOSS_PIXELS_Y + y + height], [43, 97]);
    for (const character of Object.values(CHARACTER)) {
      const ground = Array.from({ length: 45 }, (_, jumpAt) => flight(boss, character, 1, jumpAt));
      assert.ok(ground.every(({ hit }) => !hit));
      assert.equal(Math.max(...ground.map(({ extent }) => extent)), 74);
      assert.equal(Math.min(...ground.map(({ head }) => head)), 103);
      assert.equal(flight(boss, character, -1, 0).hit, true);
      const inverted = Array.from({ length: 45 }, (_, jumpAt) => flight(boss, character, -1, jumpAt));
      assert.equal(Math.max(...inverted.map(({ head }) => head)), 212);
    }
  }
});

test("the three phases emit 1/2/3 clouds, warn for 40 ticks, and flip on the 240/180/150 schedule", () => {
  for (const [phase, interval] of [240, 180, 150].entries()) {
    const boss = new FlipBeast();
    boss.hp = 60 - phase * 20;
    const world = createFlipWorld(stage.rows);
    const grace = phase > 0 ? 30 : 0;
    const shots: number[] = [];
    for (let frame = 1; frame <= grace + interval; frame++) {
      const before = new Set(boss.projectiles);
      boss.step(world, false);
      const age = frame - grace;
      if (boss.projectiles.some(shot => !before.has(shot))) shots.push(age);
      assert.equal(boss.flipWarning, age >= interval - 40 && age < interval);
      assert.equal(world.player.flip!.direction, age === interval ? -1 : 1);
      assert.equal(world.player.invincible, 0);
    }
    const expected = [90, 180].flatMap(start => Array.from({ length: phase + 1 }, (_, i) => start + i * 15))
      .filter(tick => tick <= interval);
    assert.deepEqual(shots, expected);
  }
});

test("an actual inverted hit resets gravity and gives no invulnerability when health crosses a stage boundary", () => {
  const { boss, world } = midPatrol();
  const p = world.player;
  p.flip!.toggle();
  p.state = "rise";
  p.x = boss.x;
  p.y = 20;
  p.py = 16;
  p.vy = 4;
  boss.hp = 50;
  boss.step(world, true);
  assert.equal(boss.hp, 40);
  assert.equal(boss.phaseNumber, 2);
  assert.equal(p.flip!.direction, 1);
  assert.equal(p.blink, 0);
  assert.equal(p.invincible, 0);
  assert.equal(boss.hurtAge, 0);
  assert.ok(p.bossKnock);

  const before = new Set(boss.projectiles);
  for (let i = 0; i < 30; i++) {
    boss.step(world, false);
    assert.equal(p.flip!.direction, 1);
    assert.equal(p.flip!.gravityScale, 1);
    assert.equal(boss.flipWarning, false);
    assert.equal(boss.pulseWarning, false);
    assert.ok(boss.projectiles.every(shot => before.has(shot)));
  }
});

test("phase 3 warns for 16 ticks before doubling gravity for 20 ticks while the speed cap remains 7", () => {
  const boss = new FlipBeast();
  boss.hp = 20;
  const world = createFlipWorld(stage.rows);
  const p = world.player;
  for (let frame = 1; frame <= 230; frame++) {
    boss.step(world, false);
    assert.equal(boss.pulseWarning, frame >= 194 && frame < 210);
    assert.equal(p.flip!.gravityScale, frame >= 210 && frame < 230 ? 2 : 1);
    if (frame === 210) {
      p.vy = p.heldGravity = 0;
      p.state = "fall";
      for (const [index, speed] of [-2, -4, -6, -7, -7].entries()) {
        stepPlayer(p, NO_INPUT, frame + index);
        assert.equal(p.vy, speed);
      }
    }
  }
});

test("easy mode keeps the shared 40 HP and scales flip and projectile waits", () => {
  const boss = new FlipBeast("easy");
  const world = createFlipWorld(stage.rows);
  assert.equal(boss.hp, 40);
  for (let frame = 1; frame <= 360; frame++) {
    boss.step(world, false);
    if (frame === 134) assert.equal(boss.projectiles.length, 0);
    if (frame === 135) assert.equal(boss.projectiles.length, 1);
    assert.equal(world.player.flip!.direction, frame === 360 ? -1 : 1);
  }
});

test("the arena fixes the camera and its mirrored ceiling cloud bounces at 9 without charging stars or lives", () => {
  const world = createFlipWorld(stage.rows, { boss: "flip_beast" });
  const arena = world.arena!;
  const p = world.player;
  world.camera = 45;
  arena.phase = "entry";
  arena.frames = ENTRY_FRAME - 1;
  p.y = 105;
  stepWorld(world, NO_INPUT);
  assert.equal(arena.phase, "fight");
  assert.equal(world.camera, 0);
  assert.ok(world.objects.filter(obj => obj.param === MARKER.goal).every(obj => obj.consumed));
  arena.frames = 1;
  world.medals = 24;
  p.flip!.toggle();
  p.y = 2;
  p.vy = -7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(p.y, 0);
  assert.equal(p.vy, 9);
  assert.deepEqual(world.arenaCloud, { x: p.x, y: 0, ticks: 10, inverted: true });
  for (let i = 0; i < 10; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.arenaCloud, null);
  assert.equal(world.medals, 24);
  assert.equal(world.lives, 3);
  assert.equal(world.camera, 0);

  p.flip!.reset();
  p.y = VIEW + DEATH_MARGIN - 1;
  p.vy = 7;
  p.state = "fall";
  stepWorld(world, NO_INPUT);
  assert.equal(p.y, floor);
  assert.equal(p.vy, -9);
});

test("the approach to stage 204 reaches the arena with 100 stars and stays below the inverted top edge", () => {
  const { report, minTopClearance, cameraBounces } = auditClimb(stage, buildClimb(4));
  assert.equal(report.reachable, 100);
  assert.ok(report.goalReachable && minTopClearance >= 0);
  assert.ok(cameraBounces.every(count => count >= 2));
  assert.ok(stage.rows.some(row => row[3] === MARKER.upperCheckpoint));
});
