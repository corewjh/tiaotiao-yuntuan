import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { isEnemy } from "../minigame/src/core/objects.ts";
import {
  isDevOnlySideStage, nextSideLevel, recordSideClear, restoreSideProgress, visibleSideStageIds,
} from "../minigame/src/core/sideChapters.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { CloudMusicPlayer, NEUTRAL_CLOUD_COLOR } from "../minigame/src/music/index.ts";
import type { MusicHost } from "../minigame/src/music/index.ts";
import { showsDevTools } from "../minigame/src/platform/devTools.ts";
import type { SideLevel } from "../minigame/src/platform/side.ts";
import { createMusicBoxPlayMod } from "../minigame/src/side4/musicBoxPlay.ts";
import type { MusicBoxLevelMeta } from "../minigame/src/side4/musicBoxPlay.ts";
import { buildLevel403, verifyNoDoubleJumpRoute } from "../tools/levels/design_side4.ts";
import { auditLevel } from "../tools/levels/star_reach.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawSideHub, drawSideMenu, sideActionAt } = await import("../minigame/src/scenes/side.ts");
Reflect.deleteProperty(globalThis, "wx");

const side4Levels = JSON.parse(readFileSync(new URL("../minigame/subpkg_side4/levels.json", import.meta.url), "utf8")) as {
  version: number;
  levels: SideLevel[];
};
const level403 = side4Levels.levels.find(entry => entry.id === 403)!;
const meta403 = level403.side4 as MusicBoxLevelMeta;

test("M3.4f Chunk 27: 403 is procedurally generated (~2300 height, normal/vanish/spring only, zero enemies, 3 test scenes) and passes all level rules", () => {
  assert.ok(level403, "level 403 must exist in subpkg_side4/levels.json");
  assert.equal(level403.stage, 3);
  assert.equal(level403.kind, "climb");
  assert.equal(meta403.mode, "musicbox");

  // Reproducible byte-for-byte from design_side4.ts
  const rebuilt = buildLevel403().level;
  assert.equal(JSON.stringify(rebuilt), JSON.stringify(level403));

  // Height close to 401 (~2300 units)
  const startRow = level403.rows.find(r => r[2] === OBJECT.platform && r[3] === MARKER.start)!;
  const goalRows = level403.rows.filter(r => r[2] === OBJECT.platform && r[3] === MARKER.goal);
  assert.ok(startRow);
  assert.equal(goalRows.length, 5);
  const height = startRow[1] - goalRows[0][1];
  assert.ok(height >= 2150 && height <= 2450, `403 height ${height} should be ~2300`);

  // Only normal/vanish/spring clouds (+ flags/stars), zero enemies, zero spikes/boosts/rings
  const allowedTypes = new Set<number>([
    OBJECT.platform, OBJECT.vanish, OBJECT.spring, OBJECT.checkpointFlag, OBJECT.medal, OBJECT.finishFlag,
  ]);
  for (const row of level403.rows) {
    assert.ok(!isEnemy(row[2]), `403 must not contain enemies (found type ${row[2]})`);
    assert.ok(allowedTypes.has(row[2]), `403 uses disallowed object type ${row[2]}`);
  }

  // LEVELS.md spacing rules along mainPathRows: dy <= 68 (<= 96 after spring), |dx| <= 60
  const mainRows = meta403.mainPathRows!;
  assert.ok(mainRows.length >= 40);
  for (let i = 1; i < mainRows.length; i++) {
    const prev = level403.rows[mainRows[i - 1]];
    const cur = level403.rows[mainRows[i]];
    const dy = prev[1] - cur[1];
    const dx = Math.abs(cur[0] - prev[0]);
    const maxDy = prev[2] === OBJECT.spring ? 96 : 68;
    assert.ok(dy > 0 && dy <= maxDy, `step ${i}: dy=${dy} exceeds max ${maxDy}`);
    assert.ok(dx <= 60, `step ${i}: dx=${dx} exceeds 60`);
  }

  // Three intentional test scenes: wide normal shelf, consecutive vanish chain, consecutive spring chain
  const wideRows = meta403.sections!.widePlatformRows!;
  const vanishRows = meta403.sections!.vanishChainRows!;
  const springRows = meta403.sections!.springChainRows!;
  assert.ok(wideRows.length >= 3, "must have a wide normal cloud platform");
  const wideY = level403.rows[wideRows[0]][1];
  assert.ok(wideRows.every(r => level403.rows[r][2] === OBJECT.platform && level403.rows[r][1] === wideY));
  assert.ok(vanishRows.length >= 4, "must have consecutive vanishing clouds");
  assert.ok(vanishRows.every(r => level403.rows[r][2] === OBJECT.vanish));
  assert.ok(springRows.length >= 4, "must have consecutive springs");
  assert.ok(springRows.every(r => level403.rows[r][2] === OBJECT.spring));

  // Clearable without double jump for all 4 characters and passes star reachability audit
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const route = verifyNoDoubleJumpRoute(level403.rows, mainRows, ch);
    assert.equal(route.cleared, true, `char ${ch} failed 403 no-double-jump route`);
    assert.equal(route.damageTaken, false);
    assert.equal(route.fellOut, false);
  }
  const audit = auditLevel({ id: 403, rows: level403.rows });
  assert.equal(audit.goalReachable, true);
  assert.equal(audit.unreachable.length, 0);
});

