/** Offline M3.3 generator. --check audits the exported stages using the production fixed-step world + PortalController. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  COAST_DECAY, COAST_INTERVAL, LAND_BASE, MARKER, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH,
  PLATFORM_OFFSET, PLAYER_BOX_PIXELS, VIEW,
} from "../../minigame/src/core/constants.ts";
import { isEnemy, objectBox } from "../../minigame/src/core/objects.ts";
import { playerBox } from "../../minigame/src/core/player.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { World } from "../../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import { movingPortalX, PORTAL, PortalController } from "../../minigame/src/side3/portal.ts";
import type { PortalColor, PortalPairDef } from "../../minigame/src/side3/portal.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import type { ReachLevel, ReachReport, StarReach } from "./star_reach.ts";

export interface PortalStageData {
  readonly pairs: PortalPairDef[];
  readonly hintText?: string;
  readonly bossEntryRows?: { phase1: number[]; phase2: number[] };
}

export interface PortalStage {
  id: number;
  stage: number;
  kind: "climb" | "boss";
  rows: number[][];
  hint?: { x: number; y: number };
  bossLines?: [string, string];
  side3?: PortalStageData;
}

interface RawPair {
  id: number;
  color: PortalColor;
  entry: { x: number; y: number };
  exit: { x: number; y: number };
  moveRange?: number;
  moveOriginX?: number;
}

interface Waypoint {
  x: number;
  y: number;
  portalId?: number;
  moveRange?: number;
  moveOriginX?: number;
}

interface ClimbPlan {
  stage: PortalStage;
  rawPairs: RawPair[];
  waypoints: Waypoint[];
}

const FILE = new URL("../../minigame/subpkg_side3/levels.json", import.meta.url);
const CLOUD = objectBox(OBJECT.platform);
const STAR = objectBox(OBJECT.medal);
const PLAYER_WIDTH = Math.ceil(PLAYER_BOX_PIXELS.fall[0][0] * VIEW / ORIGINAL_WIDTH); // 16
const PLAYER_HEIGHT = Math.ceil(PLAYER_BOX_PIXELS.fall[0][1] * VIEW / ORIGINAL_HEIGHT); // 14
const MID = VIEW / 2;
const STEP = 32;
const STAR_SPACING = 12;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function resolvePairs(rows: readonly (readonly number[])[], rawPairs: readonly RawPair[]): PortalPairDef[] {
  return rawPairs.map(pair => {
    const entryRow = rows.findIndex(r => r[0] === pair.entry.x && r[1] === pair.entry.y && r[2] === OBJECT.platform);
    const exitRow = rows.findIndex(r => r[0] === pair.exit.x && r[1] === pair.exit.y && r[2] === OBJECT.platform);
    if (entryRow < 0 || exitRow < 0) throw new Error(`Unresolved portal pair ${pair.id}`);
    return {
      id: pair.id,
      color: pair.color,
      entryRow,
      exitRow,
      ...(pair.moveRange ? { moveRange: pair.moveRange, moveOriginX: pair.moveOriginX } : {}),
    };
  });
}

function buildClimbStage(stage: 1 | 2 | 3): ClimbPlan {
  const random = seededRandom(2026112230 + stage);
  const goalY = VIEW;
  const rows: number[][] = [];
  const rawPairs: RawPair[] = [];
  const waypoints: Waypoint[] = [];

  // Total climb layout built bottom-up from spawnY down to goalY.
  // 1st screen (above spawnY by VIEW) has NO portals.
  // Then 5 portal segments, each entrance spaced >= 96 units (0.75 screen) apart.
  const pairCount = 5;
  const jumpHeights = stage === 1
    ? [76, 82, 92, 86, 88]       // 3-1: first two in-screen (< 128), all gentle
    : stage === 2
      ? [144, 156, 88, 160, 148] // 3-2: cross-screen portals (1.1-1.25 screens, impossible without portal)
      : [88, 148, 92, 152, 96];  // 3-3: mix of in-screen & cross-screen with moving entrances

  const legSteps = [7, 6, 7, 6, 7, 6]; // normal steps before each portal + after last portal
  const totalRise = legSteps.reduce((s, n) => s + n * STEP, 0) + jumpHeights.reduce((s, h) => s + h, 0);
  const spawnY = goalY + totalRise;

  const startX = Math.round(MID - CLOUD.width / 2);
  rows.push([startX, spawnY, OBJECT.platform, MARKER.start]);

  let curX = MID;
  let curY = spawnY;
  let hint: { x: number; y: number } | undefined;

  const addCloud = (centerX: number, y: number, type: number = OBJECT.platform, param = 0) => {
    const x = clamp(Math.round(centerX - CLOUD.width / 2), 4, Math.floor(VIEW - CLOUD.width - 4));
    rows.push([x, y, type, param]);
    return x;
  };

  for (let seg = 0; seg <= pairCount; seg++) {
    const steps = legSteps[seg];
    for (let s = 1; s <= steps; s++) {
      curY -= STEP;
      const isGoal = seg === pairCount && s === steps;
      const isCheckpoint = seg === 2 && s === 2;
      const swing = (s % 2 === 1 ? 1 : -1) * (20 + Math.floor(random() * 14));
      let nextCenter = isGoal ? MID : clamp(curX + swing, 20, VIEW - 20);
      if (Math.abs(nextCenter - curX) > 36) nextCenter = clamp(curX + Math.sign(nextCenter - curX) * 32, 20, VIEW - 20);
      curX = nextCenter;

      // Determine cloud type for non-portal normal steps
      const isPortalEntry = seg < pairCount && s === steps;
      let type: number = OBJECT.platform;
      let param = isGoal ? MARKER.goal : isCheckpoint ? MARKER.checkpoint : 0;

      if (!isGoal && !isCheckpoint && !isPortalEntry && seg > 0) {
        if (stage === 2 && s === 2) type = OBJECT.spring;
        else if (stage === 2 && s === 3) type = OBJECT.vanish;
      }

      if (isPortalEntry) {
        // Place portal entrance cloud (always OBJECT.platform)
        const moveRange = stage === 3 ? PORTAL.moveRange : 0;
        const entryX = moveRange > 0
          ? clamp(Math.round(curX - CLOUD.width / 2 - moveRange / 2), 6, Math.floor(VIEW - CLOUD.width - moveRange - 6))
          : clamp(Math.round(curX - CLOUD.width / 2), 8, Math.floor(VIEW - CLOUD.width - 8));
        rows.push([entryX, curY, OBJECT.platform, 0]);
        if (stage === 1 && seg === 0) {
          hint = { x: MID, y: curY + 26 };
        }

        // Place exit cloud above entrance
        const exitY = curY - jumpHeights[seg];
        const exitCenter = clamp(curX < MID ? MID + 24 + Math.floor(random() * 14) : MID - 24 - Math.floor(random() * 14), 22, VIEW - 22);
        const exitX = clamp(Math.round(exitCenter - CLOUD.width / 2), 8, Math.floor(VIEW - CLOUD.width - 8));
        rows.push([exitX, exitY, OBJECT.platform, 0]);

        const color = (seg % 3) as PortalColor;
        const pairId = seg + 1;
        rawPairs.push({
          id: pairId,
          color,
          entry: { x: entryX, y: curY },
          exit: { x: exitX, y: exitY },
          ...(moveRange > 0 ? { moveRange, moveOriginX: entryX } : {}),
        });

        waypoints.push({
          x: entryX + CLOUD.width / 2,
          y: curY,
          portalId: pairId,
          moveRange,
          moveOriginX: entryX,
        });

        // Add bonus stars along the exit arc (only reachable via portal!)
        for (let b = 0; b < 3; b++) {
          const sx = clamp(Math.round(exitX + CLOUD.width / 2 - STAR.width / 2 + (b - 1) * 8), 4, Math.floor(VIEW - STAR.width - 4));
          const sy = exitY - 14 - b * 10;
          rows.push([sx, sy, OBJECT.medal, 0]);
        }

        // In 3-3, add a spike cloud on the far side near the entrance gap (never within 1 player height above/below portal!)
        if (stage === 3 && seg >= 1) {
          const spikeCenter = entryX + CLOUD.width / 2 < MID ? VIEW - 18 : 18;
          const spikeY = curY + 20; // well below entrance (> PLAYER_HEIGHT = 14) and away from exit
          addCloud(spikeCenter, spikeY, OBJECT.spike, 0);
        }

        curX = exitX + CLOUD.width / 2;
        curY = exitY;
        waypoints.push({ x: curX, y: curY });
      } else {
        const x = addCloud(curX, curY, type, param);
        if (isCheckpoint) rows.push([x + CLOUD.width - 4, curY + 1, OBJECT.checkpointFlag, 0]);
        if (isGoal) rows.push([x + Math.floor(CLOUD.width / 2), curY - 12, OBJECT.finishFlag, 0]);
        waypoints.push({ x: x + CLOUD.width / 2, y: curY });

        // In 3-3, place an enemy off to the side on non-portal rows, far from any portal exit safety zone
        if (stage === 3 && !isGoal && !isCheckpoint && seg >= 1 && s === 2) {
          const enemyX = curX < MID ? VIEW - 22 : 10;
          rows.push([enemyX, curY - 12, OBJECT.firstEnemy, 0]);
        }
      }
    }
  }

  rows.sort((a, b) => b[1] - a[1]);
  const pairs = resolvePairs(rows, rawPairs);
  const stageObj: PortalStage = {
    id: 300 + stage,
    stage,
    kind: "climb",
    rows,
    ...(hint ? { hint } : {}),
    side3: {
      pairs,
      ...(stage === 1 ? { hintText: "踩漩涡，从同色的云出来" } : {}),
    },
  };
  return { stage: stageObj, rawPairs, waypoints };
}

function buildBossStage(): PortalStage {
  // Arena layout for 304 (Boss「门环兽」): short climb + fixed 1-screen arena (goal y = 112).
  // Phase 1 entry clouds: bottom left, mid, right at y = 112 (param = 0, separate from goal marker).
  // Phase 2 entry clouds: inner 3 clouds at y = 106 (highest fixed cloud in arena; non-invincible jump+double-jump
  // head reaches y = 63 original px, safely below Boss body bottom 61 px at patrolY = 18).
  const goalY = 112;
  const rows: number[][] = [];
  const spawnY = goalY + 420;
  const addCloud = (cx: number, y: number, param = 0) => {
    const x = clamp(Math.round(cx - CLOUD.width / 2), 4, Math.floor(VIEW - CLOUD.width - 4));
    rows.push([x, y, OBJECT.platform, param]);
    return x;
  };
  addCloud(MID, spawnY, MARKER.start);
  let y = spawnY;
  for (let i = 1; i <= 11; i++) {
    y -= 32;
    const cx = i === 11 ? MID : MID + (i % 2 === 0 ? -24 : 24);
    const param = i === 5 ? MARKER.checkpoint : i === 9 ? MARKER.upperCheckpoint : i === 10 ? MARKER.autoRise : 0;
    const x = addCloud(cx, y, param);
    if (param === MARKER.checkpoint || param === MARKER.upperCheckpoint) {
      rows.push([x + CLOUD.width - 4, y + 1, OBJECT.checkpointFlag, 0]);
    }
  }
  addCloud(MID, goalY, MARKER.goal);
  // Boss arena bottom clouds: Phase 1 (left, mid, right at y=112) & Phase 2 (inner 3 at y=106)
  const p1Coords = [
    [clamp(Math.round(20 - CLOUD.width / 2), 4, 100), 112],
    [clamp(Math.round(MID - CLOUD.width / 2), 4, 100), 112],
    [clamp(Math.round(VIEW - 20 - CLOUD.width / 2), 4, 100), 112],
  ];
  const p2Coords = [
    [clamp(Math.round(36 - CLOUD.width / 2), 4, 100), 106],
    [clamp(Math.round(MID - CLOUD.width / 2), 4, 100), 106],
    [clamp(Math.round(VIEW - 36 - CLOUD.width / 2), 4, 100), 106],
  ];
  for (const [x, cy] of [...p1Coords, ...p2Coords]) rows.push([x, cy, OBJECT.platform, 0]);
  rows.sort((a, b) => b[1] - a[1]);
  const findRow = (x: number, cy: number) =>
    rows.findIndex(r => r[0] === x && r[1] === cy && r[2] === OBJECT.platform && r[3] === 0);
  return {
    id: 304,
    stage: 4,
    kind: "boss",
    rows,
    bossLines: [
      "门环兽：想抓到我？先跟上我的传送门吧！",
      "门环兽：晕头转向了……门环借你玩会儿！",
    ],
    side3: {
      pairs: [],
      bossEntryRows: {
        phase1: p1Coords.map(([x, cy]) => findRow(x, cy)),
        phase2: p2Coords.map(([x, cy]) => findRow(x, cy)),
      },
    },
  };
}

function steer(world: World, targetX: number) {
  const p = world.player;
  const dx = targetX - p.x;
  const stopDist = (Math.abs(p.vx) * (Math.abs(p.vx) + 1)) / 2 * COAST_INTERVAL / COAST_DECAY;
  if (Math.abs(dx) <= 3 || (Math.sign(dx) === Math.sign(p.vx) && Math.abs(dx) <= stopDist)) return NO_INPUT;
  return dx > 0 ? { ...NO_INPUT, heldR: true, pressR: p.vx <= 0 } : { ...NO_INPUT, heldL: true, pressL: p.vx >= 0 };
}

function proposeStars(world: World, proposals: Map<string, number[]>) {
  const p = world.player;
  const x = clamp(Math.round(p.x - STAR.width / 2), 4, Math.floor(VIEW - STAR.width - 4));
  const y = Math.round(p.y - 12);
  if (y < world.goal! + 8) return;
  const k = `${x},${y}`;
  if (!proposals.has(k)) proposals.set(k, [x, y, OBJECT.medal, 0]);
}

export function validatePortalConstraints(stage: PortalStage) {
  const pairs = stage.side3?.pairs ?? [];
  if (stage.kind === "climb") {
    if (pairs.length < 4 || pairs.length > 6) {
      throw new Error(`Stage ${stage.id}: expected 4-6 portal pairs, got ${pairs.length}`);
    }
    const startRow = stage.rows.find(r => r[3] === MARKER.start)!;
    const entries = pairs.map(p => ({ pair: p, row: stage.rows[p.entryRow], exit: stage.rows[p.exitRow] }));
    for (const { pair, row, exit } of entries) {
      if (row[1] > startRow[1] - VIEW) {
        throw new Error(`Stage ${stage.id}: portal ${pair.id} placed within first screen (${row[1]} > ${startRow[1] - VIEW})`);
      }
      const rise = row[1] - exit[1];
      if (rise <= 0 || rise > PORTAL.maxUpScreens * VIEW) {
        throw new Error(`Stage ${stage.id}: portal ${pair.id} exit rise ${rise} out of (0, ${PORTAL.maxUpScreens * VIEW}]`);
      }
      // Check exit safety zone: 45 original px (= 18 units) above exit, +-1 player width around exit
      const exitLeft = exit[0] - PLAYER_WIDTH;
      const exitRight = exit[0] + CLOUD.width + PLAYER_WIDTH;
      const safeTop = exit[1] - Math.ceil(45 * VIEW / ORIGINAL_HEIGHT);
      for (const other of stage.rows) {
        if (other === row || other === exit) continue;
        const [ox, oy, type] = other;
        if (type === OBJECT.checkpointFlag) continue;
        const obox = objectBox(type);
        if (type === OBJECT.spike || isEnemy(type)) {
          if (ox + obox.width > exitLeft && ox < exitRight && oy + obox.height > safeTop && oy < exit[1] + CLOUD.height) {
            throw new Error(`Stage ${stage.id}: hazard (${type}) in portal ${pair.id} exit safety zone`);
          }
        }
        // Portal cloud must not overlap flip/vanish/spike or sit within 1 player height above/below spike
        for (const pRow of [row, exit]) {
          const horizOverlap = ox + obox.width > pRow[0] && ox < pRow[0] + CLOUD.width;
          if ((type === OBJECT.flipCloud || type === OBJECT.vanish || type === OBJECT.spike)
            && horizOverlap && oy + obox.height > pRow[1] && oy < pRow[1] + CLOUD.height) {
            throw new Error(`Stage ${stage.id}: portal ${pair.id} overlaps forbidden cloud type ${type}`);
          }
          if (type === OBJECT.spike && horizOverlap
            && oy + obox.height > pRow[1] - PLAYER_HEIGHT && oy < pRow[1] + CLOUD.height + PLAYER_HEIGHT) {
            throw new Error(`Stage ${stage.id}: portal ${pair.id} within 1 player height of spike`);
          }
        }
      }
    }
    // Adjacent entrances >= 0.75 screen apart
    const sortedEntries = [...entries].sort((a, b) => b.row[1] - a.row[1]);
    for (let i = 1; i < sortedEntries.length; i++) {
      const spacing = sortedEntries[i - 1].row[1] - sortedEntries[i].row[1];
      if (spacing < VIEW * 0.75) {
        throw new Error(`Stage ${stage.id}: adjacent portal entrances too close (${spacing} < ${VIEW * 0.75})`);
      }
    }
  }
}

export function auditClimb(level: ReachLevel & { side3?: PortalStageData }, plan: ClimbPlan, proposals?: Map<string, number[]>) {
  const pairs = level.side3?.pairs ?? resolvePairs(level.rows, plan.rawPairs);
  const world = createWorld(level.rows);
  const portals = new PortalController(pairs, world);
  world.sideMod = portals;

  const stars: StarReach[] = level.rows
    .map((r, row) => ({ row, r }))
    .filter(({ r }) => r[2] === OBJECT.medal)
    .map(({ row, r }) => ({ row, x: r[0], y: r[1], modes: [] }));
  const pickups = new Map(stars.map(s => [`${s.x},${s.y}`, s]));
  const medals = world.objects.filter(obj => obj.type === OBJECT.medal);
  const platforms: number[] = [];

  let wpIndex = 0;
  let teleports = 0;
  let minBottomClearance = Infinity;

  for (let frame = 0; frame < 3500 && world.result === "playing"; frame++) {
    const p = world.player;
    const wp = plan.waypoints[wpIndex];
    let targetX = wp ? wp.x : MID;
    if (wp?.moveRange && wp.moveOriginX !== undefined) {
      targetX = movingPortalX(wp.moveOriginX, wp.moveRange, world.tick + 1) + CLOUD.width / 2;
    }
    const camera = world.camera;
    const prevTickPending = portals.pending;
    const remainingMedals = medals.filter(obj => !obj.consumed);

    stepWorld(world, steer(world, targetX));

    const clearance = world.camera + VIEW - p.y;
    minBottomClearance = Math.min(minBottomClearance, clearance);
    if (p.state === "dead") {
      throw new Error(`Stage ${level.id}: route died at tick ${world.tick}, x=${p.x}, y=${p.y}, wp=${wpIndex}`);
    }

    for (const star of remainingMedals) {
      if (!star.consumed) continue;
      const screenY = Math.floor(star.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
      if (screenY <= ORIGINAL_HEIGHT) pickups.get(`${star.x},${star.y}`)?.modes.push("ordinary");
    }

    if (prevTickPending && !portals.pending && portals.flash?.remaining === PORTAL.flashTicks) {
      teleports++;
      // Advance past both entry and exit waypoints
      while (wpIndex < plan.waypoints.length && plan.waypoints[wpIndex].y >= p.y - 8) wpIndex++;
    } else if (wp && p.landed) {
      const landedY = p.y - LAND_BASE - PLATFORM_OFFSET;
      if (!wp.portalId && landedY <= wp.y + 2) {
        const row = level.rows.findIndex(([x, y, type]) => Math.abs(x + CLOUD.width / 2 - wp.x) <= 2 && y === wp.y && type === OBJECT.platform);
        if (row >= 0) platforms.push(row);
        while (wpIndex < plan.waypoints.length && !plan.waypoints[wpIndex].portalId && plan.waypoints[wpIndex].y >= landedY - 2) {
          wpIndex++;
        }
      }
    }

    if (proposals) proposeStars(world, proposals);
  }

  const unreachable = stars.filter(s => !s.modes.length).map(({ x, y }) => [x, y]);
  const report: ReachReport = {
    id: level.id,
    total: stars.length,
    reachable: stars.length - unreachable.length,
    unreachable,
    stars,
    platforms,
    boosts: [],
    sources: platforms.length,
    goalReachable: world.result === "finishing",
  };
  if (!report.goalReachable || teleports < pairs.length) {
    throw new Error(`Stage ${level.id}: goal=${report.goalReachable}, teleports=${teleports}/${pairs.length}, wp=${wpIndex}/${plan.waypoints.length}`);
  }
  return { report, minBottomClearance, teleports };
}

function buildAndFill(plan: ClimbPlan): PortalStage {
  const { stage } = plan;
  const proposals = new Map<string, number[]>();
  auditClimb(stage, plan, proposals);
  const candidates = [...proposals.values()].sort((a, b) => b[1] - a[1]);
  const enriched = applyOverlay(
    stage,
    designLevelStars(stage, STAR_SPACING, level => auditClimb({ ...level, side3: { ...stage.side3!, pairs: resolvePairs(level.rows, plan.rawPairs) } }, plan).report, candidates),
  );
  const pairs = resolvePairs(enriched.rows, plan.rawPairs);
  const finalStage: PortalStage = { ...enriched, side3: { ...stage.side3!, pairs } };
  validatePortalConstraints(finalStage);
  return finalStage;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes("--check");
  const plans = ([1, 2, 3] as const).map(buildClimbStage);
  const levels: PortalStage[] = checking
    ? JSON.parse(readFileSync(FILE, "utf8")).levels
    : [...plans.map(buildAndFill), buildBossStage()];
  for (const [i, plan] of plans.entries()) {
    validatePortalConstraints(levels[i]);
    const { report, minBottomClearance, teleports } = auditClimb(levels[i], plan);
    if (report.reachable < 100) throw new Error(`Stage ${report.id}: only ${report.reachable} reachable stars`);
    process.stdout.write(`Stage ${report.id}: ${report.reachable}/${report.total} reachable stars, ${teleports} teleports, min bottom clearance ${minBottomClearance.toFixed(2)}.\n`);
  }
  if (!checking) writeFileSync(FILE, JSON.stringify({ version: 1, levels }) + "\n");
}
