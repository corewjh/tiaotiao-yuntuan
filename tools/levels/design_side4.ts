#!/usr/bin/env node
/** M3.5 Chunk 42: Offline procedural designer for the 3 Cloud Song ("云之歌") levels:
 *   401 B · 白云起音 (~80 m, normal clouds only, 0 enemies)
 *   402 G · 高云逐响 (~150 m, normal + spring + vanish clouds, 0 enemies)
 *   403 M · 漫云成曲 (227 m, all 3 cloud types, unchanged from M3.4f)
 *
 * Usage:
 *   node tools/levels/design_side4.ts              -> regenerates 401, 402, 403 into subpkg_side4/levels.json
 *   node tools/levels/design_side4.ts --level 401  -> regenerates only level 401 (or 402 / 403)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  CHARACTER, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET, VIEW,
} from "../../minigame/src/core/constants.ts";
import { objectBox } from "../../minigame/src/core/objects.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import type { CharacterId, InputSnapshot } from "../../minigame/src/core/types.ts";
import { mulberry32 } from "../../minigame/src/music/index.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { auditLevel } from "./star_reach.ts";

const SIDE4_DIR = new URL("../../minigame/subpkg_side4/", import.meta.url);
const OUT_LEVELS = new URL("levels.json", SIDE4_DIR);

const CLOUD_BOX = objectBox(OBJECT.platform); // 24x9
const STAR_BOX = objectBox(OBJECT.medal);

export interface Side4MusicBoxLevelMeta {
  readonly mode: "musicbox";
  readonly startY: number;
  readonly goalY: number;
  readonly mainPathRows: readonly number[];
  readonly sections: {
    readonly widePlatformRows: readonly number[];
    readonly vanishChainRows: readonly number[];
    readonly springChainRows: readonly number[];
  };
}

/**
 * Simulates steering from cloud 0 -> 1 -> ... -> N-1 -> goal with NO double jumps (pressJump always null)
 * using the production fixed-step World engine. Verifies every step is reachable, never falls below camera,
 * and takes zero damage along the main path for the given character.
 */
export function verifyNoDoubleJumpRoute(
  rows: readonly (readonly number[])[],
  mainPathRows: readonly number[],
  character: CharacterId = CHARACTER.white,
): { readonly cleared: boolean; readonly maxVisited: number; readonly damageTaken: boolean; readonly fellOut: boolean } {
  const world = createWorld(rows, () => 0, null, character);
  const targets = mainPathRows.map(idx => {
    const [x, y] = rows[idx];
    return { x: x + CLOUD_BOX.width / 2, y, rowIndex: idx };
  });
  const goalY = Math.min(...rows.filter(r => r[3] === MARKER.goal).map(r => r[1]));
  let nextIdx = 1;
  let maxVisited = 0;
  let damageTaken = false;
  let fellOut = false;

  for (let tick = 0; tick < 3600; tick++) {
    const target = nextIdx < targets.length ? targets[nextIdx] : { x: 64, y: goalY };
    const dx = target.x - world.player.x;
    const heldL = dx < -2;
    const heldR = dx > 2;
    const input: InputSnapshot = {
      heldL,
      heldR,
      pressL: heldL && world.player.vx >= 0,
      pressR: heldR && world.player.vx <= 0,
      pressJump: null,
    };
    const prevLives = world.lives;
    stepWorld(world, input);

    if (world.sounds.includes("hurt") || world.sounds.includes("death") || world.lives < prevLives) {
      damageTaken = true;
      if (world.lives < prevLives) fellOut = true;
      break;
    }
    if (world.player.landed) {
      while (nextIdx < targets.length) {
        const t = targets[nextIdx];
        if (Math.abs(world.player.y - (t.y + PLATFORM_OFFSET + LAND_BASE)) <= 2
          && Math.abs(world.player.x - t.x) <= CLOUD_BOX.width / 2 + 6) {
          maxVisited = Math.max(maxVisited, nextIdx);
          nextIdx++;
        } else {
          break;
        }
      }
    }
    if (world.result === "finishing" || world.result === "clear") {
      return { cleared: true, maxVisited, damageTaken, fellOut };
    }
  }
  return { cleared: false, maxVisited, damageTaken, fellOut };
}

