import assert from "node:assert/strict";
import test from "node:test";
import { FINAL_LEVEL_ID, missingFinalCollections, recordClear, restoreProgress } from "../minigame/src/core/progress.ts";
import { scoreOnClear } from "../minigame/src/core/score.ts";

test("only the first stage starts unlocked, and any clear unlocks the next stage", () => {
  const progress = restoreProgress();
  assert.deepEqual(Object.keys(progress).filter(id => progress[Number(id)].unlocked), ["1"]);
  for (const id of [1, 2, 3]) recordClear(progress, id, scoreOnClear(0, 49, 300));
  assert.deepEqual(progress[3], { unlocked: true, cleared: true, collected: false, bestScore: 16900 });
  assert.equal(progress[4].unlocked, true);
  assert.equal(progress[5].unlocked, false);
});

test("collection and best score persist independently across replays and storage round-trips", () => {
  const progress = restoreProgress();
  const best = scoreOnClear(9000, 49, 300);
  recordClear(progress, 1, best);
  assert.equal(progress[1].collected, false);
  recordClear(progress, 1, scoreOnClear(0, 50, 300));
  recordClear(progress, 1, scoreOnClear(0, 0, 300));
  const restored = restoreProgress(JSON.parse(JSON.stringify(progress)));
  assert.deepEqual(restored, progress);
  assert.deepEqual(restored[1], { unlocked: true, cleared: true, collected: true, bestScore: best.total });
});

test("the final stage stays locked until every earlier collection is complete", () => {
  const progress = restoreProgress();
  for (let id = 1; id < FINAL_LEVEL_ID; id++) {
    recordClear(progress, id, scoreOnClear(0, id === 11 ? 49 : 50, 300));
  }
  assert.equal(progress[FINAL_LEVEL_ID - 1].cleared, true);
  assert.equal(progress[FINAL_LEVEL_ID].unlocked, false);
  assert.deepEqual(missingFinalCollections(progress).map(level => level.id), [11]);
  recordClear(progress, 11, scoreOnClear(0, 50, 300));
  assert.equal(progress[FINAL_LEVEL_ID].unlocked, true);
  assert.deepEqual(missingFinalCollections(progress), []);
  assert.equal(restoreProgress(progress)[FINAL_LEVEL_ID].unlocked, true);
});
