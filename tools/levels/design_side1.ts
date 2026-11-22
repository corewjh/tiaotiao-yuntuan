/** Offline M3.1 build. Run with --check to audit the exported package without rewriting it. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { CHARACTER, COAST_DECAY, COAST_INTERVAL, ENDLESS, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET, VIEW, WEATHER } from "../../minigame/src/core/constants.ts";
import { EndlessGenerator } from "../../minigame/src/core/endlessGen.ts";
import { isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { CharacterId, InputSnapshot, World } from "../../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import { isWindCloud } from "../../minigame/src/core/weather.ts";
import type { WeatherMode } from "../../minigame/src/core/weather.ts";
import type { SideLevel } from "../../minigame/src/platform/side1.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { auditLevel } from "./star_reach.ts";

// [本作] TODO(verify): M3.1 terrain recipes. Start/finish heights follow mainline worlds 2–3.
// M3.3d §2: 104 pre-boss climb extended to >= 1800 units (>= 120 reachable stars, >= 70 fixed-route stars).
const RECIPES: readonly {
  seed: number; tier: number; start: number; goal: number; enemy: number; mode?: WeatherMode;
}[] = [
  { seed: 2026112101, tier: 1, start: 2288, goal: 92, enemy: 10, mode: "rain" },
  { seed: 2026112102, tier: 2, start: 2294, goal: 92, enemy: 12, mode: "sun" },
  { seed: 2026112103, tier: 2, start: 2369, goal: 92, enemy: 13, mode: "windLightning" },
  { seed: 2026112104, tier: 2, start: 2250, goal: 112, enemy: 10 },
];
const FILE = new URL("../../minigame/subpkg_side1/levels.json", import.meta.url);
const CLOUD = objectBox(OBJECT.platform);
const STAR = objectBox(OBJECT.medal);
const STAR_SPACING = 12;
export const SIDE1_BOSS_MIN_CLIMB = 1800;
export const SIDE1_BOSS_MIN_ROUTE_STARS = 70;
export const SIDE1_BOSS_MIN_REACHABLE = 120;
function selectThinClouds(rows: number[][], route: number[][], aboveY: number, seed: number) {
  for (const row of route) if (row[2] === OBJECT.vanish) row[2] = OBJECT.platform;
  const clouds = rows.filter(row => isPlatform(row[2]) && row[3] >= 0 && row[1] <= aboveY);
  const candidates = clouds.filter(row => row[2] === OBJECT.platform || row[2] === OBJECT.vanish)
    .filter(row => !route.includes(row));
  const random = seededRandom(seed);
  const ordered = candidates.map(row => ({ row, sort: random() })).sort((a, b) => a.sort - b.sort);
  for (const { row } of ordered.slice(0, Math.round(clouds.length / 2))) row[2] = OBJECT.thinCloud;
}

function bridgeSaturatedRain(rows: number[][], route: number[][], aboveY: number, goal: number) {
  const wet = (row: number[]) => row[2] === OBJECT.platform && row[3] >= 0 && row[1] <= aboveY;
  const bridge = (lower: number[], upper: number[]) => {
    if (!wet(lower) || wet(upper)) return;
    const gap = lower[1] + WEATHER.rain.maxDepth - upper[1];
    if (gap <= ENDLESS.seamRise) return;
    // Resilient footholds bridge from the fully sunk route to springs, flags and rings.
    for (let offset = 40; offset < gap - 24; offset += 40) {
      const x = Math.round(upper[0] + (lower[0] - upper[0]) * offset / gap);
      rows.push([Math.max(0, Math.min(VIEW - CLOUD.width, x)), upper[1] + offset, OBJECT.vanish, 0]);
    }
  };
  for (let i = 1; i < route.length; i++) bridge(route[i - 1], route[i]);
  bridge(route.at(-1)!, [route.at(-1)![0], goal, OBJECT.platform, MARKER.goal]);
  for (const ring of rows.filter(row => row[2] === OBJECT.boost)) {
    const lower = route.find(row => row[1] === ring[1] + 22);
    if (lower) bridge(lower, ring);
  }
}

function placeCheckpoint(rows: number[][], route: number[][], y: number, marker: number) {
  const checkpoint = route.reduce((best, row) => Math.abs(row[1] - y) < Math.abs(best[1] - y) ? row : best);
  checkpoint[2] = OBJECT.platform;
  checkpoint[3] = marker;
  rows.push([checkpoint[0] + CLOUD.width - 3, checkpoint[1] + 1, OBJECT.checkpointFlag, 0]);
  return checkpoint;
}

export function bossApproach(level: SideLevel) {
  const ascent = level.rows.find(row => row[3] === MARKER.autoRise)!;
  const rows = level.rows.filter(row => row[1] >= ascent[1])
    .map(row => row === ascent ? [row[0], row[1], row[2], MARKER.goal] : row);
  return { ...level, rows };
}

function steer(world: World, targetX: number): InputSnapshot {
  const { player, tick } = world;
  let drift = 0;
  for (let speed = Math.abs(player.coast), frame = tick + 1; speed > 0; frame++) {
    drift += speed;
    if (frame % COAST_INTERVAL === 0) speed = Math.max(0, speed - COAST_DECAY);
  }
  const delta = targetX - player.x;
  if (Math.abs(delta - Math.sign(player.coast) * drift) <= 4 || Math.abs(delta) <= 3) return NO_INPUT;
  return { ...NO_INPUT, heldL: delta < 0, heldR: delta > 0 };
}

interface BossWaypoint { readonly x: number; readonly y: number; readonly jumpGap: boolean }

function generateLayout(recipe: typeof RECIPES[number], index: number) {
  const { seed, tier, start, goal, enemy, mode } = recipe;
  const boss = mode === undefined;
  const generator = new EndlessGenerator(seed, Array<number>(ENDLESS.worldCount).fill(enemy));
  const aboveY = start - VIEW;
  const rows = ENDLESS.spawnXs.map(x => [x, start, OBJECT.platform, x === ENDLESS.spawnX ? MARKER.start : 0]);
  const route: number[][] = [];
  let top = start;
  while (top > goal + 20) {
    const piece = generator.append(tier);
    for (const row of piece.rows) {
      const [x, relativeY, type, param] = row;
      const y = start + relativeY;
      if (y <= goal + 20) continue;
      const translated = [x, y, type, param];
      rows.push(translated);
      if (piece.path.includes(row)) route.push(translated);
    }
    top = start + piece.top;
  }
  // The fixed goal row can cut a generated leg short. Bridge any remaining gap with the route's last column.
  for (let y = route.at(-1)![1] - 32; y > goal + 18; y -= 32) {
    const row = [route.at(-1)![0], y, OBJECT.platform, 0];
    rows.push(row);
    route.push(row);
  }
  let lightningAboveY: number | undefined;
  if (boss) {
    const upper = placeCheckpoint(rows, route, 322, MARKER.upperCheckpoint);
    const ascent = route.find(row => row[1] < upper[1])!;
    ascent[2] = OBJECT.platform;
    ascent[3] = MARKER.autoRise;
    rows.push([18, 78, OBJECT.platform, 0], [86, 78, OBJECT.platform, 0], [52, 43, OBJECT.platform, 0]);
  } else {
    const checkpoint = placeCheckpoint(rows, route, Math.round((start + goal) / 2), MARKER.checkpoint);
    if (mode === "windLightning") lightningAboveY = checkpoint[1];
  }
  rows.push(...ENDLESS.spawnXs.map(x => [x, goal, OBJECT.platform, MARKER.goal]));
  if (!boss) rows.push([52, goal, OBJECT.finishFlag, 0]);
  if (mode === "sun") selectThinClouds(rows, route, aboveY, seed);
  if (mode === "rain") {
    // Keep a spring or a fixed flag available at the transition from saturated rain clouds to dry rows.
    const beforeCheckpoint = route[route.findIndex(row => row[3] === MARKER.checkpoint) - 1];
    beforeCheckpoint[2] = OBJECT.spring;
    beforeCheckpoint[3] = 0;
    const beforeGoal = route.at(-1)!;
    beforeGoal[2] = OBJECT.spring;
    beforeGoal[3] = 0;
    bridgeSaturatedRain(rows, route, aboveY, goal);
  }
  const level: SideLevel = {
    id: 101 + index, stage: index + 1, kind: boss ? "boss" : "climb",
    rows: rows.sort((a, b) => b[1] - a[1]),
    ...(mode && { weather: { mode, aboveY, lightningAboveY } }),
    ...(boss && { bossLines: ["雷雨云：听说有人欺负我家阿闷？", "雷雨云：原来是阿闷先捣乱……雨停了。"] }),
  };
  return { level, route };
}

export function buildBossRoute(): BossWaypoint[] {
  const { level, route } = generateLayout(RECIPES[3], 3);
  const ascentY = level.rows.find(row => row[3] === MARKER.autoRise)![1];
  const approach = route.filter(row => row[1] >= ascentY).sort((a, b) => b[1] - a[1]);
  const startY = level.rows.find(row => row[3] === MARKER.start)![1];
  return approach.map((row, i) => {
    const prevY = i === 0 ? startY : approach[i - 1][1];
    return { x: row[0] + CLOUD.width / 2, y: row[1], jumpGap: prevY - row[1] > 42 };
  });
}

export function auditBossClimb(level: SideLevel, waypoints: readonly BossWaypoint[] = buildBossRoute(),
                               character: CharacterId = CHARACTER.white, proposals?: Map<string, number[]>) {
  // Remove invincibility orbs during audit so the fixed route never relies on orb powers.
  const approach = bossApproach(level);
  const noOrbs = approach.rows.filter(row => row[2] !== OBJECT.orb);
  const world = createWorld(noOrbs, seededRandom(level.id), null, character);
  const startY = level.rows.find(row => row[3] === MARKER.start)![1];
  const goalY = level.rows.find(row => row[3] === MARKER.goal)![1];
  const ascentY = level.rows.find(row => row[3] === MARKER.autoRise)![1];
  let wpIndex = 0;
  let apexY = world.player.y;
  for (let frame = 0; frame < 4000 && world.result === "playing"; frame++) {
    const p = world.player;
    const wp = waypoints[wpIndex];
    const targetX = wp ? wp.x : ENDLESS.spawnX + CLOUD.width / 2;
    let input = steer(world, targetX);
    if (wp && wp.jumpGap && p.vy >= -4 && p.extraJumps === 0 && p.y > wp.y + 8) {
      input = { ...input, pressJump: input.heldL ? "L" : input.heldR ? "R" : "M" };
    }
    stepWorld(world, input);
    if (p.state === "dead" || p.state === "hurt" || p.invincible > 0) {
      throw new Error(`Stage ${level.id}, character ${character}, tick ${world.tick}: ${p.state} at (${p.x}, ${p.y}), wp ${wpIndex}/${waypoints.length}`);
    }
    if (p.y < apexY) apexY = p.y;
    if (p.landed) {
      const landedY = p.y - LAND_BASE - PLATFORM_OFFSET;
      while (wpIndex < waypoints.length && waypoints[wpIndex].y >= landedY - 2) wpIndex++;
    } else if (wp && p.y < wp.y - 24 && p.vy < 0) {
      // Boost/spring overshot past current waypoint; advance to the next waypoint above.
      while (wpIndex < waypoints.length && waypoints[wpIndex].y > p.y + 10) wpIndex++;
    }
    if (proposals && !p.landed && p.state !== "standing") {
      const x = Math.max(4, Math.min(VIEW - STAR.width - 4, Math.round(p.x - STAR.width / 2)));
      const y = Math.round(p.y - 12);
      if (y > ascentY + STAR_SPACING) proposals.set(`${x},${y}`, [x, y, OBJECT.medal, 0]);
    }
  }
  if (world.result !== "finishing") {
    throw new Error(`Stage ${level.id}, character ${character}: failed to reach Boss entry (wp ${wpIndex}/${waypoints.length}, y=${world.player.y})`);
  }
  return {
    collected: world.medals,
    climbHeight: startY - goalY,
    approachHeight: startY - ascentY,
    goalReachable: true,
  };
}

function buildStage(recipe: typeof RECIPES[number], index: number): SideLevel {
  const boss = recipe.mode === undefined;
  const { level } = generateLayout(recipe, index);
  if (!boss) return applyOverlay(level, designLevelStars(level, STAR_SPACING));
  // Fill the boss approach by itself so automatic ascent cannot invalidate its star minimum.
  const proposals = new Map<string, number[]>();
  const waypoints = buildBossRoute();
  auditBossClimb(level, waypoints, CHARACTER.white, proposals);
  const candidates = [...proposals.values()].sort((a, b) => b[1] - a[1]);
  return applyOverlay(level, designLevelStars(bossApproach(level), STAR_SPACING, auditLevel, candidates, SIDE1_BOSS_MIN_REACHABLE));
}

function verifyStage(level: SideLevel) {
  const authored = auditLevel(level);
  const counted = level.kind === "boss" ? auditLevel(bossApproach(level)) : authored;
  const minReachable = level.kind === "boss" ? SIDE1_BOSS_MIN_REACHABLE : 100;
  if (!authored.goalReachable || !counted.goalReachable || counted.reachable < minReachable) {
    throw new Error(`Stage ${level.id}: goal ${authored.goalReachable}, reachable stars ${counted.reachable}`);
  }
  if (level.kind === "boss") {
    const waypoints = buildBossRoute();
    const collected: number[] = [];
    for (const character of Object.values(CHARACTER)) {
      const result = auditBossClimb(level, waypoints, character);
      if (result.approachHeight < SIDE1_BOSS_MIN_CLIMB || result.collected < SIDE1_BOSS_MIN_ROUTE_STARS) {
        throw new Error(`Stage ${level.id}, char ${character}: climb ${result.approachHeight}, collected ${result.collected}`);
      }
      collected.push(result.collected);
    }
    process.stdout.write(`Stage ${level.id}: ${counted.reachable}/${counted.total} reachable stars; fixed-route collected ${collected.join("/")}.\n`);
    return;
  }
  const { mode, aboveY } = level.weather ?? {};
  const eligible = (row: number[]) => row[3] >= 0 && row[1] <= (aboveY ?? Infinity);
  let route = counted;
  if (mode === "rain") {
    route = auditLevel({ ...level, rows: level.rows.map(row => row[2] === OBJECT.platform && eligible(row)
      ? [row[0], row[1] + WEATHER.rain.maxDepth, row[2], row[3]] : row) });
  } else if (mode === "sun") {
    const clouds = level.rows.filter(row => isPlatform(row[2]) && eligible(row));
    const ratio = clouds.filter(row => row[2] === OBJECT.thinCloud).length / clouds.length;
    if (ratio < 0.4 || ratio > 0.6) throw new Error(`Stage ${level.id}: thin-cloud proportion ${ratio}`);
    route = auditLevel({ ...level, rows: level.rows.filter(row => row[2] !== OBJECT.thinCloud) });
  } else if (mode === "windLightning") {
    const distance = WEATHER.wind.speed * WEATHER.wind.duration;
    route = auditLevel({ ...level, rows: level.rows.map(row => {
      if (!isWindCloud(row[2]) || !eligible(row)) return row;
      const x = row[0] + distance;
      return [x > VIEW ? x - VIEW - CLOUD.width : x, row[1], row[2], row[3]];
    }) });
  }
  if (!route.goalReachable || route.reachable < 100) {
    throw new Error(`Stage ${level.id}: weather goal ${route.goalReachable}, reachable stars ${route.reachable}`);
  }
  process.stdout.write(`Stage ${level.id}: ${counted.reachable}/${counted.total} camera-reachable stars; weather route clear (${route.reachable} stars).\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checking = process.argv.includes("--check");
  const levels: SideLevel[] = checking ? JSON.parse(readFileSync(FILE, "utf8")).levels : RECIPES.map(buildStage);
  for (const level of levels) verifyStage(level);
  if (!checking) writeFileSync(FILE, JSON.stringify({ version: 1, levels }) + "\n");
}
