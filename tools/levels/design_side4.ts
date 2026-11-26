#!/usr/bin/env node
/** M3.6e Chunk 66: Equal-height offline procedural designer for the 3 Cloud Song ("云之歌") pure-creation levels:
 *   401 B · 白云起音（八音盒） (~229 m, height 2287, normal clouds only, 5 phrase clouds + 1 mood cloud)
 *   402 G · 高云逐响（马林巴） (~229 m, height 2287, normal + vanish + spring clouds, 5 phrase clouds + 1 mood cloud)
 *   403 M · 漫云成曲（竖琴）   (~229 m, height 2287, normal + vanish + spring clouds, 5 phrase clouds + 1 mood cloud)
 *
 * Every climbing row has 2-3 clouds with strictly distinct pentatonic degrees (0..4) written directly into
 * level metadata (`side4.cloudDegrees`), subtle pitch-ordered vertical stagger (<= 8 design px = 1 world unit),
 * balanced degree distribution (deviation <= ±20%), and full per-cloud no-double-jump reachability across all 4 characters.
 * All design parameters are marked TODO(verify).
 *
 * Usage:
 *   node tools/levels/design_side4.ts              -> regenerates 401, 402, 403 into subpkg_side4/levels.json
 *   node tools/levels/design_side4.ts --level 401  -> regenerates only level 401 (or 402 / 403)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  CHARACTER, JUMP, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET, TAKEOFF_SPEED_FRAMES, VIEW,
} from "../../minigame/src/core/constants.ts";
import { objectBox } from "../../minigame/src/core/objects.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import type { CharacterId, InputSnapshot } from "../../minigame/src/core/types.ts";
import { mulberry32 } from "../../minigame/src/music/index.ts";
import { auditLevel } from "./star_reach.ts";

const SIDE4_DIR = new URL("../../minigame/subpkg_side4/", import.meta.url);
const OUT_LEVELS = new URL("levels.json", SIDE4_DIR);

const CLOUD_BOX = objectBox(OBJECT.platform); // 24x9
/**
 * M3.6 Chunk 58: integer world-unit upward stagger by degree (0..2 -> 0, 3..4 -> -1 world unit = -8 design px <= 8 px).
 * Keeps every level coordinate strictly integer so star_reach.ts and fixed-step physics stay exact. TODO(verify)
 */
export function degreeStaggerUnits(deg: number): number {
  return deg >= 3 ? 1 : 0;
}
/** M3.6 Chunk 58: horizontal lanes guaranteeing zero overlap (cloud width = 24) and guaranteed single-jump reach. TODO(verify) */
const TWO_CLOUD_LANES: readonly (readonly [number, number])[] = [[14, 30], [70, 86]];
const THREE_CLOUD_LANES: readonly (readonly [number, number])[] = [[6, 16], [48, 56], [88, 98]];

export interface Side4MusicBoxLevelMeta {
  readonly mode: "musicbox";
  readonly startY: number;
  readonly goalY: number;
  readonly mainPathRows: readonly number[];
  /** M3.6 Chunk 58: ordered climbing rows (bottom to top), each holding 2-3 choice clouds or 1 solo special cloud. */
  readonly climbRows: readonly (readonly number[])[];
  /** M3.6 Chunk 58: generator-assigned pentatonic degree (0..4) per row index (-1 for non-pitch / special rows). */
  readonly cloudDegrees: readonly number[];
  /** M3.6b Chunk 62: row indices of solo glowing phrase clouds (401: 3, 402/403: 4). TODO(verify) */
  readonly phraseCloudRows: readonly number[];
  /** M3.6b Chunk 63: row indices of solo mood-switch clouds (populated in Chunk 63). TODO(verify) */
  readonly moodCloudRows?: readonly number[];
  readonly sections: {
    readonly widePlatformRows: readonly number[];
    readonly vanishChainRows: readonly number[];
    readonly springChainRows: readonly number[];
  };
}

/**
 * Legacy single-route verifier kept for compatibility: verifies a connected route from start to goal with NO double jumps.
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

/**
 * Tests via the real fixed-step World engine whether bouncing off `srcRowIndex` can reach `dstRowIndex`
 * (or the goal line when `dstRowIndex === null`) without ever using a double jump (`pressJump: null`).
 */
