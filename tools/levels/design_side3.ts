/** Offline M3.3 generator. --check audits the exported stages using the production fixed-step world + PortalController. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  CHARACTER, COAST_DECAY, COAST_INTERVAL, ENDLESS, LAND_BASE, LAND_WINDOW, MARKER, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH,
  PLATFORM_OFFSET, PLAYER_BOX_PIXELS, VIEW,
} from "../../minigame/src/core/constants.ts";
import { isEnemy, isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { playerBox } from "../../minigame/src/core/player.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { CharacterId, World } from "../../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import { movingPortalX, PORTAL, PortalController } from "../../minigame/src/side3/portal.ts";
import type { PortalColor, PortalPairDef } from "../../minigame/src/side3/portal.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { FLIGHTS } from "./star_reach.ts";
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
const MAX_DOWN_SCREENS = 0.5;
const MIN_NON_ASCENDING = 0.4;
const MAX_CROSS_SCREEN = 2;
const MIN_CLOUDS_BETWEEN_PORTALS = 3;

// The collision window is strict; a landing at cloud y + LAND_WINDOW does not count.
const maxCloudRise = (kind: "rise" | "spring") => LAND_WINDOW - 1 - LAND_BASE - PLATFORM_OFFSET
  - Math.min(...FLIGHTS[kind].flat().map(frame => frame.y));
const ORDINARY_CLOUD_RISE = maxCloudRise("rise");
const SPRING_CLOUD_RISE = maxCloudRise("spring");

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

export function buildClimbStage(stage: 1 | 2 | 3): ClimbPlan {
  const random = seededRandom(2026112230 + stage);
  const goalY = VIEW;
  const rows: number[][] = [];
  const rawPairs: RawPair[] = [];
  const waypoints: Waypoint[] = [];

  // Total climb layout built bottom-up from spawnY down to goalY.
  // 1st screen (above spawnY by VIEW) has NO portals.
  // Then 5 portal segments, each entrance spaced >= 96 units (0.75 screen) apart.
  const pairCount = 5;
  // M3.3c §4: two same-height/downward pairs per stage, with two cross-screen pairs in 302 and 303.
  const jumpHeights = stage === 1
    ? [38, 44, 0, -12, 42]
    : stage === 2
      ? [144, 0, 44, -12, 148]
      : [36, 148, 0, -12, 152];

  // Eight 32-unit steps require >= 3 normal clouds even with double jumps. Give 303
  // another two steps per segment to account for a possible extra bounce off the spike cloud.
  const interPortalSteps = stage === 3 ? 10 : 8;
  const legSteps = [7, interPortalSteps, interPortalSteps, interPortalSteps, interPortalSteps, 6];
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

      if (seg === 0) {
        if (stage === 2 && s === 2) type = OBJECT.spring;
        else if (stage === 2 && s === 3) type = OBJECT.vanish;
      }

      if (isPortalEntry) {
        // Place portal entrance cloud (always OBJECT.platform)
        const moveRange = stage === 3 ? PORTAL.moveRange : 0;
        const nonAscending = jumpHeights[seg] <= 0;
        const leftEntrance = curX < MID;
        let entryX = clamp(Math.round(curX - CLOUD.width / 2), 8, VIEW - CLOUD.width - 8);
        if (moveRange > 0) {
          const leftmost = 6, rightmost = VIEW - CLOUD.width - moveRange - 6;
          entryX = nonAscending ? (leftEntrance ? leftmost : rightmost)
            : clamp(Math.round(curX - CLOUD.width / 2 - moveRange / 2), leftmost, rightmost);
        }
        rows.push([entryX, curY, OBJECT.platform, 0]);
        if (stage === 1 && seg === 0) {
          hint = { x: MID, y: curY + 26 };
        }

        // A low exit stays clear of the full moving entrance path.
        const exitY = curY - jumpHeights[seg];
        const offset = 24 + Math.floor(random() * 14);
        const exitCenter = nonAscending && moveRange > 0 ? (leftEntrance ? VIEW - 20 : 20)
          : clamp(MID + (leftEntrance ? offset : -offset), 22, VIEW - 22);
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

        // In 3-3, add a spike cloud on the far side near the entrance gap (never within 1 player height above/below portal!)
        if (stage === 3 && seg >= 1) {
          const spikeCenter = entryX + CLOUD.width / 2 < MID ? VIEW - 18 : 18;
          const spikeY = Math.max(curY, exitY) + CLOUD.height + PLAYER_HEIGHT + 1;
          addCloud(spikeCenter, spikeY, OBJECT.spike, 0);
        }

        curX = exitX + CLOUD.width / 2;
        curY = exitY;
      } else if (isGoal) {
        for (const gx of ENDLESS.spawnXs) rows.push([gx, curY, OBJECT.platform, MARKER.goal]);
        rows.push([52, curY, OBJECT.finishFlag, 0]);
        waypoints.push({ x: MID, y: curY });
      } else {
        const x = addCloud(curX, curY, type, param);
        if (isCheckpoint) rows.push([x + CLOUD.width - 4, curY + 1, OBJECT.checkpointFlag, 0]);
        waypoints.push({ x: x + CLOUD.width / 2, y: curY });

        // In 3-3, place a patrolling enemy off to the side on non-portal rows, far from any portal exit safety zone.
        if (stage === 3 && !isCheckpoint && seg >= 1 && s === 2) {
          // M3.3e §1: 24-unit patrol span (matching mainline/Side 1 [16, 40]) staying clear of route clouds.
          const patrolSpan = 24;
          const enemyX = curX < MID ? VIEW - 22 : 10;
          const patrolEnd = curX < MID ? enemyX - patrolSpan : enemyX + patrolSpan;
          rows.push([enemyX, curY - 12, OBJECT.firstEnemy, patrolEnd]);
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

const BOSS_P1_COORDS = [
  [clamp(Math.round(20 - CLOUD.width / 2), 4, 100), 112],
  [clamp(Math.round(MID - CLOUD.width / 2), 4, 100), 112],
  [clamp(Math.round(VIEW - 20 - CLOUD.width / 2), 4, 100), 112],
] as const;
const BOSS_P2_COORDS = [
  [clamp(Math.round(36 - CLOUD.width / 2), 4, 100), 106],
  [clamp(Math.round(MID - CLOUD.width / 2), 4, 100), 106],
  [clamp(Math.round(VIEW - 36 - CLOUD.width / 2), 4, 100), 106],
] as const;

function resolveBossEntries(rows: readonly (readonly number[])[]) {
  const findRow = (x: number, cy: number) => {
    const idx = rows.findIndex(r => r[0] === x && r[1] === cy && r[2] === OBJECT.platform && r[3] === 0);
    if (idx < 0) throw new Error(`Missing 304 boss entry cloud at (${x}, ${cy})`);
    return idx;
  };
  return {
    phase1: BOSS_P1_COORDS.map(([x, cy]) => findRow(x, cy)),
    phase2: BOSS_P2_COORDS.map(([x, cy]) => findRow(x, cy)),
  };
}

export function buildBossStage(): ClimbPlan {
  // M3.3d §2: 304 pre-boss climb >= 1500 units with Side 3 portal rules + unchanged arena clouds (y = 112 / 106).
  const random = seededRandom(2026112234);
  const goalY = 112;
  const rows: number[][] = [];
  const rawPairs: RawPair[] = [];
  const waypoints: Waypoint[] = [];
  const pairCount = 5;
  const jumpHeights = [40, 144, 0, -12, 148];
  const legSteps = [7, 8, 8, 8, 8, 6];
  const totalRise = legSteps.reduce((s, n) => s + n * STEP, 0) + jumpHeights.reduce((s, h) => s + h, 0);
  const spawnY = goalY + totalRise;

  const addCloud = (centerX: number, y: number, type: number = OBJECT.platform, param = 0) => {
    const x = clamp(Math.round(centerX - CLOUD.width / 2), 4, Math.floor(VIEW - CLOUD.width - 4));
    rows.push([x, y, type, param]);
    return x;
  };

  addCloud(MID, spawnY, OBJECT.platform, MARKER.start);
  let curX = MID;
  let curY = spawnY;

  for (let seg = 0; seg <= pairCount; seg++) {
    const steps = legSteps[seg];
    for (let s = 1; s <= steps; s++) {
      curY -= STEP;
      const isGoal = seg === pairCount && s === steps;
      const isCheckpoint = seg === 2 && s === 2;
      const isUpper = seg === pairCount && s === 3;
      const isAutoRise = seg === pairCount && s === 4;
      const isPortalEntry = seg < pairCount && s === steps;
      const swing = (s % 2 === 1 ? 1 : -1) * (20 + Math.floor(random() * 14));
      let nextCenter = isGoal || isAutoRise ? MID : clamp(curX + swing, 20, VIEW - 20);
      if (Math.abs(nextCenter - curX) > 36) nextCenter = clamp(curX + Math.sign(nextCenter - curX) * 32, 20, VIEW - 20);
      curX = nextCenter;

      if (isPortalEntry) {
        const leftEntrance = curX < MID;
        const entryX = clamp(Math.round(curX - CLOUD.width / 2), 8, VIEW - CLOUD.width - 8);
        rows.push([entryX, curY, OBJECT.platform, 0]);
        const exitY = curY - jumpHeights[seg];
        const offset = 24 + Math.floor(random() * 14);
        const exitCenter = clamp(MID + (leftEntrance ? offset : -offset), 22, VIEW - 22);
        const exitX = clamp(Math.round(exitCenter - CLOUD.width / 2), 8, Math.floor(VIEW - CLOUD.width - 8));
        rows.push([exitX, exitY, OBJECT.platform, 0]);
        const color = (seg % 3) as PortalColor;
        const pairId = seg + 1;
        rawPairs.push({ id: pairId, color, entry: { x: entryX, y: curY }, exit: { x: exitX, y: exitY } });
        waypoints.push({ x: entryX + CLOUD.width / 2, y: curY, portalId: pairId });
        curX = exitX + CLOUD.width / 2;
        curY = exitY;
      } else {
        const param = isGoal ? MARKER.goal : isAutoRise ? MARKER.autoRise
          : isUpper ? MARKER.upperCheckpoint : isCheckpoint ? MARKER.checkpoint : 0;
        const x = addCloud(curX, curY, OBJECT.platform, param);
        if (isCheckpoint || isUpper) rows.push([x + CLOUD.width - 4, curY + 1, OBJECT.checkpointFlag, 0]);
        waypoints.push({ x: x + CLOUD.width / 2, y: curY });
      }
    }
  }

  for (const [x, cy] of [...BOSS_P1_COORDS, ...BOSS_P2_COORDS]) rows.push([x, cy, OBJECT.platform, 0]);
  rows.sort((a, b) => b[1] - a[1]);
  const pairs = resolvePairs(rows, rawPairs);
  const stage: PortalStage = {
    id: 304,
    stage: 4,
    kind: "boss",
    rows,
    bossLines: [
      "门环兽：想抓到我？先跟上我的传送门吧！",
      "门环兽：晕头转向了……门环借你玩会儿！",
    ],
    side3: {
      pairs,
      bossEntryRows: resolveBossEntries(rows),
    },
  };
  return { stage, rawPairs, waypoints };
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
  const topBound = world.autoRiseLine ?? world.goal!;
  if (y < topBound + 8) return;
  const k = `${x},${y}`;
  if (!proposals.has(k)) proposals.set(k, [x, y, OBJECT.medal, 0]);
}

export function validatePortalConstraints(stage: PortalStage) {
  const pairs = stage.side3?.pairs ?? [];
  if (stage.kind === "climb" || pairs.length > 0) {
    if (pairs.length < 4 || pairs.length > 6) {
      throw new Error(`Stage ${stage.id}: expected 4-6 portal pairs, got ${pairs.length}`);
    }
    const startRow = stage.rows.find(r => r[3] === MARKER.start)!;
    const entries = pairs.map(p => ({ pair: p, row: stage.rows[p.entryRow], exit: stage.rows[p.exitRow] }));
    const nonAscending = entries.filter(({ row, exit }) => exit[1] >= row[1]).length;
    const crossScreen = entries.filter(({ row, exit }) => row[1] - exit[1] >= VIEW).length;
    if (nonAscending < Math.ceil(pairs.length * MIN_NON_ASCENDING) || crossScreen > MAX_CROSS_SCREEN) {
      throw new Error(`Stage ${stage.id}: ${nonAscending}/${pairs.length} non-ascending exits, ${crossScreen} cross-screen pairs`);
    }
    for (const { pair, row, exit } of entries) {
      if (row[1] > startRow[1] - VIEW) {
        throw new Error(`Stage ${stage.id}: portal ${pair.id} placed within first screen (${row[1]} > ${startRow[1] - VIEW})`);
      }
      const rise = row[1] - exit[1];
      if (rise < -MAX_DOWN_SCREENS * VIEW || rise > PORTAL.maxUpScreens * VIEW) {
        throw new Error(`Stage ${stage.id}: portal ${pair.id} exit rise ${rise} outside the permitted range`);
      }
      // Check exit safety zone: 45 original px (= 18 units) above exit, +-1 player width around exit
      const exitLeft = exit[0] - PLAYER_WIDTH;
      const exitRight = exit[0] + CLOUD.width + PLAYER_WIDTH;
      const safeTop = exit[1] - Math.ceil(45 * VIEW / ORIGINAL_HEIGHT);
      for (const other of stage.rows) {
        if (other === row || other === exit) continue;
        const [ox, oy, type, param] = other;
        if (type === OBJECT.checkpointFlag) continue;
        const obox = objectBox(type);
        const oLeft = isEnemy(type) && param > 0 ? Math.min(ox, param) : ox;
        const oRight = (isEnemy(type) && param > 0 ? Math.max(ox, param) : ox) + obox.width;
        if (type === OBJECT.spike || isEnemy(type)) {
          if (oRight > exitLeft && oLeft < exitRight && oy + obox.height > safeTop && oy < exit[1] + CLOUD.height) {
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
      const previous = sortedEntries[i - 1];
      const next = sortedEntries[i];
      const between = stage.rows.filter(([, y]) => y < previous.exit[1] && y > next.row[1]);
      const specialCloudRise = between.filter(row => isPlatform(row[2]) && row[2] !== OBJECT.platform)
        .reduce((rise, row) => rise + (row[2] === OBJECT.spring ? SPRING_CLOUD_RISE : ORDINARY_CLOUD_RISE), 0);
      const skipLimit = MIN_CLOUDS_BETWEEN_PORTALS * ORDINARY_CLOUD_RISE + specialCloudRise;
      if (between.filter(row => row[2] === OBJECT.platform).length < MIN_CLOUDS_BETWEEN_PORTALS
        || previous.exit[1] - next.row[1] <= skipLimit) {
        throw new Error(`Stage ${stage.id}: exit ${previous.pair.id} can skip the ordinary clouds before entry ${next.pair.id}`);
      }
    }
  }
}

export function auditClimb(level: ReachLevel & { side3?: PortalStageData }, plan: ClimbPlan,
                           proposals?: Map<string, number[]>, character: CharacterId = CHARACTER.white) {
  const pairs = level.side3?.pairs ?? resolvePairs(level.rows, plan.rawPairs);
  const world = createWorld(level.rows, seededRandom(level.id), null, character);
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
  let crossScreen = 0;
  let minExitClearance = Infinity;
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
    if (p.state === "dead" || p.state === "hurt" || p.invincible > 0 || clearance < 0) {
      throw new Error(`Stage ${level.id}, character ${character}, tick ${world.tick}: ${p.state} at (${p.x}, ${p.y}), waypoint ${wpIndex}, bottom clearance ${clearance.toFixed(2)}`);
    }

    for (const star of remainingMedals) {
      if (!star.consumed) continue;
      const screenY = Math.floor(star.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
      if (screenY <= ORIGINAL_HEIGHT) pickups.get(`${star.x},${star.y}`)?.modes.push("ordinary");
    }

    if (prevTickPending && !portals.pending && portals.flash?.remaining === PORTAL.flashTicks) {
      const { pair } = prevTickPending;
      const exitClearance = world.camera + VIEW - pair.exit.y;
      minExitClearance = Math.min(minExitClearance, exitClearance);
      if (exitClearance < 0 || wp?.portalId !== pair.id) {
        throw new Error(`Stage ${level.id}, character ${character}, tick ${world.tick}: unexpected portal ${pair.id} at waypoint ${wpIndex} with exit clearance ${exitClearance.toFixed(2)}`);
      }
      if (pair.exit.y < world.camera) crossScreen++;
      teleports++;
      wpIndex++;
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
  if (!report.goalReachable || teleports !== pairs.length || crossScreen > MAX_CROSS_SCREEN) {
    throw new Error(`Stage ${level.id}, character ${character}: goal=${report.goalReachable}, teleports=${teleports}/${pairs.length}, cross-screen=${crossScreen}, waypoint=${wpIndex}/${plan.waypoints.length}, stars=${report.reachable}`);
  }
  return { report, minBottomClearance, minExitClearance, teleports, crossScreen };
}

function buildAndFill(plan: ClimbPlan): PortalStage {
  const { stage } = plan;
  const proposals = new Map<string, number[]>();
  auditClimb(stage, plan, proposals);
  const candidates = [...proposals.values()].sort((a, b) => b[1] - a[1]);
  const minReachable = stage.kind === "boss" ? 120 : 100;
  const enriched = applyOverlay(
    stage,
    designLevelStars(stage, STAR_SPACING, level => auditClimb({ ...level, side3: { ...stage.side3!, pairs: resolvePairs(level.rows, plan.rawPairs) } }, plan).report, candidates, minReachable),
  );
  const pairs = resolvePairs(enriched.rows, plan.rawPairs);
  const bossEntryRows = stage.kind === "boss" ? resolveBossEntries(enriched.rows) : stage.side3?.bossEntryRows;
  const finalStage: PortalStage = {
    ...enriched,
    side3: { ...stage.side3!, pairs, ...(bossEntryRows ? { bossEntryRows } : {}) },
  };
  validatePortalConstraints(finalStage);
  return finalStage;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes("--check");
  const plans = [...([1, 2, 3] as const).map(buildClimbStage), buildBossStage()];
  const levels: PortalStage[] = checking
    ? JSON.parse(readFileSync(FILE, "utf8")).levels
    : plans.map(buildAndFill);
  for (const [i, plan] of plans.entries()) {
    validatePortalConstraints(levels[i]);
    const minStars = levels[i].kind === "boss" ? 120 : 100;
    for (const character of Object.values(CHARACTER)) {
      const { report, minBottomClearance, minExitClearance, teleports, crossScreen } = auditClimb(levels[i], plan, undefined, character);
      if (report.reachable < minStars) throw new Error(`Stage ${report.id}, character ${character}: only ${report.reachable} reachable stars`);
      process.stdout.write(`Stage ${report.id}, character ${character}: ${report.reachable}/${report.total} reachable stars, ${teleports} teleports (${crossScreen} cross-screen), min bottom clearance ${minBottomClearance.toFixed(2)}, exit ${minExitClearance.toFixed(2)}.\n`);
    }
  }
  if (!checking) writeFileSync(FILE, JSON.stringify({ version: 1, levels }) + "\n");
}
