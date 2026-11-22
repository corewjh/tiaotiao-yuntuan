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
      assert.equal(portals.pairs.length, 3);
      const upPair = portals.pairs.find(pair => pair.role === "up");
      assert.ok(upPair, "must include an upward ring");
      entryCloud = upPair.entry;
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
    if (active && pairs.length === 3) {
      const upPair = pairs.find(pair => pair.role === "up");
      assert.ok(upPair, "Phase 3 must include an upward ring");
      sawPhase3Portal = true;
      assert.equal(upPair.moveRange, RING_BEAST.phase3MoveRange);
      for (const other of pairs) {
        if (other !== upPair) assert.equal(other.moveRange, 0);
      }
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

  test(`${difficulty} dodgeability (>= 36 ticks warning to contact) holds at all three ring exits (up, lateral, down)`, () => {
    const exitHeights = [RING_BEAST.exitY, 106, 112, RING_BEAST.downExitY];
    const probeWorld = createWorld(bossStage.rows);
    const probe = new RingBeast(difficulty);
    for (let tick = 0; tick < first; tick++) probe.step(probeWorld, false);

    // Aimed ring shots at all three exit heights
    for (const exitY of exitHeights) {
      for (const character of CHARACTER_IDS) {
        const world = createWorld(bossStage.rows);
        const boss = new RingBeast(difficulty);
        world.player = spawnPlayer(probe.x, exitY, character);
        let warnedAt = 0;
        for (let tick = 1; tick <= first; tick++) {
          boss.step(world, false);
          if (boss.shotWarning === 30) warnedAt = tick;
        }
        assert.equal(warnedAt, first - 30);
        const flight = firstHit(boss.projectiles, world, [probe.x]);
        assert.ok(Number.isFinite(flight) && first - warnedAt + flight >= 36,
          `${difficulty} aimed ring at exitY=${exitY} char ${character}: total=${first - warnedAt + flight}`);
      }
    }

    // Phase 3 shockwave at all three exit heights
    const fireAt = Math.trunc(220 * speedScale);
    const positions = Array.from({ length: VIEW + 1 }, (_, x) => x);
    for (const exitY of exitHeights) {
      const world = createWorld(bossStage.rows);
      const boss = new RingBeast(difficulty);
      boss.hp = Math.floor(boss.maxHp / 3);
      for (let tick = 0; tick < 30; tick++) boss.step(world, false);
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
      world.player = spawnPlayer(boss.x, exitY, CHARACTER_IDS[0]);
      const minimum = firstHit(wave, world, positions);
      assert.ok(Number.isFinite(minimum) && fireAt - warnedAt + minimum >= 36,
        `${difficulty} shockwave at exitY=${exitY}: total=${fireAt - warnedAt + minimum}`);
    }
  });
}

function advanceToNextOpening(world: World, boss: RingBeast, portals: PortalController, maxTicks = 260) {
  // Wait for any currently active portals to close first
  for (let t = 0; t < maxTicks && boss.activePortals.length > 0; t++) {
    world.player.x = 4;
    world.player.y = 60;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  }
  for (let t = 0; t < maxTicks && boss.activePortals.length === 0; t++) {
    world.player.x = 4;
    world.player.y = 60;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  }
  assert.equal(portals.pairs.length, 3, "must open 3 rings simultaneously");
}