function canBounceReachTarget(
  rows: readonly (readonly number[])[],
  srcRowIndex: number,
  dstRowIndex: number | null,
  goalY: number,
  character: CharacterId,
): boolean {
  const src = rows[srcRowIndex];
  const world = createWorld(rows, () => 0, null, character);
  const srcKind = src[2] === OBJECT.spring ? "spring" : "rise";
  const p = world.player;
  p.x = p.px = src[0] + Math.floor(CLOUD_BOX.width / 2);
  p.y = p.py = src[1] + PLATFORM_OFFSET + LAND_BASE;
  p.vx = p.coast = 0;
  p.state = srcKind;
  p.vy = srcKind === "spring" ? JUMP.spring : JUMP.rise;
  p.age = 0;
  p.extraJumps = 0;
  p.jumpBuffer = null;
  p.heldGravity = TAKEOFF_SPEED_FRAMES - 1;
  p.landed = false;
  p.previouslyLanded = false;
  world.camera = world.previousCamera = Math.max(world.cameraTop, src[1] - VIEW * 0.78);
  // Keep every object at or above src active for this isolated hop check.
  for (const obj of world.objects) obj.consumed = false;

  const targetX = dstRowIndex !== null ? rows[dstRowIndex][0] + CLOUD_BOX.width / 2 : p.x;
  const targetY = dstRowIndex !== null ? rows[dstRowIndex][1] : goalY;

  for (let tick = 0; tick < 45; tick++) {
    const dx = targetX - p.x;
    const heldL = dx < -2;
    const heldR = dx > 2;
    const input: InputSnapshot = {
      heldL,
      heldR,
      pressL: heldL && p.vx >= 0,
      pressR: heldR && p.vx <= 0,
      pressJump: null,
    };
    stepWorld(world, input);
    if (world.player.state === "dead") return false;
    if (dstRowIndex === null) {
      if (world.result === "finishing" || world.result === "clear" || p.y < goalY) return true;
    } else if (p.landed) {
      if (Math.abs(p.y - (targetY + PLATFORM_OFFSET + LAND_BASE)) <= 2
        && Math.abs(p.x - targetX) <= CLOUD_BOX.width / 2 + 6) {
        return true;
      }
    }
  }
  return false;
}

export interface PerCloudReachReport {
  readonly ok: boolean;
  readonly checkedTransitions: number;
  readonly failedClouds: readonly { readonly row: number; readonly rowIndex: number; readonly reason: string }[];
}

/**
 * M3.6 Chunk 58: Per-cloud no-double-jump reachability check across the entire stage:
 * - Start cloud reaches >= 1 cloud in climbRows[0].
 * - Every cloud in climbRows[r] reaches >= 1 cloud in climbRows[r + 1].
 * - Every cloud in climbRows[last] reaches the goal line.
 */
export function verifyEveryCloudReachable(
  rows: readonly (readonly number[])[],
  climbRows: readonly (readonly number[])[],
  character: CharacterId = CHARACTER.white,
): PerCloudReachReport {
  const startIdx = rows.findIndex(r => r[2] === OBJECT.platform && r[3] === MARKER.start);
  const goalY = Math.min(...rows.filter(r => r[3] === MARKER.goal).map(r => r[1]));
  const failedClouds: { row: number; rowIndex: number; reason: string }[] = [];
  let checkedTransitions = 0;

  if (startIdx < 0 || climbRows.length === 0) {
    return { ok: false, checkedTransitions: 0, failedClouds: [{ row: -1, rowIndex: startIdx, reason: "missing start or climbRows" }] };
  }

  // 1. Start cloud -> row 0
  checkedTransitions++;
  const row0Sorted = [...climbRows[0]].sort(
    (a, b) => Math.abs(rows[a][0] - rows[startIdx][0]) - Math.abs(rows[b][0] - rows[startIdx][0]),
  );
  if (!row0Sorted.some(dst => canBounceReachTarget(rows, startIdx, dst, goalY, character))) {
    failedClouds.push({ row: -1, rowIndex: startIdx, reason: "start cannot reach row 0" });
  }

  // 2. Every cloud in row r -> at least one cloud in row r + 1
  for (let r = 0; r < climbRows.length - 1; r++) {
    const curRow = climbRows[r];
    const nextRow = climbRows[r + 1];
    for (const srcIdx of curRow) {
      checkedTransitions++;
      const candidates = [...nextRow].sort(
        (a, b) => Math.abs(rows[a][0] - rows[srcIdx][0]) - Math.abs(rows[b][0] - rows[srcIdx][0]),
      );
      if (!candidates.some(dst => canBounceReachTarget(rows, srcIdx, dst, goalY, character))) {
        failedClouds.push({ row: r, rowIndex: srcIdx, reason: `row ${r} cloud ${srcIdx} cannot reach row ${r + 1}` });
      }
    }
  }

  // 3. Every cloud in last row -> goal
  const lastRowIdx = climbRows.length - 1;
  for (const srcIdx of climbRows[lastRowIdx]) {
    checkedTransitions++;
    if (!canBounceReachTarget(rows, srcIdx, null, goalY, character)) {
      failedClouds.push({ row: lastRowIdx, rowIndex: srcIdx, reason: `last row cloud ${srcIdx} cannot reach goal` });
    }
  }

  return { ok: failedClouds.length === 0, checkedTransitions, failedClouds };
}

