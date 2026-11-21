import { OBJECT_BOX_PIXELS, MARKER, OBJECT } from "../core/constants.ts";
import { SIDE1_IDS } from "../core/sideProgress.ts";
import type { WeatherOptions } from "../core/weather.ts";
import { loadObservedSubpackage } from "./diagnostics.ts";
import { platform } from "./wx.ts";

export const SIDE1_ROOT = "subpkg_side1";
export interface SideLevel {
  id: number;
  stage: number;
  kind: "climb" | "boss";
  rows: number[][];
  weather?: WeatherOptions;
  bossLines?: readonly [string, string];
}

function readLevels() {
  const raw = platform.getFileSystemManager().readFileSync(`${SIDE1_ROOT}/levels.json`, "utf8");
  const data = JSON.parse(raw) as { version: number; levels: SideLevel[] };
  if (data.version !== 1 || !Array.isArray(data.levels) || data.levels.length !== SIDE1_IDS.length) return null;
  const valid = data.levels.every((level, i) => level?.id === SIDE1_IDS[i] && level.stage === i + 1
    && level.kind === (i === SIDE1_IDS.length - 1 ? "boss" : "climb") && Array.isArray(level.rows)
    && level.rows.every(row => Array.isArray(row) && row.length === 4 && row.every(Number.isFinite)
      && (row[2] === OBJECT.checkpointFlag || OBJECT_BOX_PIXELS[row[2]] !== undefined))
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.start)
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.goal));
  return valid ? data.levels : null;
}

let packageLoad: Promise<SideLevel[] | null> | undefined;

export function loadSideLevels(timeoutMs = 15000) {
  packageLoad ??= new Promise<SideLevel[] | null>(resolve => {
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
        name: "side1",
        fail: () => finish(null),
        success: () => {
          if (settled) return;
          try { finish(readLevels()); }
          catch { finish(null); }
        },
      });
    } catch {
      finish(null);
    }
  }).then(levels => {
    if (!levels) packageLoad = undefined;
    return levels;
  });
  return packageLoad;
}
