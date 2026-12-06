import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_ORDER, BOSS_PIXELS_X, BOSS_PIXELS_Y, BossAnimation } from "../minigame/src/core/boss/animation.ts";
import type { BossId } from "../minigame/src/core/boss/animation.ts";
import { BOSS_EXIT_FRAMES } from "../minigame/src/core/boss/arena.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { LanternOwl } from "../minigame/src/core/boss/lanternOwl.ts";
import { BubbleShot, Lightning } from "../minigame/src/core/boss/projectile.ts";
import { LotusBell } from "../minigame/src/core/boss/lotusBell.ts";
import { Conch } from "../minigame/src/core/boss/conch.ts";
import { GloomCloud } from "../minigame/src/core/boss/gloomCloud.ts";
import { BubbleWhale } from "../minigame/src/core/boss/bubbleWhale.ts";
import { HourglassCamel } from "../minigame/src/core/boss/hourglassCamel.ts";
import { StormKing } from "../minigame/src/core/boss/stormKing.ts";
import { BOSS_HP } from "../minigame/src/core/boss/boss.ts";
import type { Boss } from "../minigame/src/core/boss/boss.ts";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { BLINK_TICKS, DEATH_MARGIN, DEATH_SPEED, FALL_CAP, HURT_SPEED, INITIAL_SECONDS, MARKER, VIEW } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { World } from "../minigame/src/core/types.ts";
import { createWorld, reviveInBossArena, stepWorld } from "../minigame/src/core/world.ts";

function arenaWorld(id: BossId = "dandelion") {
  return createWorld([[25, 500, 0, -1], [45, 322, 0, -3], [0, 282, 0, -4], [0, 112, 0, -5]],
    () => 0.5, id);
}

function tickBoss(boss: Boss, world: World, count: number) {
  for (let i = 0; i < count; i++) boss.step(world, true);
}

function putPlayerAtBoss(world: World, boss: Dandelion, rising: boolean) {
  Object.assign(world.player, {
    x: boss.x, y: boss.y - 3, vx: 4, state: rising ? "rise" : "fall", landed: false,
  });
}

test("Boss animation uses the source duration, loops, and holds the final non-looping frame", () => {
  const idle = BossAnimation.body("dandelion", "idle");
  for (const frame of [0, 1, 2, 3, 0]) {
    assert.equal(idle.frame, frame);
    assert.equal(idle.done, false);
    idle.tick();
  }
  const intro = BossAnimation.body("conch", "intro");
  intro.tick();
  assert.equal(intro.frame, 0);
  intro.tick();
  assert.equal(intro.frame, 1);
  for (let i = 0; i < 6; i++) intro.tick();
  assert.equal(intro.done, true);
  intro.tick();
  assert.equal(intro.frame, 3);
});

test("Boss body damages a falling player and an ascending hit sets E=8", () => {
  const w = arenaWorld();
  const boss = new Dandelion();
  tickBoss(boss, w, 23);
  w.medals = 10;
  putPlayerAtBoss(w, boss, false);
  boss.step(w, true);
  assert.equal(w.player.state, "hurt");
  assert.equal(w.medals, 0);
  assert.equal(boss.hp, BOSS_HP);

  w.player.blink = 0; // This attack occurs after the M2.6 immunity window.
  putPlayerAtBoss(w, boss, true);
  boss.step(w, true);
  assert.equal(boss.hp, BOSS_HP - 10);
  assert.equal(w.player.bossKnock?.E, 8);
  assert.equal(w.player.vx, -6);
  putPlayerAtBoss(w, boss, true);
  tickBoss(boss, w, 20);
  assert.equal(boss.hp, BOSS_HP - 10);
});

test("Dandelion starts at 60, is defeated in six hits, and awards exactly 10000 before exit", () => {
  const w = arenaWorld();
  const boss = new Dandelion();
  tickBoss(boss, w, 23);
  assert.equal(boss.hp, 60);
  for (let hit = 1; hit <= 6; hit++) {
    w.player.x = 128;
    if (hit > 1) tickBoss(boss, w, 20);
    putPlayerAtBoss(w, boss, true);
    boss.step(w, true);
    assert.equal(boss.hp, BOSS_HP - 10 * hit);
  }
  const arena = w.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  arena.boss = boss;
  w.medals = 50;
  Object.assign(w.player, { x: 12, y: 70, state: "standing" });
  for (let i = 0; i < 120 && !w.settlement; i++) stepWorld(w, NO_INPUT);
  assert.equal(w.result, "clear");
  assert.equal(boss.exited, true);
  assert.equal(w.settlement?.processScore, 10_000);
  assert.equal(w.settlement?.crowns, 3);
});

