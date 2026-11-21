/** M2.8e static geometry audit, not a no-damage playthrough solver.
 * Uses core's actual vertical step/boxes and discrete horizontal constants.
 * Platforms/rings are audited at their authored coordinates; enemy damage,
 * moving/vanishing schedules, invincibility and character powers are excluded.
 * A finite bitset graph preserves reachable integer x, coast speed and tick parity.
 *
 * [本作] TODO(verify) M2.8f adds a camera model (on by default): the camera only moves up
 * (world.ts: camera = min(camera, feet - VIEW * CAMERA_LINE), never above cameraTop), objects below it
 * are discarded exactly like core/objects.ts advanceObject, and the player dies below camera + VIEW +
 * DEATH_MARGIN. Each jump starts from the most optimistic camera its source allows, so a star reported
 * unreachable here really cannot be collected; `--geometry` restores the M2.8e camera-free audit.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { CAMERA_LINE, CHARACTER, CHECKPOINT_CAMERA_LINE, COAST_DECAY, COAST_INTERVAL, DEATH_MARGIN, GRAVITY, JUMP,
  LAND_BASE, LAND_WINDOW, MARKER, OBJECT, ORIGINAL_HEIGHT, PLATFORM_OFFSET, RUN, UNDERSIDE_BUFFER, VIEW, WALK }
  from "../../minigame/src/core/constants.ts";
import { isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { playerBox, playerDamageBox, spawnPlayer, startBounce, stepPlayer } from "../../minigame/src/core/player.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import type { LevelRows } from "../../minigame/src/core/types.ts";

export const TARGET_IDS = [1, 4, 7, 10, 13, 16, 19, 22] as const;
type Kind = "rise" | "spring" | "boost";
type Mode = "ordinary" | "double" | "spring" | "boost";
interface Frame { y: number; state: string; rising: boolean; width: number; height: number; damageHeight: number; insetX: number; doubled: boolean }
interface Geom { row: number; x: number; y: number; type: number; param: number; width: number; height: number; masks: Map<number, bigint> }
interface Source { row: number; phase: number; spawn: boolean; incoming: bigint[]; done: bigint[]; queued: boolean }
export interface ReachLevel { id: number; rows: LevelRows }
export interface StarReach { row: number; x: number; y: number; modes: Mode[] }
export interface ReachReport { id: number; total: number; reachable: number; unreachable: number[][]; stars: StarReach[]; platforms: number[]; boosts: number[]; sources: number; goalReachable: boolean }
const WIDTH = VIEW + 1, SPEEDS = RUN * 2 + 1;
const ALL = (1n << BigInt(WIDTH)) - 1n, EDGES = 1n | (1n << BigInt(VIEW)), INNER = ALL ^ EDGES;
const empty = () => Array<bigint>(SPEEDS).fill(0n);
const union = (states: readonly bigint[]) => states.reduce((a, b) => a | b, 0n);

function interval(lo: number, hi: number) {
  const left = Math.max(0, Math.floor(lo) + 1), right = Math.min(VIEW, Math.ceil(hi) - 1);
  return right < left ? 0n : ((1n << BigInt(right - left + 1)) - 1n) << BigInt(left);
}
function mask(obj: Geom, margin: number) {
  let bits = obj.masks.get(margin);
  if (bits === undefined) { bits = interval(obj.x - margin, obj.x + obj.width + margin); obj.masks.set(margin, bits); }
  return bits;
}

// Includes fresh presses (±WALK), held direction (±RUN) and release/coast, with exact edge clamp and parity decay.
export function horizontalStep(states: readonly bigint[], phase: number) {
  const next = empty(), decay = phase % COAST_INTERVAL === 0 ? COAST_DECAY : 0;
  for (let i = 0; i < SPEEDS; i++) {
    const bits = states[i]; if (!bits) continue;
    for (const move of new Set([-RUN, -WALK, i - RUN, WALK, RUN])) {
      const shifted = move >= 0 ? bits << BigInt(move) : bits >> BigInt(-move);
      const coast = Math.sign(move) * Math.max(0, Math.abs(move) - decay);
      next[coast + RUN] |= shifted & INNER;
      if (move <= 0 && (bits & interval(-1, -move + 1))) next[RUN] |= 1n;
      if (move >= 0 && (bits & interval(VIEW - move - 1, VIEW + 1))) next[RUN] |= 1n << BigInt(VIEW);
    }
  }
  return next;
}

function profile(kind: Kind, jumpAt: number) {
  const p = spawnPlayer(64, 0, CHARACTER.white); startBounce(p, kind);
  const frames: Frame[] = [];
  for (let tick = 1; tick <= 256; tick++) {
    stepPlayer(p, { ...NO_INPUT, pressJump: tick === jumpAt ? "M" : null }, tick);
    const box = playerBox(p), damage = playerDamageBox(p);
    frames.push({ y: p.y, state: p.state, rising: p.y < p.py, width: box.width, height: box.height,
      damageHeight: damage.height, insetX: damage.insetX, doubled: p.extraJumps > 0 });
    if (p.state === "fall" && p.y > LAND_WINDOW) return frames;
  }
  throw new Error("Jump did not return within audit horizon");
}
export const FLIGHTS = Object.fromEntries((["rise", "spring", "boost"] as const).map(kind => {
  const base = profile(kind, -1), unique = new Map<string, Frame[]>();
  for (let at = -1; at <= base.length; at++) {
    const frames = at < 0 ? base : profile(kind, at);
    unique.set(frames.map(f => `${f.y}:${f.state}:${f.height}:${f.doubled}`).join(";"), frames);
  }
  return [kind, [...unique.values()]];
})) as Record<Kind, Frame[][]>;

// core/objects.ts advanceObject: discarded once below the camera (bottom margin 0 for audits).
const discarded = (objectY: number, camera: number) =>
  Math.floor(objectY * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW) > ORIGINAL_HEIGHT;

/** M2.8f: heights (ring.y - star.y) a star collects on a straight boost rise from that ring (no double jump).
 * Heights missing from this set are the boost "dead zone": the ring snaps the player in the same tick,
 * and the next rising frames skip past the star. Uses the same rising window as auditLevel's collect. */
