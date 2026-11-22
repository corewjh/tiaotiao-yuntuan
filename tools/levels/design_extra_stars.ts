/** [本作] TODO(verify): M2.8e authored star overlay, deterministic and reproducible.
 * M2.8f rules: (1) column stars avoid the straight-boost dead zone (straightBoostHeights);
 * (2) every audit uses star_reach's camera model; (3) side-by-side rings (|dy| <= PAIR_BAND) are mutually
 * exclusive after one boost, so only the ring with the longest column keeps it and its partners keep their
 * PAIR_KEEP lowest stars; the level is then topped up to >= 100 camera-reachable stars on ordinary routes.
 * CLI: `node tools/levels/design_extra_stars.ts` rewrites extra_stars.json and resets data/levels24.json to
 * the overlay-free base; then `python3 tools/levels/build_levels.py --overlay-only` merges the new overlay. */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { OBJECT, VIEW, MARKER } from "../../minigame/src/core/constants.ts";
import { isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { auditLevel, FLIGHTS, straightBoostHeights, TARGET_IDS } from "./star_reach.ts";
import type { ReachReport } from "./star_reach.ts";

type Row = number[];
type StarLevel = { id: number; rows: Row[] };
interface Level extends StarLevel { world: number; stage: number }
interface Edit { add: Row[]; move: { from: Row; to: Row }[]; columns: { ring: number[]; stars: Row[] }[]; before: Summary; after?: Summary }
interface Summary { total: number; reachable: number; unreachable: number[][] }
export interface Overlay {
  version: number;
  baseline: { commit: string; levels: Record<string, string>; nonStars: Record<string, string>; endless: string };
  levels: Record<string, Edit>;
}
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const FILE = `${ROOT}data/design/extra_stars.json`;
const digest = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");
const encode = (value: unknown) => JSON.stringify(value);
const key = (row: readonly number[]) => row.join(",");
const summary = (report: ReachReport): Summary => ({ total: report.total, reachable: report.reachable, unreachable: report.unreachable });

export function applyOverlay<T extends StarLevel>(level: T, edit: Edit) {
  const rows = level.rows.map(row => [...row]);
  for (const move of edit.move) {
    const at = rows.findIndex(row => key(row) === key(move.from));
    if (at >= 0) rows[at] = [...move.to];
    else if (!rows.some(row => key(row) === key(move.to))) throw new Error(`Missing moved star ${key(move.from)}`);
  }
  for (const row of edit.add) if (!rows.some(old => key(old) === key(row))) rows.push([...row]);
  return { ...level, rows: rows.sort((a, b) => b[1] - a[1]) };
}
function removeOverlay(level: Level, edit: Edit) {
  const rows = level.rows.map(row => [...row]);
  for (const added of edit.add) {
    const at = rows.findIndex(row => key(row) === key(added));
    if (at >= 0) rows.splice(at, 1);
  }
  for (const move of edit.move) {
    const at = rows.findIndex(row => key(row) === key(move.to));
    if (at >= 0) rows[at] = [...move.from];
  }
  return { ...level, rows: rows.sort((a, b) => b[1] - a[1]) };
}

function clearSpot(star: Row, rows: Row[]) {
  const size = objectBox(OBJECT.medal), [x, y] = star;
  if (x < 0 || x + size.width > VIEW) return false;
  for (const [ox, oy, type, param] of rows) {
    if (!(isPlatform(type) || type === OBJECT.medal || type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy)) continue;
    const box = objectBox(type);
    let left = ox, right = ox + box.width;
    if ((isPlatform(type) || type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy) && param > 0) {
      left = Math.min(ox, param); right = Math.max(ox, param) + box.width;
    }
    if (x < right + 2 && x + size.width > left - 2 && y < oy + box.height + 2 && y + size.height > oy - 2) return false;
  }
  return true;
}
function pathSpacing(all: Level[], level: Level) {
  const other = all.find(item => item.world === level.world && item.stage === 2)!;
  const auto = other.rows.find(row => row[3] === MARKER.autoRise)![1];
  const goal = other.rows.find(row => row[3] === MARKER.goal)![1];
  const ys = [...new Set(other.rows.filter(row => row[2] === OBJECT.medal && row[1] < auto && row[1] > goal).map(row => row[1]))].sort((a, b) => a - b);
  const gaps = ys.slice(1).map((y, i) => y - ys[i]).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}

export const PAIR_BAND = 24, PAIR_KEEP = 2;
export function stripOverlay(input: { levels: Level[] }): Level[] {
  const old: Overlay | undefined = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : undefined;
  return input.levels.map(level => {
    if (!old?.levels[level.id]) return level;
    // Only strip an overlay when the current target no longer matches its original baseline.
    return digest(encode(level)) === old.baseline.levels[level.id] ? level : removeOverlay(level, old.levels[level.id]);
  });
}

export function designLevelStars(level: StarLevel, spacing: number, audit = auditLevel,
                                 routeCandidates: readonly Row[] = [], minReachable = 100): Edit {
  const { id } = level;
  const before = audit(level);
  const edit: Edit = { add: [], move: [], columns: [], before: summary(before) };
  const goal = level.rows.find(row => row[3] === MARKER.goal)![1];
  const checkpoint = (level.rows.find(row => row[3] === MARKER.checkpoint)
    ?? level.rows.find(row => row[3] === MARKER.upperCheckpoint))![1];
  const boostRise = -Math.min(...FLIGHTS.boost.flat().filter(frame => !frame.doubled).map(frame => frame.y));
  let working = level.rows.map(row => [...row]);
  const live = straightBoostHeights(boostRise);
  const rings = level.rows.filter(row => row[2] === OBJECT.boost);
  const columns: { ring: Row; stars: Row[] }[] = [];
  // Audit a generously spaced vertical grid, then choose a safe subset. Star geometry never blocks movement.
  for (const ring of rings) {
    const center = ring[0] + Math.floor(objectBox(OBJECT.boost).width / 2) - Math.floor(objectBox(OBJECT.medal).width / 2);
    let chosen: Row[] = [];
    const offsets = [0];
    for (let offset = 3; offset < objectBox(OBJECT.boost).width / 2; offset += 3) offsets.push(offset, -offset);
    for (const offset of offsets) {
      const candidates: Row[] = [];
      for (let dy = spacing; dy <= boostRise; dy++) {
        const row = [center + offset, ring[1] - dy, OBJECT.medal, 0];
        // M2.8f rule 1: only heights a straight boost rise actually sweeps (no dead zone).
        if (live.has(dy) && row[1] > goal + spacing && clearSpot(row, working)) candidates.push(row);
      }
      const report = audit({ ...level, rows: [...working, ...candidates] });
      const reachable = new Set(report.stars.filter(star => star.modes.includes("boost")).map(star => `${star.x},${star.y}`));
      let attempt: Row[] = [];
      for (const gap of [spacing * 2, spacing]) {
        const spaced: Row[] = [];
        for (const row of candidates) {
          if (spaced.length === 8) break;
          if (reachable.has(`${row[0]},${row[1]}`) && spaced.every(star => Math.abs(star[1] - row[1]) >= gap)
            && clearSpot(row, [...working, ...spaced])) spaced.push(row);
        }
        if (spaced.length > attempt.length) attempt = spaced;
      }
      if (attempt.length > chosen.length) chosen = attempt;
      if (chosen.length >= 8) break;
    }
    if (chosen.length < 5) throw new Error(`Level ${id}, boost ${ring.slice(0, 2)}: only ${chosen.length} clear reachable column stars`);
    columns.push({ ring, stars: chosen }); working.push(...chosen);
  }
  // M2.8f rule 3: after one boost the camera discards a side-by-side partner ring, so only one column of
  // each group can be collected. The longest column stays; partners keep their PAIR_KEEP lowest stars.
  for (const column of columns) {
    const group = columns.filter(other => Math.abs(other.ring[1] - column.ring[1]) <= PAIR_BAND);
    if (group.length < 2) continue;
    const primary = group.reduce((best, other) => other.stars.length > best.stars.length ? other : best);
    if (column === primary) continue;
    const keep = [...column.stars].sort((a, b) => b[1] - a[1]).slice(0, PAIR_KEEP);
    working = working.filter(row => !column.stars.includes(row) || keep.includes(row));
    column.stars = column.stars.filter(row => keep.includes(row));
  }
  for (const column of columns) {
    edit.columns.push({ ring: column.ring.slice(0, 2), stars: column.stars }); edit.add.push(...column.stars);
  }
  // Keep every original star. Relocate only points the static audit could not reach.
  for (const [x, y] of before.unreachable) {
    const original = working.find(row => row[2] === OBJECT.medal && row[0] === x && row[1] === y)!;
    const platforms = level.rows.map((row, index) => ({ row, index })).filter(item => before.platforms.includes(item.index))
      .sort((a, b) => Math.abs(a.row[1] - y) + Math.abs(a.row[0] - x) - Math.abs(b.row[1] - y) - Math.abs(b.row[0] - x));
    let replacement: Row | undefined;
    for (const { row: platform } of platforms) {
      const candidate = [platform[0] + 6, platform[1] - spacing * 2, OBJECT.medal, 0];
      if (candidate[1] <= goal + spacing || !clearSpot(candidate, working.filter(row => row !== original))) continue;
      const report = audit({ ...level, rows: [...working, candidate] });
      if (report.stars.at(-1)?.modes.length) { replacement = candidate; break; }
    }
    if (!replacement) throw new Error(`Cannot safely relocate original star ${id}: ${x},${y}`);
    edit.move.push({ from: [...original], to: replacement }); working[working.indexOf(original)] = replacement;
  }
  let report = audit({ ...level, rows: working });
  if (report.reachable < minReachable) {
    const candidates = routeCandidates.filter(row => row[1] > goal + spacing && clearSpot(row, working));
    const platforms = level.rows.map((row, index) => ({ row, index }))
      .filter(item => before.platforms.includes(item.index) && item.row[2] === OBJECT.platform)
      .sort((a, b) => Number(b.row[1] < checkpoint) - Number(a.row[1] < checkpoint) || b.row[1] - a.row[1]);
    for (const { row: platform } of platforms) for (const rise of [spacing * 6, spacing * 3, spacing * 2]) {
      const candidate = [Math.max(0, Math.min(VIEW - objectBox(OBJECT.medal).width,
        platform[0] + Math.floor(objectBox(OBJECT.platform).width / 2) - Math.floor(objectBox(OBJECT.medal).width / 2))),
      platform[1] - rise, OBJECT.medal, 0];
      if (candidate[1] > goal + spacing && clearSpot(candidate, working) && !candidates.some(row => key(row) === key(candidate))) candidates.push(candidate);
    }
    const pool = audit({ ...level, rows: [...working, ...candidates] });
    const eligible = new Set(pool.stars.filter(star => star.modes.length).map(star => `${star.x},${star.y}`));
    for (const row of candidates) {
      if (report.reachable >= minReachable) break;
      if (!eligible.has(`${row[0]},${row[1]}`) || !clearSpot(row, working)) continue;
      edit.add.push(row); working.push(row); report.reachable++;
    }
  }
  report = audit({ ...level, rows: working });
  if (report.reachable < minReachable || report.unreachable.length) throw new Error(`Level ${id}: final ${report.reachable}/${report.total}, unreachable ${report.unreachable}`);
  edit.after = summary(report);
  return edit;
}

export function designStars(input: { levels: Level[] }): Overlay {
  const levels = stripOverlay(input);
  const result: Overlay = { version: 2, baseline: { commit: "c2c3ded", levels: {}, nonStars: {},
    endless: digest(readFileSync(`${ROOT}data/endless_chunks.json`)) }, levels: {} };
  for (const level of levels) {
    result.baseline.levels[level.id] = digest(encode(level));
    result.baseline.nonStars[level.id] = digest(encode(level.rows.filter(row => row[2] !== OBJECT.medal)));
  }
  for (const id of TARGET_IDS) {
    const level = levels.find(level => level.id === id)!;
    const edit = designLevelStars(level, pathSpacing(levels, level));
    result.levels[id] = edit;
    process.stdout.write(`Designed ${id}: ${edit.before.reachable}/${edit.before.total} -> ${edit.after!.reachable}/${edit.after!.total}; add ${edit.add.length}, move ${edit.move.length}\n`);
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = JSON.parse(readFileSync(`${ROOT}data/levels24.json`, "utf8"));
  const overlay = designStars(input);
  // Reset levels24 to the overlay-free base (same compact format as build_levels.py) before saving the new overlay,
  // so `build_levels.py --overlay-only` never keeps stars from a previous overlay.
  writeFileSync(`${ROOT}data/levels24.json`, JSON.stringify({ ...input, levels: stripOverlay(input) }));
  writeFileSync(FILE, JSON.stringify(overlay, null, 2) + "\n");
}
