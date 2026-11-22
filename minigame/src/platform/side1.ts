import { OBJECT_BOX_PIXELS, MARKER, OBJECT } from "../core/constants.ts";
import { sideStageIds } from "../core/sideProgress.ts";
import type { SideChapter } from "../core/sideProgress.ts";
import type { WeatherOptions } from "../core/weather.ts";
import { loadObservedSubpackage } from "./diagnostics.ts";
import { platform } from "./wx.ts";

export const SIDE1_ROOT = "subpkg_side1";
export const SIDE2_ROOT = "subpkg_side2";
export const SIDE3_ROOT = "subpkg_side3";
export const sideRoot = (chapter: SideChapter) =>
  chapter === 3 ? SIDE3_ROOT : chapter === 2 ? SIDE2_ROOT : SIDE1_ROOT;

export interface Side3Module {
  readonly version: number;
  bossClass?(level: SideLevel): (new (difficulty?: import("../core/types.ts").Difficulty) => import("../core/boss/boss.ts").Boss) | null;
  attach?(world: import("../core/types.ts").World, level: SideLevel): void;
}

export function loadSide3Module(): Side3Module {
  const load = typeof require === "function" ? require : undefined;
  const mod = load?.(`./${SIDE3_ROOT}/side3.js`) as Side3Module | undefined;
  if (!mod || typeof mod.version !== "number") throw new Error("外传 3 模块加载失败");
  return mod;
}

export interface SideLevel {
  id: number;
  stage: number;
  kind: "climb" | "boss";
  rows: number[][];
  weather?: WeatherOptions;
  hint?: { x: number; y: number };
  bossLines?: readonly [string, string];
  side3?: unknown;
}

function readLevels(chapter: SideChapter) {
  const ids = sideStageIds(chapter);
  const root = sideRoot(chapter);
  const raw = platform.getFileSystemManager().readFileSync(`${root}/levels.json`, "utf8");
  const data = JSON.parse(raw) as { version: number; levels: SideLevel[] };
  if (data.version !== 1 || !Array.isArray(data.levels) || data.levels.length !== ids.length) return null;
  const valid = data.levels.every((level, i) => level?.id === ids[i] && level.stage === i + 1
    && level.kind === (i === ids.length - 1 ? "boss" : "climb") && Array.isArray(level.rows)
    && level.rows.every(row => Array.isArray(row) && row.length === 4 && row.every(Number.isFinite)
      && (row[2] === OBJECT.checkpointFlag || OBJECT_BOX_PIXELS[row[2]] !== undefined))
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.start)
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.goal));
  return valid ? data.levels : null;
}

const packageLoads: Partial<Record<SideChapter, Promise<SideLevel[] | null>>> = {};

export function loadSideLevels(timeoutMs = 15000, chapter: SideChapter = 1) {
  return packageLoads[chapter] ??= new Promise<SideLevel[] | null>(resolve => {
    let settled = false;
    const finish = (levels: SideLevel[] | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(levels);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    try {
      loadObservedSubpackage({
        name: `side${chapter}`,
        fail: () => finish(null),
        success: () => {
          if (settled) return;
          try { finish(readLevels(chapter)); }
          catch { finish(null); }
        },
      });
    } catch {
      finish(null);
    }
  }).then(levels => {
    if (!levels) delete packageLoads[chapter];
    return levels;
  });
}
