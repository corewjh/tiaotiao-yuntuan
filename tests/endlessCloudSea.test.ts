import assert from "node:assert/strict";
import test from "node:test";
import { DEATH_MARGIN, ENDLESS_CLOUD, ENDLESS_TIERS, JUMP, LAND_BASE, LAND_WINDOW, OBJECT, TICK_MS, VIEW } from "../minigame/src/core/constants.ts";
import { EndlessGenerator } from "../minigame/src/core/endlessGen.ts";
import type { GeneratedEndlessPiece } from "../minigame/src/core/endlessGen.ts";
import type { EndlessSettlement } from "../minigame/src/core/endlessRun.ts";
import { isPlatform, objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { World } from "../minigame/src/core/types.ts";
import { createEndlessWorld, createWorld, stepWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";

function reach(world: World, height: number) {
  world.player.state = "standing";
  world.player.y = -height;
  stepWorld(world, NO_INPUT);
}

function takeOffer(world: World, id = world.endless!.perks!.offers[0]) {
  assert.ok(world.endless!.choosePerk(world, id), `expected ${id} in offer`);
}

function waitForVisibleSea(world: World) {
  const run = world.endless!;
  for (let i = 0; i < 400 && run.cloudSea!.y > world.camera + VIEW - 20; i++) stepWorld(world, NO_INPUT);
  assert.ok(run.cloudSea!.y <= world.camera + VIEW - 20);
}

function approachSea(world: World) {
  waitForVisibleSea(world);
  const sea = world.endless!.cloudSea!.y;
  const feet = { x: world.player.x, y: sea + 3 };
  world.player.state = "fall";
  world.player.y = sea - 2;
  world.player.vy = 5;
  // Reserve the crossing for cloud contact without an intervening platform or enemy collision.
  world.objects = world.objects.filter(row => isPlatform(row.type) && Math.abs(row.y - feet.y) > LAND_WINDOW);
  assert.ok(feet.y < world.camera + VIEW + DEATH_MARGIN);
  return { sea, feet };
}

function closeTo(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should equal ${expected}`);
}

test("cloud sea appears at 200 meters and snaps to at most one screen below the camera bottom", () => {
  const world = createEndlessWorld(42, undefined, undefined, { runtimeLayout: true });
  const run = world.endless!;
  reach(world, 1999);
  const beforeStart = run.cloudSea;
  assert.equal(beforeStart, null);
  reach(world, 2000);
  assert.equal(run.cloudSea!.y, world.camera + VIEW + ENDLESS_CLOUD.maxBelowCamera);
  reach(world, 2090);
  const capped = world.camera + VIEW * 2;
  assert.deepEqual(run.cloudSea, { y: capped, previousY: capped });
  stepWorld(world, NO_INPUT);
  closeTo(run.cloudSea!.y, capped - 0.6);
});

test("cloud sea uses each current tier speed and does not change speed when only the world changes", () => {
  const world = createEndlessWorld(42, undefined, undefined, { runtimeLayout: true });
  const run = world.endless!;
  for (const [index, height] of [2000, 3000, 4500, 6000, 7500, 9000, 10500].entries()) {
    reach(world, height);
    assert.equal(run.tier, index + 2);
    const before = run.cloudSea!.y;
    stepWorld(world, NO_INPUT);
    closeTo(before - run.cloudSea!.y, ENDLESS_TIERS[index + 1].cloudSpeed);
  }
  const beforeWorld = run.world;
  reach(world, 13700);
  assert.notEqual(run.world, beforeWorld);
  assert.equal(run.tier, 8);
  const before = run.cloudSea!.y;
  stepWorld(world, NO_INPUT);
  closeTo(before - run.cloudSea!.y, 1.2);
});

test("pause and card choice freeze cloud sea without advancing the run tick", () => {
  const world = createEndlessWorld(18, undefined, undefined, { runtimeLayout: true, perks: true });
  const run = world.endless!;
  reach(world, 1000);
  takeOffer(world);
  reach(world, 2000);
  const sea = run.cloudSea;
  assert.ok(sea);
  world.paused = true;
  const beforePause = world.tick;
  for (let i = 0; i < 8; i++) stepWorld(world, NO_INPUT);
  assert.equal(run.cloudSea, sea);
  assert.equal(world.tick, beforePause);
  world.paused = false;

  reach(world, 2500);
  assert.ok(run.perks!.offers.length);
  const beforeChoice = world.tick;
  for (let i = 0; i < 8; i++) stepWorld(world, NO_INPUT);
  assert.equal(run.cloudSea, sea);
  assert.equal(world.tick, beforeChoice);
  takeOffer(world);
  stepWorld(world, NO_INPUT);
  assert.equal(world.tick, beforeChoice + 1);
  assert.ok(run.cloudSea!.y < sea.y);
});

test("cloud contact bypasses invincibility, blink and both shields, then settles through normal endless death", () => {
  const deaths: EndlessSettlement[] = [];
  const world = createEndlessWorld(18, undefined, result => deaths.push(result), { runtimeLayout: true, perks: true });
  const run = world.endless!;
  reach(world, 1000);
  takeOffer(world, "allIn");
  reach(world, 2500);
  takeOffer(world, "shield");
  stepWorld(world, NO_INPUT);
  approachSea(world);
  world.medals = 20;
  world.player.blink = 35;
  world.player.invincible = 80;
  stepWorld(world, NO_INPUT);
  assert.equal(world.player.state, "dead");
  assert.equal(world.medals, 20);
  assert.equal(run.perks!.allInCharges, 2);
  assert.equal(run.perks!.shieldCharges, 1);
  assert.equal(deaths.length, 0);
  for (let i = 0; i < 100 && world.result === "playing"; i++) stepWorld(world, NO_INPUT);
  assert.equal(world.result, "gameover");
  assert.equal(deaths.length, 1);
  assert.equal(deaths[0], run.result);
});

test("Catcher Cloud sends the player above the nearest live route platform and drops the sea half a screen", t => {
  const pieces: GeneratedEndlessPiece[] = [];
  const append = EndlessGenerator.prototype.append;
  t.mock.method(EndlessGenerator.prototype, "append", function (this: EndlessGenerator, tier: number) {
    const piece = append.call(this, tier);
    pieces.push(piece);
    return piece;
  });
  const world = createEndlessWorld(0, undefined, undefined, { runtimeLayout: true, startingPerk: "catcher" });
  const run = world.endless!;
  reach(world, 2000);
  const other = run.perks!.offers.find(id => id !== "catcher");
  assert.ok(other);
  takeOffer(world, other);
  stepWorld(world, NO_INPUT);
  const { sea, feet } = approachSea(world);
  const speed = ENDLESS_TIERS[run.tier - 1].cloudSpeed;
  world.medals = 9;
  stepWorld(world, NO_INPUT);

  closeTo(run.cloudSea!.y, sea - speed + VIEW / 2);
  const live = world.objects.filter(obj => !obj.consumed && !obj.vanish
    && obj.y - LAND_BASE < run.cloudSea!.y
    && pieces.some(piece => piece.path.some(([x, y]) => x === obj.startX && y === obj.y)));
  const landing = live.map(obj => ({ x: obj.x + Math.floor(objectBox(obj.type).width / 2), y: obj.y - LAND_BASE }));
  const distance = (point: { x: number; y: number }) => Math.hypot(feet.x - point.x, feet.y - point.y);
  landing.sort((a, b) => distance(a) - distance(b));
  assert.deepEqual({ x: world.player.x, y: world.player.y }, landing[0]);
  assert.equal(world.player.vy, JUMP.rise);
  assert.equal(world.player.state, "rise");
  assert.equal(run.perks!.catcherCharges, 0);
  assert.equal(world.medals, 9);
  assert.equal(world.lives, 1);
  assert.equal(run.result, null);
  assert.ok(world.sounds.includes("spring"));

  const beforeRevive = run.cloudSea!.y;
  run.lowerCloudSeaForRevive();
  assert.deepEqual(run.cloudSea, { y: beforeRevive + VIEW, previousY: beforeRevive + VIEW });
});

test("a tier increase shows the difficulty for 1.5 seconds without freezing play", () => {
  const world = createEndlessWorld(42, undefined, undefined, { runtimeLayout: true });
  const run = world.endless!;
  reach(world, 1499);
  assert.equal(run.difficultyBanner(world.tick), null);
  reach(world, 1500);
  const raisedAt = world.tick;
  assert.equal(run.difficultyBanner(world.tick), 2);
  for (let i = 0; i < 1500 / TICK_MS - 1; i++) stepWorld(world, NO_INPUT);
  assert.equal(run.difficultyBanner(world.tick), 2);
  stepWorld(world, NO_INPUT);
  assert.equal(world.tick - raisedAt, 1500 / TICK_MS);
  assert.equal(run.difficultyBanner(world.tick), null);
});

test("story worlds and the original test layout do not create a cloud sea", () => {
  const story = createWorld([[52, 0, OBJECT.platform, -1]]);
  const legacy = createEndlessWorld(42);
  for (const world of [story, legacy]) {
    reach(world, 3000);
    assert.equal(world.endless?.cloudSea ?? null, null);
    assert.equal(world.endless?.difficultyBanner(world.tick) ?? null, null);
  }
});

test("the renderer draws the translucent wave and flashes the warning arrow within half a screen", async () => {
  Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
  const { drawWorld } = await import("../minigame/src/render/renderer.ts").finally(() => Reflect.deleteProperty(globalThis, "wx"));
  const world = createEndlessWorld(42, undefined, undefined, { runtimeLayout: true });
  reach(world, 2000);
  waitForVisibleSea(world);
  const sea = world.endless!.cloudSea!.y;
  world.objects = [];
  const colors: string[] = [];
  const canvas = {
    fillStyle: "", fill() { colors.push(this.fillStyle); },
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {},
    save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, fillText() {},
  };
  const ctx = canvas as unknown as CanvasRenderingContext2D;
  const art = { sprite() {} } as unknown as Artwork;
  world.tick = 100;
  world.player.y = sea - VIEW / 2;
  drawWorld(ctx, art, world, 1);
  assert.ok(colors.includes("rgba(177, 222, 251, 0.74)"));
  assert.ok(!colors.includes("#f79058"));
  world.player.y++;
  drawWorld(ctx, art, world, 1);
  assert.ok(colors.includes("#f79058"));
  colors.length = 0;
  world.tick += 2;
  drawWorld(ctx, art, world, 1);
  assert.ok(!colors.includes("#f79058"));
});