type CloudKind = "normal" | "vanish" | "spring";
type SpecialRowKind = "phrase" | "mood";
/** M3.6b Chunk 62: centered x for solo phrase/mood cloud rows (center = 52 + 12 = 64). TODO(verify) */
const SOLO_CLOUD_X = 52;

interface RowSpec {
  readonly kind: CloudKind;
  readonly count: 1 | 2 | 3;
  readonly dyFromPrev: number;
  readonly section?: "wide" | "vanish" | "spring";
  readonly special?: SpecialRowKind;
}

interface PlacedCloud {
  readonly x: number;
  readonly y: number;
  readonly type: number;
  readonly marker: number;
  readonly degree: number;
  readonly climbRow: number; // -1 for start/goal
  readonly section?: "wide" | "vanish" | "spring";
  readonly special?: SpecialRowKind;
}

/** M3.6e Chunk 66: Unified target height across all 3 Cloud Song stages (matches 403 height 2287, ~229 m). */
export const CLOUD_SONG_TARGET_HEIGHT = 2287;
const FIRST_STEP_DY = 38;
const LAST_STEP_DY = 38;
const TARGET_INNER_SPAN = CLOUD_SONG_TARGET_HEIGHT - FIRST_STEP_DY - LAST_STEP_DY; // 2211

/**
 * M3.6e Chunk 66: Adjusts normal single-jump row spacings within [36, 41] so every stage's
 * total height (startY - goalY) equals CLOUD_SONG_TARGET_HEIGHT (2287) exactly. TODO(verify)
 */
function normalizeInnerSpan(specs: RowSpec[], targetInnerSpan = TARGET_INNER_SPAN): RowSpec[] {
  const out: { kind: CloudKind; count: 1 | 2 | 3; dyFromPrev: number; section?: "wide" | "vanish" | "spring"; special?: SpecialRowKind }[] =
    specs.map(s => ({ ...s }));
  let current = out.slice(1).reduce((s, r) => s + r.dyFromPrev, 0);
  let diff = targetInnerSpan - current;
  const maxPasses = 8;
  for (let pass = 0; pass < maxPasses && diff !== 0; pass++) {
    const step = diff > 0 ? 1 : -1;
    for (let i = 1; i < out.length && diff !== 0; i++) {
      const r = out[i];
      if (r.kind !== "normal" || r.dyFromPrev >= 60) continue;
      const nextDy = r.dyFromPrev + step;
      if (nextDy < 36 || nextDy > 41) continue;
      r.dyFromPrev = nextDy;
      diff -= step;
    }
  }
  if (diff !== 0) {
    throw new Error(`Failed to normalize inner span to ${targetInnerSpan} (remaining diff=${diff})`);
  }
  return out;
}

/**
 * M3.6e Chunk 66 (TODO(verify)): Marks 5 solo phrase-cloud rows (~1/5, ~2/5, ~3/5, ~4/5 height + final row before goal)
 * and 1 solo mood-switch cloud immediately after the ~2/5 phrase cloud (moodRow = phrase2of5Row + 1).
 */
