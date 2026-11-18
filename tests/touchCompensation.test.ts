import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_PIXELS_X, BOSS_PIXELS_Y } from "../minigame/src/core/boss/animation.ts";
import { Boss } from "../minigame/src/core/boss/boss.ts";
import { Lightning } from "../minigame/src/core/boss/projectile.ts";
import { collide, enterDeath, hurt } from "../minigame/src/core/collide.ts";
import { DIFFICULTY } from "../minigame/src/core/constants.ts";
import { canDoubleJump, knockFromBoss, playerBox, playerDamageBox, spawnPlayer, startBounce, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Difficulty, PlayerState } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";

const rows = [[0, 500, 0, -1]];
const airborne = (vy: number) => {
  const p = spawnPlayer(64, 200);
  p.vy = vy;
  p.heldGravity = 0;
  return p;
};

test("damage boxes scale both dimensions from the feet while the interaction box stays full size", () => {
  const p = airborne(0);
  for (const state of ["rise", "fall", "hurt"] as const) {
    p.state = state;
    const box = playerBox(p);
    const damage = playerDamageBox(p);
    assert.equal(damage.width, box.width * 0.8);
    assert.equal(damage.height, box.height * 0.8);
    assert.equal(damage.insetX + damage.width / 2, box.width / 2);
    assert.deepEqual(playerBox(p), box);
  }
});

test("an enemy grazes the original edge without hurting, while an ascending hit still knocks it away", () => {
  for (const state of ["fall", "rise"] as const) {
    const w = createWorld([...rows, [40, 300, 10, 0]]);
    w.medals = 10;
    Object.assign(w.player, { state, x: 37.2, y: 304, py: 310, landed: false });
    collide(w);
    assert.equal(w.player.state, state);
    assert.equal(w.medals, 10);
    assert.equal(Boolean(w.objects[1].hit), state === "rise");
  }
});

test("platforms, stars and invincible falling attacks keep their full interaction margins", () => {
  const platform = createWorld([...rows, [40, 300, 0, 0]]);
  Object.assign(platform.player, { state: "fall", x: 37.2, y: 304, py: 299 });
  collide(platform);
  assert.equal(platform.player.state, "rise");
  const star = createWorld([...rows, [40, 300, 7, 0]]);
  Object.assign(star.player, { state: "rise", x: 34, y: 304, py: 310 });
  collide(star);
  assert.equal(star.medals, 1);
  const enemy = createWorld([...rows, [40, 300, 10, 0]]);
  Object.assign(enemy.player, { state: "fall", x: 37.2, y: 304, py: 299, invincible: 10 });
  collide(enemy);
  assert.ok(enemy.objects[1].hit);
});

class ContactFixture extends Boss {
  private readonly appendage: boolean;
  constructor(appendage: boolean, difficulty: Difficulty = "normal") {
    super("conch", 104, 86, "attack_a", difficulty);
    this.appendage = appendage;
    this.bodyEnabled = !appendage;
  }
  get hazards() { return this.appendage ? this.appendageBoxes : []; }
  protected update() {}
  protected updateDefeat() {}
}

test("Boss body damage shrinks while the same ascending contact still deals ten HP", () => {
  for (const state of ["fall", "rise"] as const) {
    const w = createWorld(rows);
    const boss = new ContactFixture(false);
    const box = boss.animation.boxes.find(box => box.kind === "body")!;
    assert.ok(box);
    Object.assign(w.player, { state, landed: false,
      x: boss.x + (box.x + 1) / BOSS_PIXELS_X,
      y: boss.y + (box.y + box.height / 2) / BOSS_PIXELS_Y });
    w.medals = 10;
    boss.step(w, true);
    assert.equal(w.medals, 10);
    assert.equal(boss.hp, state === "rise" ? 50 : 60);
    assert.notEqual(w.player.state, "hurt");
  }
});

test("appendages use the shortened player head in both difficulties", () => {
  for (const difficulty of ["normal", "easy"] as const) {
    const w = createWorld(rows);
    const boss = new ContactFixture(true, difficulty);
    const box = [...boss.damageHazards].sort((a, b) => (b.y + b.height) - (a.y + a.height))[0];
    assert.ok(box);
    const originalHeight = 33; // Existing falling frame from PLAYER_BOX_PIXELS.
    Object.assign(w.player, { state: "fall", landed: false,
      x: boss.x + (box.x + box.width / 2) / BOSS_PIXELS_X,
      y: boss.y + (box.y + box.height + originalHeight - 1) / BOSS_PIXELS_Y });
    w.medals = 10;
    boss.step(w, true);
    assert.equal(w.player.state, "fall");
    assert.equal(w.medals, 10);
  }
});

