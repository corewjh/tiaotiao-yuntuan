import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { LevelSession } from "../minigame/src/core/session.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, ENEMY_AI, enemyTierForWorld, stepWorld } from "../minigame/src/core/world.ts";
import { PortalController } from "../minigame/src/side3/portal.ts";
import { drawPortalBehind } from "../minigame/src/side3/render.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("progressive enemy AI tiers: W1-2 classic, W3-4 agile+wave, W5-6 shots (easy slowed), W7-8 swoop dash", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(enemyTierForWorld), [0, 0, 1, 1, 2, 2, 3, 3]);

  const rows: [number, number, number, number][] = [
    [52, 200, OBJECT.platform, MARKER.start],
    [20, 140, OBJECT.firstEnemy, 100],
    [52, 10, OBJECT.platform, MARKER.goal],
  ];

  // Tier 0: classic flat patrol, no shots
  const w0 = createWorld(rows, () => 0.5, null, CHARACTER.white, new LevelSession("normal"), undefined, undefined, 0);
  const e0 = w0.objects[1];
  for (let i = 0; i < 80; i++) {
    w0.player.y = 190; w0.player.py = 190; w0.player.vy = 0; w0.player.state = "rise";
    stepWorld(w0, NO_INPUT);
  }
  assert.equal(e0.y, 140, "W1-2 enemy keeps flat classic Y");
  assert.equal(w0.enemyShots, undefined, "W1-2 enemy never shoots");

  // Tier 1: faster patrol + vertical wave bob
  const w1 = createWorld(rows, () => 0.5, null, CHARACTER.white, new LevelSession("normal"), undefined, undefined, 1);
  const e1 = w1.objects[1];
  let sawWave = false;
  for (let i = 0; i < 20; i++) {
    w1.player.y = 190; w1.player.py = 190; w1.player.vy = 0; w1.player.state = "rise";
    stepWorld(w1, NO_INPUT);
    if (Math.abs(e1.y - 140) > 0.5) sawWave = true;
  }
  assert.ok(sawWave, "W3-4 enemy bobs vertically in a smooth wave");
  assert.equal(w1.enemyShots, undefined, "W3-4 enemy does not shoot yet");

  // Tier 2: telegraphs shotWarn then fires shot; Easy mode slows shot speed
  const w2 = createWorld(rows, () => 0.5, null, CHARACTER.white, new LevelSession("normal"), undefined, undefined, 2);
  const w2Easy = createWorld(rows, () => 0.5, null, CHARACTER.white, new LevelSession("easy"), undefined, undefined, 2);
  const e2 = w2.objects[1];
  let sawWarn = false;
  for (let i = 0; i < 120 && !(w2.enemyShots && w2.enemyShots.length); i++) {
    w2.player.x = 64; w2.player.y = 175; w2.player.py = 175; w2.player.vy = 0; w2.player.state = "rise";
    stepWorld(w2, NO_INPUT);
    if (e2.shotWarn) sawWarn = true;
  }
  assert.ok(sawWarn, "W5-6 enemy telegraphs shotWarn before firing");
  assert.ok(w2.enemyShots && w2.enemyShots.length >= 1, "W5-6 enemy fires energy orb");
  const normSpeed = Math.hypot(w2.enemyShots[0].vx, w2.enemyShots[0].vy);

  for (let i = 0; i < 180 && !(w2Easy.enemyShots && w2Easy.enemyShots.length); i++) {
    w2Easy.player.x = 64; w2Easy.player.y = 175; w2Easy.player.py = 175; w2Easy.player.vy = 0; w2Easy.player.state = "rise";
    stepWorld(w2Easy, NO_INPUT);
  }
  assert.ok(w2Easy.enemyShots && w2Easy.enemyShots.length >= 1);
  const easySpeed = Math.hypot(w2Easy.enemyShots[0].vx, w2Easy.enemyShots[0].vy);
  assert.ok(easySpeed < normSpeed, "easy mode slows enemy orb speed");

  // Invincible player destroys enemy orb harmlessly; vulnerable player takes hurt
  const shot = w2.enemyShots[0];
  w2.player.invincible = 20;
  w2.player.x = shot.x + shot.vx; w2.player.y = shot.y + shot.vy + 4;
  stepWorld(w2, NO_INPUT);
  assert.equal(w2.enemyShots.length, 0, "invincible player clears enemy orb");
  assert.notEqual(w2.player.state, "hurt");

  // Tier 3: triggers swoop dash when falling player nears enemy altitude
  const w3 = createWorld(rows, () => 0.5, null, CHARACTER.white, new LevelSession("normal"), undefined, undefined, 3);
  const e3 = w3.objects[1];
  w3.player.x = 90; w3.player.px = 90;
  w3.player.y = 136; w3.player.py = 132;
  w3.player.state = "fall"; w3.player.vy = 3;
  stepWorld(w3, NO_INPUT);
  assert.equal(e3.dashTicks, ENEMY_AI.dashTicks, "W7-8 enemy triggers horizontal swoop dash");
  assert.equal(e3.direction, 1, "swoops toward player horizontally");
});

test("Side 3 atlas includes all 6 hand-illustrated portal sprites and renderer draws them when present", () => {
  const atlas = JSON.parse(readFileSync(new URL("../minigame/subpkg_side3/atlas_side3_skin.json", import.meta.url), "utf8"));
  for (let c = 0; c < 3; c++) {
    assert.ok(atlas.frames[`s3_portal_in_${c}`], `missing s3_portal_in_${c}`);
    assert.ok(atlas.frames[`s3_portal_out_${c}`], `missing s3_portal_out_${c}`);
  }
  const rows: [number, number, number, number][] = [
    [52, 400, OBJECT.platform, MARKER.start],
    [20, 330, OBJECT.platform, 0],
    [80, 260, OBJECT.platform, 0],
    [52, 10, OBJECT.platform, MARKER.goal],
  ];
  const world = createWorld(rows, () => 0);
  world.camera = 230;
  const portals = new PortalController([{ id: 1, color: 0, entryRow: 1, exitRow: 2 }], world);
  const drawn: string[] = [];
  const art = {
    hasSprite: (k: string) => k.startsWith("s3_portal_"),
    sprite: (_ctx: CanvasRenderingContext2D, k: string) => { drawn.push(k); },
  };
  drawPortalBehind(canvasMock(), art, portals, world, world.camera, 0);
  assert.ok(drawn.includes("s3_portal_in_0") && drawn.includes("s3_portal_out_0"), "draws illustrated portal sprites");
});
