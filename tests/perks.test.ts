import assert from "node:assert/strict";
import test from "node:test";
import { PERKS } from "../minigame/src/core/constants.ts";
import { perkDefinition, PerkRun } from "../minigame/src/core/perks.ts";
import type { ConsumablePerkId, PerkId } from "../minigame/src/core/perks.ts";

function openOffer(run: PerkRun) {
  assert.equal(run.offers.length, 0);
  run.observeHeight(run.nextOfferHeight);
  assert.ok(run.offers.length > 0);
  return run.offers;
}

function takeOffer(run: PerkRun, id = run.offers[0]) {
  assert.equal(run.choose(id), true, `${id} must be offered in ${run.offers}`);
}

test("perk definitions specify layered values, three consumables, and two fallbacks", () => {
  const values = {
    keeper: [10, 7, 5, 3], invTime: [160, 200, 250, 300], spring: [-13, -14, -15, -16], light: [1, 1.1, 1.2, 1.3],
    magnet: [0, 6, 12, 18], ringCore: [0, 1, 2, 3], bounty: [1, 1.5, 2, 2.5],
    frenzy: [1, 1.3, 1.6, 2], allIn: [0, 2], fbStars: [10], fbScore: [1000],
  };
  const consumables = ["shield", "catcher", "airJump"] as const;
  assert.deepEqual(Object.keys(PERKS.cards).sort(), [...Object.keys(values), ...consumables].sort());
  assert.equal(PERKS.consumableMaxCharges, 3);
  for (const id of consumables) {
    assert.equal(perkDefinition(id).category, "consumable");
    assert.equal(perkDefinition(id).maxLayers, 0);
  }
  for (const id of Object.keys(values) as (keyof typeof values)[]) {
    const card = perkDefinition(id);
    assert.equal(card.id, id);
    assert.ok("values" in card);
    assert.deepEqual(card.values, values[id]);
    assert.equal(card.maxLayers, values[id].length - 1);
  }
});

test("offers open at 100, 250, 450, 700, 950, 1200 and 1450 meters of highest feet height", () => {
  const run = new PerkRun(12);
  for (const height of [1000, 2500, 4500, 7000, 9500, 12000, 14500]) {
    assert.equal(run.nextOfferHeight, height);
    run.observeHeight(height - 1);
    assert.deepEqual(run.offers, []);
    run.observeHeight(height);
    assert.equal(run.offers.length, 3);
    assert.equal(run.choose("fbStars"), false);
    assert.equal(run.offers.length, 3);
    takeOffer(run);
    run.observeHeight(height - 10);
    run.observeHeight(height);
    assert.deepEqual(run.offers, []);
  }
});

test("crossing several perk thresholds in one tick opens one offer", () => {
  const run = new PerkRun(12);
  run.observeHeight(4501);
  const offers = run.offers.slice();
  assert.equal(offers.length, 3);
  run.observeHeight(4501);
  assert.deepEqual(run.offers, offers);
  takeOffer(run);
  run.observeHeight(4501);
  assert.deepEqual(run.offers, []);
  assert.equal(run.nextOfferHeight, 7000);
  assert.equal(openOffer(run).length, 3);
});

test("crossing several fixed-gap thresholds in one tick still opens one offer", () => {
  const run = new PerkRun(12);
  run.observeHeight(14501);
  assert.equal(run.offers.length, 3);
  takeOffer(run);
  run.observeHeight(14501);
  assert.deepEqual(run.offers, []);
  assert.equal(run.nextOfferHeight, 17000);
  assert.equal(openOffer(run).length, 3);
});

test("full layers leave the pool and five held kinds prevent new upgrade kinds", () => {
  const run = new PerkRun(0);
  let checkedFullLayers = false;
  let checkedFullSlots = false;
  for (let i = 0; i < 16; i++) {
    const offers = openOffer(run);
    assert.equal(new Set(offers).size, offers.length);
    const build = run.build;
    for (const card of build) {
      if ("charges" in card) {
        if (card.charges === PERKS.consumableMaxCharges) assert.ok(!offers.includes(card.id));
      } else if (card.layer === perkDefinition(card.id).maxLayers) {
        assert.ok(!offers.includes(card.id));
        checkedFullLayers = true;
      }
    }
    if (build.length === 5) {
      assert.ok(offers.every(id => perkDefinition(id).category === "fallback" || build.some(card => card.id === id)));
      checkedFullSlots = true;
    }
    takeOffer(run);
    assert.ok(run.build.length <= 5);
  }
  assert.ok(checkedFullLayers && checkedFullSlots);
});

test("fallbacks fill an undersized pool and leave two distinct offers without Cloud Shield", () => {
  const run = new PerkRun(18);
  openOffer(run);
  takeOffer(run, "allIn");
  let foundMixedOffer = false;
  for (let i = 0; i < 16; i++) {
    const offers = openOffer(run);
    const upgrades = offers.filter(id => perkDefinition(id).category !== "fallback");
    assert.equal(new Set(offers).size, offers.length);
    if (upgrades.length === 0) {
      assert.ok(foundMixedOffer);
      assert.deepEqual([...offers].sort(), ["fbScore", "fbStars"]);
      const build = run.build;
      takeOffer(run, "fbStars");
      assert.deepEqual(run.build, build);
      return;
    }
    if (upgrades.length < 3) {
      assert.equal(offers.length, 3);
      foundMixedOffer = true;
    }
    const choice = upgrades.find(id => id !== "shield");
    assert.ok(choice);
    takeOffer(run, choice);
  }
  assert.fail("expected to reach a two-card fallback offer");
});

