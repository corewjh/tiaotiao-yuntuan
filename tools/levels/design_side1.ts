/** Offline M3.1 build. Run with --check to audit the exported package without rewriting it. */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ENDLESS, MARKER, OBJECT, VIEW, WEATHER } from "../../minigame/src/core/constants.ts";
import { EndlessGenerator } from "../../minigame/src/core/endlessGen.ts";
import { isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { isWindCloud } from "../../minigame/src/core/weather.ts";
import type { WeatherMode } from "../../minigame/src/core/weather.ts";
import type { SideLevel } from "../../minigame/src/platform/side1.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { auditLevel } from "./star_reach.ts";

// [本作] TODO(verify): M3.1 terrain recipes. Start/finish heights follow mainline worlds 2–3.
const RECIPES: readonly {
  seed: number; tier: number; start: number; goal: number; enemy: number; mode?: WeatherMode;
}[] = [
  { seed: 2026112101, tier: 1, start: 2288, goal: 92, enemy: 10, mode: "rain" },
  { seed: 2026112102, tier: 2, start: 2294, goal: 92, enemy: 12, mode: "sun" },
  { seed: 2026112103, tier: 2, start: 2369, goal: 92, enemy: 13, mode: "windLightning" },
  { seed: 2026112104, tier: 2, start: 1420, goal: 112, enemy: 10 },
];
const FILE = new URL("../../minigame/subpkg_side1/levels.json", import.meta.url);
const CLOUD = objectBox(OBJECT.platform);
const STAR_SPACING = 12;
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

function buildStage(recipe: typeof RECIPES[number], index: number): SideLevel {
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
  // Fill the boss approach by itself so automatic ascent cannot invalidate its 100-star minimum.
  return applyOverlay(level, designLevelStars(boss ? bossApproach(level) : level, STAR_SPACING));
}

function verifyStage(level: SideLevel) {
  const authored = auditLevel(level);
  const counted = level.kind === "boss" ? auditLevel(bossApproach(level)) : authored;
  if (!authored.goalReachable || !counted.goalReachable || counted.reachable < 100) {
    throw new Error(`Stage ${level.id}: goal ${authored.goalReachable}, reachable stars ${counted.reachable}`);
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