type CloudKind = "normal" | "vanish" | "spring";
interface StepSpec {
  readonly kind: CloudKind;
  readonly dyFromPrev: number;
  readonly section?: "wide" | "vanish" | "spring";
  readonly checkpoint?: number;
}

interface MainNode {
  x: number;
  y: number;
  type: number;
  marker: number;
  section?: "wide" | "vanish" | "spring";
}

function finalizeMusicBoxLevel(
  levelId: number,
  stage: number,
  specs: readonly StepSpec[],
  rng: () => number,
  starTarget: number,
) {
  const goalY = 128;
  const minX = 6;
  const maxX = VIEW - CLOUD_BOX.width - 6; // 98
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  const totalSpan = specs.reduce((s, item) => s + item.dyFromPrev, 0);
  const topCloudY = goalY + 38;
  const startY = topCloudY + totalSpan;

  const mainNodes: MainNode[] = [];
  const extraClouds: { x: number; y: number; type: number; section?: "wide" }[] = [];
  let curY = startY;
  let curX = Math.round((minX + maxX) / 2);
  let dir = 1;

  for (let i = 0; i < specs.length; i++) {
    const item = specs[i];
    if (i > 0) {
      curY -= item.dyFromPrev;
      const stepX = item.section === "vanish" || item.section === "spring" ? randInt(16, 36) : randInt(18, 42);
      let nextX = curX + dir * stepX;
      if (nextX < minX || nextX > maxX) {
        dir = -dir;
        nextX = curX + dir * stepX;
      }
      if (rng() < 0.25) dir = -dir;
      curX = Math.max(minX, Math.min(maxX, Math.round(nextX)));
    }
    const type = item.kind === "vanish" ? OBJECT.vanish : item.kind === "spring" ? OBJECT.spring : OBJECT.platform;
    const marker = i === 0 ? MARKER.start : (item.checkpoint ?? 0);

    // Wide normal cloud platform: 4 evenly spaced clouds across the width on the same y.
    if (item.section === "wide") {
      const shelfCount = 4;
      const shelfXs = Array.from(
        { length: shelfCount },
        (_, k) => Math.round(minX + k * ((maxX - minX) / (shelfCount - 1))),
      );
      let bestX = shelfXs[0];
      for (const sx of shelfXs) {
        if (Math.abs(sx - curX) < Math.abs(bestX - curX)) bestX = sx;
      }
      curX = bestX;
      mainNodes.push({ x: curX, y: curY, type: OBJECT.platform, marker, section: "wide" });
      for (const sx of shelfXs) {
        if (sx !== curX) extraClouds.push({ x: sx, y: curY, type: OBJECT.platform, section: "wide" });
      }
      continue;
    }

    mainNodes.push({ x: curX, y: curY, type, marker, section: item.section });
  }

  // Validate LEVELS.md spacing rules on the generated main path before placing stars.
  for (let i = 1; i < mainNodes.length; i++) {
    const prev = mainNodes[i - 1];
    const cur = mainNodes[i];
    const dy = prev.y - cur.y;
    const dx = Math.abs(cur.x - prev.x);
    const maxDy = prev.type === OBJECT.spring ? 96 : 68;
    if (dy <= 0 || dy > maxDy || dx > 60) {
      throw new Error(`Level ${levelId} spacing violation at step ${i}: dy=${dy} (max ${maxDy}), dx=${dx}`);
    }
  }

  const baseRows: number[][] = [];
  for (const c of mainNodes) {
    baseRows.push([c.x, c.y, c.type, c.marker]);
    if (c.marker === MARKER.checkpoint || c.marker === MARKER.upperCheckpoint) {
      baseRows.push([c.x + 2, c.y + 1, OBJECT.checkpointFlag, 0]);
    }
  }
  for (const c of extraClouds) {
    baseRows.push([c.x, c.y, c.type, 0]);
  }
  for (const gx of [4, 28, 52, 76, 100]) baseRows.push([gx, goalY, OBJECT.platform, MARKER.goal]);
  baseRows.push([52, goalY, OBJECT.finishFlag, 0]);

  const routeCandidates: number[][] = [];
  for (let i = 0; i < mainNodes.length; i++) {
    const cur = mainNodes[i];
    const cx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2, cur.x + Math.floor((CLOUD_BOX.width - STAR_BOX.width) / 2)));
    routeCandidates.push([cx, cur.y - 14, OBJECT.medal, 0]);
    if (i < mainNodes.length - 1) {
      const nxt = mainNodes[i + 1];
      const mx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2,
        Math.round((cur.x + nxt.x) / 2 + (CLOUD_BOX.width - STAR_BOX.width) / 2)));
      const my = Math.round((cur.y + nxt.y) / 2) - 8;
      routeCandidates.push([mx, my, OBJECT.medal, 0]);
    }
  }

  const starEdit = designLevelStars({ id: levelId, rows: baseRows }, 12, auditLevel, routeCandidates, starTarget);
  const withStars = applyOverlay({ id: levelId, rows: baseRows }, starEdit);
  const finalRows = withStars.rows;

  const findRow = (x: number, y: number, type: number, marker: number) => {
    const idx = finalRows.findIndex(r => r[0] === x && r[1] === y && r[2] === type && r[3] === marker);
    if (idx < 0) throw new Error(`Level ${levelId} failed to resolve cloud at (${x}, ${y}, type=${type})`);
    return idx;
  };

  const mainPathRows = mainNodes.map(c => findRow(c.x, c.y, c.type, c.marker));
  const widePlatformRows = [
    ...mainNodes.filter(c => c.section === "wide").map(c => findRow(c.x, c.y, c.type, c.marker)),
    ...extraClouds.filter(c => c.section === "wide").map(c => findRow(c.x, c.y, c.type, 0)),
  ].sort((a, b) => a - b);
  const vanishChainRows = mainNodes.filter(c => c.section === "vanish").map(c => findRow(c.x, c.y, c.type, c.marker));
  const springChainRows = mainNodes.filter(c => c.section === "spring").map(c => findRow(c.x, c.y, c.type, c.marker));

  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const check = verifyNoDoubleJumpRoute(finalRows, mainPathRows, ch);
    if (!check.cleared || check.damageTaken || check.fellOut) {
      throw new Error(`Level ${levelId} no-double-jump check failed for char ${ch}: ${JSON.stringify(check)}`);
    }
  }
  const reach = auditLevel({ id: levelId, rows: finalRows });
  if (!reach.goalReachable || reach.unreachable.length > 0) {
    throw new Error(`Level ${levelId} star audit failed: ${reach.reachable}/${reach.total}, goal=${reach.goalReachable}, unreachable=${reach.unreachable.length}`);
  }

  const side4: Side4MusicBoxLevelMeta = {
    mode: "musicbox",
    startY,
    goalY,
    mainPathRows,
    sections: {
      widePlatformRows,
      vanishChainRows,
      springChainRows,
    },
  };

  const totalClouds = finalRows.filter(r => r[2] === OBJECT.platform || r[2] === OBJECT.vanish || r[2] === OBJECT.spring).length;
  return {
    level: {
      id: levelId,
      stage,
      kind: "climb" as const,
      rows: finalRows,
      side4,
    },
    stats: {
      height: startY - goalY,
      totalClouds,
      mainCount: mainPathRows.length,
      widePlatformCount: widePlatformRows.length,
      vanishCount: vanishChainRows.length,
      springCount: springChainRows.length,
      reachableStars: reach.reachable,
      totalStars: reach.total,
    },
  };
}

