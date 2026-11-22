// M3.3b block A: deterministic replay harness. Every scenario uses a fixed world seed and a fixed
// input sequence (generated from its own seed, independent of the game state), then records one row
// per logic tick. tools/record-replay.ts wrote tests/fixtures/replay_m33b.json.gz once, before the
// refactor; tests/replayBaseline.test.ts compares against it and must never regenerate it.
import { readFileSync } from "node:fs";
import { BOSS_ORDER } from "../../minigame/src/core/boss/animation.ts";
import { MARKER, OBJECT } from "../../minigame/src/core/constants.ts";
import { LEVELS } from "../../minigame/src/core/levels.ts";
import { seededRandom } from "../../minigame/src/core/seededRandom.ts";
import { LevelSession } from "../../minigame/src/core/session.ts";
import type { CharacterId, InputSnapshot, JumpDirection, LevelRows, World } from "../../minigame/src/core/types.ts";
import type { WeatherOptions } from "../../minigame/src/core/weather.ts";
import type { BossClass } from "../../minigame/src/core/boss/arena.ts";
import { createEndlessWorld, createFlipWorld, createWorld, stepWorld } from "../../minigame/src/core/world.ts";
// Side 1 / Side 2 Bosses resolve by id; importing their modules keeps the lookup independent of where they live.
import "../../minigame/src/core/boss/thunderCloud.ts";
import "../../minigame/src/core/boss/flipBeast.ts";
import * as side3 from "../../minigame/src/side3/index.ts";

export const REPLAY_FRAMES = 1500;
export const REPLAY_FIXTURE = new URL("../fixtures/replay_m33b.json.gz", import.meta.url);

interface SideLevelData {
  id: number; kind: "climb" | "boss"; rows: number[][];
  weather?: WeatherOptions;
  side3?: { pairs?: { entryRow: number; moveRange?: number }[] };
}

function sideLevel(chapter: 1 | 2 | 3, id: number): SideLevelData {
  const url = new URL(`../../minigame/subpkg_side${chapter}/levels.json`, import.meta.url);
  const level = (JSON.parse(readFileSync(url, "utf8")).levels as SideLevelData[]).find(entry => entry.id === id);
  if (!level) throw new Error(`missing side level ${id}`);
  return level;
}

// A human-like input stream: hold a direction for a while, tap jumps now and then.
export function inputStream(seed: number) {
  const random = seededRandom(seed, 0x5eed);
  let held: "L" | "R" | null = null;
  let left = 12; // Let scripted drops land before the first steering input.
  return (): InputSnapshot => {
    let pressL = false, pressR = false;
    if (left-- <= 0) {
      const roll = random();
      const next = roll < 0.4 ? "L" : roll < 0.8 ? "R" : null;
      pressL = next === "L" && held !== "L";
      pressR = next === "R" && held !== "R";
      held = next;
      left = 2 + Math.floor(random() * 24);
    }
    const jumpRoll = random();
    const pressJump: JumpDirection | null = jumpRoll < 0.09 ? (held === "L" ? "L" : held === "R" ? "R" : "M") : null;
    return { heldL: held === "L", heldR: held === "R", pressL, pressR, pressJump };
  };
}

function dropAbove(world: World, x: number, y: number) {
  const p = world.player;
  p.x = p.px = x;
  p.y = p.py = y;
  p.vx = p.vy = p.coast = 0;
  p.state = "fall";
  p.age = 0;
  p.landed = p.previouslyLanded = false;
}

function dropOnto(world: World, objectIndex: number) {
  const obj = world.objects[objectIndex];
  dropAbove(world, obj.x + 18, obj.y - 3);
}

function dropToGoal(world: World) {
  if (world.goal === null) throw new Error("boss scenario without goal");
  const goal = world.objects.find(obj => obj.param === MARKER.goal)!;
  dropAbove(world, goal.x + 18, world.goal - 2);
}

function firstIndex(rows: LevelRows, test: (row: readonly number[]) => boolean) {
  const index = rows.findIndex(test);
  if (index < 0) throw new Error("replay setup target missing");
  return index;
}

/** A side module as shipped in subpkg_sideN/sideN.js (version / bossClass / attach). */
export interface ReplaySideModule {
  bossClass(level: never): BossClass | null;
  attach(world: World, level: never): void;
}
export interface ReplaySideModules { side1?: ReplaySideModule; side2?: ReplaySideModule; side3?: ReplaySideModule }

export interface Scenario {
  readonly name: string;
  readonly create: () => World;
}

const LIVES = 30;
const withLives = (world: World) => { world.lives = LIVES; return world; };

function mainline(id: number, seed: number, character: CharacterId) {
  const level = LEVELS.find(entry => entry.id === id)!;
  const boss = level.kind === "boss" ? BOSS_ORDER[level.world - 1] : null;
  const world = withLives(createWorld(level.rows, seededRandom(seed), boss, character, new LevelSession()));
  if (boss) dropToGoal(world);
  return world;
}

// A preset Boss HP starts the fight in a later phase, the same path a respawn takes (LevelSession.bossHp).
function session(bossHp: number | null = null) {
  const value = new LevelSession();
  value.bossHp = bossHp;
  return value;
}

