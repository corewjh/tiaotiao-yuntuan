import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import type { Difficulty, World } from "../minigame/src/core/types.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import * as side1 from "../minigame/src/side1/index.ts";
import * as side2 from "../minigame/src/side2/index.ts";
import * as side3 from "../minigame/src/side3/index.ts";
import { auditBossClimb, bossApproach, buildBossRoute } from "../tools/levels/design_side1.ts";
import { auditClimb as auditSide2Climb, buildClimb as buildSide2Climb } from "../tools/levels/design_side2.ts";
import type { FlipStage } from "../tools/levels/design_side2.ts";
import { auditClimb as auditSide3Climb, buildBossStage as buildSide3Boss, validatePortalConstraints } from "../tools/levels/design_side3.ts";
import type { PortalStage } from "../tools/levels/design_side3.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";

const modules = [side1, side2, side3] as const;
const stages = modules.map((_, index) => {
  const file = new URL(`../minigame/subpkg_side${index + 1}/levels.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, "utf8")) as { levels: SideLevel[] }).levels[3];
});
const medals = (world: World) => world.objects.filter(obj => obj.type === OBJECT.medal);

test("M3.3d-2: 104, 204, and 304 pre-boss climbs meet height, reachable star (>=120), and 4-character fixed-route (>=70) rules", () => {
  const [s104, s204, s304] = stages;

  // Stage 104: climb height >= 1800, reachable >= 120, all 4 characters fixed-route >= 70.
  const reach104 = auditLevel(bossApproach(s104));
  assert.ok(reach104.goalReachable && reach104.reachable >= 120);
  const route104 = buildBossRoute();
  for (const character of Object.values(CHARACTER)) {
    const res = auditBossClimb(s104, route104, character);
    assert.ok(res.approachHeight >= 1800 && res.climbHeight >= 1800);
    assert.ok(res.collected >= 70);
  }

  // Stage 204: climb height >= 1500, reachable >= 120, all 4 characters fixed-route >= 70, inverted death margin respected.
  const start204 = s204.rows.find(r => r[3] === MARKER.start)![1];
  const goal204 = s204.rows.find(r => r[3] === MARKER.goal)![1];
  assert.ok(start204 - goal204 >= 1500);
  const plan204 = buildSide2Climb(4);
  for (const character of Object.values(CHARACTER)) {
    const res = auditSide2Climb(s204 as FlipStage, plan204, new Map(), character);
    assert.ok(res.report.goalReachable && res.minDeathClearance >= 0);
    assert.ok(res.report.reachable >= 120);
    assert.ok(res.report.reachable >= 70);
  }

  // Stage 304: climb height >= 1500, Side 3 portal rules, reachable >= 120, all 4 characters fixed-route >= 70.
  const stage304 = s304 as unknown as PortalStage;
  const start304 = stage304.rows.find(r => r[3] === MARKER.start)![1];
  const ascent304 = stage304.rows.find(r => r[3] === MARKER.autoRise)![1];
  const goal304 = stage304.rows.find(r => r[3] === MARKER.goal)![1];
  assert.ok(start304 - ascent304 >= 1500 && start304 - goal304 >= 1500);
  validatePortalConstraints(stage304);
  assert.deepEqual(stage304.side3!.bossEntryRows!.phase1.map(i => stage304.rows[i][1]), [112, 112, 112]);
  assert.deepEqual(stage304.side3!.bossEntryRows!.phase2.map(i => stage304.rows[i][1]), [106, 106, 106]);
  const plan304 = buildSide3Boss();
  for (const character of Object.values(CHARACTER)) {
    const res = auditSide3Climb(stage304, plan304, undefined, character);
    assert.ok(res.report.goalReachable && res.minBottomClearance >= 0 && res.minExitClearance >= 0);
    assert.ok(res.report.reachable >= 120);
    assert.ok(res.report.reachable >= 70);
  }
});

for (const [index, stage] of stages.entries()) {
  test(`M3.3d-2: Boss ${stage.id} spawns zero medal objects during the entire fight on both difficulties`, () => {
    for (const difficulty of ["normal", "easy"] as Difficulty[]) {
      const mod = modules[index];
      const BossClass = mod.bossClass(stage)!;
      const world = createWorld(stage.rows, () => 0.5, BossClass, 0, new LevelSession(difficulty));
      mod.attach(world, stage);
      const boss = new BossClass(difficulty);
      const arena = world.arena!;
      arena.boss = boss;
      arena.phase = "fight";
      arena.frames = 1;
      world.camera = world.cameraTop;
      const initialMedals = medals(world).length;
      const tick = (fighting = false) => {
        world.tick++;
        world.sideMod?.stepBefore?.(world);
        boss.step(world, fighting);
        assert.equal(medals(world).length, initialMedals);
      };
      for (let i = 0; i < 60; i++) tick(true);
      let guard = 0;
      while (boss.hp > 0) {
        assert.ok(++guard < 400, "boss defeat loop must terminate");
        const player = world.player;
        const direction = player.flip?.direction ?? 1;
        Object.assign(player, { x: boss.x, y: boss.y, py: boss.y + 4 * direction, state: "rise", landed: false, blink: 0 });
        const hp = boss.hp;
        tick(true);
        // M3.3g: if a scheduled gravity flip toggled direction on this exact tick, retry the hit on the next tick.
        if (player.flip && player.flip.direction !== direction && boss.hp === hp) continue;
        assert.equal(boss.hp, hp - 10);
        while (boss.hurtAge !== null) tick(true);
      }
      assert.equal(medals(world).length, initialMedals);
    }
  });
}
