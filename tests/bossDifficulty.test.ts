import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_ORDER, BOSS_PIXELS_X, BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { Conch } from "../minigame/src/core/boss/conch.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { GloomCloud } from "../minigame/src/core/boss/gloomCloud.ts";
import { LanternOwl } from "../minigame/src/core/boss/lanternOwl.ts";
import { BubbleWhale } from "../minigame/src/core/boss/bubbleWhale.ts";
import { LotusBell } from "../minigame/src/core/boss/lotusBell.ts";
import { HourglassCamel } from "../minigame/src/core/boss/hourglassCamel.ts";
import { StormKing } from "../minigame/src/core/boss/stormKing.ts";
import { BubbleShot, Lightning } from "../minigame/src/core/boss/projectile.ts";
import type { Boss } from "../minigame/src/core/boss/boss.ts";
import { collide, enterDeath } from "../minigame/src/core/collide.ts";
import { DIFFICULTY, FALL_CAP, VIEW, DEATH_MARGIN } from "../minigame/src/core/constants.ts";
import { stepPlayer } from "../minigame/src/core/player.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

const rows = [[0, 500, 0, -1], [45, 322, 0, -3], [0, 282, 0, -4], [0, 112, 0, -5]];
const tick = (boss: Boss, w: ReturnType<typeof createWorld>, count: number) => {
  for (let i = 0; i < count; i++) boss.step(w, true);
};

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
  assert.equal(w.lives, 2);
  assert.equal(arena.phase, "fight");
  assert.equal(arena.boss?.hp, 20);
  assert.equal(arena.boss?.projectiles.length, 0);
  assert.equal(w.medals, 10);
  assert.equal(w.player.blink, 50);
  assert.equal(w.seconds, 300);
  assert.equal(session.bossHp, 20);
  const retry = createWorld(rows, () => 0.5, "lotus_bell");
  assert.equal(retry.arena?.boss?.hp, 60);
  assert.equal(retry.session.bossHp, null);
});

test("every easy Boss starts at forty HP and is defeated by four ten-point body hits", () => {
  for (const id of BOSS_ORDER) {
    const w = createWorld(rows, () => 0.5, id, 0, new LevelSession("easy"));
    const boss = w.arena!.boss ?? new w.arena!.create(w.difficulty);
    assert.deepEqual([boss.maxHp, boss.hp], [40, 40]);
    for (let hit = 1; hit <= 4; hit++) {
      const before = boss.hp;
      for (let age = 0; age < 400 && boss.hp === before; age++) {
        const box = boss.animation.boxes.find(candidate => candidate.kind === "body");
        w.player.state = box ? "rise" : "standing";
        if (box) {
          w.player.x = boss.x + (box.x + box.width / 2) / BOSS_PIXELS_X;
          w.player.y = boss.y + (box.y + box.height / 2) / BOSS_PIXELS_Y;
        }
        w.medals = 20;
        boss.step(w, true);
      }
      assert.equal(boss.hp, 40 - 10 * hit, id);
    }
    boss.step(w, true);
    assert.equal(w.score, 10_000, id);
  }
});

test("easy summon waits are 120, 120, 240 and 240 instead of 80, 80, 160 and 160", () => {
  for (const [boss, interval] of [[new Dandelion("easy"), 121], [new HourglassCamel("easy"), 120],
    [new GloomCloud("easy"), 240], [new StormKing("easy"), 240]] as const) {
    const w = createWorld(rows, () => 0.5);
    w.camera = 0;
    boss.step(w, true);
    boss.minions[0]!.consumed = true;
    tick(boss, w, interval - 1);
    assert.equal(boss.minions[0], null, boss.id);
    boss.step(w, true);
    assert.ok(boss.minions[0], boss.id);
  }
});

