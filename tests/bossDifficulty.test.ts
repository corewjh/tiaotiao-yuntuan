import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { Conch } from "../minigame/src/core/boss/conch.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { GloomCloud } from "../minigame/src/core/boss/gloomCloud.ts";
import { LanternOwl } from "../minigame/src/core/boss/lanternOwl.ts";
import { Lightning } from "../minigame/src/core/boss/projectile.ts";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { FALL_CAP, VIEW, DEATH_MARGIN } from "../minigame/src/core/constants.ts";
import { stepPlayer } from "../minigame/src/core/player.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

const rows = [[0, 500, 0, -1], [45, 322, 0, -3], [0, 282, 0, -4], [0, 112, 0, -5]];

test("blink passes through enemies while rising, falling and invincible without knocking them", () => {
  for (const state of ["rise", "fall"] as const) for (const invincible of [0, 30]) {
    const w = createWorld([[0, 500, 0, -1], [40, 300, 10, 0]]);
    Object.assign(w.player, { state, x: 48, y: 304, py: 310, blink: 30, invincible });
    collide(w);
    assert.equal(w.player.state, state);
    assert.equal(w.objects[1].hit, null);
    assert.deepEqual([w.medals, w.score, w.sounds.length], [0, 0, 0]);
  }
});

test("blink protects from Boss bodies, extended hands, lightning and Gloom summons", () => {
  const w = createWorld(rows);
  const boss = new Dandelion();
  for (let i = 0; i < 23; i++) boss.step(w, true);
  for (const state of ["rise", "fall"] as const) {
    Object.assign(w.player, { state, x: boss.x, y: boss.y - 3, landed: false, blink: 30 });
    boss.step(w, true);
    assert.equal(w.player.state, state);
    assert.equal(boss.hp, 60);
  }
  const conch = new Conch();
  for (let i = 0; i < 8; i++) conch.step(w, true);
  const hand = conch.hazards[0];
  assert.ok(hand);
  Object.assign(w.player, { state: "fall", x: conch.x + (hand.x + hand.width / 2) / BOSS_PIXELS_X,
    y: conch.y + (hand.y + hand.height / 2) / BOSS_PIXELS_Y });
  conch.step(w, true);
  assert.equal(w.player.state, "fall");
  const owl = new LanternOwl();
  owl.projectiles.push(new Lightning(64, 60, 0));
  Object.assign(w.player, { state: "fall", x: 64, y: 60 });
  owl.step(w, true);
  assert.equal(w.player.state, "fall");
  const gloom = new GloomCloud();
  w.camera = 0;
  gloom.step(w, true);
  const minion = gloom.minions[1]!;
  Object.assign(w.player, { x: minion.x, y: minion.y + 5 });
  gloom.step(w, true);
  assert.equal(w.player.state, "fall");
  assert.equal(minion.hit, null);
  assert.equal(w.medals, 0);
});

test("hurt movement retains press and even-tick coast rules but caps both directions at two", () => {
  for (const direction of [-1, 1]) {
    const p = createWorld(rows).player;
    Object.assign(p, { state: "hurt", x: 64, y: 100, vy: -6, coast: direction * 4 });
    const held = direction === 1 ? { heldR: true } : { heldL: true };
    const press = direction === 1 ? { pressR: true } : { pressL: true };
    stepPlayer(p, { ...NO_INPUT, ...held, ...press }, 1);
    assert.equal(p.vx, direction * 2);
    stepPlayer(p, { ...NO_INPUT, ...held }, 2);
    assert.deepEqual([p.vx, p.coast], [direction * 2, direction]);
    stepPlayer(p, NO_INPUT, 3);
    assert.equal(p.vx, direction);
    stepPlayer(p, NO_INPUT, 4);
    assert.equal(Math.abs(p.coast), 0);
    for (let tick = 5; tick < 16; tick++) {
      stepPlayer(p, { ...NO_INPUT, ...held }, tick);
      assert.equal(p.vx, direction * 2);
    }
  }
});

test("climbing and arena entry still die below the death line", () => {
  for (const phase of [null, "climb", "entry"] as const) {
    const w = createWorld(rows, () => 0.5, phase ? "dandelion" : null);
    w.camera = 0;
    if (w.arena) { w.arena.phase = phase!; w.arena.frames = 1; }
    Object.assign(w.player, { state: "fall", y: VIEW + DEATH_MARGIN, vy: FALL_CAP });
    stepWorld(w, NO_INPUT);
    assert.equal(w.player.state, "dead");
    assert.equal(w.arenaCloud, null);
  }
});

test("fight zero-star damage still kills; session keeps HP through death and a fresh retry restores full HP", () => {
  const session = new LevelSession();
  const w = createWorld(rows, () => 0.5, "lantern_owl", 0, session);
  w.camera = 0;
  const arena = w.arena!;
  arena.phase = "fight";
  arena.frames = 1;
  arena.boss = new LanternOwl();
  arena.boss.hp = 20;
  arena.boss.projectiles.push(new Lightning(64, 60, 0));
  Object.assign(w.player, { state: "fall", x: 64, y: 60, vy: 1 });
  stepWorld(w, NO_INPUT);
  assert.equal(w.player.state, "dead");
  assert.equal(session.bossHp, 20);
  enterDeath(w); // Repeated calls cannot reset the snapshot.
  Object.assign(w.player, { y: 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.equal(w.player.y, 324);
  assert.equal(w.lives, 2);
  assert.equal(w.seconds, 300);
  assert.equal(w.medals, 0);
  assert.equal(session.bossHp, 20);
  const retry = createWorld(rows, () => 0.5, "lotus_bell");
  assert.equal(retry.arena?.boss?.hp, 60);
  assert.equal(retry.session.bossHp, null);
});