function markFivePhraseAndMoodRows(
  specs: readonly RowSpec[],
  targetFractions: readonly [number, number, number, number] = [1 / 5, 2 / 5, 3 / 5, 4 / 5],
): RowSpec[] {
  const out: RowSpec[] = specs.map(s => ({ ...s }));
  const cumH: number[] = [];
  let acc = FIRST_STEP_DY;
  for (let i = 0; i < out.length; i++) {
    if (i > 0) acc += out[i].dyFromPrev;
    cumH.push(acc);
  }
  const totalSpan = acc + LAST_STEP_DY;
  const chosen = new Set<number>();

  const isEligibleNormal = (idx: number) => {
    if (idx <= 0 || idx >= out.length - 1) return false;
    const s = out[idx];
    if (chosen.has(idx) || s.special || s.kind !== "normal" || s.section === "wide") return false;
    if (s.dyFromPrev >= 60) return false; // avoid post-spring long-hop landing rows
    return true;
  };

  // Phrase #5: always the final climbing row directly below the goal.
  const lastIdx = out.length - 1;
  chosen.add(lastIdx);
  out[lastIdx] = { kind: "normal", count: 1, dyFromPrev: out[lastIdx].dyFromPrev, special: "phrase" };

  // Phrase #2 (~2/5) + Mood cloud immediately after it (idx + 1). Place first so pair is guaranteed contiguous.
  const target2of5 = targetFractions[1] * totalSpan;
  let best2Idx = -1;
  let best2Dist = Infinity;
  for (let i = 1; i < lastIdx - 1; i++) {
    if (!isEligibleNormal(i) || !isEligibleNormal(i + 1)) continue;
    const dist = Math.abs(cumH[i] - target2of5);
    if (dist < best2Dist) {
      best2Dist = dist;
      best2Idx = i;
    }
  }
  if (best2Idx < 0) {
    throw new Error("Unable to place 2/5 phrase cloud + adjacent mood cloud");
  }
  chosen.add(best2Idx);
  chosen.add(best2Idx + 1);
  out[best2Idx] = { kind: "normal", count: 1, dyFromPrev: out[best2Idx].dyFromPrev, special: "phrase" };
  out[best2Idx + 1] = { kind: "normal", count: 1, dyFromPrev: out[best2Idx + 1].dyFromPrev, special: "mood" };

  // Phrases #1 (~1/5), #3 (~3/5), #4 (~4/5).
  for (const frac of [targetFractions[0], targetFractions[2], targetFractions[3]]) {
    const targetH = frac * totalSpan;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 1; i < lastIdx; i++) {
      if (!isEligibleNormal(i)) continue;
      const dist = Math.abs(cumH[i] - targetH);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) {
      throw new Error(`Unable to place phrase cloud near fraction ${frac}`);
    }
    chosen.add(bestIdx);
    out[bestIdx] = { kind: "normal", count: 1, dyFromPrev: out[bestIdx].dyFromPrev, special: "phrase" };
  }

  return out;
}

function pickRowDegrees(
  count: 2 | 3,
  degreeCounts: number[],
  prevSetKey: string,
  rng: () => number,
): number[] {
  const jitter = [0, 1, 2, 3, 4].map(d => ({ d, score: degreeCounts[d] + rng() * 0.35 }));
  jitter.sort((a, b) => a.score - b.score);
  let chosen = jitter.slice(0, count).map(item => item.d);
  const keyOf = (arr: readonly number[]) => [...arr].sort((a, b) => a - b).join(",");
  if (keyOf(chosen) === prevSetKey && jitter.length > count) {
    // Swap the highest-count chosen degree with the next least-used degree so consecutive rows never repeat the same set.
    chosen = [...chosen.slice(0, count - 1), jitter[count].d];
  }
  // Fisher-Yates shuffle across the lanes so pitch colors spread naturally left-to-right.
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = chosen[i];
    chosen[i] = chosen[j];
    chosen[j] = tmp;
  }
  for (const d of chosen) degreeCounts[d]++;
  return chosen;
}