test("easy owl and storm volleys space shots by nine ticks", () => {
  for (const boss of [new LanternOwl("easy"), new StormKing("easy")]) {
    const w = createWorld(rows, () => 0.5);
    tick(boss, w, 32);
    assert.equal(boss.projectiles.length, 1);
    tick(boss, w, 8);
    assert.equal(boss.projectiles.length, 1);
    boss.step(w, true);
    assert.equal(boss.projectiles.length, 2);
  }
});

test("easy Lotus Bell wakes after a scaled wait and rests nine ticks after an unchanged eleven-tick whip", () => {
  const w = createWorld(rows, () => 0.5);
  const boss = new LotusBell("easy");
  tick(boss, w, 31);
  assert.equal(boss.animation.action, "wake");
  boss.step(w, true);
  assert.equal(boss.animation.action, "attack_a");
  tick(boss, w, 11);
  assert.equal(boss.vine.done, true);
  for (let age = 0; age < 9; age++) {
    assert.equal(boss.animation.action, "attack_a");
    assert.equal(boss.hazards.length, 0);
    boss.step(w, true);
  }
  assert.equal(boss.animation.action, "attack_d");
});

test("easy horizontal Boss initial wait is twenty-four ticks and Gloom's random wait uses scaled endpoints", () => {
  for (const [boss, arrival] of [[new GloomCloud("easy"), 59], [new HourglassCamel("easy"), 43]] as const) {
    const w = createWorld(rows, () => 0.5);
    tick(boss, w, arrival + 24);
    assert.equal(boss.x, 32);
    boss.step(w, true);
    assert.equal(boss.x, 32); // This tick selects the patrol target.
    boss.step(w, true);
    assert.equal(boss.x, 33);
  }
  for (const [random, wait] of [[0, 48], [0.999, 120]]) {
    const w = createWorld(rows, () => random);
    const boss = new GloomCloud("easy");
    tick(boss, w, 84 + wait);
    assert.equal(boss.animation.action, "idle");
    boss.step(w, true);
    assert.equal(boss.animation.action, "attack");
  }
});

test("easy whale keeps its travel speed and scales the initial and recurring rests to 24 and 72", () => {
  const w = createWorld(rows, () => 0.5);
  const boss = new BubbleWhale("easy");
  tick(boss, w, 67);
  assert.equal(boss.animation.action, "rest");
  assert.equal(boss.projectiles.length, 0);
  boss.step(w, true);
  assert.equal(boss.projectiles.length, 3);
  for (let age = 0; age < 300 && boss.animation.action !== "rest"; age++) boss.step(w, true);
  assert.deepEqual([boss.x, boss.y], [64, 32]);
  tick(boss, w, 72);
  assert.equal(boss.animation.action, "rest");
  boss.step(w, true);
  assert.equal(boss.animation.action, "move");
});

test("easy Conch scales only harmless retracted frame holds and composes hand-box scaling", () => {
  const w = createWorld(rows, () => 0.5);
  const boss = new Conch("easy");
  tick(boss, w, 8);
  assert.equal(boss.animation.action, "intro");
  boss.step(w, true);
  assert.equal(boss.animation.action, "attack_a");
  const original = boss.appendageBoxes[0];
  const damage = boss.damageHazards[0];
  assert.equal(damage.width, original.width * 0.75 * 0.8);
  assert.equal(damage.height, original.height * 0.75 * 0.8);
  assert.equal(damage.x + damage.width / 2, original.x + original.width / 2);
  tick(boss, w, 21);
  assert.equal(boss.animation.frame, 11);
  tick(boss, w, 3);
  assert.equal(boss.animation.frame, 11);
  boss.step(w, true);
  assert.equal(boss.animation.frame, 4);
});