test("M3.4f Chunk 27: 403 entry is hidden in release builds (showsDevTools), visible in develop/trial, excluded from progress/stars/unlocks, and uses neutral clouds", () => {
  // Release vs develop/trial visibility via showsDevTools
  const releaseFlag = showsDevTools("release", false);
  const trialFlag = showsDevTools("trial", false);
  const devFlag = showsDevTools("develop", false);
  assert.equal(releaseFlag, false);
  assert.equal(trialFlag, true);
  assert.equal(devFlag, true);

  assert.deepEqual([...visibleSideStageIds(4, releaseFlag)], [401, 402]);
  assert.deepEqual([...visibleSideStageIds(4, trialFlag)], [401, 402, 403]);
  assert.deepEqual([...visibleSideStageIds(4, devFlag)], [401, 402, 403]);
  assert.equal(isDevOnlySideStage(403), true);

  // Stage menu hides row 3 (403) in release and shows it in develop/trial
  const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawSideMenu>[1];
  const progress4 = restoreSideProgress({}, 4);
  const releaseLabels: string[] = [];
  const devLabels: string[] = [];
  drawSideMenu(canvasMock({ fillText: t => releaseLabels.push(t) }), art, true, 0, progress4, null, 4, releaseFlag);
  drawSideMenu(canvasMock({ fillText: t => devLabels.push(t) }), art, true, 0, progress4, null, 4, devFlag);
  assert.ok(!releaseLabels.some(t => t.includes("音乐盒")), "release stage menu must not show 403");
  assert.ok(devLabels.includes("3 · 音乐盒"), "dev/trial stage menu must show 403");
  assert.equal(sideActionAt(384, 565, true, 4, releaseFlag), undefined);
  assert.equal(sideActionAt(384, 565, true, 4, devFlag), 403);

  // Side hub completion counts only 401 & 402 (never 403); nextSideLevel after 402 is null
  const hubLabels: string[] = [];
  const state = (chapter: 1 | 2 | 3 | 4) => ({ unlocked: chapter === 4, progress: restoreSideProgress({}, chapter) });
  drawSideHub(canvasMock({ fillText: t => hubLabels.push(t) }), art, state, true);
  assert.ok(hubLabels.includes("已通 0/2"), "Side 4 completion denominator must stay 2 (excluding 403)");
  assert.equal(nextSideLevel(progress4, 402), null);
  recordSideClear(progress4, 403, { crowns: 3, total: 99999 });
  assert.equal(progress4[403], undefined);

  // Neutral cloud coloring by default (not bound to pitch)
  const host: MusicHost = {
    createWebAudioContext: () => null,
    createInnerAudioContext: () => ({
      src: "", volume: 1, play() {}, stop() {}, onEnded() {}, onError() {},
    }),
    readSampleBinary: () => null,
  };
  const player = new CloudMusicPlayer(host, { sampleDir: "subpkg_side4/samples", isMusicEnabled: () => true });
  const world = createWorld(level403.rows);
  const mod = createMusicBoxPlayMod(world, level403, player, () => true, true);
  const tints: unknown[] = [];
  const drawn = mod.drawCloud?.(
    canvasMock(),
    { sprite: (_c: unknown, _k: string, _x: number, _y: number, _w: unknown, _h: unknown, eff: unknown) => tints.push(eff) },
    world.objects[meta403.mainPathRows![0]],
    100,
    100,
  );
  assert.equal(drawn, true);
  assert.deepEqual(tints, [NEUTRAL_CLOUD_COLOR.rgb]);
  player.dispose();
});
