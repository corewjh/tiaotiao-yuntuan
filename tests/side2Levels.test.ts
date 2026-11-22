import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, ENDLESS, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { isEnemy, objectBox } from "../minigame/src/core/objects.ts";
import { auditClimb, auditFlipBackClouds, buildClimb, sharedStageRows } from "../tools/levels/design_side2.ts";
import type { FlipStage } from "../tools/levels/design_side2.ts";

const { levels } = JSON.parse(readFileSync(new URL("../minigame/subpkg_side2/levels.json", import.meta.url), "utf8")) as
  { levels: FlipStage[] };
const climbs = levels.filter(level => level.kind === "climb");
const cloudWidth = objectBox(OBJECT.platform).width;

test("Side 2 climbing stages keep four flip tiers at least a screen and a half apart with paired flip-back clouds", () => {
  assert.deepEqual(climbs.map(({ id }) => id), [201, 202, 203]);
  for (const level of climbs) {
    const start = level.rows.find(row => row[3] === MARKER.start)![1];
    const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
    const flipRows = level.rows.filter(row => row[2] === OBJECT.flipCloud);
    assert.equal(flipRows.length, 5);
    const flipBacks = flipRows.filter(row => row[1] >= goal + VIEW && row[1] <= goal + 2 * VIEW);
    assert.equal(flipBacks.length, 2);
    const centers = flipBacks.map(row => row[0] + cloudWidth / 2);
    assert.ok(centers.some(cx => cx < VIEW / 2) && centers.some(cx => cx > VIEW / 2));
    // Checkpoint sits in the normal leg immediately before the last inverted leg (between 2nd and 3rd flip).
    const firstThree = flipRows.filter(row => row[1] > goal + 2 * VIEW).map(row => row[1]).sort((a, b) => b - a);
    assert.equal(firstThree.length, 3);
    const checkpoint = level.rows.find(row => row[2] === OBJECT.platform && row[3] === MARKER.checkpoint)!;
    assert.ok(checkpoint[1] < firstThree[1] && checkpoint[1] > firstThree[2]);
    const mainFlips = [...firstThree, Math.max(...flipBacks.map(row => row[1]))];
    const bounds = [start, ...mainFlips, goal];
    for (let i = 1; i < bounds.length; i++) assert.ok(bounds[i - 1] - bounds[i] >= 1.5 * VIEW);
    assert.deepEqual(level.rows.filter(row => row[2] !== OBJECT.medal), buildClimb(level.stage).stage.rows);
  }
});

test("Side 2 climbing stages introduce ordinary gaps, spring and vanishing clouds, then spike clouds and enemies", () => {
  const [intro, spring, hazards] = climbs;
  const introTypes = new Set(intro.rows.map(row => row[2]));
  assert.deepEqual(introTypes, new Set([OBJECT.platform, OBJECT.medal, OBJECT.flipCloud, OBJECT.checkpointFlag, OBJECT.finishFlag]));
  assert.ok(intro.hint && intro.hint.y > intro.rows.find(row => row[2] === OBJECT.flipCloud)![1]);
  const { gaps } = buildClimb(1).inverted[0];
  const gapsInLevel = gaps.map(({ y }) => {
    const [left, right] = intro.rows.filter(row => row[1] === y && row[2] === OBJECT.platform).map(row => row[0]);
    return right - left - cloudWidth;
  });
  assert.equal(gapsInLevel[0], 45);
  assert.ok(gapsInLevel.at(-1)! < gapsInLevel[0]);
  assert.ok(spring.rows.some(row => row[2] === OBJECT.spring) && spring.rows.some(row => row[2] === OBJECT.vanish));
  assert.ok(hazards.rows.some(row => row[2] === OBJECT.spike) && hazards.rows.some(row => row[2] === OBJECT.firstEnemy));
});

for (const level of climbs) {
  test(`Side 2 stage ${level.id} clears four flips with 100 stars for all characters and both flip-back clouds are reachable`, () => {
    const plan = buildClimb(level.stage);
    for (const character of Object.values(CHARACTER)) {
      const { flips, minBottomClearance, minDeathClearance, report } = auditClimb(level, plan, new Map(), character);
      assert.equal(flips, 4);
      assert.ok(report.goalReachable && minBottomClearance >= 0 && minDeathClearance >= 0);
      assert.equal(report.reachable, 100);
      assert.equal(report.unreachable.length, 0);
      auditFlipBackClouds(level, plan, character);
    }
  });
}

test("Side 2 stage 203 enemies all patrol within valid spans and bounds", () => {
  const s203 = climbs[2];
  const enemies = s203.rows.filter(row => isEnemy(row[2]));
  assert.equal(enemies.length, 3);
  for (const [x, , type, param] of enemies) {
    const span = Math.abs(param - x);
    assert.ok(param > 0, `expected patrolling enemy param > 0, got ${param}`);
    assert.ok(span >= 16 && span <= 40, `expected patrol span in [16, 40], got ${span}`);
    assert.ok(Math.min(x, param) >= 0 && Math.max(x, param) + objectBox(type).width <= VIEW);
  }
});

test("Side 2 climbing stages (201-203) finish on a 5-cloud goal row with the finish flag at x=52 on the same y", () => {
  for (const level of climbs) {
    const topY = Math.min(...level.rows.map(row => row[1]));
    const goalClouds = level.rows.filter(row => row[2] === OBJECT.platform && row[3] === MARKER.goal);
    assert.equal(goalClouds.length, 5);
    assert.ok(goalClouds.every(row => row[1] === topY));
    assert.deepEqual(goalClouds.map(row => row[0]).sort((a, b) => a - b), [...ENDLESS.spawnXs]);
    const flags = level.rows.filter(row => row[2] === OBJECT.finishFlag);
    assert.equal(flags.length, 1);
    assert.equal(flags[0][0], 52);
    assert.equal(flags[0][1], topY);
  }
});

test("Side 2 stages share at most 15% of rows and have distinct flip-cloud height sets", () => {
  const flipHeights = (level: FlipStage) => {
    const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
    const all = level.rows.filter(row => row[2] === OBJECT.flipCloud).map(row => row[1]).sort((a, b) => b - a);
    if (level.kind === "boss") return all;
    const lower = all.filter(y => y > goal + 2 * VIEW);
    const upper = all.filter(y => y <= goal + 2 * VIEW);
    return [...lower, Math.max(...upper)];
  };
  for (const [index, level] of levels.entries()) {
    const heights = flipHeights(level);
    assert.equal(heights.length, 4);
    const start = level.rows.find(row => row[3] === MARKER.start)![1];
    const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
    const bounds = [start, ...heights, goal];
    for (let i = 1; i < bounds.length; i++) assert.ok(bounds[i - 1] - bounds[i] >= 1.5 * VIEW);

    for (const other of levels.slice(index + 1)) {
      assert.notDeepEqual(heights, flipHeights(other), `${level.id}/${other.id} have identical flip heights`);
      for (const alignStarts of [false, true]) {
        const { shared, eligible } = sharedStageRows(level, other, alignStarts);
        assert.ok(shared <= 0.15 * eligible, `${level.id}/${other.id} share ${shared}/${eligible} rows${alignStarts ? " after aligning starts" : ""}`);
      }
    }
  }
});
