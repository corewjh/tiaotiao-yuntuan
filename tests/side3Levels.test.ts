import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, ENDLESS, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { isEnemy, objectBox } from "../minigame/src/core/objects.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { PORTAL, PortalController } from "../minigame/src/side3/portal.ts";
import { drawPortalBehind, drawPortalFront, portalFlashAlpha } from "../minigame/src/side3/render.ts";
import { auditClimb, buildClimbStage, validatePortalConstraints } from "../tools/levels/design_side3.ts";
import type { PortalStage } from "../tools/levels/design_side3.ts";
import { canvasMock } from "./helpers/canvas.ts";

const data = JSON.parse(readFileSync(new URL("../minigame/subpkg_side3/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: PortalStage[];
};

test("Side 3 levels.json has 4 valid stages (301-304) satisfying all portal layout constraints", () => {
  assert.equal(data.version, 1);
  assert.deepEqual(data.levels.map(l => l.id), [301, 302, 303, 304]);
  assert.deepEqual(data.levels.map(l => l.kind), ["climb", "climb", "climb", "boss"]);

  for (const stage of data.levels) {
    assert.ok(stage.rows.some(r => r[2] === OBJECT.platform && r[3] === MARKER.start));
    assert.ok(stage.rows.some(r => r[2] === OBJECT.platform && r[3] === MARKER.goal));
    validatePortalConstraints(stage);
  }

  // 3-1: only basic portals & normal clouds, hint text, first two exits in-screen
  const s1 = data.levels[0];
  assert.equal(s1.side3?.hintText, "踩漩涡，从同色的云出来");
  assert.ok(s1.hint);
  assert.ok(!s1.rows.some(r => r[2] === OBJECT.spring || r[2] === OBJECT.vanish || r[2] === OBJECT.spike || isEnemy(r[2])));
  for (const pair of s1.side3!.pairs.slice(0, 2)) {
    const rise = s1.rows[pair.entryRow][1] - s1.rows[pair.exitRow][1];
    assert.ok(rise > 0 && rise < VIEW, `3-1 pair ${pair.id} should be in-screen, got ${rise}`);
  }
  assert.ok(s1.rows.filter(r => r[2] === OBJECT.medal).length >= 100);

  // 3-2: cross-screen portals (>= 1 screen) + spring + vanish, with at least one portal-only gap
  const s2 = data.levels[1];
  assert.ok(s2.rows.some(r => r[2] === OBJECT.spring));
  assert.ok(s2.rows.some(r => r[2] === OBJECT.vanish));
  const crossPairs = s2.side3!.pairs.filter(p => s2.rows[p.entryRow][1] - s2.rows[p.exitRow][1] >= VIEW);
  assert.ok(crossPairs.length >= 1, "3-2 must have cross-screen portals");
  const portalOnly = crossPairs.some(p => {
    const entryY = s2.rows[p.entryRow][1], exitY = s2.rows[p.exitRow][1];
    return !s2.rows.some(r => r[2] <= OBJECT.spring && r[1] < entryY && r[1] > exitY);
  });
  assert.ok(portalOnly, "3-2 must have at least one gap passable only via cross-screen portal");
  assert.ok(s2.rows.filter(r => r[2] === OBJECT.medal).length >= 100);

  // 3-3: moving entrances + spikes + patrolling enemies
  const s3 = data.levels[2];
  assert.ok(s3.side3!.pairs.some(p => (p.moveRange ?? 0) > 0));
  assert.ok(s3.rows.some(r => r[2] === OBJECT.spike));
  const enemies303 = s3.rows.filter(r => isEnemy(r[2]));
  assert.equal(enemies303.length, 4);
  for (const [x, , type, param] of enemies303) {
    const span = Math.abs(param - x);
    assert.ok(param > 0, `303 enemy must patrol, got param=${param}`);
    assert.ok(span >= 16 && span <= 40, `303 enemy patrol span ${span} outside [16, 40]`);
    assert.ok(Math.min(x, param) >= 0 && Math.max(x, param) + objectBox(type).width <= VIEW);
  }
  assert.ok(s3.rows.filter(r => r[2] === OBJECT.medal).length >= 100);
});

for (const stage of [1, 2, 3] as const) {
  test(`Side 3 stage ${300 + stage} supports all characters and 100 stars with five safe portal trips`, () => {
    const level = data.levels[stage - 1];
    const plan = buildClimbStage(stage);
    const pairs = level.side3!.pairs;
    assert.equal(pairs.length, 5);
    assert.equal(pairs.filter(pair => level.rows[pair.exitRow][1] >= level.rows[pair.entryRow][1]).length, 2);
    for (const character of Object.values(CHARACTER)) {
      const { report, minBottomClearance, minExitClearance, teleports, crossScreen } = auditClimb(level, plan, undefined, character);
      assert.ok(report.goalReachable && minBottomClearance >= 0 && minExitClearance >= 0);
      assert.ok(report.reachable >= 100);
      assert.equal(teleports, 5);
      assert.equal(crossScreen, stage === 1 ? 0 : 2);
    }
  });
}

test("Side 3 climbing stages (301-303) finish on a 5-cloud goal row with the finish flag at x=52 on the same y", () => {
  for (const level of data.levels.filter(stage => stage.kind === "climb")) {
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

test("Side 3 basic portal visuals are deterministic, cap flash alpha at 0.2, and render hints, links and off-screen arrows", () => {
  assert.equal(portalFlashAlpha(0), 0);
  assert.equal(portalFlashAlpha(PORTAL.flashTicks), PORTAL.flashMaxAlpha);
  assert.ok(portalFlashAlpha(PORTAL.flashTicks) <= 0.2);

  const stage = data.levels[0];
  const world = createWorld(stage.rows);
  const portals = new PortalController(stage.side3!.pairs, world);
  portals.flash = { color: 1, remaining: PORTAL.flashTicks };
  const labels: string[] = [];
  const dashes: number[][] = [];
  let rects = 0;
  const ctx = canvasMock({
    fillText: line => labels.push(line),
    setLineDash: segs => dashes.push([...segs]),
    fillRect: () => { rects++; },
  });
  const firstEntryY = stage.rows[stage.side3!.pairs[0].entryRow][1];
  const camera = firstEntryY - VIEW * 0.7;
  drawPortalBehind(ctx, { panel() {} }, portals, world, camera, 0, {
    x: stage.hint!.x,
    y: stage.hint!.y,
    text: stage.side3!.hintText!,
  });
  drawPortalFront(ctx, portals, world, camera, 0);
  assert.ok(labels.includes("踩漩涡，从同色的云出来"));
  assert.ok(dashes.some(d => d.length > 0));
  assert.ok(rects >= 1);
});