test("M3.3e-4: upward exit cloud does not exist before teleport; taking upward ring spawns it, hits Boss for all 4 chars, then vanishes on leave", () => {
  for (const character of CHARACTER_IDS) {
    const { world, boss, portals } = fightWorld("normal", character);
    advanceToNextOpening(world, boss, portals);
    boss.projectiles.length = 0;

    const upPair = portals.pairs.find(p => p.role === "up")!;
    const lateralPair = portals.pairs.find(p => p.role === "lateral")!;
    const downPair = portals.pairs.find(p => p.role === "down")!;
    assert.ok(upPair && lateralPair && downPair, "must expose up, lateral, and down rings");
    assert.equal(new Set([upPair.color, lateralPair.color, downPair.color]).size, 3, "3 rings must use 3 distinct colors");
    assert.equal(upPair.exit.y, RING_BEAST.exitY);
    assert.equal(upPair.exit.consumed, true, "upward exit cloud must not exist before teleport");
    assert.equal(lateralPair.exit.y, lateralPair.entry.y, "lateral exit must keep entry height");
    assert.notEqual(lateralPair.exit.x, lateralPair.entry.x, "lateral exit must be on opposite side");
    assert.equal(downPair.exit.y, RING_BEAST.downExitY, "downward exit must be at arena bottom");

    // 1. Jumping + double jumping from floor under upward exit cannot land on y = 80
    const p = world.player;
    const cloudW = objectBox(OBJECT.platform).width;
    p.x = p.px = upPair.exit.x + cloudW / 2;
    p.y = p.py = 112 + PLATFORM_OFFSET + LAND_BASE;
    startBounce(p, "rise");
    p.landed = false;
    let doubled = false;
    for (let t = 0; t < 20; t++) {
      boss.projectiles.length = 0;
      p.x = p.px = upPair.exit.x + cloudW / 2;
      const pressJump = !doubled && p.vy > JUMP.double ? "M" : null;
      if (pressJump) doubled = true;
      stepWorld(world, { ...NO_INPUT, pressJump });
      assert.equal(upPair.exit.consumed, true, "ground jump must not materialize upward exit");
      assert.equal(boss.hp, boss.maxHp, `char ${character} must not hit Boss without upward ring`);
    }

    // 2. Land on upward ring -> after 3 ticks teleports, exit cloud appears, vanishes on next tick as player jumps, and player hits Boss
    p.x = p.px = upPair.entry.x + cloudW / 2;
    p.y = p.py = upPair.entry.y + 1;
    p.vy = 2;
    p.state = "fall";
    p.landed = false;
    boss.projectiles.length = 0;
    stepWorld(world, NO_INPUT); // lands on upward ring entry
    assert.equal(portals.pending?.pair, upPair);
    for (let i = 0; i < PORTAL.delayTicks; i++) {
      boss.projectiles.length = 0;
      stepWorld(world, NO_INPUT);
    }
    // Right after teleport tick: exit cloud appeared under player, and shared cooldown blocks the other rings
    assert.equal(upPair.exit.consumed, false, "upward exit cloud must materialize on teleport");
    assert.equal(portals.isCooling(lateralPair, world.tick), true, "all 3 rings must share cooldown");
    assert.equal(portals.isCooling(downPair, world.tick), true, "all 3 rings must share cooldown");
    portals.onLand(world, lateralPair.entry);
    assert.equal(portals.pending, null, "shared cooldown must block other rings");

    // Next tick: player rises off exit cloud -> exit cloud vanishes immediately; keep steering toward Boss -> hits Boss!
    let hit = false;
    for (let t = 0; t < 18; t++) {
      boss.projectiles.length = 0;
      p.x = p.px = boss.x;
      stepWorld(world, NO_INPUT);
      if (t === 0) assert.equal(upPair.exit.consumed, true, "upward exit cloud must vanish immediately after player leaves");
      if (boss.hp === boss.maxHp - 10) { hit = true; break; }
    }
    assert.ok(hit, `char ${character} popping out of upward ring must hit Ring Beast`);
  }

  // Also verify lateral and downward ring teleports land player at the expected opposite-side / bottom exits.
  for (const targetRole of ["lateral", "down"] as const) {
    const { world, boss, portals } = fightWorld("normal", 0);
    advanceToNextOpening(world, boss, portals);
    boss.projectiles.length = 0;
    const pair = portals.pairs.find(item => item.role === targetRole)!;
    const cloudW = objectBox(OBJECT.platform).width;
    const p = world.player;
    p.x = p.px = pair.entry.x + cloudW / 2;
    p.y = p.py = pair.entry.y + 1;
    p.vy = 2;
    p.state = "fall";
    p.landed = false;
    stepWorld(world, NO_INPUT);
    assert.equal(portals.pending?.pair, pair);
    for (let i = 0; i < PORTAL.delayTicks; i++) {
      boss.projectiles.length = 0;
      stepWorld(world, NO_INPUT);
    }
    assert.equal(p.x, pair.exit.x + cloudW / 2);
    assert.equal(p.y, pair.exit.y + PLATFORM_OFFSET + LAND_BASE);
    if (targetRole === "lateral") {
      assert.equal(pair.exit.y, pair.entry.y);
      assert.notEqual(pair.exit.x, pair.entry.x);
    } else {
      assert.equal(pair.exit.y, RING_BEAST.downExitY);
    }
  }
});

test("M3.3e-4: Phase 1 keeps fixed ring layout; Phase 2 swaps positions on consecutive openings; Phase 3 moves upward ring", () => {
  const { world, boss, portals } = fightWorld("normal", 0);
  const signature = () => portals.pairs
    .map(p => `${p.role}@${p.entry.startX},${p.entry.y}`)
    .sort()
    .join("|");

  // Phase 1: two consecutive openings share the exact same layout
  advanceToNextOpening(world, boss, portals);
  const p1First = signature();
  advanceToNextOpening(world, boss, portals);
  const p1Second = signature();
  assert.equal(p1First, p1Second, "Phase 1 must keep fixed ring positions");

  // Phase 2: drop HP into Phase 2, two consecutive openings must differ (deterministic with Boss rng)
  boss.hp = Math.floor((boss.maxHp * 2) / 3);
  advanceToNextOpening(world, boss, portals);
  assert.equal(boss.phaseNumber, 2);
  const p2First = signature();
  advanceToNextOpening(world, boss, portals);
  const p2Second = signature();
  assert.notEqual(p2First, p2Second, "Phase 2 consecutive openings must swap ring positions");

  // Phase 3: upward ring actually moves horizontally over ticks and resets startX on close
  boss.hp = Math.floor(boss.maxHp / 3);
  advanceToNextOpening(world, boss, portals);
  assert.equal(boss.phaseNumber, 3);
  const upPair = portals.pairs.find(p => p.role === "up")!;
  assert.equal(upPair.moveRange, RING_BEAST.phase3MoveRange);
  const xs = new Set<number>([upPair.entry.x]);
  for (let t = 0; t < 15; t++) {
    world.player.x = 4;
    world.player.y = 60;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
    xs.add(upPair.entry.x);
  }
  assert.ok(xs.size > 3, `Phase 3 upward ring must move horizontally, saw ${[...xs].join(",")}`);

  // When portals close, entry cloud restores startX
  for (let t = 0; t < RING_BEAST.portalDurations[2] + 5 && boss.activePortals.length > 0; t++) {
    world.player.x = 4;
    world.player.y = 60;
    world.player.vy = 0;
    world.player.state = "fall";
    stepWorld(world, NO_INPUT);
  }
  assert.equal(upPair.entry.x, upPair.entry.startX, "moved entry cloud must restore startX when portal closes");
});