/**
 * M3.5 Chunk 42: Level 401 "B · 白云起音" — normal clouds only, ~80 m (~800 units), 0 enemies. TODO(verify)
 */
export function buildLevel401() {
  const levelId = 401;
  const rng = mulberry32(levelId * 10000 + 2026);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const specs: StepSpec[] = [];
  const pushSteps = (count: number, dyLo: number, dyHi: number) => {
    for (let i = 0; i < count; i++) specs.push({ kind: "normal", dyFromPrev: randInt(dyLo, dyHi) });
  };

  specs.push({ kind: "normal", dyFromPrev: 0 });
  pushSteps(5, 38, 44);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 43), section: "wide" });
  pushSteps(3, 38, 43);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 43), checkpoint: MARKER.checkpoint });
  pushSteps(9, 38, 44);

  return finalizeMusicBoxLevel(levelId, 1, specs, rng, 50);
}

/**
 * M3.5 Chunk 42: Level 402 "G · 高云逐响" — normal + vanish + spring clouds, ~150 m (~1500 units), 0 enemies. TODO(verify)
 */
export function buildLevel402() {
  const levelId = 402;
  const rng = mulberry32(levelId * 10000 + 2026);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const specs: StepSpec[] = [];
  const pushSteps = (count: number, kind: CloudKind, dyLo: number, dyHi: number, section?: "wide" | "vanish" | "spring") => {
    for (let i = 0; i < count; i++) specs.push({ kind, dyFromPrev: randInt(dyLo, dyHi), section });
  };

  specs.push({ kind: "normal", dyFromPrev: 0 });
  pushSteps(6, "normal", 36, 44);
  specs.push({ kind: "normal", dyFromPrev: randInt(36, 42), section: "wide" });
  pushSteps(3, "normal", 36, 42);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.checkpoint });
  pushSteps(4, "vanish", 34, 42, "vanish");
  pushSteps(3, "normal", 36, 42);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.upperCheckpoint });
  pushSteps(1, "spring", 36, 42, "spring");
  pushSteps(3, "spring", 76, 86, "spring");
  specs.push({ kind: "normal", dyFromPrev: randInt(74, 84) });
  pushSteps(8, "normal", 38, 44);

  return finalizeMusicBoxLevel(levelId, 2, specs, rng, 65);
}

