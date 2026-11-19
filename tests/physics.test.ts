import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_HP } from "../minigame/src/core/boss/boss.ts";
import { BLINK_TICKS, EXTRA_LIFE_MEDALS, FALL_CAP, HURT_SPEED, INITIAL_SECONDS, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { advanceEffects } from "../minigame/src/core/effects.ts";
import { LEVELS } from "../minigame/src/core/levels.ts";
import { isPlatform, objectBox } from "../minigame/src/core/objects.ts";
import { canDoubleJump, playerBox } from "../minigame/src/core/player.ts";
import { addMedal, fastForwardSettlement, isScoreRolling, scoreOnClear, shownCrowns } from "../minigame/src/core/score.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { InputSnapshot, LevelRows, PlayerState, World } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";

function fixture(rows: LevelRows = []) {
  return createWorld([[0, 600, 0, -1], [0, 92, 0, -5], ...rows], () => 0.5);
}

function pose(world: World, x: number, y: number, state: PlayerState, vy: number) {
  Object.assign(world.player, {
    x, y, px: x, py: y, state, vy, vx: 0, coast: 0, age: 0, heldGravity: 0, landed: false,
  });
  world.camera = world.previousCamera = y - 90;
}

const step = (world: World, input: Partial<InputSnapshot> = {}) => stepWorld(world, { ...NO_INPUT, ...input });

function toApex(world: World) {
  const p = world.player;
  for (let frame = 0; frame < 30 && p.vy < 0; frame++) step(world);
  assert.ok(p.vy >= 0, "jump reached its apex");
  return p.y;
}

test("ordinary jump rises 54 units with two equal starting steps", () => {
  const w = fixture();
  const start = w.player.y;
  step(w);
  assert.equal(w.player.y, start - 9);
  step(w);
  assert.equal(w.player.y, start - 18);
  assert.equal(start - toApex(w), 54);
});

test("spring lands at the original offset and rises 104 units", () => {
  const w = fixture([[40, 244, 3, 0]]);
  pose(w, 50, 242, "fall", 5);
  step(w);
  assert.equal(w.player.y, 249);
  assert.equal(w.player.vy, -13);
  assert.deepEqual(w.sounds, ["spring"]);
  const spring = w.objects.at(-1)!;
  assert.equal(spring.pressed, 3);
  assert.equal(spring.sink, 0);
  for (const pressed of [2, 1, 0]) {
    step(w);
    assert.equal(spring.pressed, pressed);
  }
  assert.equal(249 - toApex(w), 104);
});

test("the cloud sinks for its landing pose without moving its collision surface", () => {
  for (const type of [0, 1, 2]) {
    const w = fixture([[40, 300, type, 0]]);
    pose(w, 48, 297, "fall", 5);
    step(w);
    const cloud = w.objects.at(-1)!;
    assert.deepEqual([cloud.y, cloud.sink, w.player.y, w.player.vy], [300, 3, 305, -9]);
    for (const sink of [2, 1, 0]) {
      step(w);
      assert.deepEqual([cloud.y, cloud.sink], [300, sink]);
    }
  }
});

test("boost triggers on the ascending head, rises 190, and awards points only once", () => {
  const w = fixture([[40, 400, 4, 0]]);
  pose(w, 57, 423, "rise", -8);
  step(w);
  assert.equal(w.player.y, 398);
  assert.equal(w.player.vy, -19);
  assert.equal(w.score, 1000);
  pose(w, 57, 423, "rise", -8);
  step(w);
  assert.equal(w.player.vy, -19);
  assert.equal(w.score, 1000);
  assert.equal(398 - toApex(w), 190);
});

test("fresh double jump uses a -5 trigger step, rises 20, and honors strict vy threshold", () => {
  const w = fixture();
  pose(w, 56, 410, "rise", -5);
  step(w, { pressJump: "R" });
  assert.equal(w.player.extraJumps, 0);
  assert.equal(w.player.x, 56);
  const y = w.player.y;
  assert.equal(w.player.vy, -4);
  step(w, { pressJump: "R" });
  assert.equal(w.player.y, y - 5);
  assert.equal(w.player.x, 58);
  assert.equal(w.player.vy, -5);
  assert.equal(y - toApex(w), 20);
  assert.equal(canDoubleJump(w.player), false);
});

test("invincibility allows one extra jump with -7 speed and a 33-unit rise", () => {
  const w = fixture();
  pose(w, 56, 410, "fall", 1);
  w.player.extraJumps = 1;
  w.player.invincible = 100;
  step(w, { pressJump: "M" });
  assert.equal(w.player.y, 405);
  assert.equal(w.player.vy, -7);
  assert.equal(410 - toApex(w), 33);
  assert.equal(canDoubleJump(w.player), false);
});

test("held keyboard and held upward joystick do not repeat the jump press", () => {
  const c = new Controller("wheel", false);
  const player = fixture().player;
  const take = () => c.take(player, 1).pressJump;
  c.keyDown({ code: "KeyW" });
  assert.equal(take(), "M");
  c.keyDown({ code: "KeyW" });
  assert.equal(take(), null);
  c.keyUp({ code: "KeyW" });
  c.keyDown({ key: "w" });
  assert.equal(take(), "M");
  c.reset();
  c.start({ identifier: 1, clientX: 100, clientY: 100 }, 0, player.x, { design: 1, world: 6 });
  const move = (identifier: number, clientX: number, clientY: number) => c.move({ identifier, clientX, clientY });
  move(1, 70, 60);
  assert.equal(take(), "L");
  move(1, 130, 60);
  assert.equal(take(), null);
  move(1, 100, 100);
  move(2, 100, 65);
  assert.equal(take(), null);
  move(1, 100, 65);
  assert.equal(take(), "M");
});

test("walking is 2 on press, 4 on the next held tick, and decays every even tick on release", () => {
  const w = fixture();
  pose(w, 50, 400, "fall", 0);
  step(w, { pressR: true, heldR: true });
  assert.deepEqual([w.player.x, w.player.vx], [52, 2]);
  step(w, { heldR: true });
  assert.deepEqual([w.player.x, w.player.vx, w.player.coast], [56, 4, 3]);
  step(w);
  assert.deepEqual([w.player.x, w.player.coast], [59, 3]);
  step(w);
  assert.deepEqual([w.player.x, w.player.coast], [62, 2]);
  w.player.x = 127;
  step(w, { heldR: true });
  assert.deepEqual([w.player.x, w.player.vx, w.player.coast], [128, 0, 0]);
});

test("falling side contact is harmless, but feet in the window trigger 15-unit hurt hop", () => {
  const w = fixture([[40, 300, 10, 0]]);
  w.medals = 6;
  pose(w, 48, 315, "fall", 4);
  step(w);
  assert.equal(w.medals, 6);
  pose(w, 48, 297, "fall", 5);
  step(w);
  assert.equal(w.player.y, 302);
  assert.equal(w.player.state, "hurt");
  assert.equal(w.player.vy, -6);
  assert.equal(w.medals, 0);
  assert.equal(w.coins.length, 4);
  step(w, { pressJump: "M" });
  assert.equal(w.player.y, 297);
  assert.equal(w.player.extraJumps, 0);
  assert.equal(302 - toApex(w), 15);
});

test("0-medal damage enters death without an extra movement, then advances at -12", () => {
  const w = fixture([[40, 300, 10, 0]]);
  pose(w, 48, 297, "fall", 5);
  step(w);
  const cam = w.camera;
  assert.deepEqual([w.player.state, w.player.vy, w.player.y], ["dead", -13, 302]);
  step(w, { pressR: true, pressJump: "R" });
  assert.deepEqual([w.player.vy, w.player.y, w.player.x, w.camera], [-12, 290, 48, cam]);
});

test("enemy contact with stars plays the hurt response and scatters stars", () => {
  for (const [medals, remaining, scattered] of [[5, 0, 4], [15, 5, 10]]) {
    const w = fixture([[40, 300, 10, 0]]);
    w.medals = medals;
    const lives = w.lives;
    pose(w, 48, 297, "fall", 5);
    step(w);
    assert.equal(w.medals, remaining);
    assert.equal(w.lives, lives);
    assert.deepEqual([w.player.state, w.player.vy, w.player.blink], ["hurt", HURT_SPEED, BLINK_TICKS]);
    assert.equal(w.coins.length, scattered);
    assert.deepEqual(w.sounds, ["hurt", "medal_scatter"]);
  }
});

test("ascending contact knocks an enemy away and awards points", () => {
  const w = fixture([[40, 300, 10, 0]]);
  pose(w, 46, 324, "rise", -8);
  step(w);
  const enemy = w.objects.at(-1)!;
  assert.deepEqual(enemy.hit, { age: 0, vx: 3, vy: -12 });
  assert.equal(w.score, 2000);
});

test("knockback rises 12 then 10 units and moves 3 units horizontally per tick", () => {
  const w = fixture([[40, 300, 10, 0]]);
  pose(w, 46, 324, "rise", -8);
  step(w);
  const enemy = w.objects.at(-1)!;
  for (const dy of [-12, -10]) {
    const { x, y } = enemy;
    step(w);
    assert.deepEqual([enemy.x - x, enemy.y - y], [3, dy]);
  }
});

test("invincible falling player knocks an enemy without bouncing", () => {
  const w = fixture([[40, 300, 10, 0]]);
  pose(w, 48, 297, "fall", 5);
  w.player.invincible = 30;
  step(w);
  assert.deepEqual([w.player.state, w.player.y, w.player.vy], ["fall", 302, 6]);
  assert.ok(w.objects.at(-1)?.hit);
});

test("a spike hurts from underneath and ignores blinking or invincible players", () => {
  for (const protection of ["none", "blink", "invincible"] as const) {
    const w = fixture([[40, 300, 2, 0]]);
    pose(w, 48, 323, "rise", -8);
    w.medals = 12;
    if (protection !== "none") w.player[protection] = 40;
    step(w);
    if (protection === "none") {
      assert.deepEqual([w.player.y, w.player.state, w.medals, w.coins.length], [298, "hurt", 2, 10]);
      assert.deepEqual(w.sounds, ["spike", "hurt", "medal_scatter"]);
    } else {
      assert.equal(w.player.state, "rise");
      assert.equal(w.medals, 12);
    }
  }
});

test("single-use score ring awards once and displays three break frames", () => {
  const w = fixture([[40, 300, 5, 0]]);
  pose(w, 58, 298, "fall", 1);
  step(w);
  const ring = w.objects.at(-1)!;
  assert.equal(w.score, 1000);
  assert.equal(ring.breaks, 3);
  for (const n of [2,1,0]) {
    pose(w, 58, 298, "fall", 1);
    step(w);
    assert.equal(ring.breaks, n);
    assert.equal(w.score, 1000);
  }
  assert.equal(ring.consumed, true);
});

test("only feet strictly above the goal row start the finish phase", () => {
  const w = fixture([[60, 92, 17, 0]]);
  pose(w, 60, 110, "rise", -8);
  step(w);
  assert.equal(w.result, "playing");
  assert.ok(w.player.y - playerBox(w.player).height < 92);
  pose(w, 60, 100, "rise", -8);
  step(w);
  assert.equal(w.player.y, 92);
  assert.equal(w.result, "playing");
  step(w);
  assert.equal(w.result, "finishing");
  assert.deepEqual(w.sounds, ["clear"]);
});

test("finish freezes the clock, runs physics and settles into an immobile standing pose", () => {
  const w = fixture();
  w.seconds = 246;
  w.tick = 14;
  pose(w, 12, 93, "rise", -3);
  step(w);
  assert.equal(w.result, "finishing");
  const crossedY = w.player.y;
  step(w);
  assert.ok(w.player.y < crossedY, "airborne movement continues");
  assert.equal(w.tick, 16);
  for (let i = 0; i < 30 && w.player.state !== "standing"; i++) step(w);
  assert.deepEqual([w.seconds, w.player.state, w.player.y, w.player.vy], [246, "standing", 93, 0]);
  assert.equal(w.objects[1].sink, 0);
  step(w, { pressR: true, heldR: true, pressJump: "R" });
  step(w, { heldL: true });
  assert.deepEqual([w.player.x, w.player.y, w.player.vx, w.player.vy], [12, 93, 0, 0]);
});

test("settlement opens on the 33rd finish frame and rolls both bonuses at source rates", () => {
  const w = fixture();
  w.seconds = 297;
  w.medals = 2;
  w.score = 800;
  pose(w, 12, 93, "rise", -3);
  step(w);
  for (let i = 0; i < 32; i++) step(w);
  assert.equal(w.result, "finishing");
  assert.equal(w.settlement, null);
  step(w);
  assert.equal(w.result, "clear");
  const score = w.settlement!;
  assert.deepEqual([score.shownMedals, score.shownTimeBonus, score.total], [0, 12000, 12700]);
  for (const pair of [[1, 11900], [2, 11800], [2, 11700]]) {
    step(w);
    assert.deepEqual([score.shownMedals, score.shownTimeBonus], pair);
    assert.deepEqual(w.sounds, ["score_roll"]);
  }
  step(w);
  assert.deepEqual(w.sounds, []);
});

test("other platform types still animate when the player stands on them after clearing", () => {
  for (const [type, vanish, pressed] of [[1, 49, 0], [2, 0, 0], [3, 0, 3]]) {
    const w = fixture([[40, 300, type, 0]]);
    w.result = "finishing";
    pose(w, 48, 297, "fall", 5);
    step(w);
    const platform = w.objects.at(-1)!;
    assert.deepEqual([w.player.state, w.player.y, w.player.vy], ["standing", 301, 0]);
    assert.deepEqual([platform.vanish, platform.pressed, platform.sink], [vanish, pressed, 0]);
  }
});

test("fast-forward completes both rolls with one sound and ignores later blank taps", () => {
  const w = fixture();
  w.result = "clear";
  w.settlement = scoreOnClear(800, 50, 280);
  step(w);
  assert.equal(isScoreRolling(w.settlement), true);
  assert.equal(shownCrowns(w.settlement), 0);
  assert.equal(fastForwardSettlement(w.settlement), "score_roll");
  assert.deepEqual([w.settlement.shownMedals, w.settlement.shownTimeBonus], [50, 10000]);
  assert.equal(isScoreRolling(w.settlement), false);
  assert.equal(shownCrowns(w.settlement), 3);
  assert.equal(fastForwardSettlement(w.settlement), null);
  step(w);
  assert.deepEqual(w.sounds, []);
});

test("crowns light one at a time after the last score tick and can be skipped during the reveal", () => {
  const w = fixture();
  w.result = "clear";
  const settlement = w.settlement = scoreOnClear(0, 50, 300);
  for (let tick = 0; tick < 50; tick++) {
    step(w);
    assert.equal(shownCrowns(settlement), 0);
  }
  assert.equal(isScoreRolling(settlement), false);
  for (const lit of [1, 2]) {
    for (let tick = 0; tick < 3; tick++) {
      step(w);
      assert.equal(shownCrowns(settlement), lit - 1);
    }
    step(w);
    assert.equal(shownCrowns(settlement), lit);
  }
  assert.equal(fastForwardSettlement(settlement), null);
  assert.equal(shownCrowns(settlement), 3);
});

test("the -4 row starts a controllable automatic rise, and -5 contact starts settlement", () => {
  const w = fixture([[0, 262, 0, -4], [27, 241, 7, 0], [20, 248, 0, 0], [24, 92, 0, -5], [48, 92, 0, -5]]);
  pose(w, 24, 264, "rise", -3);
  step(w);
  assert.deepEqual([w.player.state, w.player.y, w.autoRiseUsed], ["autoRise", 261, true]);
  step(w, { pressR: true, heldR: true });
  assert.deepEqual([w.player.x, w.player.y, w.medals], [26, 256, 1]);
  step(w, { heldR: true });
  assert.deepEqual([w.player.x, w.player.y, w.player.state], [30, 251, "autoRise"]);
  for (let i = 0; i < 60 && w.player.state === "autoRise"; i++) {
    const y = w.player.y;
    step(w);
    assert.equal(w.player.y, y - 5);
    assert.equal(w.result, "playing");
  }
  assert.equal(w.player.state, "fall");
  assert.ok(w.goal !== null && w.player.y < w.goal);
  for (let i = 0; i < 60 && w.result === "playing"; i++) step(w);
  assert.deepEqual([w.player.state, w.player.y, w.result], ["standing", 93, "finishing"]);
  assert.deepEqual(w.sounds, ["clear"]);
  for (let i = 0; i < 33; i++) step(w);
  assert.equal(w.result, "clear");
});

test("world 5 stage 2 clears when automatic rise is followed by landing on a disappearing goal platform", () => {
  const level = LEVELS.find(entry => entry.world === 5 && entry.stage === 2)!;
  const w = createWorld(level.rows, () => 0.5);
  pose(w, 33, 284, "rise", -3);
  step(w);
  assert.equal(w.player.state, "autoRise");
  for (let i = 0; i < 60 && w.player.state === "autoRise"; i++) {
    step(w);
    assert.equal(w.result, "playing");
  }
  assert.equal(w.player.state, "fall");
  for (let i = 0; i < 60 && w.result === "playing"; i++) step(w);
  assert.deepEqual([w.result, w.player.state, w.player.y], ["finishing", "standing", 113]);
  assert.ok(w.sounds.includes("clear"));
  for (let i = 0; i < 33; i++) step(w);
  assert.equal(w.result, "clear");
});

test("a Boss stage enters the arena as soon as automatic rise crosses -5", () => {
  const level = LEVELS.find(entry => entry.world === 1 && entry.stage === 3)!;
  const w = createWorld(level.rows, () => 0.5, "dandelion");
  pose(w, 46, 284, "rise", -3);
  step(w);
  assert.equal(w.player.state, "autoRise");
  for (let i = 0; i < 60 && w.arena?.phase === "climb"; i++) step(w);
  assert.equal(w.arena?.phase, "entry");
  assert.equal(w.result, "playing");
  assert.equal(w.player.state, "autoRise");
  assert.ok(w.goal !== null && w.player.y < w.goal && w.player.py >= w.goal);
  assert.equal(w.sounds.includes("clear"), false);
  for (let i = 0; i < 22; i++) step(w);
  assert.equal(w.arena?.boss?.hp ?? null, null);
  step(w);
  assert.equal(w.arena?.phase, "fight");
  assert.equal(w.arena?.boss?.hp, BOSS_HP);
});

test("pausing freezes logical ticks, platform animation, position and the clock until resume", () => {
  const w = fixture([[40, 280, 0, 52]]);
  const platform = w.objects.at(-1)!;
  pose(w, 48, 250, "fall", 1);
  w.tick = 15;
  w.paused = true;
  for (let i = 0; i < 32; i++) step(w, { heldR: true, pressJump: "R" });
  assert.deepEqual([w.tick, w.seconds, w.player.x, w.player.y, platform.age], [15, 300, 48, 250, 0]);
  assert.deepEqual(w.sounds, []);
  w.paused = false;
  step(w);
  assert.deepEqual([w.tick, w.seconds, w.player.y, platform.age], [16, 299, 251, 1]);
});

test("settlement uses process score, medal bonus and nonnegative time bonus, with collection at 50", () => {
  const score = scoreOnClear(800, 4, 250);
  assert.deepEqual([score.processScore, score.medals, score.timeBonus, score.total], [800, 4, 7000, 8200]);
  assert.equal(scoreOnClear(800, 4, 0).total, 1200);
  assert.equal(scoreOnClear(0, 49, 300).collectionComplete, false);
  assert.equal(scoreOnClear(0, 50, 300).collectionComplete, true);
});

test("crown boundaries are 50 medals and at most 120 elapsed seconds", () => {
  for (const [medals, elapsed, crowns, timeBonus] of [
    [49, 119, 1, 100], [49, 120, 1, 0], [49, 121, 1, 0],
    [50, 119, 3, 100], [50, 120, 3, 0], [50, 121, 2, 0],
  ]) {
    const settlement = scoreOnClear(0, medals, INITIAL_SECONDS - elapsed);
    assert.deepEqual([settlement.crowns, settlement.timeBonus], [crowns, timeBonus]);
  }
});

test("clock ticks every 16 frames, then enters the death animation on expiry", () => {
  const w = fixture();
  for (let i = 0; i < 15; i++) step(w);
  assert.equal(w.seconds, INITIAL_SECONDS);
  step(w);
  assert.equal(w.seconds, INITIAL_SECONDS - 1);
  w.seconds = 2;
  w.tick = 31;
  step(w);
  assert.deepEqual(w.sounds, ["time_warn"]);
  w.tick = 47;
  const y = w.player.y;
  step(w);
  assert.deepEqual([w.seconds, w.player.state, w.player.y, w.result], [0, "dead", y, "playing"]);
  assert.deepEqual(w.sounds, ["death"]);
});

test("award one life and a 19-frame notice at 50 held medals, once per life", () => {
  const w = fixture();
  w.medals = 48;
  addMedal(w);
  assert.deepEqual([w.medals, w.lives, w.extraLifeFlash], [49, 3, 0]);
  step(w);
  addMedal(w);
  assert.deepEqual([w.medals, w.lives, w.extraLifeFlash], [50, 4, 19]);
  assert.ok(w.sounds.includes("extra_life"));
  for (let remaining = 18; remaining >= 0; remaining--) {
    step(w);
    assert.equal(w.extraLifeFlash, remaining);
  }
  w.medals = 49;
  addMedal(w);
  assert.deepEqual([w.medals, w.lives, w.extraLifeFlash], [50, 4, 0]);
  assert.ok(!w.sounds.includes("extra_life"));
});

test("both combo chains expire with their shared popup", () => {
  const w = fixture();
  addMedal(w);
  w.enemyChain = 4;
  assert.ok(w.combo);
  while (w.combo) advanceEffects(w);
  assert.deepEqual([w.medalChain, w.enemyChain], [0, 0]);
});

test("disappearing platform remains unavailable until tick 49", () => {
  const w = fixture([[40, 300, 1, 0]]);
  pose(w, 48, 297, "fall", 5);
  step(w);
  const cloud = w.objects.at(-1)!;
  assert.equal(cloud.vanish, 49);
  pose(w, 110, 320, "rise", -1);
  for (let i = 0; i < 48; i++) {
    pose(w, 110, 320, "rise", -1);
    step(w);
  }
  assert.equal(cloud.vanish, 1);
  step(w);
  assert.equal(cloud.vanish, 0);
});

test("source patrol travels one unit a tick without vertical oscillation", () => {
  const w = fixture([[42, 300, 10, 44]]);
  pose(w, 110, 330, "fall", 0);
  const enemy = w.objects.at(-1)!;
  for (const x of [43, 44, 45, 44, 43]) {
    step(w);
    assert.deepEqual([enemy.x, enemy.y], [x, 300]);
  }
  assert.deepEqual(objectBox(13), { width: 31, height: 14 });
});

test("death restores checkpoint totals and preserves its not-yet-awarded extra life", () => {
  const w = fixture([[40, 280, 0, -2], [51, 281, 6, 0], [40, 260, 7, 0]]);
  Object.assign(w, { medals: 49, score: 1200, seconds: 243 });
  pose(w, 48, 277, "fall", 5);
  step(w);
  assert.equal(w.checkpoint, -2);
  assert.equal(w.objects[3].flagRaisedAt, w.tick);
  assert.equal(w.sounds.filter(sound => sound === "medal").length, 1);
  assert.equal(w.medals, 49);
  pose(w, 48, 277, "fall", 5);
  step(w);
  assert.ok(!w.sounds.includes("medal"));
  const previousObjects = w.objects;
  w.medals = 49;
  addMedal(w);
  assert.equal(w.lives, 4);
  pose(w, 117, 440, "dead", FALL_CAP);
  w.camera = 250;
  step(w);
  assert.deepEqual([w.lives, w.player.x, w.player.y, w.medals, w.score, w.seconds], [3, 52, 282, 49, 1200, 243]);
  assert.equal(w.extraLifeAwarded, false);
  assert.equal(w.objects[3].flagRaisedAt, null);
  assert.notEqual(w.objects, previousObjects);
  assert.equal(w.result, "playing");
  w.medals = 49;
  addMedal(w);
  assert.equal(w.lives, 4);
  assert.ok(w.sounds.includes("extra_life"));
});

test("the campaign has 24 ordered stages, each with a single spawn and enough medals", () => {
  assert.deepEqual(LEVELS.map(level => level.id), Array.from({ length: 24 }, (_, i) => i + 1));
  for (const { id, stage, rows } of LEVELS) {
    assert.equal(rows.filter(([, , type, param]) => type === OBJECT.platform && param === MARKER.start).length, 1, `level ${id}`);
    assert.ok(rows.filter(([, , type]) => type === OBJECT.medal).length >= EXTRA_LIFE_MEDALS, `level ${id}`);
    const w = createWorld(rows);
    const goal = rows.find(([, , type, param]) => isPlatform(type) && param === MARKER.goal);
    assert.equal(w.goal, goal?.[1] ?? null, `level ${id}`);
    assert.equal(w.autoRiseLine === null, stage === 1, `level ${id}`);
    assert.equal(w.mapHeight, w.camera - w.cameraTop + VIEW);
  }
});