export function straightBoostHeights(limit = 220) {
  const medal = objectBox(OBJECT.medal).height, box = playerBox({ ...spawnPlayer(0, 0), state: "boost", age: 0 });
  const frames = [{ y: -LAND_BASE, height: box.height, rising: true },
    ...FLIGHTS.boost[0].map(f => ({ y: -LAND_BASE + f.y, height: f.height, rising: f.rising }))];
  const heights = new Set<number>();
  for (let dy = 0; dy <= limit; dy++) {
    const starY = -dy;
    if (frames.some(f => f.rising && starY > f.y - f.height - medal && starY < f.y - f.height + UNDERSIDE_BUFFER)) heights.add(dy);
  }
  return heights;
}

export interface AuditOptions { camera?: boolean }
export function auditLevel(level: ReachLevel, options: AuditOptions = {}): ReachReport {
  const cameraModel = options.camera ?? true;
  const cameraTop = Math.max(0, Math.min(...level.rows.map(([, y]) => y)) - VIEW);
  const follow = (camera: number, feet: number) => Math.max(cameraTop, Math.min(camera, feet - VIEW * CAMERA_LINE));
  const gone = (objectY: number, camera: number) => cameraModel && discarded(objectY, camera);
  const geometry: Geom[] = level.rows.map(([x, y, type, param], row) => ({ row, x, y, type, param }))
    .filter(obj => isPlatform(obj.type) || obj.type === OBJECT.boost || obj.type === OBJECT.medal)
    .map(obj => ({ ...obj, ...objectBox(obj.type), masks: new Map() }));
  const terrain = geometry.filter(obj => obj.type !== OBJECT.medal), stars = geometry.filter(obj => obj.type === OBJECT.medal);
  const terrainY = new Map<number, Geom[]>(), starY = new Map<number, Geom[]>();
  for (const obj of terrain) terrainY.set(obj.y, [...terrainY.get(obj.y) ?? [], obj]);
  for (const obj of stars) starY.set(obj.y, [...starY.get(obj.y) ?? [], obj]);
  const byRow = new Map(geometry.map(obj => [obj.row, obj]));
  const start = terrain.find(obj => obj.type === OBJECT.platform && obj.param === MARKER.start);
  if (!start) throw new Error(`Level ${level.id}: no spawn`);
  const goal = Math.min(...terrain.filter(obj => obj.param === MARKER.goal).map(obj => obj.y));
  const nodes = new Map<string, Source>(), queue: Source[] = [], modes = new Map<number, Set<Mode>>();
  const landed = new Set<number>(), boosted = new Set<number>();
  let goalReachable = false;
  function add(obj: Geom, phase: number, states: readonly bigint[], spawn = false) {
    if (!union(states) || obj.param === MARKER.goal) return;
    const key = `${obj.row}:${phase}:${spawn}`, source = nodes.get(key)
      ?? { row: obj.row, phase, spawn, incoming: empty(), done: empty(), queued: false };
    let changed = false;
    for (let i = 0; i < SPEEDS; i++) {
      if (states[i] & ~source.incoming[i]) changed = true;
      source.incoming[i] |= states[i];
    }
    if (changed && !source.queued) { source.queued = true; queue.push(source); }
    nodes.set(key, source);
  }
  const initial = empty(); initial[RUN] = 1n << BigInt(start.x + Math.floor(start.width / 2));
  add(start, 0, initial, true);
  function near(table: Map<number, Geom[]>, low: number, high: number) {
    const result: Geom[] = [];
    for (let y = Math.floor(low) + 1; y < high; y++) result.push(...table.get(y) ?? []);
    return result.sort((a, b) => a.row - b.row);
  }
  function collect(bits: bigint, y: number, height: number, halfWidth: number, rising: boolean, mode: Mode, camera: number) {
    const candidates = rising ? near(starY, y - height - objectBox(OBJECT.medal).height, y - height + UNDERSIDE_BUFFER)
      : near(starY, y - LAND_WINDOW, y);
    for (const star of candidates) if (!gone(star.y, camera) && (bits & mask(star, halfWidth))) {
      const set = modes.get(star.row) ?? new Set<Mode>(); set.add(mode); modes.set(star.row, set);
    }
  }
  const horizontalCache = new Map<string, bigint[]>();
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const source = queue[cursor]; source.queued = false;
    const delta = source.incoming.map((bits, i) => bits & ~source.done[i]);
    source.done = [...source.incoming];
    const obj = byRow.get(source.row)!, kind: Kind = obj.type === OBJECT.boost ? "boost" : obj.type === OBJECT.spring ? "spring" : "rise";
    const origin = obj.y + (source.spawn ? LAND_BASE : kind === "boost" ? -LAND_BASE : PLATFORM_OFFSET + LAND_BASE);
    // Most optimistic camera at this source: the spawn framing, else the follow line through the take-off feet.
    const startCamera = source.spawn ? Math.max(cameraTop, origin - LAND_BASE - VIEW * CHECKPOINT_CAMERA_LINE)
      : follow(Infinity, origin);
    if (kind === "boost") {
      const box = playerBox({ ...spawnPlayer(0, 0), state: "boost", age: 0 });
      collect(union(delta), origin, box.height, box.width >> 1, true, "boost", startCamera);
    }
    for (const flight of FLIGHTS[kind]) {
      let states = [...delta], camera = startCamera;
      for (let t = 0; t < flight.length; t++) {
        const f = flight[t], y = origin + f.y, phase = (source.phase + t + 1) % COAST_INTERVAL;
        if (cameraModel && y > camera + VIEW + DEATH_MARGIN) break;
        const cacheKey = `${phase}:${states.join(",")}`;
        let advanced = horizontalCache.get(cacheKey);
        if (!advanced) {
          advanced = horizontalStep(states, phase);
          if (horizontalCache.size > 20000) horizontalCache.clear();
          horizontalCache.set(cacheKey, advanced);
        }
        states = [...advanced];
        const head = y - f.height, quarter = f.width >> 2;
        const candidates = f.state === "fall" ? near(terrainY, y - LAND_WINDOW, y)
          : f.rising ? near(terrainY, head - Math.max(objectBox(OBJECT.boost).height, objectBox(OBJECT.spike).height), head + UNDERSIDE_BUFFER) : [];
        for (const target of candidates) {
          if (gone(target.y, camera)) continue;
          let hitMask = 0n, destination = false;
          if (f.state === "fall" && isPlatform(target.type)) {
            hitMask = mask(target, quarter); destination = true;
          } else if (f.rising && target.type === OBJECT.boost && head > target.y - UNDERSIDE_BUFFER && head < target.y + target.height) {
            hitMask = mask(target, quarter); destination = true;
          } else if (f.rising && target.type === OBJECT.spike && head > target.y - UNDERSIDE_BUFFER && head < target.y + target.height
            && y - f.damageHeight > target.y - UNDERSIDE_BUFFER && y - f.damageHeight < target.y + target.height) {
            hitMask = mask(target, -f.insetX);
          }
          if (!hitMask) continue;
          const hits = states.map(bits => bits & hitMask);
          if (destination && union(hits)) {
            if (target.type === OBJECT.boost) boosted.add(target.row); else landed.add(target.row);
            add(target, phase, hits);
          }
          states = states.map(bits => bits & ~hitMask);
        }
        const bits = union(states);
        if (bits && y < goal) goalReachable = true;
        if (bits && (f.rising || f.state === "fall")) collect(bits, y, f.height, f.width >> 1,
          f.rising, kind === "rise" ? f.doubled ? "double" : "ordinary" : kind, camera);
        camera = follow(camera, y);
        if (!bits || y < goal) break;
      }
    }
  }
  const entries = stars.map(star => ({ row: star.row, x: star.x, y: star.y, modes: [...modes.get(star.row) ?? []].sort() }));
  return { id: level.id, total: stars.length, reachable: entries.filter(star => star.modes.length).length,
    unreachable: entries.filter(star => !star.modes.length).map(star => [star.x, star.y]), stars: entries,
    platforms: [...landed].sort((a, b) => a - b), boosts: [...boosted].sort((a, b) => a - b), sources: nodes.size, goalReachable };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (key: string) => { const at = process.argv.indexOf(key); return at < 0 ? undefined : process.argv[at + 1]; };
  const data = JSON.parse(readFileSync(arg("--input") ?? new URL("../../data/levels24.json", import.meta.url), "utf8"));
  const ids = arg("--levels")?.split(",").map(Number) ?? [...TARGET_IDS];
  const camera = !process.argv.includes("--geometry");
  const reports: ReachReport[] = [];
  for (const id of ids) {
    const report = auditLevel(data.levels.find((level: ReachLevel) => level.id === id), { camera }); reports.push(report);
    process.stdout.write(`Level ${id}: ${report.reachable}/${report.total}; unreachable ${JSON.stringify(report.unreachable)}; sources ${report.sources}\n`);
  }
  if (arg("--json")) writeFileSync(arg("--json")!, JSON.stringify({ physics: { JUMP, GRAVITY, WALK, RUN, COAST_DECAY, COAST_INTERVAL }, reports }, null, 2) + "\n");
}
