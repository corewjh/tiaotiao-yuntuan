import assert from "node:assert/strict";
import test from "node:test";
import { ENDLESS, ENDLESS_GEN, ENDLESS_TIERS, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { checkEndlessPiece, effectiveEndlessTier, ENDLESS_ROUTE_START, EndlessGenerator } from "../minigame/src/core/endlessGen.ts";
import type { GeneratedEndlessPiece } from "../minigame/src/core/endlessGen.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import { createEndlessWorld } from "../minigame/src/core/world.ts";

const SEEDS = [0, 1, 42, 97, 15476, -2026, 65537, 2 ** 31, 2 ** 32 - 1, 2 ** 40 + 37];
const ENEMIES = [10, 11, 12, 13, 14, 15, 16, 11];

function climb(seed: number, meters: number, fixedTier?: number) {
  const generator = new EndlessGenerator(seed, ENEMIES);
  const pieces: GeneratedEndlessPiece[] = [];
  let highest = 0;
  while (highest < meters * ENDLESS.unitsPerMeter) {
    const tier = fixedTier ?? effectiveEndlessTier(Math.floor(highest / ENDLESS.unitsPerMeter));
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

test("the same run seed and height reproduce runtime pieces on a separate deterministic stream", () => {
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

test("effective difficulty increases every 300 meters and caps at tier eight from 2100 meters", () => {
  assert.equal(effectiveEndlessTier(0), 1);
  assert.equal(effectiveEndlessTier(299), 1);
  assert.equal(effectiveEndlessTier(300), 2);
  assert.equal(effectiveEndlessTier(599), 2);
  assert.equal(effectiveEndlessTier(600), 3);
  assert.equal(effectiveEndlessTier(2099), 7);
  assert.equal(effectiveEndlessTier(2100), 8);
  assert.equal(effectiveEndlessTier(5000), 8);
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

test("an opted-in endless run uses generated rows, keeps the world cycle, and ignores card choices and falls for its tier", () => {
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
    const tier = effectiveEndlessTier(run.height);
    assert.equal(run.tier, tier);
    const offered = run.perks!.offers[0];
    if (offered) assert.ok(run.choosePerk(world, offered));
    assert.equal(run.tier, tier);
  }
  world.player.y += 4000;
  run.sync(world);
  assert.equal(run.height, 3600);
  assert.equal(run.tier, 8);
});
