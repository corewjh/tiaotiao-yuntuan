/** Offline M3.2 generator. --check audits the exported stages using the production fixed-step world. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { COAST_DECAY, COAST_INTERVAL, LAND_BASE, MARKER, OBJECT, ORIGINAL_HEIGHT, ORIGINAL_WIDTH, PLATFORM_OFFSET,
  PLAYER_BOX_PIXELS, VIEW } from "../../minigame/src/core/constants.ts";
import { objectBox } from "../../minigame/src/core/objects.ts";
import { playerBox } from "../../minigame/src/core/player.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { World } from "../../minigame/src/core/types.ts";
import { createFlipWorld, stepWorld } from "../../minigame/src/core/world.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import type { ReachLevel, ReachReport, StarReach } from "./star_reach.ts";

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
const LEG_HEIGHTS = [224, 224, 224, 320, 224] as const;
const MID = VIEW / 2;
const STAR_SPACING = 12;

export function buildClimb(stage: number): ClimbPlan {
  const boss = stage === 4;
  const goal = boss ? 112 : VIEW;
  const spawn = goal + LEG_HEIGHTS.reduce((sum, height) => sum + height, 0);
  const rows: number[][] = [[MID - CLOUD.width / 2, spawn, OBJECT.platform, MARKER.start]];
  const normal: Point[][] = [], inverted: InvertedLeg[] = [];
  const z = stage % 2 === 0 ? -1 : 1;
  let bottom = spawn;
  for (const [index, height] of LEG_HEIGHTS.entries()) {
    const top = bottom - height;
    if (index % 2 === 0) {
      const steps: Point[] = [];
      const recovering = index > 0;
      const firstY = recovering ? bottom + RECOVERY : bottom - STEP;
      for (let y = firstY, step = 0; y >= top; y -= STEP, step++) {
        const x = y === top ? MID : MID + z * (recovering ? (step % 2 ? 23 : 45) : (step % 2 ? 24 : -24));
        const marker = index === 2 && y === bottom - 2 * STEP ? MARKER.checkpoint
          : boss && y === goal + 2 * STEP ? MARKER.upperCheckpoint : y === goal ? MARKER.goal : 0;
        const type = y === top && y !== goal ? OBJECT.flipCloud : OBJECT.platform;
        rows.push([x - CLOUD.width / 2, y, type, marker]);
        if (marker === MARKER.checkpoint || marker === MARKER.upperCheckpoint) {
          rows.push([x + CLOUD.width / 2 - 3, y + 1, OBJECT.checkpointFlag, 0]);
        }
        steps.push({ x, y });
      }
      if (stage >= 2) {
        // The spring branch is on the normal-gravity side of the route, where it launches up.
        rows.push([z === 1 ? 12 : 92, bottom - 3 * STEP, OBJECT.spring, 0]);
      }
      normal.push(steps);
    } else {
      const gaps: Point[] = [];
      for (let y = bottom - 2 * STEP, row = 0; y >= top + RECOVERY + 16; y -= 24, row++) {
        const center = MID + z * (row % 2 ? 8 : 0);
        const width = Math.max(26, 3 * PLAYER_WIDTH - row * 3);
        const left = center - Math.ceil(width / 2) - CLOUD.width;
        const right = center + Math.floor(width / 2);
        const hazard = stage === 3 && index === 3 && row % 2 === 1;
        rows.push([left, y, hazard ? OBJECT.spike : OBJECT.platform, 0],
          [right, y, stage >= 2 && row % 2 === 0 ? OBJECT.vanish : OBJECT.platform, 0]);
        if (hazard) rows.push([z === 1 ? 3 : VIEW - objectBox(OBJECT.firstEnemy).width - 3,
          y - 11, OBJECT.firstEnemy, 0]);
        gaps.push({ x: center, y });
      }
      rows.push([MID - CLOUD.width / 2, top, OBJECT.flipCloud, 0]);
      inverted.push({ entry: { x: MID, y: bottom }, exit: { x: MID, y: top }, gaps });
    }
    bottom = top;
  }
  if (!boss) rows.push([52, goal, OBJECT.finishFlag, 0]);
  rows.sort((a, b) => b[1] - a[1]);
  return { stage: { id: 200 + stage, stage, kind: boss ? "boss" : "climb", rows,
    ...(stage === 1 && { hint: { x: MID, y: spawn - LEG_HEIGHTS[0] + STEP * 2 } }),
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

export function auditClimb(level: ReachLevel, plan: ClimbPlan, proposals = new Map<string, number[]>()) {
  const world = createFlipWorld(level.rows, { random: () => 0.5 });
  const stars: StarReach[] = level.rows.flatMap(([x, y, type], row) => type === OBJECT.medal ? [{ x, y, row, modes: [] }] : []);
  const pickups = new Map(stars.map(star => [`${star.x},${star.y}`, star]));
  const platforms: number[] = [];
  const medals = world.objects.filter(obj => obj.type === OBJECT.medal);
  let leg = 0, target = 0, gap = 0, returnedFromExit = false;
  let minBottomClearance = Infinity, flips = 0;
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
    if (direction === -1 || now === -1) {
      const clearance = world.camera + VIEW - p.y - playerBox(p).height;
      minBottomClearance = Math.min(minBottomClearance, clearance);
      if (clearance < 0) throw new Error(`Stage ${level.id}, frame ${frame + 1}: inverted bottom clearance ${clearance.toFixed(2)} (player ${p.y}, camera ${world.camera.toFixed(2)})`);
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
  return { report, minBottomClearance, flips };
}

function buildAndFill(plan: ClimbPlan) {
  const { stage } = plan;
  const proposals = new Map<string, number[]>();
  auditClimb(stage, plan, proposals);
  const candidates = [...proposals.values()].sort((a, b) => b[1] - a[1]);
  return applyOverlay(stage, designLevelStars(stage, STAR_SPACING, level => auditClimb(level, plan).report, candidates));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes("--check");
  const plans = [1, 2, 3, 4].map(buildClimb);
  const levels: FlipStage[] = checking ? JSON.parse(readFileSync(FILE, "utf8")).levels : plans.map(buildAndFill);
  for (const [i, plan] of plans.entries()) {
    const { report, minBottomClearance, flips } = auditClimb(levels[i], plan);
    if (report.reachable < 100) throw new Error(`Stage ${report.id}: only ${report.reachable} reachable stars`);
    process.stdout.write(`Stage ${report.id}: ${report.reachable}/${report.total} reachable stars, ${flips} flips, minimum bottom clearance ${minBottomClearance.toFixed(2)}.\n`);
  }
  if (!checking) writeFileSync(FILE, JSON.stringify({ version: 1, levels }) + "\n");
}