function finalizeChoiceLevel(
  levelId: number,
  stage: number,
  rowSpecs: readonly RowSpec[],
  rng: () => number,
) {
  const goalY = 128;
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  // Total vertical span: start -> row 0 (38) + sum(rowSpecs[1..].dyFromPrev) + last row -> goal (38)
  const firstStepDy = 38;
  const lastStepDy = 38;
  const innerSpan = rowSpecs.slice(1).reduce((s, r) => s + r.dyFromPrev, 0);
  const totalSpan = firstStepDy + innerSpan + lastStepDy;
  const startY = goalY + totalSpan;

  const placed: PlacedCloud[] = [];
  const degreeCounts = [0, 0, 0, 0, 0];

  // Start cloud (centered at x = 52, width 24 -> center 64)
  const startDeg = 0;
  placed.push({ x: 52, y: startY, type: OBJECT.platform, marker: MARKER.start, degree: startDeg, climbRow: -1 });

  let curY = startY - firstStepDy;
  let prevSetKey = "";

  for (let r = 0; r < rowSpecs.length; r++) {
    const spec = rowSpecs[r];
    if (r > 0) curY -= spec.dyFromPrev;
    if (spec.special) {
      // M3.6b Chunk 62/63: Solo glowing phrase or mood cloud centered horizontally for guaranteed reachability.
      placed.push({
        x: SOLO_CLOUD_X,
        y: curY,
        type: OBJECT.platform,
        marker: 0,
        degree: -1,
        climbRow: r,
        special: spec.special,
      });
      continue;
    }
    const choiceCount = (spec.count === 3 ? 3 : 2) as 2 | 3;
    const lanes = choiceCount === 3 ? THREE_CLOUD_LANES : TWO_CLOUD_LANES;
    const degrees = pickRowDegrees(choiceCount, degreeCounts, prevSetKey, rng);
    prevSetKey = [...degrees].sort((a, b) => a - b).join(",");
    const type = spec.kind === "vanish" ? OBJECT.vanish : spec.kind === "spring" ? OBJECT.spring : OBJECT.platform;

    for (let k = 0; k < choiceCount; k++) {
      const [xLo, xHi] = lanes[k];
      const x = randInt(xLo, xHi);
      const deg = degrees[k];
      // Subtle pitch-ordered stagger: higher degree (towards pink=4) sits 1 world unit (8 design px <= 8 px) higher. TODO(verify)
      const y = curY - degreeStaggerUnits(deg);
      placed.push({ x, y, type, marker: 0, degree: deg, climbRow: r, section: spec.section });
    }
  }

  // Build final rows array & parallel cloudDegrees array (0 stars, 0 enemies)
  const finalRows: number[][] = [];
  const cloudDegrees: number[] = [];
  const climbRows: number[][] = Array.from({ length: rowSpecs.length }, () => []);
  const phraseCloudRows: number[] = [];
  const moodCloudRows: number[] = [];
  const widePlatformRows: number[] = [];
  const vanishChainRows: number[] = [];
  const springChainRows: number[] = [];

  for (const c of placed) {
    const rowIdx = finalRows.length;
    finalRows.push([c.x, c.y, c.type, c.marker]);
    cloudDegrees.push(c.degree);
    if (c.climbRow >= 0) climbRows[c.climbRow].push(rowIdx);
    if (c.special === "phrase") phraseCloudRows.push(rowIdx);
    if (c.special === "mood") moodCloudRows.push(rowIdx);
    if (c.section === "wide") widePlatformRows.push(rowIdx);
    if (c.section === "vanish") vanishChainRows.push(rowIdx);
    if (c.section === "spring") springChainRows.push(rowIdx);
  }

  // Goal platform shelf (5 clouds, marker -5) + finish flag
  const goalXs = [4, 28, 52, 76, 100];
  for (let i = 0; i < goalXs.length; i++) {
    finalRows.push([goalXs[i], goalY, OBJECT.platform, MARKER.goal]);
    cloudDegrees.push(i % 5);
  }
  finalRows.push([52, goalY, OBJECT.finishFlag, 0]);
  cloudDegrees.push(-1);

  // Build a representative single mainPathRows (nearest cloud per row) for backward-compatible tests
  const mainPathRows: number[] = [0]; // start row index 0
  let prevX = finalRows[0][0];
  for (const row of climbRows) {
    let best = row[0];
    let bestDx = Math.abs(finalRows[best][0] - prevX);
    for (const idx of row) {
      const dx = Math.abs(finalRows[idx][0] - prevX);
      if (dx < bestDx) {
        best = idx;
        bestDx = dx;
      }
    }
    mainPathRows.push(best);
    prevX = finalRows[best][0];
  }

  // Validate degree balance (deviation <= ±20% across climbing clouds)
  const climbCloudTotal = degreeCounts.reduce((a, b) => a + b, 0);
  const avg = climbCloudTotal / 5;
  for (let d = 0; d < 5; d++) {
    const dev = Math.abs(degreeCounts[d] - avg) / avg;
    if (dev > 0.2) {
      throw new Error(`Level ${levelId} degree ${d} imbalance: count=${degreeCounts[d]}, avg=${avg.toFixed(2)}, dev=${(dev * 100).toFixed(1)}%`);
    }
  }

  // Validate per-cloud no-double-jump reachability for all 4 characters!
  let checkedTransitions = 0;
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const perCloud = verifyEveryCloudReachable(finalRows, climbRows, ch);
    checkedTransitions = perCloud.checkedTransitions;
    if (!perCloud.ok) {
      throw new Error(`Level ${levelId} per-cloud reachability failed for char ${ch}: ${JSON.stringify(perCloud.failedClouds.slice(0, 5))}`);
    }
    const route = verifyNoDoubleJumpRoute(finalRows, mainPathRows, ch);
    if (!route.cleared || route.damageTaken || route.fellOut) {
      throw new Error(`Level ${levelId} route check failed for char ${ch}: ${JSON.stringify(route)}`);
    }
  }

  const reach = auditLevel({ id: levelId, rows: finalRows });
  if (!reach.goalReachable || reach.unreachable.length > 0) {
    throw new Error(`Level ${levelId} audit failed: goal=${reach.goalReachable}`);
  }

  const side4: Side4MusicBoxLevelMeta = {
    mode: "musicbox",
    startY,
    goalY,
    mainPathRows,
    climbRows,
    cloudDegrees,
    phraseCloudRows,
    ...(moodCloudRows.length > 0 ? { moodCloudRows } : {}),
    sections: {
      widePlatformRows,
      vanishChainRows,
      springChainRows,
    },
  };

  const count1Rows = climbRows.filter(r => r.length === 1).length;
  const count2Rows = climbRows.filter(r => r.length === 2).length;
  const count3Rows = climbRows.filter(r => r.length === 3).length;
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
      rowCount: climbRows.length,
      count1Rows,
      count2Rows,
      count3Rows,
      totalClouds,
      climbClouds: climbCloudTotal,
      phraseCloudCount: phraseCloudRows.length,
      moodCloudCount: moodCloudRows.length,
      degreeCounts: [...degreeCounts],
      checkedTransitions,
      vanishCount: vanishChainRows.length,
      springCount: springChainRows.length,
      totalStars: 0,
    },
  };
}