test("Boss settlement gives a third crown at 180 seconds and a second at 181 with 50 stars", () => {
  for (const [medals, elapsed, crowns] of [[49, 180, 1], [50, 180, 3], [50, 181, 2]]) {
    const w = arenaWorld();
    w.medals = medals;
    w.seconds = INITIAL_SECONDS - elapsed;
    Object.assign(w.player, { x: 12, y: 70, state: "standing" });
    const arena = w.arena!;
    arena.phase = "fight";
    arena.frames = 1;
    arena.exitFrames = BOSS_EXIT_FRAMES - 1;
    arena.boss = new Dandelion();
    arena.boss.exited = true;
    stepWorld(w, NO_INPUT);
    assert.equal(w.result, "clear");
    assert.deepEqual([w.settlement?.crowns, w.settlement?.timeBonus, w.settlement?.crownTimeSeconds], [crowns, 0, 180]);
  }
});

test("death in the arena with remaining lives revives in place, preserves Boss HP, clears shots, and grants 10 protection stars", () => {
  const w = arenaWorld();
  const arena = w.arena!;
  arena.phase = "fight";
  const oldBoss = arena.boss = new Dandelion();
  oldBoss.hp = 10;
  w.medals = 0;
  w.score = 4500;
  w.seconds = 142;
  enterDeath(w);
  Object.assign(w.player, { y: w.camera + 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.equal(w.lives, 2);
  assert.equal(arena.phase, "fight");
  assert.equal(arena.boss, oldBoss);
  assert.equal(arena.boss.hp, 10);
  assert.equal(w.medals, 10);
  assert.equal(w.score, 4500);
  assert.equal(w.seconds, 142);
  assert.equal(w.player.x, 64);
  assert.equal(w.player.state, "rise");
  assert.equal(w.player.blink, 50);
  assert.ok(w.arenaCloud);
});

test("Boss revive: timeout restores 60s without dropping >10 stars, resets flip gravity, and supports IAA revive from gameover", () => {
  // 1) Timeout death with remaining life & 25 stars -> restores 60s and keeps 25 stars
  const w = arenaWorld("lantern_owl");
  const arena = w.arena!;
  arena.phase = "fight";
  const boss = arena.boss = new LanternOwl();
  boss.hp = 30;
  boss.projectiles.push(new Lightning(64, 60, 0));
  w.medals = 25;
  w.seconds = 0;
  let flipReset = false;
  const flip = {
    direction: -1 as 1 | -1, gravityScale: 1, switchAt: null,
    queue() {}, cancel() {}, toggle() {}, advance() {},
    reset() { flipReset = true; this.direction = 1; },
  };
  w.player.flip = flip as unknown as typeof w.player.flip;
  enterDeath(w);
  Object.assign(w.player, { y: w.camera + 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.equal(w.lives, 2);
  assert.equal(w.medals, 25);
  assert.equal(w.seconds, 60);
  assert.equal(boss.projectiles.length, 0);
  assert.equal(flipReset, true);
  assert.equal(flip.direction, 1);

  // 2) Last life lost -> gameover; calling reviveInBossArena (IAA hook) resumes live fight with 1 life & 10 stars
  w.lives = 1;
  w.medals = 0;
  boss.projectiles.push(new Lightning(64, 60, 0));
  enterDeath(w);
  Object.assign(w.player, { y: w.camera + 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.equal(w.result, "gameover");
  assert.equal(w.lives, 0);
  reviveInBossArena(w);
  assert.equal(w.result, "playing");
  assert.equal(w.lives, 1);
  assert.equal(w.medals, 10);
  assert.equal(w.player.blink, 50);
  assert.equal(boss.hp, 30);
  assert.equal(boss.projectiles.length, 0);
});

test("falling out of the fighting arena triggers a ten-tick cloud without losing stars or lives", () => {
  for (const state of ["fall", "hurt"] as const) {
    const w = arenaWorld();
    w.medals = 15;
    w.camera = 0;
    w.arena!.phase = "fight";
    w.arena!.frames = 1;
    w.arena!.boss = new Dandelion();
    Object.assign(w.player, { state, x: 12, y: VIEW + DEATH_MARGIN, vy: FALL_CAP });
    stepWorld(w, NO_INPUT);
    assert.equal(w.player.state, "rise");
    assert.equal(w.player.vy, -9);
    assert.equal(w.player.landed, true);
    assert.ok(w.player.y < VIEW);
    assert.deepEqual([w.medals, w.lives], [15, 3]);
    assert.equal(w.arenaCloud?.ticks, 10);
    assert.deepEqual(w.sounds, ["spring"]);
    for (let i = 0; i < 10; i++) stepWorld(w, NO_INPUT);
    assert.equal(w.arenaCloud, null);
  }
});

function worldWithIncomingLightning(medals: number) {
  const w = arenaWorld("lantern_owl");
  w.medals = medals;
  const arena = w.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  const boss = arena.boss = new LanternOwl();
  boss.projectiles.push(new Lightning(64, 60, 0));
  w.camera = 0;
  Object.assign(w.player, { state: "fall", x: 64, y: 60, vy: 1 });
  return w;
}

test("Boss projectile contact causes hurt and scatters stars when the player has stars", () => {
  const w = worldWithIncomingLightning(15);
  stepWorld(w, NO_INPUT);
  assert.equal(w.medals, 5);
  assert.deepEqual([w.player.state, w.player.vy, w.player.blink], ["hurt", HURT_SPEED, BLINK_TICKS]);
  assert.equal(w.coins.length, 10);
  assert.deepEqual(w.sounds, ["hurt", "medal_scatter"]);
});

test("Boss projectile contact kills a player holding zero stars", () => {
  const w = worldWithIncomingLightning(0);
  stepWorld(w, NO_INPUT);
  assert.deepEqual([w.player.state, w.player.vy, w.medals], ["dead", DEATH_SPEED, 0]);
  assert.deepEqual(w.coins, []);
  assert.deepEqual(w.sounds, ["death"]);
});

test("Dandelion arrives at y=34, reverses beyond x=25 and refills four type-10 slots after 81 ticks", () => {
  const w = arenaWorld();
  const boss = new Dandelion();
  boss.step(w, true);
  assert.deepEqual(boss.minions.map(minion => [minion?.type, minion?.startX, minion?.y, minion?.param]),
    Array.from({ length: 4 }, () => [10, 128, 65, 10]));
  boss.minions[0]!.consumed = true;
  tickBoss(boss, w, 21);
  assert.deepEqual([boss.x, boss.y], [64, 34]);
  tickBoss(boss, w, 20);
  assert.equal(boss.x, 24);
  boss.step(w, true);
  assert.equal(boss.x, 26);
  tickBoss(boss, w, 38);
  assert.equal(boss.minions.filter(Boolean).length, 3);
  boss.step(w, true);
  assert.equal(boss.minions[0]?.type, 10);
  assert.equal(boss.minions.filter(Boolean).length, 4);
});

test("Lantern Owl crosses to the first corner and launches lightning every six ticks", () => {
  const w = arenaWorld();
  const boss = new LanternOwl();
  tickBoss(boss, w, 30);
  assert.deepEqual([boss.x, boss.y, boss.hp], [32, 32, BOSS_HP]);
  assert.equal(boss.projectiles.length, 0);
  tickBoss(boss, w, 2);
  const first = boss.projectiles[0];
  assert.ok(first instanceof Lightning);
  assert.deepEqual([first.px, first.py, first.x, first.y, first.frame], [32, 22, 34, 24, 0]);
  tickBoss(boss, w, 5);
  assert.equal(boss.projectiles.length, 1);
  boss.step(w, true);
  assert.equal(boss.projectiles.length, 2);
  tickBoss(boss, w, 89);
  assert.deepEqual([boss.x, boss.y], [32, 95]);
  boss.step(w, true);
  assert.deepEqual([boss.x, boss.y], [32, 96]);
});

test("lightning applies player damage insets inside its original strict 20-pixel square", () => {
  const w = arenaWorld();
  const bolt = new Lightning(32, 22, 0);
  Object.assign(w.player, { x: 32, y: 22 + 8, state: "rise" });
  assert.equal(bolt.hits(w.player), false);
  w.player.y = 22 + 5;
  assert.equal(bolt.hits(w.player), true);
});

test("Lotus Bell wakes at (64,82) and keeps the whip order with 6 rest ticks after each attack", () => {
  const w = arenaWorld("lotus_bell");
  const boss = w.arena?.boss;
  assert.ok(boss instanceof LotusBell);
  assert.deepEqual([boss.x, boss.y, boss.hp], [64, 82, BOSS_HP]);
  Object.assign(w.player, { x: 64, y: 22, state: "rise" });
  boss.step(w, false);
  assert.equal(boss.animation.action, "sleep");
  tickBoss(boss, w, 21);
  assert.equal(boss.animation.action, "wake");
  assert.equal(boss.hp, BOSS_HP);
  assert.equal(boss.hazards.length, 0);
  w.player.x = 128;
  boss.step(w, true);
  const actions = ["attack_a", "attack_d", "attack_a", "attack_d", "attack_b", "attack_c", "attack_b", "attack_c"];
  const finalFrames = [18, 72, 18, 72, 36, 54, 36, 54];
  for (const [index, action] of actions.entries()) {
    assert.equal(boss.animation.action, action);
    assert.equal(boss.vine.done, false);
    assert.equal(boss.hazards.length, 0);
    tickBoss(boss, w, 2);
    assert.ok(boss.hazards.length > 0);
    tickBoss(boss, w, 8);
    assert.equal(boss.vine.done, false);
    boss.step(w, true);
    for (let tick = 0; tick < 6; tick++) {
      assert.equal(boss.vine.done, true);
      assert.equal(boss.animation.frame, finalFrames[index]);
      assert.equal(boss.hazards.length, 0);
      assert.equal(boss.appendageBoxes.length, 0);
      boss.step(w, true);
    }
  }
  assert.equal(boss.animation.action, "attack_a");
  assert.equal(boss.vine.done, false);
});

test("Lotus Bell's resting body takes a hit and returns to the same resting frame after recovery", () => {
  const w = arenaWorld("lotus_bell");
  const boss = new LotusBell();
  tickBoss(boss, w, 33);
  assert.equal(boss.vine.done, true);
  assert.equal(boss.animation.frame, 18);
  Object.assign(w.player, { x: 64, y: 22, state: "rise", landed: false });
  boss.step(w, true);
  assert.equal(boss.hp, BOSS_HP - 10);
  assert.equal(boss.animation.action, "hurt");
  w.player.x = 128;
  tickBoss(boss, w, 32);
  assert.equal(boss.animation.frame, 18);
  assert.equal(boss.hazards.length, 0);
});

test("Conch uses both source attack sequences, takes a hit and plays four impact frames", () => {
  const w = arenaWorld("conch");
  const boss = new Conch();
  assert.deepEqual([boss.x, boss.y, boss.hp], [104, 86, BOSS_HP]);
  tickBoss(boss, w, 8);
  assert.equal(boss.animation.action, "attack_a");
  tickBoss(boss, w, 48);
  assert.equal(boss.animation.action, "attack_b");
  Object.assign(w.player, { state: "rise", x: 104, y: 49, vx: -2 });
  boss.step(w, true);
  assert.equal(boss.hp, BOSS_HP - 10);
  assert.equal(w.player.vx, -6);
  assert.deepEqual(boss.impacts, [{ x: 104, y: 49, age: 0 }]);
  assert.equal(boss.hazards.length, 0);
  w.player.x = 0;
  tickBoss(boss, w, 3);
  assert.equal(boss.impacts[0].age, 3);
  boss.step(w, true);
  assert.equal(boss.impacts.length, 0);
  tickBoss(boss, w, 28);
  assert.equal(boss.animation.action, "attack_a");
});

test("Conch's retracted hands are visible and harmless while an extended hand hurts", () => {
  const frames = [["intro", 3], ["attack_a", 11], ["attack_a", 27], ["attack_a", 4]] as const;
  for (const [action, frame] of frames) {
    const w = arenaWorld("conch");
    const boss = new Conch();
    boss.animation.play(action);
    for (let tick = 0; tick < boss.animation.duration && boss.animation.frame !== frame; tick++) boss.animation.tick();
    const [hand] = boss.appendageBoxes;
    assert.ok(hand, `hand should be drawn on frame ${frame}`);
    Object.assign(w.player, {
      state: "fall", landed: false,
      x: boss.x + (hand.x + hand.width / 2) / BOSS_PIXELS_X,
      y: boss.y + (hand.y + hand.height / 2) / BOSS_PIXELS_Y,
    });
    w.medals = 20;
    boss.step(w, true);
    assert.equal(boss.animation.frame, frame);
    assert.equal(w.player.state, frame === 4 ? "hurt" : "fall", `contact on frame ${frame}`);
  }
});

test("Conch's hand collision box is centered at 75% of the visible box", () => {
  const w = arenaWorld("conch");
  const boss = new Conch();
  tickBoss(boss, w, 8);
  const [original] = boss.appendageBoxes;
  const [scaled] = boss.hazards;
  const center = (box: typeof original) => [box.x + box.width / 2, box.y + box.height / 2];
  assert.deepEqual(center(scaled), center(original));
  assert.deepEqual([scaled.width, scaled.height], [original.width * 0.75, original.height * 0.75]);
  Object.assign(w.player, {
    state: "fall", landed: false,
    x: boss.x + (original.x + 3) / BOSS_PIXELS_X,
    y: boss.y + center(original)[1] / BOSS_PIXELS_Y,
  });
  w.medals = 20;
  boss.step(w, true);
  assert.equal(w.player.state, "fall");
  assert.equal(w.medals, 20);
});

test("Gloom Cloud cruises at y=48, attacks for 16 ticks, and refills type-14 minions on tick 161", () => {
  const w = arenaWorld("gloom_cloud");
  w.camera = 0;
  const boss = new GloomCloud();
  tickBoss(boss, w, 58);
  assert.deepEqual([boss.x, boss.y, boss.hp], [32, 48, BOSS_HP]);
  assert.deepEqual(boss.minions.map(minion => [minion?.startX, minion?.y, minion?.type, minion?.param]),
    [[24, 74, 14, 24], [64, 74, 14, 64], [104, 74, 14, 104]]);
  boss.minions[0]!.consumed = true;
  tickBoss(boss, w, 74);
  assert.equal(boss.animation.action, "idle");
  assert.equal(boss.x, 88);
  boss.step(w, true);
  assert.equal(boss.animation.action, "attack");
  tickBoss(boss, w, 15);
  assert.equal(boss.animation.action, "attack");
  boss.step(w, true);
  assert.equal(boss.animation.action, "idle");
  for (let age = 0; age < 11; age++) {
    boss.step(w, true);
    for (const minion of boss.minions) {
      if (minion) assert.ok(minion.x >= 0 && minion.x + objectBox(minion.type).width <= VIEW);
    }
  }
  assert.equal(boss.minions.filter(Boolean).length, 2);
  boss.step(w, true);
  assert.equal(boss.minions.filter(Boolean).length, 3);
});

test("only Gloom Cloud's summoned type-14 enemies use the 85% contact box", () => {
  for (const [dx, dy, expected] of [[-1.5, 5, "fall"], [-1.4, 5, "hurt"], [6, 1, "fall"], [6, 2, "hurt"]] as const) {
    const w = arenaWorld("gloom_cloud");
    w.camera = 0;
    const boss = new GloomCloud();
    boss.step(w, true);
    const middle = boss.minions[1]!;
    const nextX = middle.x + middle.direction;
    const contact = { x: nextX + dx, y: middle.y + dy, state: "fall", landed: false };
    Object.assign(w.player, contact);
    w.medals = 20;
    boss.step(w, true);
    assert.equal(w.player.state, expected);

    const ordinary = createWorld([[0, 500, 0, -1], [middle.x, middle.y, 14, 0]]);
    Object.assign(ordinary.player, contact);
    ordinary.medals = 20;
    collide(ordinary);
    assert.equal(ordinary.player.state, "hurt");
  }
});

test("Bubble Whale fires from the top and left corners, then rests without a body box", () => {
  const w = arenaWorld("bubble_whale");
  const boss = new BubbleWhale();
  tickBoss(boss, w, 59);
  assert.deepEqual([boss.x, boss.y, boss.hp], [64, 32, BOSS_HP]);
  assert.equal(boss.animation.action, "rest");
  boss.step(w, true);
  assert.deepEqual(boss.projectiles.map(shot => [shot.px, shot.py]), [[64, 32], [64, 32], [64, 32]]);
  tickBoss(boss, w, 140);
  assert.equal(boss.projectiles.length, 0);
  boss.step(w, true);
  assert.deepEqual(boss.projectiles.map(shot => [shot.px, shot.py]), [[32, 64], [32, 64], [32, 64]]);
  tickBoss(boss, w, 47);
  assert.deepEqual([boss.x, boss.y, boss.animation.action], [64, 32, "rest"]);
  Object.assign(w.player, { state: "rise", x: 64, y: 25 });
  tickBoss(boss, w, 48);
  assert.equal(boss.hp, BOSS_HP);
  assert.equal(boss.animation.boxes.length, 0);
  w.player.x = 0;
  boss.step(w, true);
  assert.equal(boss.animation.action, "move");
  assert.equal(boss.projectiles.length, 3);
});

test("bubble shots animate every three updates and expire after their source lifetime", () => {
  const w = arenaWorld();
  const bubble = new BubbleShot(64, 64, () => 0);
  for (const frame of [0, 0, 0, 1]) {
    assert.equal(bubble.step(w), false);
    assert.equal(bubble.frame, frame);
  }
  for (let i = 4; i < 64; i++) assert.equal(bubble.step(w), false);
  assert.equal(bubble.step(w), true);
});

test("Hourglass Camel moves at y=32 and replenishes the two anchored type-16 enemies", () => {
  const w = createWorld([[0, 500, 0, -1], [10, 322, 0, -3], [0, 112, 0, -5], [20, 79, 0, 0], [74, 54, 0, 0]],
    () => 0.5, "hourglass_camel");
  const boss = new HourglassCamel();
  boss.step(w, true);
  assert.deepEqual(boss.minions.map(minion => [minion?.x, minion?.y, minion?.type]),
    [[24, 61, 16], [78, 36, 16]]);
  boss.minions[0]!.consumed = true;
  tickBoss(boss, w, 41);
  assert.deepEqual([boss.x, boss.y, boss.hp], [32, 32, BOSS_HP]);
  tickBoss(boss, w, 38);
  assert.equal(boss.minions.filter(Boolean).length, 1);
  boss.step(w, true);
  assert.equal(boss.minions.filter(Boolean).length, 2);
  tickBoss(boss, w, 43);
  assert.deepEqual([boss.x, boss.y], [96, 32]);
});

test("Storm King inherits lightning and refills type-11 enemies on its 160-tick cadence", () => {
  const w = arenaWorld("storm_king");
  const boss = new StormKing();
  boss.step(w, true);
  assert.equal(boss.hp, BOSS_HP);
  assert.deepEqual(boss.minions.map(minion => [minion?.startX, minion?.y, minion?.type, minion?.param]),
    [[-30, 40, 11, 129], [168, 80, 11, 45]]);
  boss.minions[1]!.consumed = true;
  tickBoss(boss, w, 31);
  assert.equal(boss.projectiles.length, 1);
  assert.ok(boss.projectiles[0] instanceof Lightning);
  tickBoss(boss, w, 128);
  assert.equal(boss.minions.filter(Boolean).length, 1);
  boss.step(w, true);
  assert.equal(boss.minions.filter(Boolean).length, 2);
});

test("all eight arenas register the expected Boss and exactly six body hits defeat each", () => {
  for (const id of BOSS_ORDER) {
    const world = arenaWorld(id);
    const arena = world.arena!;
    const boss = arena.boss ?? new arena.create();
    assert.equal(boss.id, id);
    assert.equal(boss.hp, BOSS_HP);
    for (let hit = 1; hit <= 6; hit++) {
      const hpBefore: number = boss.hp;
      for (let age = 0; age < 320 && boss.hp === hpBefore; age++) {
        const box = boss.animation.boxes.find(candidate => candidate.kind === "body");
        world.player.state = box ? "rise" : "standing";
        if (box) {
          world.player.x = boss.x + (box.x + box.width / 2) / BOSS_PIXELS_X;
          world.player.y = boss.y + (box.y + box.height / 2) / BOSS_PIXELS_Y;
        }
        world.medals = 20;
        boss.step(world, true);
      }
      assert.equal(boss.hp, BOSS_HP - 10 * hit, id);
    }
    boss.step(world, true);
    assert.equal(world.score, 10_000, id);
  }
});
