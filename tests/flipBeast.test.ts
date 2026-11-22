import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { ENTRY_FRAME } from "../minigame/src/core/boss/arena.ts";
import { FlipBeast } from "../minigame/src/core/boss/flipBeast.ts";
import { CHARACTER, DEATH_MARGIN, DIFFICULTY, FLIP, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET,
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
import type { Difficulty } from "../minigame/src/core/types.ts";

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
  for (let tick = 0; tick < 400; tick++) {
    boss.step(world, false);
    if (boss.x === 64 && world.player.flip!.direction === 1 && boss.y === 28) break;
  }
  assert.equal(boss.x, 64);
  assert.equal(boss.y, 28);
  assert.equal(world.player.flip!.direction, 1);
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

test("the three phases emit 1/2/3 clouds, warn for 40 ticks, first flip at 64, and repeat on the 180/180/150 schedule", () => {
  const firstFlip = FLIP.boss.firstFlip;
  assert.equal(firstFlip, 64);
  assert.deepEqual([...FLIP.boss.flipIntervals], [180, 180, 150]);
  for (const [phase, interval] of FLIP.boss.flipIntervals.entries()) {
    const boss = new FlipBeast();
    boss.hp = 60 - phase * 20;
    const world = createFlipWorld(stage.rows);
    const grace = phase > 0 ? 30 : 0;
    const shots: number[] = [];
    const total = firstFlip + interval;
    for (let frame = 1; frame <= grace + total; frame++) {
      const before = new Set(boss.projectiles);
      boss.step(world, false);
      const age = frame - grace;
      if (boss.projectiles.some(shot => !before.has(shot))) shots.push(age);
      const warningExpected = age > 0 && ((age + interval - firstFlip) % interval >= interval - 40);
      assert.equal(boss.flipWarning, warningExpected);
      const dirExpected = age >= firstFlip && age < firstFlip + interval ? -1 : 1;
      assert.equal(world.player.flip!.direction, dirExpected);
      assert.equal(world.player.invincible, 0);
    }
    const expected = [90, 180].flatMap(start => Array.from({ length: phase + 1 }, (_, i) => start + i * 15))
      .filter(tick => tick <= total);
    assert.deepEqual(shots, expected);
  }
});

test("all Flip Beast phases take 30 ticks down and start returning 30 ticks before normal gravity", () => {
  for (const difficulty of Object.keys(DIFFICULTY) as Difficulty[]) {
    const firstFlip = Math.trunc(FLIP.boss.firstFlip * DIFFICULTY[difficulty].wait);
    for (const [phase, baseInterval] of FLIP.boss.flipIntervals.entries()) {
      const boss = new FlipBeast(difficulty);
      boss.hp = Math.floor(boss.maxHp * (3 - phase) / 3);
      const world = createFlipWorld(stage.rows);
      const grace = phase === 0 ? 0 : 30;
      const interval = Math.trunc(baseInterval * DIFFICULTY[difficulty].wait);
      for (let frame = 1; frame <= grace + firstFlip + interval; frame++) {
        boss.step(world, false);
        const age = frame - grace - firstFlip;
        if (world.player.flip!.direction === 1) {
          assert.ok(boss.y <= 28);
          if (age === interval) assert.equal(boss.y, 28);
        } else if (age === 0) {
          assert.equal(boss.y, 28);
        } else if (age < 30) {
          assert.ok(boss.y > boss.py && boss.y < 92.8);
        } else if (age <= interval - 30) {
          assert.equal(boss.y, 92.8);
        } else {
          assert.ok(boss.y < boss.py && boss.y > 28);
        }
      }
      assert.equal(world.player.flip!.direction, 1);
    }
  }
});

test("the lowered patrol needs an inverted double jump and all four characters can reach it", () => {
  const { boss, world } = midPatrol();
  while (world.player.flip!.direction === 1) boss.step(world, false);
  for (let frame = 0; frame < 30; frame++) boss.step(world, false);
  assert.equal(boss.y, 92.8);
  for (const pose of ["idle", "attack"]) {
    boss.animation.play(pose);
    const [box] = boss.animation.boxes;
    assert.equal(Math.floor(boss.y * BOSS_PIXELS_Y) + box.y, 205);
    for (const character of Object.values(CHARACTER)) {
      const ordinaryInverted = flight(boss, character, -1, 0);
      assert.equal(ordinaryInverted.hit, false);
      assert.equal(ordinaryInverted.head, 164);
      const doubled = Array.from({ length: 45 }, (_, jumpAt) => flight(boss, character, -1, jumpAt));
      assert.equal(Math.max(...doubled.map(({ head }) => head)), 212);
      assert.ok(doubled.some(({ hit }) => hit));
    }
  }
});

test("a hit during descent can end the phase and immediately restore the normal patrol height", () => {
  const { boss, world } = midPatrol();
  while (world.player.flip!.direction === 1) boss.step(world, false);
  for (let frame = 0; frame < 15; frame++) boss.step(world, false);
  assert.ok(boss.y > 28 && boss.y < 92.8);
  boss.hp = 50;
  const p = world.player;
  p.x = boss.x;
  p.y = boss.y - 3;
  p.py = p.y - 4;
  p.vy = 4;
  p.state = "rise";
  boss.step(world, true);
  assert.equal(boss.hp, 40);
  assert.equal(p.flip!.direction, 1);
  assert.equal(boss.y, 28);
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

test("easy mode keeps the shared 40 HP and scales firstFlip (96), flip intervals (270/270/225), and projectile waits", () => {
  const boss = new FlipBeast("easy");
  const world = createFlipWorld(stage.rows);
  assert.equal(boss.hp, 40);
  for (let frame = 1; frame <= 366; frame++) {
    boss.step(world, false);
    if (frame === 134) assert.equal(boss.projectiles.length, 0);
    if (frame === 135) assert.equal(boss.projectiles.length, 1);
    assert.equal(boss.flipWarning, (frame >= 56 && frame < 96) || (frame >= 326 && frame < 366));
    assert.equal(world.player.flip!.direction, frame >= 96 && frame < 366 ? -1 : 1);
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

test("M3.3e-3: stage 204 has a fixed arena cloud at (52, 60) from which all 4 characters hit Flip Beast in both gravities, while ground cannot", () => {
  const fixedCloud = stage.rows.find(row => row[0] === 52 && row[1] === 60 && row[2] === OBJECT.platform && row[3] === 0);
  assert.ok(fixedCloud, "stage 204 must place its fixed arena cloud at (52, 60)");
  const cloudH = objectBox(OBJECT.platform).height;
  const normalOrigin = fixedCloud[1] + PLATFORM_OFFSET + LAND_BASE;
  const invertedOrigin = fixedCloud[1] + cloudH - PLATFORM_OFFSET - LAND_BASE;

  // Normal gravity (Boss at y=28): floor + double jump cannot hit; fixed cloud hits for all 4 characters.
  const { boss: normalBoss } = midPatrol();
  for (const character of Object.values(CHARACTER)) {
    const fromFloor = Array.from({ length: 45 }, (_, jumpAt) => flight(normalBoss, character, 1, jumpAt));
    assert.ok(fromFloor.every(({ hit }) => !hit), `char ${character} must not hit normal Boss from floor`);
    // Flight starting from fixed cloud (52, 60) hits Boss even on ordinary jump (and double jump).
    const p = spawnPlayer(normalBoss.x, normalOrigin, character);
    p.flip = new GravityFlip();
    startBounce(p, "rise");
    let hit = false;
    for (let tick = 1; tick <= 20; tick++) {
      stepPlayer(p, NO_INPUT, tick);
      if (normalBoss.bodyHit(p)) { hit = true; break; }
    }
    assert.ok(hit, `char ${character} must hit normal Boss from fixed cloud (52, 60)`);
  }

  // Inverted gravity (Boss at y=92.8): floor cannot hit (rising upward); fixed cloud underside hits for all 4 characters.
  const { boss: invBoss, world: invWorld } = midPatrol();
  while (invWorld.player.flip!.direction === 1) invBoss.step(invWorld, false);
  for (let frame = 0; frame < 30; frame++) invBoss.step(invWorld, false);
  assert.equal(invBoss.y, 92.8);
  for (const character of Object.values(CHARACTER)) {
    // From floor (y = floor) under inverted gravity, player falls upward toward Boss — canHitBody is false.
    const floorP = spawnPlayer(invBoss.x, floor, character);
    floorP.flip = new GravityFlip();
    floorP.flip.toggle();
    floorP.vy = -7;
    floorP.state = "fall";
    for (let tick = 1; tick <= 20; tick++) {
      stepPlayer(floorP, NO_INPUT, tick);
      assert.equal(invBoss.bodyHit(floorP), false, `char ${character} falling up from floor must not damage inverted Boss`);
    }
    // From ceiling rescue without double jump also cannot hit Boss (164 px < 205 px).
    assert.equal(flight(invBoss, character, -1, 0).hit, false);
    // From fixed cloud (52, 60) underside, ordinary downward bounce hits Boss for all 4 characters.
    const cloudP = spawnPlayer(invBoss.x, invertedOrigin, character);
    cloudP.flip = new GravityFlip();
    cloudP.flip.toggle();
    startBounce(cloudP, "rise");
    let hit = false;
    for (let tick = 1; tick <= 20; tick++) {
      stepPlayer(cloudP, NO_INPUT, tick);
      if (invBoss.bodyHit(cloudP)) { hit = true; break; }
    }
    assert.ok(hit, `char ${character} must hit inverted Boss from fixed cloud (52, 60) underside`);
  }
});

test("the approach to stage 204 reaches the arena with 120 stars and stays above the inverted death line", () => {
  const { report, minBottomClearance, minDeathClearance } = auditClimb(stage, buildClimb(4));
  assert.equal(report.reachable, 120);
  assert.ok(report.goalReachable && minBottomClearance >= 0 && minDeathClearance >= 0);
  assert.ok(stage.rows.some(row => row[3] === MARKER.upperCheckpoint));
});

test("M3.3g: every phase preserves 40-tick flipWarning across cycles and CloudShots remain dodgeable in both gravities", () => {
  for (const difficulty of Object.keys(DIFFICULTY) as Difficulty[]) {
    const firstFlip = Math.trunc(FLIP.boss.firstFlip * DIFFICULTY[difficulty].wait);
    for (const [phase, baseInterval] of FLIP.boss.flipIntervals.entries()) {
      const boss = new FlipBeast(difficulty);
      boss.hp = Math.floor(boss.maxHp * (3 - phase) / 3);
      const world = createFlipWorld(stage.rows);
      const grace = phase === 0 ? 0 : FLIP.boss.grace;
      const interval = Math.trunc(baseInterval * DIFFICULTY[difficulty].wait);
      const flipTicks: number[] = [];
      let warnRun = 0;
      let prevDir = world.player.flip!.direction;
      for (let frame = 1; frame <= grace + firstFlip + 2 * interval; frame++) {
        boss.step(world, false);
        const dir = world.player.flip!.direction;
        if (dir !== prevDir) {
          flipTicks.push(frame - grace);
          assert.equal(warnRun, FLIP.boss.flipWarning, `phase ${phase + 1} ${difficulty} flip at ${frame - grace} must follow 40-tick warning`);
          warnRun = 0;
          prevDir = dir;
        } else if (boss.flipWarning) {
          assert.ok(frame > grace, "flipWarning must stay false during grace");
          warnRun++;
        } else {
          warnRun = 0;
        }
      }
      assert.deepEqual(flipTicks, [firstFlip, firstFlip + interval, firstFlip + 2 * interval]);
    }
  }

  // Dodgeability: a CloudShot fired straight down (normal) or straight up (inverted) gives enough flight ticks
  // for every character to step horizontally out of the shot's vertical column.
  for (const difficulty of Object.keys(DIFFICULTY) as Difficulty[]) {
    const boss = new FlipBeast(difficulty);
    const world = createFlipWorld(stage.rows);
    const firstShot = Math.trunc(FLIP.boss.shotInterval * DIFFICULTY[difficulty].wait);
    for (let frame = 1; frame <= firstShot; frame++) boss.step(world, false);
    assert.equal(boss.projectiles.length, 1);
    const [shot] = boss.projectiles;
    const targetY = world.player.flip!.direction === 1 ? floor : 0;
    const p = spawnPlayer(shot.x, targetY, CHARACTER.lazy);
    let flight = 0;
    while (flight < 60 && !shot.hits(p)) {
      shot.step(world);
      flight++;
    }
    assert.ok(flight >= 15, `${difficulty} CloudShot must allow horizontal dodge (flight=${flight})`);
  }
});