function makeCountPattern(index: number, rng: () => number): 2 | 3 {
  // Varied 2-cloud and 3-cloud rows (~50/50 split) without long runs of the same width
  return (index % 2 === 0 ? (rng() < 0.7 ? 3 : 2) : (rng() < 0.7 ? 2 : 3)) as 2 | 3;
}

/**
 * M3.6e Chunk 66: Level 401 "B · 白云起音（八音盒）" — normal clouds ONLY, equal height 2287 (~229 m),
 * 5 solo phrase clouds (~1/5, ~2/5, ~3/5, ~4/5, top-1) + 1 solo mood cloud immediately after ~2/5 phrase cloud. TODO(verify)
 */
export function buildLevel401() {
  const levelId = 401;
  const rng = mulberry32(levelId * 10000 + 3666);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const rows: RowSpec[] = [];
  // 57 normal rows × ~39.5 average dy = 2211 inner span -> exact height 2287.
  for (let i = 0; i < 57; i++) {
    rows.push({
      kind: "normal",
      count: i === 6 ? 3 : makeCountPattern(i, rng),
      dyFromPrev: i === 0 ? 0 : randInt(38, 41),
      section: i === 6 ? "wide" : undefined,
    });
  }
  const normalized = normalizeInnerSpan(rows, TARGET_INNER_SPAN);
  const withSpecials = markFivePhraseAndMoodRows(normalized);
  return finalizeChoiceLevel(levelId, 1, withSpecials, rng);
}

