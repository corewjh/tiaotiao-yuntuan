import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { auditClimb, buildClimb, sharedStageRows } from "../tools/levels/design_side2.ts";
import type { FlipStage } from "../tools/levels/design_side2.ts";

const { levels } = JSON.parse(readFileSync(new URL("../minigame/subpkg_side2/levels.json", import.meta.url), "utf8")) as
  { levels: FlipStage[] };
const climbs = levels.filter(level => level.kind === "climb");
const cloudWidth = objectBox(OBJECT.platform).width;

test("Side 2 climbing stages keep four flip clouds at least a screen and a half apart", () => {
  assert.deepEqual(climbs.map(({ id }) => id), [201, 202, 203]);
  for (const level of climbs) {
    const start = level.rows.find(row => row[3] === MARKER.start)![1];
    const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
    const flips = level.rows.filter(row => row[2] === OBJECT.flipCloud).map(row => row[1]);
    assert.equal(flips.length, 4);
    const bounds = [start, ...flips, goal];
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
  test(`Side 2 stage ${level.id} clears four flips with 100 stars and never crosses the inverted top edge`, () => {
    const { flips, minTopClearance, cameraBounces, report } = auditClimb(level, buildClimb(level.stage));
    assert.equal(flips, 4);
    assert.ok(report.goalReachable && minTopClearance >= 0);
    assert.ok(cameraBounces.every(count => count >= 2));
    assert.equal(report.reachable, 100);
    assert.equal(report.unreachable.length, 0);
  });
}

test("Side 2 stages share at most 15% of rows and have distinct flip-cloud height sets", () => {
  const flipHeights = (level: FlipStage) => level.rows.filter(row => row[2] === OBJECT.flipCloud)
    .map(row => row[1]).sort((a, b) => b - a);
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
