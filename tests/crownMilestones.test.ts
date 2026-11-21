import assert from "node:assert/strict";
import test from "node:test";
import { CROWN_MILESTONES, grantCrownMilestones } from "../minigame/src/core/crownMilestones.ts";
import { LEVELS } from "../minigame/src/core/levels.ts";
import { recordClear, restoreProgress } from "../minigame/src/core/progress.ts";

function progressAt(total: number) {
  return restoreProgress(Object.fromEntries(LEVELS.map((level, index) =>
    [level.id, { bestCrowns: Math.min(3, Math.max(0, total - index * 3)) }])));
}

test("each reward unlocks at its exact cumulative crown threshold and is granted once", () => {
  assert.deepEqual(CROWN_MILESTONES.map(reward => reward.crowns), [10, 30, 50, 72]);
  const owned = ["another-cosmetic"];
  for (const reward of CROWN_MILESTONES) {
    assert.deepEqual(grantCrownMilestones(progressAt(reward.crowns - 1), owned), []);
    assert.deepEqual(grantCrownMilestones(progressAt(reward.crowns), owned), [reward]);
    assert.deepEqual(grantCrownMilestones(progressAt(reward.crowns), owned), []);
  }
  assert.deepEqual(owned, ["another-cosmetic", ...CROWN_MILESTONES.map(reward => reward.id)]);
});

test("legacy clears and collections count toward backfill, and a replay only adds improved crowns", () => {
  const progress = restoreProgress({ 1: { cleared: true }, 2: { collected: true },
    3: { collected: true }, 4: { bestCrowns: 3 }, 5: { collected: true } });
  const owned: string[] = [];
  assert.deepEqual(grantCrownMilestones(progress, owned), [CROWN_MILESTONES[0]]);
  recordClear(progress, 4, { crowns: 1, total: 1000 });
  assert.equal(progress[4].bestCrowns, 3);
  assert.deepEqual(grantCrownMilestones(progress, owned), []);
  assert.deepEqual(grantCrownMilestones(progressAt(72), owned), CROWN_MILESTONES.slice(1));
  assert.equal(owned.length, 4);
});