/**
 * M3.6e Chunk 66: Level 402 "G · 高云逐响（马林巴）" — normal + vanish + spring clouds (preserving ~11.5% vanish / ~11.5% spring proportions),
 * equal height 2287 (~229 m), 5 solo phrase clouds + 1 solo mood cloud immediately after ~2/5 phrase cloud. TODO(verify)
 */
export function buildLevel402() {
  const levelId = 402;
  const rng = mulberry32(levelId * 10000 + 3666);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const rows: RowSpec[] = [];
  const push = (n: number, kind: CloudKind, dyLo: number, dyHi: number, section?: "wide" | "vanish" | "spring") => {
    for (let i = 0; i < n; i++) {
      const idx = rows.length;
      rows.push({
        kind,
        count: section === "wide" ? 3 : makeCountPattern(idx, rng),
        dyFromPrev: idx === 0 ? 0 : randInt(dyLo, dyHi),
        section,
      });
    }
  };

  // 52 rows total: 6 vanish (11.5%), 6 spring (11.5%), 40 normal — matches original 402 (4/34 = 11.8% each).
  push(7, "normal", 37, 41);
  push(1, "normal", 37, 40, "wide");
  push(5, "normal", 37, 41);
  push(6, "vanish", 36, 40, "vanish");
  push(15, "normal", 37, 41);
  push(1, "spring", 37, 40, "spring");
  push(5, "spring", 74, 82, "spring");
  push(1, "normal", 74, 82);
  push(11, "normal", 37, 41);

  const normalized = normalizeInnerSpan(rows, TARGET_INNER_SPAN);
  const withSpecials = markFivePhraseAndMoodRows(normalized);
  return finalizeChoiceLevel(levelId, 2, withSpecials, rng);
}

/**
 * M3.6e Chunk 66: Level 403 "M · 漫云成曲（竖琴）" — normal + vanish + spring clouds (preserving 6 vanish / 5 spring proportions),
 * equal height 2287 (~229 m), 5 solo phrase clouds + 1 solo mood cloud immediately after ~2/5 phrase cloud. TODO(verify)
 */
export function buildLevel403() {
  const levelId = 403;
  const rng = mulberry32(levelId * 10000 + 3666);
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
  const rows: RowSpec[] = [];
  const push = (n: number, kind: CloudKind, dyLo: number, dyHi: number, section?: "wide" | "vanish" | "spring") => {
    for (let i = 0; i < n; i++) {
      const idx = rows.length;
      rows.push({
        kind,
        count: section === "wide" ? 3 : makeCountPattern(idx, rng),
        dyFromPrev: idx === 0 ? 0 : randInt(dyLo, dyHi),
        section,
      });
    }
  };

  // 53 rows total: 6 vanish (11.3%), 5 spring (9.4%), 42 normal — preserves original 403 counts & exact height 2287.
  push(8, "normal", 37, 41);
  push(1, "normal", 37, 40, "wide");
  push(7, "normal", 37, 41);
  push(6, "vanish", 36, 40, "vanish");
  push(12, "normal", 37, 41);
  push(1, "spring", 37, 40, "spring");
  push(4, "spring", 74, 82, "spring");
  push(1, "normal", 74, 82);
  push(13, "normal", 37, 41);

  const normalized = normalizeInnerSpan(rows, TARGET_INNER_SPAN);
  const withSpecials = markFivePhraseAndMoodRows(normalized);
  return finalizeChoiceLevel(levelId, 3, withSpecials, rng);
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
      `Built level ${id}: height=${built.stats.height} (~${Math.round(built.stats.height / 10)}m), `
      + `rows=${built.stats.rowCount} (solo=${built.stats.count1Rows}, 2-cloud=${built.stats.count2Rows}, 3-cloud=${built.stats.count3Rows}), `
      + `phraseClouds=${built.stats.phraseCloudCount}, moodClouds=${built.stats.moodCloudCount}, `
      + `climbClouds=${built.stats.climbClouds}, degrees=[${built.stats.degreeCounts.join(",")}], `
      + `checkedTransitions=${built.stats.checkedTransitions}, vanish=${built.stats.vanishCount}, spring=${built.stats.springCount}, stars=0`,
    );
  }

  const ordered = [401, 402, 403].map(id => byId.get(id)).filter((l): l is NonNullable<typeof l> => Boolean(l));
  writeFileSync(OUT_LEVELS, `${JSON.stringify({ version: 1, levels: ordered })}\n`);
}