test("All In leaves the pool after selection even with upgrade slots still open", () => {
  const run = new PerkRun(18);
  openOffer(run);
  takeOffer(run, "allIn");
  assert.equal(run.layer("allIn"), 1);
  for (let i = 0; i < 3; i++) {
    assert.ok(run.build.length < 5);
    assert.ok(!openOffer(run).includes("allIn"));
    assert.equal(run.choose("allIn"), false);
    takeOffer(run);
  }
  assert.equal(run.layer("allIn"), 1);
});

test("All In shields are spent first and neither shield refills across worlds", () => {
  const run = new PerkRun(18);
  openOffer(run);
  takeOffer(run, "allIn");
  openOffer(run);
  takeOffer(run, "shield");
  assert.deepEqual([run.allInCharges, run.shieldCharges], [2, 1]);

  assert.equal(run.consumeShield(), true);
  assert.deepEqual([run.allInCharges, run.shieldCharges], [1, 1]);
  run.observeHeight(4500);
  assert.deepEqual([run.allInCharges, run.shieldCharges], [1, 1]);
  takeOffer(run, run.offers.find(id => id !== "shield"));

  assert.equal(run.consumeShield(), true);
  assert.deepEqual([run.allInCharges, run.shieldCharges], [0, 1]);
  assert.equal(run.consumeShield(), true);
  assert.equal(run.consumeShield(), false);
  run.observeHeight(8999);
  assert.equal(run.shieldCharges, 0);
  takeOffer(run, run.offers.find(id => id !== "shield"));
  run.observeHeight(9000);
  assert.deepEqual([run.allInCharges, run.shieldCharges], [0, 0]);
});

test("fallbacks contain only stars and score even when Cloud Shield is owned", () => {
  const run = new PerkRun(18);
  openOffer(run);
  takeOffer(run, "allIn");
  openOffer(run);
  takeOffer(run, "shield");
  for (let i = 0; i < 16; i++) {
    const offers = openOffer(run);
    if (offers.every(id => perkDefinition(id).category === "fallback")) {
      assert.deepEqual([...offers].sort(), ["fbScore", "fbStars"]);
      const build = run.build;
      takeOffer(run, "fbStars");
      assert.deepEqual(run.build, build);
      return;
    }
    takeOffer(run);
  }
  assert.fail("expected to reach a two-card fallback offer with Cloud Shield owned");
});

const consumableCases = [
  { id: "shield", seed: 1, rerollSeed: 5, spend: (run: PerkRun) => run.consumeShield() },
  { id: "catcher", seed: 0, rerollSeed: 1, spend: (run: PerkRun) => run.consumeCatcher() },
  { id: "airJump", seed: 33, rerollSeed: 2, spend: (run: PerkRun) => run.consumeAirJump() },
] as const;

function takeNextConsumable(run: PerkRun, id: ConsumablePerkId) {
  for (let i = 0; i < 20; i++) {
    if (openOffer(run).includes(id)) {
      takeOffer(run, id);
      return;
    }
    takeOffer(run);
  }
  assert.fail(`expected to draw ${id}`);
}

test("the three consumables gain one per pick, leave both pools at three, and return after spending one", () => {
  for (const { id, seed, spend } of consumableCases) {
    const run = new PerkRun(seed, { rerollTickets: 1 });
    for (const charges of [1, 2, 3]) {
      takeNextConsumable(run, id);
      assert.equal(run.charges(id), charges);
      assert.deepEqual(run.build.filter(card => card.id === id), [{ id, charges }]);
    }
    assert.ok(!openOffer(run).includes(id));
    assert.equal(run.choose(id), false);
    assert.equal(run.reroll(), true);
    assert.ok(!run.offers.includes(id));
    assert.equal(run.choose(id), false);
    takeOffer(run);
    spend(run);
    assert.equal(run.charges(id), 2);
    takeNextConsumable(run, id);
    assert.equal(run.charges(id), 3);
  }
});

test("each consumable starts with one charge when picked as a starting perk and can return in a reroll at zero", () => {
  for (const { id, rerollSeed, spend } of consumableCases) {
    const run = new PerkRun(rerollSeed, { startingPerk: id, rerollTickets: 1 });
    assert.deepEqual(run.build, [{ id, charges: 1 }]);
    spend(run);
    spend(run);
    assert.deepEqual(run.build, [{ id, charges: 0 }]);
    assert.ok(!openOffer(run).includes(id));
    assert.equal(run.reroll(), true);
    assert.ok(run.offers.includes(id));
    takeOffer(run, id);
    assert.equal(run.charges(id), 1);
  }
});

test("a spent consumable still occupies one of the five card slots", () => {
  const run = new PerkRun(0, { startingPerk: "shield" });
  assert.equal(run.consumeShield(), true);
  while (run.build.length < PERKS.maxOwned) {
    const offers = openOffer(run);
    const newKind = offers.find(id => !run.build.some(card => card.id === id));
    takeOffer(run, newKind);
  }
  assert.deepEqual(run.build.find(card => card.id === "shield"), { id: "shield", charges: 0 });
  assert.ok(openOffer(run).every(id => perkDefinition(id).category === "fallback" || run.build.some(card => card.id === id)));
});

test("one seed and the same selections reproduce the full offer sequence", () => {
  function simulate(seed: number) {
    const run = new PerkRun(seed);
    return Array.from({ length: 20 }, (_, index) => {
      const offers = openOffer(run);
      takeOffer(run, offers[index % offers.length]);
      return offers;
    });
  }

  assert.deepEqual(simulate(8712), simulate(8712));
  assert.notDeepEqual(simulate(8712), simulate(8713));
});
