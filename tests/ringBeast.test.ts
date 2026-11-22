import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER_IDS } from "../minigame/src/core/characterProgress.ts";
import { BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { DIFFICULTY, JUMP, LAND_BASE, OBJECT, PLATFORM_OFFSET, RUN, VIEW, WALK } from "../minigame/src/core/constants.ts";
import type { Projectile } from "../minigame/src/core/boss/projectile.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { spawnPlayer, startBounce } from "../minigame/src/core/player.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { CharacterId, Difficulty, World } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { PORTAL, PortalController } from "../minigame/src/side3/portal.ts";
import {
  createRingBeastClass,
  isExitBlockedByProjectiles,
  RING_BEAST,
  RingBeast,
  shockwaveAngles,
} from "../minigame/src/side3/ringBeast.ts";
import type { PortalStage } from "../tools/levels/design_side3.ts";

const bossStage = (JSON.parse(
  readFileSync(new URL("../minigame/subpkg_side3/levels.json", import.meta.url), "utf8"),
) as { levels: PortalStage[] }).levels[3];

function fightWorld(difficulty: Difficulty = "normal", character: CharacterId = 0) {
  const session = new LevelSession(difficulty);
  const BossCtor = createRingBeastClass(bossStage.side3!.bossEntryRows);
  const world = createWorld(bossStage.rows, undefined, BossCtor, character, session);
  const portals = new PortalController([], world);
  world.sideMod = portals;
  const arena = world.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  arena.boss = new BossCtor(difficulty);
  world.camera = world.previousCamera = world.cameraTop;
  // Advance Boss descent + initial 16-tick wait so it is actively patrolling at patrolY with bodyEnabled
  const boss = arena.boss as RingBeast;
  for (let i = 0; i < 60; i++) {
    world.player.x = 64;
    world.player.y = 110;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
    if (boss.y === RING_BEAST.patrolY && i > 45) break;
  }
  return { world, boss, portals };
}

test("Ring Beast patrol band: no non-invincible character can hit from bottom rescue or any fixed cloud, portal exit does not overlap entry clouds, and all four characters hit on exit pop", () => {
  // M3.3d §4: exitY = 80 (single-pop max 84 - 4 margin), leaving 17 units clear air above Phase 2 entry clouds at y = 106.
  const bossBodyBottomPx = RING_BEAST.patrolY * BOSS_PIXELS_Y - 22 + 38; // 61 px
  assert.equal(bossBodyBottomPx, 61);
  assert.equal(RING_BEAST.exitY, 80);
  const cloudHeight = objectBox(OBJECT.platform).height;
  const entryYs = [
    ...bossStage.side3!.bossEntryRows!.phase1,
    ...bossStage.side3!.bossEntryRows!.phase2,
  ].map(index => bossStage.rows[index][1]);
  assert.ok(entryYs.every(entryY => RING_BEAST.exitY + cloudHeight < entryY),
    `exit cloud [${RING_BEAST.exitY}, ${RING_BEAST.exitY + cloudHeight}] must not overlap entry clouds ${entryYs}`);

  // Condition 1: none of the 4 characters can hit from rescue cloud, floor (112), or Phase 2 entry clouds (106) with jump + double jump
  const startYs = [123.6, 112, 106];
  for (const character of CHARACTER_IDS) {
    for (const cloudY of startYs) {
      const { world, boss } = fightWorld("normal", character);
      boss.projectiles.length = 0;
      const p = world.player;
      p.x = p.px = boss.x;
      p.y = p.py = cloudY + PLATFORM_OFFSET + LAND_BASE;
      startBounce(p, "rise");
      p.landed = false;
      let doubled = false;
      for (let t = 0; t < 25; t++) {
        p.x = p.px = boss.x;
        const pressJump = !doubled && p.vy > JUMP.double ? "M" : null;
        if (pressJump) doubled = true;
        stepWorld(world, { ...NO_INPUT, pressJump });
        assert.equal(boss.hp, boss.maxHp, `char ${character} from cloud y=${cloudY} must not hit Boss`);
      }
    }
  }

  // Condition 2: every character popping out of portal exit cloud (y=80) with vy=-9 (no double jump) hits Boss body and deals 10 damage
  for (const character of CHARACTER_IDS) {
    const { world, boss } = fightWorld("normal", character);
    boss.projectiles.length = 0;
    const p = world.player;
    p.x = p.px = boss.x;
    p.y = p.py = RING_BEAST.exitY + PLATFORM_OFFSET + LAND_BASE;
    startBounce(p, "rise");
    p.vy = PORTAL.exitSpeed;
    p.landed = false;
    let hit = false;
    for (let t = 0; t < 20; t++) {
      p.x = p.px = boss.x;
      stepWorld(world, NO_INPUT);
      if (boss.hp === boss.maxHp - 10) { hit = true; break; }
    }
    assert.ok(hit, `char ${character} portal exit jump from y=${RING_BEAST.exitY} must hit Ring Beast body without double jump`);
  }
});

test("Ring Beast spawns telegraphed portals, replaces old ones, restores entry cloud, and blocks teleport when projectile is near exit", () => {
  const { world, boss, portals } = fightWorld("normal", 0);
  let sawTelegraph = false;
  let sawActive = false;
  let entryCloud = null as typeof world.objects[number] | null;
  let tempExit = null as typeof world.objects[number] | null;

  for (let t = 0; t < 220; t++) {
    world.player.x = 12;
    world.player.y = 110;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
    if (boss.portalTelegraph) {
      sawTelegraph = true;
      assert.equal(boss.portalTelegraph.total, RING_BEAST.portalTelegraphs[0]);
    }
    if (boss.activePortal && !sawActive) {
      sawActive = true;
      tempExit = boss.activePortal.exit;
      assert.equal(portals.pairs.length, 1);
      entryCloud = portals.pairs[0].entry;
      assert.equal(tempExit.y, RING_BEAST.exitY);

      // Projectile within 1 player width of exit blocks teleport
      const exitCx = tempExit.x + objectBox(OBJECT.platform).width / 2;
      const exitCy = tempExit.y + objectBox(OBJECT.platform).height / 2;
      const fakeShot = { x: exitCx + 8, y: exitCy } as unknown as typeof boss.projectiles[number];
      assert.equal(isExitBlockedByProjectiles(tempExit, [fakeShot]), true);
      boss.projectiles.push(fakeShot);
      portals.onLand(world, entryCloud);
      assert.equal(portals.pending, null, "blocked exit must not queue teleport");
      boss.projectiles.pop();
      portals.onLand(world, entryCloud);
      assert.ok(portals.pending !== null, "clear exit must queue teleport");
      portals.pending = null;
    }
  }
  assert.ok(sawTelegraph, "must show 16-tick shadow telegraph before portal spawn");
  assert.ok(sawActive, "must spawn dynamic portal");

  // Run until portal expires -> temporary exit consumed, entry cloud stays intact
  for (let t = 0; t < RING_BEAST.portalDurations[0] + 5 && boss.activePortal; t++) {
    world.player.x = 12;
    world.player.y = 110;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  }
  assert.equal(boss.activePortal, null);
  assert.equal(tempExit!.consumed, true);
  assert.equal(entryCloud!.consumed, false);
  assert.equal(portals.pairs.length, 0);
});

test("Ring Beast phase transition clears portals with 30-tick grace; Phase 3 uses moving portal and lower-semicircle shockwave gap", () => {
  const { world, boss, portals } = fightWorld("normal", 0);
  // Drop Boss to Phase 3 (hp <= 20)
  boss.hp = 20;
  world.player.x = 12;
  world.player.y = 110;
  world.player.vy = 0;
  stepWorld(world, NO_INPUT);
  assert.equal(boss.phaseNumber, 3);
  assert.equal(boss.activePortal, null);
  assert.equal(boss.portalTelegraph, null);
  assert.equal(portals.pairs.length, 0);

  // During 30-tick grace, no new projectiles or portals spawn
  boss.projectiles.length = 0;
  for (let t = 0; t < RING_BEAST.grace - 1; t++) {
    world.player.x = 12;
    world.player.y = 110;
    world.player.vy = 0;
    stepWorld(world, NO_INPUT);
    assert.equal(boss.projectiles.length, 0);
    assert.equal(boss.activePortal, null);
  }

  // Advance through Phase 3 to observe 24-tick portal telegraph, moving entrance, and shockwave with lower-semicircle gap
  let sawPhase3Portal = false;
  let sawShockwaveTelegraph = false;
  let shockwaveGapAngle = -1;
  for (let t = 0; t < 220; t++) {
    world.player.x = 12;
    world.player.y = 110;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
    const tele = boss.portalTelegraph as RingBeast["portalTelegraph"];
    if (tele) {
      assert.equal(tele.total, RING_BEAST.portalTelegraphs[2]); // 24 ticks
    }
    const active = boss.activePortal as RingBeast["activePortal"];
    const pairs = portals.pairs as typeof portals.pairs;
    if (active && pairs.length === 1) {
      sawPhase3Portal = true;
      assert.equal(pairs[0].moveRange, RING_BEAST.phase3MoveRange);
    }
    if (boss.shockwaveTelegraph) {
      sawShockwaveTelegraph = true;
      shockwaveGapAngle = boss.shockwaveTelegraph.gapAngle;
      assert.equal(boss.shockwaveTelegraph.total, RING_BEAST.shockwave.warning);
      assert.ok(Math.sin(shockwaveGapAngle) > 0, "shockwave gap must be in the lower semicircle");
    }
  }
  assert.ok(sawPhase3Portal, "Phase 3 must spawn moving portal");
  assert.ok(sawShockwaveTelegraph, "Phase 3 must trigger ring shockwave telegraph");

  // Verify shockwave angles omit projectiles in the gap
  const angles = shockwaveAngles(shockwaveGapAngle);
  assert.ok(angles.length > 0 && angles.length < RING_BEAST.shockwave.count);
  for (const a of angles) {
    const diff = Math.abs(Math.atan2(Math.sin(a - shockwaveGapAngle), Math.cos(a - shockwaveGapAngle)));
    assert.ok(diff > RING_BEAST.shockwave.gapHalfAngle);
  }

  // Easy difficulty scales Boss HP to 40
  const easy = fightWorld("easy", 0);
  assert.equal(easy.boss.maxHp, 40);
});

function exitTarget(x: number, character: CharacterId) {
  return spawnPlayer(x, RING_BEAST.exitY, character);
}

function firstHit(shots: Projectile[], world: World, positions: readonly number[]) {
  for (let flight = 0; flight < VIEW; flight++) {
    if (shots.some(shot => positions.some(x => shot.hits({ ...world.player, x })))) return flight;
    for (const shot of shots) shot.step(world);
  }
  return Infinity;
}

for (const difficulty of ["normal", "easy"] as const) {
  const speedScale = DIFFICULTY[difficulty].wait;
  const first = Math.trunc(110 * speedScale);
  const spacing = difficulty === "normal" ? 30 : 36;

  test(`${difficulty} Ring Beast warns for 18 charge and 12 mouth ticks before each shot`, () => {
    const world = createWorld(bossStage.rows);
    const boss = new RingBeast(difficulty);
    boss.hp = Math.floor(boss.maxHp / 3);
    for (let tick = 0; tick < 30; tick++) {
      boss.step(world, false);
      assert.equal(boss.shotWarning, 0);
    }
    const planned = [first, first + spacing, first + 2 * spacing];
    const fired: number[] = [];
    for (let tick = 1; tick <= planned[2]; tick++) {
      const previous = new Set(boss.projectiles);
      boss.step(world, false);
      if (boss.projectiles.some(shot => !previous.has(shot))) fired.push(tick);
      const next = planned.find(t => t > tick);
      const remaining = next !== undefined && next - tick <= 30 ? next - tick : 0;
      assert.equal(boss.shotWarning, remaining);
      assert.equal(boss.animation.action, remaining >= 1 && remaining <= 12 ? "attack" : "idle");
    }
    assert.deepEqual(fired, planned);
  });

  test(`${difficulty} aimed rings take at least 36 ticks from warning to contact at exitY (${RING_BEAST.exitY})`, () => {
    const world = createWorld(bossStage.rows);
    const probe = new RingBeast(difficulty);
    for (let tick = 0; tick < first; tick++) probe.step(world, false);
    for (const character of CHARACTER_IDS) {
      const boss = new RingBeast(difficulty);
      world.player = exitTarget(probe.x, character);
      let warnedAt = 0;
      for (let tick = 1; tick <= first; tick++) {
        boss.step(world, false);
        if (boss.shotWarning === 30) warnedAt = tick;
      }
      assert.equal(warnedAt, first - 30);
      assert.equal(boss.projectiles.length, 1);
      const flight = firstHit(boss.projectiles, world, [probe.x]);
      assert.ok(Number.isFinite(flight) && first - warnedAt + flight >= 36);
    }
  });

  test(`${difficulty} shockwave meets the 36-tick window and its gap is within horizontal reach at exitY (${RING_BEAST.exitY})`, () => {
    const world = createWorld(bossStage.rows);
    const boss = new RingBeast(difficulty);
    boss.hp = Math.floor(boss.maxHp / 3);
    for (let tick = 0; tick < 30; tick++) boss.step(world, false);
    const fireAt = Math.trunc(220 * speedScale);
    const positions = Array.from({ length: VIEW + 1 }, (_, x) => x);
    let warnedAt = 0;
    let gap = Math.PI / 2;
    let wave: Projectile[] = [];
    for (let tick = 1; tick <= fireAt; tick++) {
      const previous = new Set(boss.projectiles);
      boss.step(world, false);
      if (boss.shockwaveTelegraph?.remaining === 30) {
        warnedAt = tick;
        gap = boss.shockwaveTelegraph.gapAngle;
      }
      if (tick === fireAt) wave = boss.projectiles.filter(shot => !previous.has(shot)).slice(0, shockwaveAngles(gap).length);
    }
    assert.equal(warnedAt, fireAt - 30);
    assert.equal(wave.length, shockwaveAngles(gap).length);
    world.player = exitTarget(boss.x, CHARACTER_IDS[0]);
    const minimum = firstHit(wave, world, positions);
    assert.ok(Number.isFinite(minimum) && fireAt - warnedAt + minimum >= 36);
    const gapX = boss.x + (RING_BEAST.exitY - boss.y) / Math.tan(gap);
    assert.ok(gapX >= 0 && gapX <= VIEW);
    assert.ok(Math.max(gapX, VIEW - gapX) <= WALK + (fireAt - warnedAt + minimum - 1) * RUN);
  });
}
