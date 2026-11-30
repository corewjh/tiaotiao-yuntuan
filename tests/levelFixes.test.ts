import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../data/levels24.json" with { type: "json" };
import { JUMP, LAND_BASE, LAND_WINDOW, OBJECT, PLATFORM_OFFSET, VIEW } from "../minigame/src/core/constants.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { isEnemy, objectBox } from "../minigame/src/core/objects.ts";
import { playerBox, spawnPlayer, startBounce, stepPlayer } from "../minigame/src/core/player.ts";

function checkReachableEasy(a: readonly number[], b: readonly number[]) {
  const pw = objectBox(0).width;
  const quarter = playerBox(spawnPlayer(0, 0)).width >> 2;
  const ax0 = a[3] > 0 && a[2] <= 3 ? Math.min(a[0], a[3]) : a[0];
  const ax1 = a[3] > 0 && a[2] <= 3 ? Math.max(a[0], a[3]) : a[0];
  const bx0 = b[3] > 0 && b[2] <= 3 ? Math.min(b[0], b[3]) : b[0];
  const bx1 = b[3] > 0 && b[2] <= 3 ? Math.max(b[0], b[3]) : b[0];
  const goingLeft = bx1 < ax0, goingRight = bx0 > ax1;
  const startX = goingLeft ? ax0 + pw / 2 : goingRight ? ax1 + pw / 2 : Math.max(ax0, bx0) + pw / 2;
  const kind = a[2] === OBJECT.spring ? "spring" : a[2] === OBJECT.boost ? "boost" : "rise";
  const bBox = objectBox(b[2]);
  const isBoost = b[2] === OBJECT.boost;

  for (const mode of ["ord", "auto"] as const) {
    const p = spawnPlayer(startX, a[1] + PLATFORM_OFFSET + LAND_BASE);
    startBounce(p, kind);
    let fired = false;
    for (let t = 1; t <= 45; t++) {
      const trig = mode === "auto" && !fired && p.vy > JUMP.double;
      if (trig) fired = true;
      const goalX = bx0 + pw / 2;
      const moveL = p.x > goalX + 4;
      const moveR = p.x < goalX - 4;
      stepPlayer(p, {
        heldL: moveL && t > 1, heldR: moveR && t > 1,
        pressL: moveL && t === 1, pressR: moveR && t === 1,
        pressJump: trig ? (moveL ? "L" : moveR ? "R" : "M") : null,
      }, t);
      if (isBoost) {
        const box = playerBox(p);
        const head = p.y - box.height;
        if (p.y < p.py && p.x > bx0 - quarter && p.x < bx1 + bBox.width + quarter && head > b[1] - 10 && head < b[1] + bBox.height) {
          return true;
        }
      } else if (p.state === "fall" && p.y > b[1] && p.y < b[1] + LAND_WINDOW && p.x > bx0 - quarter && p.x < bx1 + pw + quarter) {
        return true;
      }
      if (p.y > a[1] + 140) break;
    }
  }
  return false;
}

test("Playtest fix 1: all enemies across all 24 mainline levels (including World 7-1 and 7-2) have active patrol spans", () => {
  for (const lv of data.levels) {
    const enemies = lv.rows.filter(r => isEnemy(r[2]));
    for (const e of enemies) {
      assert.ok(e[3] > 0, `L${lv.id} (${lv.world}-${lv.stage}) enemy ${JSON.stringify(e)} should patrol (param > 0)`);
      assert.notEqual(e[3], e[0], `L${lv.id} enemy ${JSON.stringify(e)} patrol endpoint must differ from startX`);
      const w = objectBox(e[2]).width;
      if (lv.id === 19 || lv.id === 20) {
        assert.ok(e[3] + w <= VIEW, `L${lv.id} enemy ${JSON.stringify(e)} patrol stays inside screen width`);
      }
    }
  }
});

test("Playtest fix 2: no non-replay mainline level has an extreme dx >= 80 cross-screen choke point impassable to ordinary/auto-DJ", () => {
  // Specifically verify Skysea 6-1 [101,2296] -> stepping stone [55,2269] -> [8,2242]
  const l16 = data.levels.find(l => l.id === 16)!;
  const stone = l16.rows.find(r => r[0] === 55 && r[1] === 2269 && r[2] === 0);
  assert.ok(stone, "L16 (6-1 Skysea) stepping-stone cloud [55, 2269] exists");
  assert.equal(checkReachableEasy([101, 2296, 0, 0], stone), true);
  assert.equal(checkReachableEasy(stone, [8, 2242, 3, 0]), true);

  for (const lv of data.levels) {
    if (lv.id === 3) continue; // L3 is locked by replay_m33b.json.gz (main-3-boss)
    const autoRise = lv.rows.find(r => r[2] === 0 && r[3] === -4);
    const minClimbY = autoRise ? autoRise[1] : 0;
    const plats = lv.rows.filter(r => [0, 1, 2, 3, 4].includes(r[2]) && r[1] >= minClimbY).sort((a, b) => b[1] - a[1]);
    const ys = [...new Set(plats.map(p => p[1]))].sort((a, b) => b - a);
    for (let i = 0; i < ys.length - 1; i++) {
      const cutY = (ys[i] + ys[i + 1]) / 2;
      const below = plats.filter(p => p[1] > cutY && p[1] <= cutY + 215);
      const above = plats.filter(p => p[1] < cutY && p[1] >= cutY - 120);
      let anyEasy = false;
      let minDx = Infinity;
      for (const a of below) {
        for (const b of above) {
          const ax0 = a[3] > 0 && a[2] <= 3 ? Math.min(a[0], a[3]) : a[0];
          const ax1 = a[3] > 0 && a[2] <= 3 ? Math.max(a[0], a[3]) : a[0];
          const bx0 = b[3] > 0 && b[2] <= 3 ? Math.min(b[0], b[3]) : b[0];
          const bx1 = b[3] > 0 && b[2] <= 3 ? Math.max(b[0], b[3]) : b[0];
          const dx = Math.max(0, bx0 - ax1, ax0 - bx1);
          if (dx < minDx) minDx = dx;
          if (checkReachableEasy(a, b)) anyEasy = true;
        }
      }
      assert.ok(anyEasy || minDx < 80, `L${lv.id} (${lv.world}-${lv.stage}) cutY=${cutY} still has extreme dx=${minDx} choke point`);
    }
  }
});

test("Playtest fix (checkpoint flags): landing on every checkpoint cloud in all 24 mainline levels raises its flag", () => {
  let checked = 0;
  for (const lv of data.levels) {
    const cps = lv.rows.filter(r => r[2] === OBJECT.platform && (r[3] === -2 || r[3] === -3));
    for (const [cx, cy] of cps) {
      const w = createWorld(lv.rows, () => 0.5);
      const p = w.player;
      p.x = p.px = cx + 12;
      p.y = cy - 2;
      p.py = cy - 6;
      p.state = "fall";
      p.vy = 4;
      p.heldGravity = 0;
      w.camera = w.previousCamera = Math.max(w.cameraTop, cy - 60);
      stepWorld(w, NO_INPUT);
      const raised = w.objects.filter(o => o.type === OBJECT.checkpointFlag && o.flagRaisedAt !== null);
      assert.ok(raised.length >= 1, `L${lv.id} (${lv.world}-${lv.stage}) checkpoint [${cx},${cy}] should raise its flag`);
      assert.ok(w.sounds.includes("medal"), `L${lv.id} (${lv.world}-${lv.stage}) checkpoint should chime`);
      checked++;
    }
  }
  assert.ok(checked >= 30, `verified ${checked} checkpoint flags across all 24 levels`);
});