test("easy projectile trajectories run at three quarters and strict hit squares shrink about their centers", () => {
  const w = createWorld(rows, () => 0.5);
  const normal = new Lightning(32, 22, 0);
  const easy = new Lightning(32, 22, 0, "easy");
  tick(new Dandelion(), w, 1);
  for (let age = 0; age < 8; age++) { normal.step(w); easy.step(w); }
  assert.equal(easy.x - 32, Math.floor((normal.x - 32) * 0.75));
  const target = new Lightning(64, 60, 0, "easy");
  Object.assign(w.player, { x: 64 + 17 / BOSS_PIXELS_X, y: 60 });
  assert.equal(new Lightning(64, 60, 0).hits(w.player), true);
  assert.equal(target.hits(w.player), false);
  const bubble = new BubbleShot(0, 0, () => 0.5, "easy");
  const fullBubble = new BubbleShot(0, 0, () => 0.5);
  for (let age = 0; age < 12; age++) { bubble.step(w); fullBubble.step(w); }
  assert.ok(bubble.x < fullBubble.x && bubble.y < fullBubble.y);
  assert.equal(DIFFICULTY.easy.projectileSpeed, 0.75);
});

test("changing the selection waits for respawn and retains remaining HP within the new maximum", () => {
  const session = new LevelSession("normal");
  const w = createWorld(rows, () => 0.5, "lotus_bell", 0, session);
  w.arena!.phase = "fight";
  w.arena!.frames = 1;
  w.arena!.boss!.hp = 50;
  session.difficulty = "easy";
  assert.equal(w.difficulty, "normal");
  assert.equal(w.arena!.boss!.maxHp, 60);
  enterDeath(w);
  Object.assign(w.player, { y: w.camera + 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.equal(w.difficulty, "easy");
  assert.deepEqual([w.arena!.boss!.hp, w.arena!.boss!.maxHp], [40, 40]);
  session.difficulty = "normal";
  w.arena!.phase = "fight";
  w.arena!.boss!.hp = 20;
  enterDeath(w);
  Object.assign(w.player, { y: w.camera + 200, vy: FALL_CAP });
  stepWorld(w, NO_INPUT);
  assert.deepEqual([w.arena!.boss!.hp, w.arena!.boss!.maxHp], [20, 60]);
});

test("difficulty settings default to normal, round-trip locally and route from title and pause", async () => {
  const stored = new Map<string, unknown>();
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    getStorageSync: (key: string) => stored.get(key),
    setStorageSync: (key: string, value: unknown) => stored.set(key, value),
  } });
  try {
    const { loadDifficulty, saveDifficulty } = await import("../minigame/src/platform/storage.ts");
    assert.equal(loadDifficulty(), "normal");
    saveDifficulty("easy");
    assert.equal(loadDifficulty(), "easy");
    assert.equal(stored.get("difficulty"), "easy");
    saveDifficulty("normal");
    assert.equal(loadDifficulty(), "normal");
    stored.set("difficulty", "unknown");
    assert.equal(loadDifficulty(), "normal");
    assert.deepEqual([...stored.keys()], ["difficulty"]);
    const { actionAt, CONTROL_BUBBLE, MUSIC_BUBBLE, PAUSE_BUBBLE, DIFFICULTY_BUBBLE, drawMenu } =
      await import("../minigame/src/scenes/menu.ts");
    const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
    assert.equal(actionAt("title", DIFFICULTY_BUBBLE.x, DIFFICULTY_BUBBLE.y, bubbles, false), "toggleDifficulty");
    assert.equal(actionAt("title", DIFFICULTY_BUBBLE.x, DIFFICULTY_BUBBLE.y, bubbles, true), "closeControls");
    assert.equal(actionAt("paused", 384, 620, bubbles, false), "toggleDifficulty");
    assert.equal(actionAt("paused", 384, 735, bubbles, false), "retry");
    assert.equal(actionAt("paused", 384, 849, bubbles, false), "title");
    const labels: string[] = [];
    const ctx = { fillText: (label: string) => labels.push(label) };
    const art = { panel() {}, sprite() {} };
    drawMenu(ctx as unknown as CanvasRenderingContext2D,
      art as unknown as import("../minigame/src/render/artwork.ts").Artwork,
      "paused", 0, null, "drag", true, "easy");
    assert.ok(labels.includes("简单") && labels.includes("普通"));
    assert.ok(labels.includes("下次进关或重生生效"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
