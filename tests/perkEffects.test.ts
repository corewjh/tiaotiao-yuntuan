import assert from "node:assert/strict";
import test from "node:test";
import { collide, hurt } from "../minigame/src/core/collide.ts";
import { CHARACTER, DEATH_MARGIN, DEATH_SPEED, JUMP, LAND_WINDOW, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { newEndlessBest } from "../minigame/src/core/endlessProgress.ts";
import type { EndlessSettlement } from "../minigame/src/core/endlessRun.ts";
import { createObject, objectBox } from "../minigame/src/core/objects.ts";
import type { PerkId } from "../minigame/src/core/perks.ts";
import { canDoubleJump, playerBox } from "../minigame/src/core/player.ts";
import { DEFAULT_RUN_MODIFIERS } from "../minigame/src/core/runModifiers.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { World } from "../minigame/src/core/types.ts";
import { createEndlessWorld, createWorld, isWorldFrozen, stepWorld } from "../minigame/src/core/world.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import { stepPlay } from "../minigame/src/scenes/play.ts";

function runWithPerks(seed: number, onDeath?: (result: EndlessSettlement) => void) {
  return createEndlessWorld(seed, CHARACTER.white, onDeath, { perks: true });
}

function reach(world: World, height: number) {
  world.objects = [];
  Object.assign(world.player, { state: "standing", y: -height, invincible: 0, blink: 0 });
  stepWorld(world, NO_INPUT);
}

function offersAtNextHeight(world: World) {
  const perks = world.endless!.perks!;
  reach(world, perks.nextOfferHeight);
  assert.ok(perks.offers.length > 0);
  return perks.offers;
}

function takePerk(world: World, id: PerkId) {
  const run = world.endless!;
  assert.ok(run.choosePerk(world, id), `${id} must be offered in ${run.perks!.offers}`);
}

function earn(world: World, ...ids: PerkId[]) {
  for (const id of ids) {
    offersAtNextHeight(world);
    takePerk(world, id);
  }
}

function fallPastEdge(world: World) {
  world.objects = [];
  Object.assign(world.player, { state: "fall", y: world.camera + VIEW + DEATH_MARGIN - 1, vy: 5 });
  stepWorld(world, NO_INPUT);
}

function finishDeath(world: World) {
  for (let i = 0; i < 100 && world.result === "playing"; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.result, "gameover");
}

test("only opted-in endless runs open perk offers and other worlds use neutral modifiers", () => {
  const campaign = createWorld([[52, 0, OBJECT.platform, -1]]);
  const legacyEndless = createEndlessWorld(42);
  for (const world of [campaign, legacyEndless]) {
    reach(world, 1000);
    assert.equal(world.modifiers, DEFAULT_RUN_MODIFIERS);
    assert.equal(isWorldFrozen(world), false);
  }
  const world = runWithPerks(42);
  assert.equal(world.modifiers, DEFAULT_RUN_MODIFIERS);
  assert.equal(offersAtNextHeight(world).length, 3);
  assert.equal(isWorldFrozen(world), true);
});

test("an offer freezes physics and clears input until a valid card is picked", () => {
  const world = runWithPerks(1);
  const run = world.endless!;
  const controls = new Controller();
  world.player.y = -999;
  world.player.state = "rise";
  world.player.vy = -2;
  world.player.invincible = 40;
  controls.keyDown({ code: "KeyD" });
  stepPlay(world, controls);
  const offers = run.perks!.offers;
  assert.equal(offers.length, 3);
  const tick = world.tick;
  const player = { ...world.player };
  const camera = world.camera;
  assert.equal(run.choosePerk(world, "fbScore"), false);
  for (let i = 0; i < 5; i++) stepPlay(world, controls);
  assert.equal(world.tick, tick);
  assert.equal(world.camera, camera);
  assert.deepEqual(world.player, player);
  assert.equal(run.perks!.offers, offers);
  takePerk(world, offers[0]);
  assert.equal(isWorldFrozen(world), false);
  world.paused = true;
  stepPlay(world, controls);
  assert.equal(world.tick, tick);
  world.paused = false;
  world.objects = []; // Keep the generated power orb from resetting invincibility on resume.
  stepPlay(world, controls);
  assert.equal(world.tick, tick + 1);
  assert.equal(world.player.invincible, player.invincible - 1);
  assert.equal(world.player.vx, player.coast);
});

test("Cloud Shield follows invincibility and blink, prevents star loss and refills at each world boundary", () => {
  const world = runWithPerks(1);
  const perks = world.endless!.perks!;
  earn(world, "shield", "shield");
  world.medals = 11;
  world.player.invincible = 1;
  hurt(world);
  assert.equal(perks.shieldCharges, 2);
  world.player.invincible = 0;
  const before = { ...world.player };
  const enemy = createObject(world.player.x - 3, world.player.y - 1, OBJECT.firstEnemy, 0);
  world.player.state = "fall";
  collide(world, [enemy]);
  assert.equal(world.player.state, "fall");
  assert.equal(world.player.y, before.y);
  assert.equal(world.player.blink, 50);
  assert.equal(world.medals, 11);
  assert.equal(world.coins.length, 0);
  assert.equal(perks.shieldCharges, 1);
  collide(world, [enemy]);
  assert.equal(perks.shieldCharges, 1);
  reach(world, 4499);
  assert.equal(perks.shieldCharges, 1);
  reach(world, 4500);
  assert.equal(perks.shieldCharges, 2);
  assert.equal(world.endless!.perks!.offers.length, 3);
});

test("Star Keeper reduces star loss while leaving the original scatter count", () => {
  const world = runWithPerks(1);
  earn(world, "keeper");
  for (const [stars, left, scattered] of [[8, 1, 4], [17, 10, 10]]) {
    world.player.blink = 0;
    world.medals = stars;
    hurt(world);
    assert.equal(world.player.state, "hurt");
    assert.equal(world.medals, left);
    assert.equal(world.coins.length, scattered);
  }
});

test("Catcher Cloud rescues the fall once and then allows normal death after crossing a world boundary", () => {
  const deaths: EndlessSettlement[] = [];
  const world = runWithPerks(0, result => deaths.push(result));
  earn(world, "catcher");
  world.medals = 7;
  fallPastEdge(world);
  assert.equal(world.player.state, "rise");
  assert.equal(world.player.vy, JUMP.rise);
  assert.equal(world.medals, 7);
  assert.equal(world.lives, 1);
  assert.equal(world.endless!.perks!.catcherCharges, 0);
  assert.equal(world.arenaCloud?.ticks, 10);
  assert.ok(world.sounds.includes("spring"));
  assert.deepEqual(deaths, []);
  reach(world, 4500);
  const anotherCard = world.endless!.perks!.offers.find(id => id !== "catcher");
  assert.ok(anotherCard);
  takePerk(world, anotherCard);
  fallPastEdge(world);
  assert.equal(world.player.state, "dead");
  assert.equal(world.player.vy, DEATH_SPEED);
  finishDeath(world);
  assert.equal(deaths.length, 1);
});

test("Long Invincibility extends power-orb duration to 200, 250 and 300 frames", () => {
  const world = runWithPerks(72);
  for (const frames of [200, 250, 300]) {
    earn(world, "invTime");
    const p = world.player;
    p.state = "fall";
    const orb = createObject(p.x, p.y - 1, OBJECT.orb, 0);
    collide(world, [orb]);
    assert.equal(orb.consumed, true);
    assert.equal(p.invincible, frames);
  }
});

test("Spring Cloud increases spring launch speed at each layer and preserves ordinary bounce speed", () => {
  const world = runWithPerks(76);
  for (const speed of [-14, -15, -16]) {
    earn(world, "spring");
    const p = world.player;
    const top = p.y - 1;
    p.state = "fall";
    collide(world, [createObject(p.x - 4, top, OBJECT.spring, 0)]);
    assert.equal(p.vy, speed);
    p.state = "fall";
    collide(world, [createObject(p.x - 4, p.y - 1, OBJECT.platform, 0)]);
    assert.equal(p.vy, -9);
  }
});

function pressJump(world: World, vy = 0) {
  world.objects = [];
  Object.assign(world.player, { state: "fall", vy, heldGravity: 0 });
  stepWorld(world, { ...NO_INPUT, pressJump: "M" });
  return world.sounds.includes("double_jump");
}

test("Air Jump grants 2, 3 and 4 charges per world, refills on upgrades and crossings, and does not refill on landing", () => {
  const world = runWithPerks(33);
  const p = world.player;
  function land() {
    p.state = "fall";
    collide(world, [createObject(p.x - 4, p.y - 1, OBJECT.platform, 0)]);
    assert.equal(p.state, "rise");
  }
  for (const charges of [2, 3, 4]) {
    if (charges === 4) {
      reach(world, 4499);
      assert.equal(world.modifiers.airJumpCharges, 0);
      reach(world, 4500);
      assert.equal(world.modifiers.airJumpCharges, 3);
      takePerk(world, "airJump");
    } else earn(world, "airJump");
    assert.equal(world.modifiers.airJumpCharges, charges);
    land();
    assert.equal(pressJump(world), true);
    assert.equal(world.modifiers.airJumpCharges, charges);
    assert.equal(pressJump(world, -5), false);
    for (let left = charges; left > 0; left--) {
      const y = p.y;
      assert.equal(pressJump(world), true);
      assert.equal(p.vy, -5);
      for (let i = 0; i < 5; i++) {
        world.objects = [];
        stepWorld(world, NO_INPUT);
      }
      assert.equal(y - p.y, 20);
      assert.equal(world.modifiers.airJumpCharges, left - 1);
      land();
      assert.equal(world.modifiers.airJumpCharges, left - 1);
      assert.equal(pressJump(world), true); // The ordinary double jump is still granted each takeoff.
    }
    assert.equal(canDoubleJump(p, world.modifiers), false);
    assert.equal(pressJump(world), false);
  }
});

test("the White Cloud invincible third jump takes priority without consuming an Air Jump", () => {
  const world = runWithPerks(33);
  earn(world, "airJump");
  const p = world.player;
  p.invincible = 50;
  assert.equal(pressJump(world), true);
  assert.equal(p.vy, -5);
  assert.equal(pressJump(world), true);
  assert.equal(p.vy, -7);
  assert.equal(world.modifiers.airJumpCharges, 2);
  for (const left of [1, 0]) {
    assert.equal(pressJump(world), true);
    assert.equal(p.vy, -5);
    assert.equal(world.modifiers.airJumpCharges, left);
  }
  assert.equal(pressJump(world), false);
});

test("Lightness scales horizontal takeoff, held speed and coast decay at each layer", () => {
  const world = runWithPerks(53);
  const p = world.player;
  for (const scale of [1.1, 1.2, 1.3]) {
    earn(world, "light");
    Object.assign(p, { state: "fall", x: 48, vy: 1 });
    world.tick = 0;
    world.objects = [];
    stepWorld(world, { ...NO_INPUT, heldL: true, pressL: true });
    assert.equal(p.vx, -2 * scale);
    world.objects = [];
    stepWorld(world, { ...NO_INPUT, heldL: true });
    assert.equal(p.vx, -4 * scale);
    world.objects = [];
    stepWorld(world, NO_INPUT);
    assert.ok(Math.abs(p.vx + 3 * scale) < 1e-10);
  }
});

test("Star Magnet expands horizontal reach and both falling window edges at all three layers", () => {
  const world = runWithPerks(127);
  const p = world.player;
  for (const reach of [6, 12, 18]) {
    earn(world, "magnet");
    p.state = "fall";
    const x = 50;
    const top = p.y;
    const half = playerBox(p).width >> 1;
    const right = x + objectBox(OBJECT.medal).width + half + reach;
    function picksUp(px: number, py: number) {
      const medal = createObject(x, top, OBJECT.medal, 0);
      p.x = px;
      p.y = py;
      collide(world, [medal]);
      return medal.consumed;
    }
    assert.equal(picksUp(x, top - reach), false);
    assert.equal(picksUp(x, top - reach + 0.25), true);
    assert.equal(picksUp(x, top + LAND_WINDOW + reach - 0.25), true);
    assert.equal(picksUp(x, top + LAND_WINDOW + reach), false);
    assert.equal(picksUp(right - 0.25, top), true);
    assert.equal(picksUp(right, top), false);
    assert.equal(picksUp(x - half - reach + 0.25, top), true);
    assert.equal(picksUp(x - half - reach, top), false);
  }
});

test("Ring Core widens every score band for both score and boost rings", () => {
  const world = runWithPerks(3);
  earn(world, "ringCore");
  const p = world.player;
  for (const type of [OBJECT.ring, OBJECT.boost]) {
    for (const [distance, points] of [[3.5, 1000], [4, 800], [6.5, 800], [7, 600], [9.5, 600], [10, 400]]) {
      const ring = createObject(54, p.y - 5, type, 0);
      p.x = ring.x + Math.floor(objectBox(type).width / 2) + distance;
      Object.assign(p, { state: "rise", py: p.y + 3, landed: false });
      const score = world.score;
      collide(world, [ring]);
      assert.equal(world.score - score, points);
    }
  }
});

test("Enemy Bounty multiplies the points from knocking out small enemies including combo points", () => {
  const world = runWithPerks(6);
  earn(world, "bounty");
  const p = world.player;
  Object.assign(p, { state: "rise", py: p.y + 3, landed: false });
  for (const points of [3000, 6000]) {
    const enemy = createObject(p.x - 4, p.y - playerBox(p).height + 2, OBJECT.firstEnemy, 0);
    const score = world.score;
    collide(world, [enemy]);
    assert.ok(enemy.hit);
    assert.equal(world.score - score, points);
  }
});

test("Frenzy doubles star loss, keeps zero stars fatal, and multiplies only the settled score and record", () => {
  const deaths: EndlessSettlement[] = [];
  const world = runWithPerks(6, result => deaths.push(result));
  earn(world, "frenzy", "keeper");
  world.score = 1010;
  world.medals = 20;
  hurt(world);
  assert.equal(world.medals, 6);
  assert.equal(world.coins.length, 10);
  assert.equal(world.endless!.score(world.score), 3510);
  world.medals = 0;
  world.player.blink = 0;
  hurt(world);
  assert.equal(world.player.state, "dead");
  finishDeath(world);
  assert.deepEqual(deaths, [{ seed: 6, height: 250, score: 4563, medals: 0 }]);
  assert.deepEqual(newEndlessBest(null, deaths[0]), { score: 4563, height: 250 });
});

test("All In clears held stars and spends independent shields before Cloud Shield", () => {
  const world = runWithPerks(18);
  world.medals = 15;
  earn(world, "allIn", "shield");
  const perks = world.endless!.perks!;
  assert.equal(world.medals, 0);
  assert.deepEqual([perks.allInCharges, perks.shieldCharges], [2, 1]);
  for (const remaining of [1, 0]) {
    world.player.blink = 0;
    hurt(world);
    assert.notEqual(world.player.state, "dead");
    assert.deepEqual([perks.allInCharges, perks.shieldCharges], [remaining, 1]);
  }
  world.player.blink = 0;
  hurt(world);
  assert.deepEqual([perks.allInCharges, perks.shieldCharges], [0, 0]);
  reach(world, 4500);
  assert.deepEqual([perks.allInCharges, perks.shieldCharges], [0, 1]);
});

function offerFallback(world: World, id: PerkId) {
  for (let i = 0; i < 16; i++) {
    const offers = offersAtNextHeight(world);
    if (offers.includes(id)) return;
    takePerk(world, offers[0]);
  }
  assert.fail(`expected to draw ${id}`);
}

test("Stars fallback awards ten held stars without granting a life or changing score", () => {
  const world = runWithPerks(0);
  offerFallback(world, "fbStars");
  world.medals = 46;
  world.score = 3140;
  takePerk(world, "fbStars");
  assert.equal(world.medals, 56);
  assert.equal(world.lives, 1);
  assert.equal(world.score, 3140);
  assert.equal(world.medalChain, 0);
});

test("Score fallback directly adds 1000 process points and preserves held stars", () => {
  const world = runWithPerks(0);
  offerFallback(world, "fbScore");
  world.medals = 14;
  world.score = 3140;
  takePerk(world, "fbScore");
  assert.equal(world.score, 4140);
  assert.equal(world.medals, 14);
});

test("Shield fallback supplies one usable regular shield charge", () => {
  const world = runWithPerks(1);
  earn(world, "shield");
  offerFallback(world, "fbShield");
  const perks = world.endless!.perks!;
  const charges = perks.shieldCharges;
  for (let i = 0; i < charges; i++) {
    world.player.blink = 0;
    hurt(world);
  }
  assert.equal(perks.shieldCharges, 0);
  takePerk(world, "fbShield");
  assert.equal(perks.shieldCharges, 1);
  world.player.blink = 0;
  world.medals = 12;
  hurt(world);
  assert.equal(perks.shieldCharges, 0);
  assert.equal(world.medals, 12);
  assert.equal(world.player.blink, 50);
});