// With `mod` the world is built the way the game does (module bossClass + attach); without it, the pre-refactor way.
function weatherLevel(id: number, seed: number, character: CharacterId,
                      setup?: (world: World, level: SideLevelData) => void, bossHp: number | null = null,
                      mod?: ReplaySideModule) {
  const level = sideLevel(1, id);
  const world = withLives(mod
    ? createWorld(level.rows, seededRandom(seed), mod.bossClass(level as never), character, session(bossHp))
    : createWorld(level.rows, seededRandom(seed), level.kind === "boss" ? "thunder_cloud" : null,
      character, session(bossHp), level.weather));
  mod?.attach(world, level as never);
  setup?.(world, level);
  return world;
}

function flipLevel(id: number, seed: number, character: CharacterId, setup: (world: World, level: SideLevelData) => void,
                   bossHp: number | null = null, mod?: ReplaySideModule) {
  const level = sideLevel(2, id);
  const world = withLives(mod
    ? createWorld(level.rows, seededRandom(seed), mod.bossClass(level as never), character, session(bossHp))
    : createFlipWorld(level.rows, {
      random: seededRandom(seed), boss: level.kind === "boss" ? "flip_beast" : undefined, character,
      session: session(bossHp),
    }));
  mod?.attach(world, level as never);
  setup(world, level);
  return world;
}

function portalLevel(id: number, seed: number, character: CharacterId, setup: (world: World, level: SideLevelData) => void,
                     bossHp: number | null = null, mod: ReplaySideModule = side3) {
  const level = sideLevel(3, id);
  const world = withLives(createWorld(level.rows, seededRandom(seed), mod.bossClass(level as never), character, session(bossHp)));
  mod.attach(world, level as never);
  setup(world, level);
  return world;
}

export function replayScenarios(m: ReplaySideModules = {}): readonly Scenario[] {
  return [
  { name: "main-1", create: () => mainline(1, 101, 0) },
  { name: "main-3-boss", create: () => mainline(3, 103, 1) },
  { name: "main-15-boss", create: () => mainline(15, 115, 2) },
  { name: "endless", create: () => {
    const world = withLives(createEndlessWorld(20261122, 3, undefined, { perks: true, runtimeLayout: true }));
    world.random = seededRandom(777);
    return world;
  } },
  { name: "side-101", create: () => weatherLevel(101, 1101, 0, undefined, null, m.side1) },
  { name: "side-103", create: () => weatherLevel(103, 1103, 1, (world, level) =>
    dropOnto(world, firstIndex(level.rows, row => row[2] === OBJECT.platform && row[3] === MARKER.checkpoint)), null, m.side1) },
  { name: "side-104-boss", create: () => weatherLevel(104, 1104, 2, world => dropToGoal(world), null, m.side1) },
  { name: "side-201", create: () => flipLevel(201, 1201, 3, (world, level) =>
    dropOnto(world, firstIndex(level.rows, row => row[2] === OBJECT.flipCloud)), null, m.side2) },
  { name: "side-204-boss", create: () => flipLevel(204, 1204, 0, world => dropToGoal(world), null, m.side2) },
  { name: "side-301", create: () => portalLevel(301, 1301, 1, (world, level) =>
    dropOnto(world, level.side3!.pairs![0].entryRow), null, m.side3) },
  { name: "side-303", create: () => portalLevel(303, 1303, 2, (world, level) =>
    dropOnto(world, level.side3!.pairs!.find(pair => (pair.moveRange ?? 0) > 0)!.entryRow), null, m.side3) },
  { name: "side-304-boss", create: () => portalLevel(304, 1304, 3, world => dropToGoal(world), null, m.side3) },
  { name: "side-104-boss-late", create: () => weatherLevel(104, 2104, 3, world => dropToGoal(world), 20, m.side1) },
  { name: "side-204-boss-late", create: () => flipLevel(204, 2204, 1, world => dropToGoal(world), 20, m.side2) },
  { name: "side-304-boss-late", create: () => portalLevel(304, 2304, 0, world => dropToGoal(world), 20, m.side3) },
  ];
}

export const SCENARIOS = replayScenarios();

export const REPLAY_FIELDS = ["x", "y", "vx", "vy", "camera", "medals", "bossHp", "bossX", "bossY",
  "state", "lives", "score", "result", "arena", "gravity"] as const;
export type ReplayRow = (number | string | null)[];

function record(world: World): ReplayRow {
  const p = world.player;
  const boss = world.arena?.boss ?? null;
  return [p.x, p.y, p.vx, p.vy, world.camera, world.medals, boss?.hp ?? null, boss?.x ?? null, boss?.y ?? null,
    p.state, world.lives, world.score, world.result, world.arena?.phase ?? null, p.flip?.direction ?? 0];
}

export function runScenario(scenario: Scenario, seed: number, frames = REPLAY_FRAMES): ReplayRow[] {
  const world = scenario.create();
  const next = inputStream(seed);
  const rows: ReplayRow[] = [record(world)];
  for (let frame = 0; frame < frames; frame++) {
    const input = next();
    const offers = world.endless?.perks?.offers;
    if (offers?.length) world.endless!.choosePerk(world, offers[0]);
    stepWorld(world, input);
    rows.push(record(world));
  }
  return rows;
}

export const scenarioSeed = (index: number) => 0xA11CE + index * 7919;
