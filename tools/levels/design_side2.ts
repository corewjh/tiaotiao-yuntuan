/** Offline M3.2 generator. --check audits the exported stages using the production fixed-step world. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { CHARACTER, COAST_DECAY, COAST_INTERVAL, ENDLESS, FLIP, LAND_BASE, MARKER, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH, PLATFORM_OFFSET,
  PLAYER_BOX_PIXELS, VIEW } from "../../minigame/src/core/constants.ts";
import { objectBox } from "../../minigame/src/core/objects.ts";
import { playerBox } from "../../minigame/src/core/player.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { CharacterId, World } from "../../minigame/src/core/types.ts";
import { stepWorld } from "../../minigame/src/core/world.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import type { ReachLevel, ReachReport, StarReach } from "./star_reach.ts";
import { createFlipWorld } from "./side2World.ts";

export interface FlipStage {
  id: number;
  stage: number;
  kind: "climb" | "boss";
  rows: number[][];
  hint?: { x: number; y: number };
  bossLines?: [string, string];
}

type Point = { x: number; y: number };
interface InvertedLeg { entry: Point; exit: Point; gaps: Point[] }
interface ClimbPlan { stage: FlipStage; normal: Point[][]; inverted: InvertedLeg[] }
const FILE = new URL("../../minigame/subpkg_side2/levels.json", import.meta.url);
const CLOUD = objectBox(OBJECT.platform);
const STAR = objectBox(OBJECT.medal);
const PLAYER_WIDTH = Math.trunc(PLAYER_BOX_PIXELS.fall[0][0] * VIEW / ORIGINAL_WIDTH);
const STEP = 32;
const RECOVERY = 2 * STEP;
const INTRO_HEIGHTS = [224, 224, 224, 320, 224] as const;
const MID = VIEW / 2;
const STAR_SPACING = 12;

type Range = readonly [number, number];
interface ClimbRecipe {
  seed: number;
  heights: readonly Range[];
  flipCenters: readonly Range[];
  step: number;
  offsets: readonly number[];
  gapWidth: number;
  gapStep: Range;
}

// Each layout has a different climb rhythm and lateral route. A fixed seed keeps exports reproducible.
const RECIPES: Readonly<Partial<Record<number, ClimbRecipe>>> = {
  2: { seed: 2026112202, heights: [[204, 218], [229, 248], [203, 233], [286, 313], [199, 217]],
    flipCenters: [[32, 34], [77, 80], [46, 48], [90, 92]], step: 34,
    offsets: [-17, -4, 12, 20, 6], gapWidth: 43, gapStep: [28, 35] },
  3: { seed: 2026112203, heights: [[230, 247], [204, 222], [235, 255], [333, 358], [197, 211]],
    flipCenters: [[83, 85], [39, 41], [96, 98], [54, 56]], step: 31,
    offsets: [16, -18, 19, -11], gapWidth: 41, gapStep: [25, 33] },
  4: { seed: 2026112204, heights: [[276, 294], [278, 296], [272, 292], [352, 378], [344, 368]],
    flipCenters: [[66, 68], [24, 27], [58, 60], [101, 103]], step: 37,
    offsets: [20, 22, 9, -12, -22, -9], gapWidth: 47, gapStep: [30, 38] },
};

const between = (random: () => number, [low, high]: Range) => low + Math.floor(random() * (high - low + 1));
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

function seededNormalLeg(recipe: ClimbRecipe, random: () => number, entry: Point, exit: Point, recovering: boolean) {
  const away = entry.x < MID ? 1 : -1;
  const recoveryX = entry.x + away * between(random, [36, 42]);
  const first = recovering ? { x: recoveryX, y: entry.y + RECOVERY } : entry;
  const steps: Point[] = recovering ? [first] : [];
  let { x, y } = first;
  const count = Math.round((y - exit.y) / recipe.step);
  for (let remaining = count - 1; remaining >= 0; remaining--) {
    const rise = y - exit.y;
    // Keep each gap within a single ordinary jump and reserve room for the remaining rows.
    y -= between(random, [Math.max(28, rise - 40 * remaining), Math.min(40, rise - 28 * remaining)]);
    if (remaining === 0) {
      x = exit.x;
    } else if (recovering && y >= entry.y - 16) {
      // Stay clear of the exit flip cloud on the way back up past its height.
      x = entry.x + away * between(random, [23, 43]);
    } else {
      const index = count - remaining;
      const proportion = index / count;
      const center = first.x + (exit.x - first.x) * proportion;
      const proposed = Math.round(center) + recipe.offsets[index % recipe.offsets.length] + between(random, [-4, 4]);
      x = clamp(proposed, Math.max(14, x - 40, exit.x - 40 * remaining),
        Math.min(VIEW - 14, x + 40, exit.x + 40 * remaining));
    }
    steps.push({ x, y });
  }
  return steps;
}

export function buildClimb(stage: number): ClimbPlan {
  const boss = stage === 4;
  const goal = boss ? 112 : VIEW;
  const recipe = RECIPES[stage];
  const random = seededRandom(recipe?.seed ?? 0);
  const heights = recipe?.heights.map(range => between(random, range)) ?? INTRO_HEIGHTS;
  const flipCenters = recipe?.flipCenters.map(range => between(random, range)) ?? [MID, MID, MID, 68];
  const spawn = goal + heights.reduce((sum, height) => sum + height, 0);
  const rows: number[][] = [[MID - CLOUD.width / 2, spawn, OBJECT.platform, MARKER.start]];
  const normal: Point[][] = [], inverted: InvertedLeg[] = [];
  let bottom = spawn;
  for (const [index, height] of heights.entries()) {
    const top = bottom - height;
    const entry = { x: flipCenters[index - 1] ?? MID, y: bottom };
    const exit = { x: flipCenters[index] ?? MID, y: top };
    if (index % 2 === 0) {
      const recovering = index > 0;
      const firstY = recovering ? bottom + RECOVERY : bottom - STEP;
      const steps = recipe ? seededNormalLeg(recipe, random, entry, exit, recovering)
        : Array.from({ length: (firstY - top) / STEP + 1 }, (_, step) => {
          const y = firstY - step * STEP;
          const x = y === top ? MID : MID + (recovering ? (step % 2 ? 23 : 45) : (step % 2 ? 24 : -24));
          return { x, y };
        });
      const checkpoint = index === 2 ? steps[4] : undefined;
      const upperCheckpoint = boss && index === 4 ? steps.at(-3) : undefined;
      for (const point of steps) {
        const { x, y } = point;
        const marker = point === checkpoint ? MARKER.checkpoint : point === upperCheckpoint ? MARKER.upperCheckpoint
          : y === goal ? MARKER.goal : 0;
        const type = y === top && y !== goal ? OBJECT.flipCloud : OBJECT.platform;
        if (marker === MARKER.goal && !boss) {
          for (const gx of ENDLESS.spawnXs) rows.push([gx, y, OBJECT.platform, MARKER.goal]);
        } else {
          rows.push([x - CLOUD.width / 2, y, type, marker]);
        }
        if (marker === MARKER.checkpoint || marker === MARKER.upperCheckpoint) {
          rows.push([x + CLOUD.width / 2 - 3, y + 1, OBJECT.checkpointFlag, 0]);
        }
      }
      if (recipe) {
        // The spring branch is on the normal-gravity side of the route, where it launches up.
        const branch = steps[between(random, [recovering ? 3 : 1, steps.length - 3])];
        rows.push([branch.x < MID ? VIEW - CLOUD.width - 3 : 3, branch.y, OBJECT.spring, 0]);
      }
      normal.push(steps);
    } else {
      const gaps: Point[] = [];
      const firstGap = bottom - (recipe ? between(random, [66, 76]) : 2 * STEP);
      let priorCenter = clamp(entry.x, 47, 81);
      for (let y = firstGap, row = 0; y >= top + RECOVERY + 16; row++) {
        const width = recipe ? Math.max(29, recipe.gapWidth - 2 * row + between(random, [-2, 2]))
          : Math.max(26, 3 * PLAYER_WIDTH - row * 3);
        const baseCenter = recipe ? clamp(entry.x + (exit.x - entry.x) * (bottom - y) / height, 48, 80) : MID;
        const offset = recipe ? Math.round(recipe.offsets[row % recipe.offsets.length] / 3) : 0;
        const center = recipe ? clamp(Math.round(baseCenter) + offset,
          Math.max(CLOUD.width + Math.ceil(width / 2), priorCenter - 8),
          Math.min(VIEW - CLOUD.width - Math.floor(width / 2), priorCenter + 8)) : MID + (row % 2 ? 8 : 0);
        priorCenter = center;
        const left = center - Math.ceil(width / 2) - CLOUD.width;
        const right = center + Math.floor(width / 2);
        const hazard = stage === 3 && index === 3 && row % 2 === 1;
        rows.push([left, y, hazard ? OBJECT.spike : OBJECT.platform, 0],
          [right, y, stage >= 2 && row % 2 === 0 ? OBJECT.vanish : OBJECT.platform, 0]);
        if (hazard) {
          // M3.3e §1: patrol on the left side within [16, 40] without entering the inverted gap.
          const patrolSpan = Math.max(16, Math.min(26, left - 9));
          rows.push([3, y - 11, OBJECT.firstEnemy, 3 + patrolSpan]);
        }
        gaps.push({ x: center, y });
        y -= recipe ? between(random, recipe.gapStep) : 24;
      }
      rows.push([exit.x - CLOUD.width / 2, top, OBJECT.flipCloud, 0]);
      if (!boss && index === 3) {
        // M3.3e §2: place a second flip-back cloud on the opposite side within [goal + 128, goal + 256].
        const partner: readonly [number, number] = stage === 1 ? [18, top]
          : stage === 2 ? [6, top]
          : [96, goal + 157];
        rows.push([partner[0], partner[1], OBJECT.flipCloud, 0]);
      }
      inverted.push({ entry, exit, gaps });
    }
    bottom = top;
  }
  if (!boss) rows.push([52, goal, OBJECT.finishFlag, 0]);
  // M3.3e §3: one fixed mid-arena cloud at (52, 60) so all 4 characters can reliably hit Flip Beast in both gravities.
  if (boss) rows.push([52, 60, OBJECT.platform, 0]);
  rows.sort((a, b) => b[1] - a[1]);
  return { stage: { id: 200 + stage, stage, kind: boss ? "boss" : "climb", rows,
    ...(stage === 1 && { hint: { x: MID, y: spawn - INTRO_HEIGHTS[0] + STEP * 2 } }),
    ...(boss && { bossLines: ["翻云兽：来帮我把云毯翻个面！", "翻云兽：云毯翻好了，这一面晒太阳！"] }),
  }, normal, inverted };
}

function steer(world: World, x: number) {
  const { player, tick } = world;
  let drift = 0;
  for (let speed = Math.abs(player.coast), frame = tick + 1; speed > 0; frame++) {
    drift += speed;
    if (frame % COAST_INTERVAL === 0) speed = Math.max(0, speed - COAST_DECAY);
  }
  const delta = x - player.x;
  if (Math.abs(delta - Math.sign(player.coast) * drift) <= 4 || Math.abs(delta) <= 3) return NO_INPUT;
  return { ...NO_INPUT, heldL: delta < 0, heldR: delta > 0 };
}

function proposeStars(world: World, proposals: Map<string, number[]>, direction: 1 | -1) {
  const p = world.player;
  if (p.landed || p.state === "standing" || p.state === "dead" || p.state === "hurt") return;
  const center = p.state === "fall" ? p.y - 4 * direction : p.y - playerBox(p).height * direction;
  const y = Math.round(center - STAR.height / 2);
  for (const dx of [0, -10, 10]) {
    const x = Math.round(p.x - STAR.width / 2 + dx);
    proposals.set(`${x},${y}`, [x, y, OBJECT.medal, 0]);
  }
}

export function auditClimb(level: ReachLevel, plan: ClimbPlan, proposals = new Map<string, number[]>(),
                           character: CharacterId = CHARACTER.white) {
  const world = createFlipWorld(level.rows, { random: () => 0.5, character });
  const stars: StarReach[] = level.rows.flatMap(([x, y, type], row) => type === OBJECT.medal ? [{ x, y, row, modes: [] }] : []);
  const pickups = new Map(stars.map(star => [`${star.x},${star.y}`, star]));
  const platforms: number[] = [];
  const medals = world.objects.filter(obj => obj.type === OBJECT.medal);
  let leg = 0, target = 0, gap = 0, returnedFromExit = false;
  let minBottomClearance = Infinity, minDeathClearance = Infinity, flips = 0;
  let lastX: number = MID;
  for (let frame = 0; frame < 2000 && world.result === "playing"; frame++) {
    const p = world.player;
    const direction = p.flip!.direction;
    const climb = plan.normal[leg];
    const inverse = plan.inverted[leg];
    if (direction === -1 && inverse) {
      while (gap < inverse.gaps.length && p.y < inverse.gaps[gap].y - CLOUD.height) gap++;
      lastX = returnedFromExit ? plan.normal[leg + 1][0].x : (inverse.gaps[gap] ?? inverse.exit).x;
    } else {
      lastX = (climb?.[target] ?? inverse?.gaps[0])?.x ?? lastX;
    }
    const camera = world.camera;
    const remainingMedals = medals.filter(obj => !obj.consumed);
    stepWorld(world, steer(world, lastX));
    const now = p.flip!.direction;
    if (world.goal !== null && p.y <= world.goal + VIEW && now !== 1) {
      throw new Error(`Stage ${level.id}, frame ${frame + 1}: reached goal screen under inverted gravity`);
    }
    if (direction === -1 || now === -1) {
      const clearance = world.camera + VIEW - p.y - playerBox(p).height;
      minBottomClearance = Math.min(minBottomClearance, clearance);
      const deathClearance = world.camera + VIEW + FLIP.invertedDeathMargin - p.y;
      minDeathClearance = Math.min(minDeathClearance, deathClearance);
      if (deathClearance < 0) {
        throw new Error(`Stage ${level.id}, frame ${frame + 1}: inverted death clearance ${deathClearance.toFixed(2)} (player ${p.y}, camera ${world.camera.toFixed(2)})`);
      }
    }
    if (p.state === "dead") throw new Error(`Stage ${level.id}: route died at tick ${world.tick}, x=${p.x}, y=${p.y}`);
    for (const star of remainingMedals) {
      if (!star.consumed) continue;
      const screenY = Math.floor(star.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
      if (screenY <= ORIGINAL_HEIGHT) pickups.get(`${star.x},${star.y}`)!.modes.push("ordinary");
    }
    if (p.landed && direction === 1 && climb?.[target]?.y === p.y - LAND_BASE - PLATFORM_OFFSET) {
      const point = climb[target++];
      const row = level.rows.findIndex(([x, y, type]) => x + CLOUD.width / 2 === point.x && y === point.y
        && (type === OBJECT.platform || type === OBJECT.flipCloud));
      if (row >= 0) platforms.push(row);
    }
    if (p.landed && direction === -1 && inverse && p.y === inverse.exit.y + CLOUD.height - LAND_BASE - PLATFORM_OFFSET) {
      returnedFromExit = true;
    }
    if (direction !== now) {
      flips++;
      if (now === 1) {
        leg++;
        target = gap = 0;
        returnedFromExit = false;
      }
    }
    proposeStars(world, proposals, now);
  }
  const unreachable = stars.filter(star => !star.modes.length).map(({ x, y }) => [x, y]);
  const report: ReachReport = { id: level.id, total: stars.length, reachable: stars.length - unreachable.length,
    unreachable, stars, platforms, boosts: [], sources: platforms.length, goalReachable: world.result === "finishing" };
  if (!report.goalReachable || flips !== 4) {
    throw new Error(`Stage ${level.id}: goal ${report.goalReachable}, ${flips} flips, leg ${leg + 1} point ${target}, x=${world.player.x}, y=${world.player.y}, targetX=${lastX}`);
  }
  if (report.reachable !== world.medals) {
    throw new Error(`Stage ${level.id}: detected ${report.reachable} collected stars, final tally ${world.medals}`);
  }
  return { report, minBottomClearance, minDeathClearance, flips };
}

export function auditFlipBackClouds(level: FlipStage, plan: ClimbPlan, character: CharacterId = CHARACTER.white) {
  const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
  const flipBacks = level.rows.filter(row => row[2] === OBJECT.flipCloud && row[1] >= goal + VIEW && row[1] <= goal + 2 * VIEW);
  if (flipBacks.length !== 2) throw new Error(`Stage ${level.id}: expected 2 flip-back clouds in [goal+128, goal+256], got ${flipBacks.length}`);
  const centers = flipBacks.map(row => row[0] + CLOUD.width / 2);
  if (!(centers.some(cx => cx < MID) && centers.some(cx => cx > MID))) {
    throw new Error(`Stage ${level.id}: flip-back clouds must sit on left and right sides, got centers ${centers.join(",")}`);
  }
  for (const targetCloud of flipBacks) {
    const targetX = targetCloud[0] + CLOUD.width / 2;
    const world = createFlipWorld(level.rows, { random: () => 0.5, character });
    let leg = 0, target = 0, gap = 0, returnedFromExit = false, hitTarget = false;
    let lastX: number = MID;
    for (let frame = 0; frame < 1800 && world.result === "playing" && !hitTarget; frame++) {
      const p = world.player;
      const direction = p.flip!.direction;
      const climb = plan.normal[leg];
      const inverse = plan.inverted[leg];
      if (direction === -1 && inverse) {
        while (gap < inverse.gaps.length && p.y < inverse.gaps[gap].y - CLOUD.height) gap++;
        lastX = returnedFromExit ? plan.normal[leg + 1][0].x
          : gap < inverse.gaps.length ? inverse.gaps[gap].x : leg === 1 ? targetX : inverse.exit.x;
      } else {
        lastX = (climb?.[target] ?? inverse?.gaps[0])?.x ?? lastX;
      }
      stepWorld(world, steer(world, lastX));
      if (p.state === "dead") {
        throw new Error(`Stage ${level.id}, char ${character}: died reaching flip-back (${targetCloud[0]}, ${targetCloud[1]}) at tick ${world.tick}`);
      }
      const now = p.flip!.direction;
      if (p.landed && direction === 1 && climb?.[target]?.y === p.y - LAND_BASE - PLATFORM_OFFSET) target++;
      if (p.landed && direction === -1 && inverse && p.y === inverse.exit.y + CLOUD.height - LAND_BASE - PLATFORM_OFFSET) {
        returnedFromExit = true;
      }
      if (leg === 1 && direction === -1 && p.landed
        && Math.abs(p.x - targetX) <= CLOUD.width
        && Math.abs(p.y - (targetCloud[1] + CLOUD.height - LAND_BASE - PLATFORM_OFFSET)) <= 2) {
        hitTarget = true;
      }
      if (direction !== now && now === 1) {
        leg++;
        target = gap = 0;
        returnedFromExit = false;
      }
    }
    if (!hitTarget) {
      throw new Error(`Stage ${level.id}, char ${character}: could not hit flip-back cloud (${targetCloud[0]}, ${targetCloud[1]}) from inverted fall`);
    }
  }
}

function buildAndFill(plan: ClimbPlan) {
  const { stage } = plan;
  const proposals = new Map<string, number[]>();
  auditClimb(stage, plan, proposals);
  const candidates = [...proposals.values()].sort((a, b) => b[1] - a[1]);
  const minReachable = stage.kind === "boss" ? 120 : 100;
  return applyOverlay(stage, designLevelStars(stage, STAR_SPACING, level => auditClimb(level, plan).report, candidates, minReachable));
}

export function sharedStageRows(a: FlipStage, b: FlipStage, alignStarts = false) {
  const comparable = (level: FlipStage) => {
    const [startX, startY] = alignStarts ? level.rows.find(row => row[3] === MARKER.start)! : [0, 0];
    return level.rows.filter(([, , type, marker]) => marker !== MARKER.start && marker !== MARKER.goal
      && type !== OBJECT.finishFlag).map(([x, y, type, marker]) => `${x - startX},${y - startY},${type},${marker}`);
  };
  const left = comparable(a), right = comparable(b);
  const remaining = new Map<string, number>();
  for (const row of left) remaining.set(row, (remaining.get(row) ?? 0) + 1);
  let shared = 0;
  for (const row of right) {
    const count = remaining.get(row) ?? 0;
    if (count === 0) continue;
    shared++;
    remaining.set(row, count - 1);
  }
  return { shared, eligible: Math.min(left.length, right.length) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes("--check");
  const plans = [1, 2, 3, 4].map(buildClimb);
  const levels: FlipStage[] = checking ? JSON.parse(readFileSync(FILE, "utf8")).levels : plans.map(buildAndFill);
  for (const [i, plan] of plans.entries()) {
    const minStars = levels[i].kind === "boss" ? 120 : 100;
    for (const character of Object.values(CHARACTER)) {
      const { report, minBottomClearance, minDeathClearance, flips } = auditClimb(levels[i], plan, new Map(), character);
      if (report.reachable < minStars) throw new Error(`Stage ${report.id}, char ${character}: only ${report.reachable} reachable stars`);
      if (levels[i].kind === "climb") auditFlipBackClouds(levels[i], plan, character);
      if (character === CHARACTER.white) {
        process.stdout.write(`Stage ${report.id}: ${report.reachable}/${report.total} reachable stars, ${flips} flips, minimum inverted clearance bottom ${minBottomClearance.toFixed(2)}, death ${minDeathClearance.toFixed(2)}.\n`);
      }
    }
  }
  for (const [index, stage] of levels.entries()) {
    for (const other of levels.slice(index + 1)) {
      const exact = sharedStageRows(stage, other);
      const aligned = sharedStageRows(stage, other, true);
      process.stdout.write(`${stage.id}/${other.id}: ${exact.shared}/${exact.eligible} shared rows, ${aligned.shared}/${aligned.eligible} with starts aligned.\n`);
    }
  }
  if (!checking) writeFileSync(FILE, JSON.stringify({ version: 1, levels }) + "\n");
}