/**
 * Level 403 "M · 漫云成曲" (227 m, unchanged byte-for-byte from M3.4f Chunk 27).
 */
export function buildLevel403() {
  const levelId = 403;
  const rng = mulberry32(levelId * 10000 + 2026);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const specs: StepSpec[] = [];
  const pushSteps = (count: number, kind: CloudKind, dyLo: number, dyHi: number, section?: "wide" | "vanish" | "spring") => {
    for (let i = 0; i < count; i++) {
      specs.push({ kind, dyFromPrev: randInt(dyLo, dyHi), section });
    }
  };

  specs.push({ kind: "normal", dyFromPrev: 0 });
  pushSteps(8, "normal", 36, 44);
  specs.push({ kind: "normal", dyFromPrev: randInt(36, 42), section: "wide" });
  pushSteps(2, "normal", 36, 42);
  pushSteps(6, "normal", 38, 46);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.checkpoint });
  pushSteps(6, "vanish", 34, 42, "vanish");
  specs.push({ kind: "normal", dyFromPrev: randInt(34, 40) });
  pushSteps(7, "normal", 38, 46);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.upperCheckpoint });
  specs.push({ kind: "spring", dyFromPrev: randInt(36, 42), section: "spring" });
  pushSteps(4, "spring", 76, 86, "spring");
  specs.push({ kind: "normal", dyFromPrev: randInt(74, 84) });
  pushSteps(11, "normal", 38, 45);

  return finalizeMusicBoxLevel(levelId, 3, specs, rng, 80);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const levelFlagIdx = process.argv.indexOf("--level");
  const singleLevel = levelFlagIdx >= 0 ? Number(process.argv[levelFlagIdx + 1]) : undefined;

  const existing = JSON.parse(readFileSync(OUT_LEVELS, "utf8")) as {
    version: number;
    levels: { id: number; stage: number; kind: string; rows: number[][]; side4?: unknown }[];
  };
  const byId = new Map(existing.levels.map(l => [l.id, l]));

  const builders: readonly [number, () => ReturnType<typeof buildLevel401>][] = [
    [401, buildLevel401],
    [402, buildLevel402],
    [403, buildLevel403],
  ];

  for (const [id, fn] of builders) {
    if (singleLevel && singleLevel !== id) continue;
    const built = fn();
    byId.set(built.level.id, built.level);
    console.log(
      `Built level ${id}: height=${built.stats.height} (~${Math.floor(built.stats.height / 10)}m), `
      + `clouds=${built.stats.totalClouds} (main=${built.stats.mainCount}, wide=${built.stats.widePlatformCount}, `
      + `vanish=${built.stats.vanishCount}, spring=${built.stats.springCount}), `
      + `stars=${built.stats.reachableStars}/${built.stats.totalStars}`,
    );
  }

  const ordered = [401, 402, 403].map(id => byId.get(id)).filter((l): l is NonNullable<typeof l> => Boolean(l));
  writeFileSync(OUT_LEVELS, `${JSON.stringify({ version: 1, levels: ordered })}\n`);
}
