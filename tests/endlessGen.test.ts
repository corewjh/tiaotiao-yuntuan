import assert from "node:assert/strict";
import test from "node:test";
import { ENDLESS, ENDLESS_GEN, ENDLESS_TIERS, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { checkEndlessPiece, effectiveEndlessTier, ENDLESS_ROUTE_START, EndlessGenerator } from "../minigame/src/core/endlessGen.ts";
import type { GeneratedEndlessPiece } from "../minigame/src/core/endlessGen.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import { PerkRun } from "../minigame/src/core/perks.ts";
import { createEndlessWorld } from "../minigame/src/core/world.ts";

const SEEDS = [0, 1, 42, 97, 15476, -2026, 65537, 2 ** 31, 2 ** 32 - 1, 2 ** 40 + 37];
const ENEMIES = [10, 11, 12, 13, 14, 15, 16, 11];

function climb(seed: number, meters: number, fixedTier?: number) {
  const generator = new EndlessGenerator(seed, ENEMIES);
  const perks = new PerkRun(seed);
  const pieces: GeneratedEndlessPiece[] = [];
  let highest = 0;
  while (highest < meters * ENDLESS.unitsPerMeter) {
    perks.observeHeight(highest);
    if (perks.offers.length) assert.ok(perks.choose(perks.offers[0]));
    const tier = fixedTier ?? effectiveEndlessTier(Math.floor(highest / ENDLESS.unitsPerMeter), perks.selectedCount);
    const piece = generator.append(tier);
    pieces.push(piece);
    highest = -piece.top;
  }
  return pieces;
}

test("runtime generation passes the route and seam checker for ten seeds climbing 5000 meters each", t => {
  for (const seed of SEEDS) {
    const pieces = climb(seed, 5000);
    let previous: GeneratedEndlessPiece["path"] = [ENDLESS_ROUTE_START];
    for (const piece of pieces) {
      assert.deepEqual(checkEndlessPiece(piece, previous), [], `seed ${seed} at ${piece.bottom}`);
      assert.equal(piece.bottom, previous[previous.length - 1][1]);
      assert.equal(piece.world, 1 + Math.floor(-piece.bottom / ENDLESS.worldStep) % ENDLESS.worldCount);
      assert.ok(piece.attempts >= 1 && piece.attempts <= ENDLESS_GEN.maxAttempts);
      assert.ok(piece.rows.filter(row => isEnemy(row[2])).every(row => row[2] === ENEMIES[piece.world - 1]));
      previous = piece.path;
    }
    assert.deepEqual([...new Set(pieces.map(piece => piece.tier))], [1, 2, 3, 4, 5, 6, 7, 8]);
    const reached = -pieces[pieces.length - 1].top / ENDLESS.unitsPerMeter;
    const fallbacks = pieces.filter(piece => piece.fallback).length;
    t.diagnostic(`seed ${seed}: ${pieces.length}/${pieces.length} pieces reachable, ${reached.toFixed(1)} m, ${fallbacks} fallback`);
  }
});

test("the same run seed and choices reproduce runtime pieces on a separate deterministic stream", () => {
  const first = climb(2 ** 40 + 37, 1000);
  assert.deepEqual(climb(2 ** 40 + 37, 1000), first);
  assert.notDeepEqual(climb(37, 1000), first);
});

test("the route checker rejects an obstructing spike, a missing launch ring, and an overlong seam", () => {
  let previous: GeneratedEndlessPiece["path"] = [ENDLESS_ROUTE_START];
  for (const piece of climb(42, 500, 1)) {
    const [x, y] = piece.path[0];
    const blocked: GeneratedEndlessPiece = { ...piece, rows: [...piece.rows, [x, y - 1, OBJECT.spike, 0]] };
    assert.ok(checkEndlessPiece(blocked, previous).some(error => error.startsWith("spike obstructs")));
    if (piece.rows.some(row => row[2] === OBJECT.boost)) {
      const missing = { ...piece, rows: piece.rows.filter(row => row[2] !== OBJECT.boost) };
      assert.ok(checkEndlessPiece(missing, previous).some(error => error.startsWith("vertical gap")));
      const invalidStart = [[x > 52 ? 0 : 104, piece.bottom, OBJECT.platform, x > 52 ? 1 : 103]] as const;
      const tooFar = { ...piece, path: [[x > 52 ? 104 : 0, y, OBJECT.platform, 0] as const, ...piece.path.slice(1)] };
      assert.ok(checkEndlessPiece(tooFar, invalidStart).some(error => error.startsWith("horizontal gap")));
      return;
    }
    previous = piece.path;
  }
  assert.fail("the tier-one fixture should place a boost ring");
});

test("effective difficulty counts height thresholds and every successful card choice including fallbacks", () => {
  assert.equal(effectiveEndlessTier(299, 1), 1);
  assert.equal(effectiveEndlessTier(300, 1), 2);
  assert.equal(effectiveEndlessTier(299, 2), 2);
  assert.equal(effectiveEndlessTier(599, 4), 4);
  assert.equal(effectiveEndlessTier(600, 4), 5);
  assert.equal(effectiveEndlessTier(1500, 4), 8);
  assert.equal(effectiveEndlessTier(5000, 25), 8);
  const perks = new PerkRun(0, { startingPerk: "ringCore", rerollTickets: 1 });
  assert.equal(perks.selectedCount, 0);
  perks.observeHeight(perks.nextOfferHeight);
  assert.equal(perks.choose("fbStars"), false);
  assert.equal(perks.reroll(), true);
  assert.equal(perks.selectedCount, 0);
  for (let i = 0; i < 20; i++) {
    const fallback = perks.offers.find(id => id === "fbStars" || id === "fbScore" || id === "fbShield");
    assert.ok(perks.choose(fallback ?? perks.offers[0]));
    assert.equal(perks.selectedCount, i + 1);
    if (fallback) return;
    perks.observeHeight(perks.nextOfferHeight);
  }
  assert.fail("expected at least one fallback to be chosen");
});

test("the highest difficulty has larger normal gaps and more disappearing clouds and enemies than the lowest", t => {
  function stats(tier: number) {
    let height = 0, gapSum = 0, normalGaps = 0, vanish = 0, enemies = 0, medals = 0;
    for (const seed of SEEDS) {
      for (const piece of climb(seed, 5000, tier)) {
        height += piece.bottom - piece.top;
        let y = piece.bottom;
        for (const row of piece.path) {
          const gap = y - row[1];
          if (gap <= ENDLESS_TIERS[tier - 1].gap[1]) {
            gapSum += gap;
            normalGaps++;
          }
          y = row[1];
        }
        for (const row of piece.rows) {
          if (row[2] === OBJECT.vanish) vanish++;
          if (row[2] === OBJECT.medal) medals++;
          if (isEnemy(row[2])) enemies++;
        }
      }
    }
    const units = height / ENDLESS_GEN.rateUnits;
    return { meanGap: gapSum / normalGaps, vanish: vanish / units, enemies: enemies / units, medals: medals / units };
  }
  const low = stats(1), high = stats(ENDLESS_TIERS.length);
  for (const metric of ["meanGap", "vanish", "enemies", "medals"] as const) assert.ok(high[metric] >= low[metric], metric);
  t.diagnostic(`tier 1 ${JSON.stringify(low)}, tier 8 ${JSON.stringify(high)} (counts per 1000 units)`);
});

test("an opted-in endless run uses generated rows, keeps the world cycle, and evaluates its tier from run state", () => {
  const world = createEndlessWorld(42, undefined, undefined, { perks: true, runtimeLayout: true });
  const run = world.endless!;
  const first = new EndlessGenerator(42, ENEMIES).append(1);
  for (const [x, y, type, param] of first.path) {
    assert.ok(world.objects.some(row => row.startX === x && row.y === y && row.type === type && row.param === param));
  }
  assert.equal(run.tier, 1);
  for (const [height, theme] of [[1000, 1], [2500, 1], [4499, 1], [4500, 2], [36000, 1]]) {
    world.camera = -height - VIEW / 2;
    world.player.y = -height;
    run.sync(world);
    assert.equal(run.world, theme);
    assert.equal(run.tier, effectiveEndlessTier(run.height, run.perks!.selectedCount));
    const offered = run.perks!.offers[0];
    if (offered) assert.ok(run.choosePerk(world, offered));
    assert.equal(run.tier, effectiveEndlessTier(run.height, run.perks!.selectedCount));
  }
});
