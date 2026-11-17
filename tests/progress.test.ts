import assert from "node:assert/strict";
import test from "node:test";
import { FINAL_LEVEL_ID, missingFinalCrowns, recordClear, restoreProgress } from "../minigame/src/core/progress.ts";
import { scoreOnClear } from "../minigame/src/core/score.ts";

test("only the first stage starts unlocked, and any clear unlocks the next stage", () => {
  const progress = restoreProgress();
  assert.deepEqual(Object.keys(progress).filter(id => progress[Number(id)].unlocked), ["1"]);
  for (const id of [1, 2, 3]) recordClear(progress, id, scoreOnClear(0, 49, 300));
  assert.deepEqual(progress[3], { unlocked: true, cleared: true, collected: false, bestScore: 16900, bestCrowns: 1 });
  assert.equal(progress[4].unlocked, true);
  assert.equal(progress[5].unlocked, false);
});

test("best crowns and best score persist independently across replays and storage round-trips", () => {
  const progress = restoreProgress();
  const best = scoreOnClear(9000, 49, 300);
  recordClear(progress, 1, best);
  assert.equal(progress[1].collected, false);
  recordClear(progress, 1, scoreOnClear(0, 50, 300));
  assert.equal(progress[1].bestCrowns, 3);
  recordClear(progress, 1, scoreOnClear(0, 50, 179));
  recordClear(progress, 1, scoreOnClear(0, 0, 300));
  const restored = restoreProgress(JSON.parse(JSON.stringify(progress)));
  assert.deepEqual(restored, progress);
  assert.deepEqual(restored[1], { unlocked: true, cleared: true, collected: true, bestScore: best.total, bestCrowns: 3 });
});

test("old clear and collection flags migrate to crowns without changing final-stage eligibility", () => {
  const saved = Object.fromEntries(Array.from({ length: FINAL_LEVEL_ID - 1 }, (_, index) => [
    index + 1, { unlocked: true, cleared: true, collected: index !== 10, bestScore: 999 },
  ]));
  const progress = restoreProgress(saved);
  assert.equal(progress[1].bestCrowns, 2);
  assert.equal(progress[11].bestCrowns, 1);
  assert.equal(progress[11].bestScore, 999);
  assert.equal(progress[FINAL_LEVEL_ID].bestCrowns, 0);
  assert.equal(progress[FINAL_LEVEL_ID].unlocked, false);
  assert.equal(restoreProgress({ ...saved, 11: { collected: true } })[FINAL_LEVEL_ID].unlocked, true);
});

test("the final stage stays locked if any earlier stage has only one crown", () => {
  const progress = restoreProgress();
  for (let id = 1; id < FINAL_LEVEL_ID; id++) {
    recordClear(progress, id, scoreOnClear(0, id === 11 ? 49 : 50, 300));
  }
  assert.equal(progress[FINAL_LEVEL_ID - 1].cleared, true);
  assert.equal(progress[11].bestCrowns, 1);
  assert.equal(progress[FINAL_LEVEL_ID].unlocked, false);
  assert.deepEqual(missingFinalCrowns(progress).map(level => level.id), [11]);
  recordClear(progress, 11, scoreOnClear(0, 50, 179));
  assert.equal(progress[11].bestCrowns, 2);
  assert.equal(progress[FINAL_LEVEL_ID].unlocked, true);
  assert.deepEqual(missingFinalCrowns(progress), []);
  assert.equal(restoreProgress(progress)[FINAL_LEVEL_ID].unlocked, true);
});