test("projectiles compose easy hazard scaling with the player insets without moving the foot anchor", () => {
  for (const difficulty of ["normal", "easy"] as const) {
    const p = airborne(0);
    p.state = "fall";
    const shot = new Lightning(64, 60, 0, difficulty);
    p.x = 64;
    p.y = 60 + (20 * DIFFICULTY[difficulty].hazardBox - 1) / BOSS_PIXELS_Y;
    assert.equal(shot.hits(p), false);
    p.y = 60;
    assert.equal(shot.hits(p), true);
    p.x = 64 + (20 * DIFFICULTY[difficulty].hazardBox - 1) / BOSS_PIXELS_X;
    assert.equal(shot.hits(p), false);
  }
});

test("spikes shrink the player damage edges and keep normal contact and blinking protection", () => {
  for (const [x, blink, expected] of [[40.5, 0, "rise"], [48, 0, "hurt"], [48, 10, "rise"]] as const) {
    const w = createWorld([...rows, [40, 300, 2, 0]]);
    Object.assign(w.player, { state: "rise", x, y: 313, py: 320, blink });
    w.medals = 10;
    collide(w);
    assert.equal(w.player.state, expected);
  }
});

test("a press at minus seven buffers until the second following tick and uses the original twenty-unit jump", () => {
  const p = airborne(-7);
  assert.equal(stepPlayer(p, { ...NO_INPUT, pressJump: "L" }, 1), false);
  assert.equal(p.jumpBuffer?.ticks, 2);
  assert.equal(stepPlayer(p, NO_INPUT, 2), false);
  assert.equal(p.jumpBuffer?.ticks, 1);
  const y = p.y;
  assert.equal(stepPlayer(p, NO_INPUT, 3), true);
  assert.deepEqual([p.x, p.vx, p.vy, p.extraJumps, p.jumpBuffer], [62, -2, -5, 1, null]);
  assert.equal(p.y, y - 5);
  for (let tick = 4; tick < 12 && p.vy < 0; tick++) stepPlayer(p, NO_INPUT, tick);
  assert.equal(y - p.y, 20);
});

test("a request that cannot reach the window within two ticks expires", () => {
  const p = airborne(-8);
  stepPlayer(p, { ...NO_INPUT, pressJump: "R" }, 1);
  for (let tick = 2; tick <= 6; tick++) assert.equal(stepPlayer(p, NO_INPUT, tick), false);
  assert.equal(p.extraJumps, 0);
  assert.equal(p.jumpBuffer, null);
  assert.equal(canDoubleJump(p), true);
});

test("a newer direction replaces the pending press and refreshes its two-tick lifetime", () => {
  const p = airborne(-7);
  stepPlayer(p, { ...NO_INPUT, pressJump: "L" }, 1);
  stepPlayer(p, { ...NO_INPUT, pressJump: "R" }, 2);
  assert.deepEqual(p.jumpBuffer, { direction: "R", ticks: 2 });
  assert.equal(stepPlayer(p, NO_INPUT, 3), true);
  assert.equal(p.x, 66);
});

test("standing, hurt, death and automatic rise discard pending and new buffered presses", () => {
  for (const state of ["standing", "hurt", "dead", "autoRise"] satisfies PlayerState[]) {
    const p = airborne(0);
    p.state = state;
    p.jumpBuffer = { direction: "L", ticks: 2 };
    stepPlayer(p, { ...NO_INPUT, pressJump: "R" }, 1);
    assert.equal(p.jumpBuffer, null, state);
    p.state = "fall";
    p.vy = 0;
    assert.equal(stepPlayer(p, NO_INPUT, 2), false);
  }
});

test("damage, a new bounce, Boss knockback and automatic rise clear existing requests immediately", () => {
  const w = createWorld(rows);
  w.player.jumpBuffer = { direction: "L", ticks: 2 };
  w.medals = 10;
  hurt(w);
  assert.equal(w.player.jumpBuffer, null);
  w.player.jumpBuffer = { direction: "L", ticks: 2 };
  enterDeath(w);
  assert.equal(w.player.jumpBuffer, null);
  const p = airborne(-8);
  stepPlayer(p, { ...NO_INPUT, pressJump: "L" }, 1);
  startBounce(p, "rise");
  assert.equal(p.jumpBuffer, null);
  p.jumpBuffer = { direction: "L", ticks: 2 };
  knockFromBoss(p, false);
  assert.equal(p.jumpBuffer, null);
  const rise = createWorld([...rows, [0, 282, 0, -4], [0, 112, 0, -5]]);
  Object.assign(rise.player, { state: "rise", y: 284, py: 284, vy: -3, heldGravity: 0,
    jumpBuffer: { direction: "R", ticks: 1 }, extraJumps: 1 });
  stepWorld(rise, NO_INPUT);
  assert.equal(rise.player.state, "autoRise");
  assert.equal(rise.player.jumpBuffer, null);
});
