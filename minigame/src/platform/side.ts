// M3.3b: one loader for every side chapter (was platform/side1.ts). Paths, package names and scripts come
// from the chapter table in core/sideChapters.ts.
import type { BossClass } from "../core/boss/arena.ts";
import { MARKER, OBJECT, OBJECT_BOX_PIXELS } from "../core/constants.ts";
import { sideChapter, sideStageIds } from "../core/sideChapters.ts";
import type { SideChapter } from "../core/sideChapters.ts";
import type { World } from "../core/types.ts";
import type { WeatherOptions } from "../core/weather.ts";
import { loadObservedSubpackage } from "./diagnostics.ts";
import { platform } from "./wx.ts";

export interface SideLevel {
  id: number;
  stage: number;
  kind: "climb" | "boss";
  rows: number[][];
  weather?: WeatherOptions;
  hint?: { x: number; y: number };
  bossLines?: readonly [string, string];
  side3?: unknown;
  side4?: unknown;
}

export interface SideAttachContext {
  readonly isMusicEnabled: () => boolean;
  readonly isSfxEnabled: () => boolean;
  readonly showDevTools?: boolean;
}

/** The shape every side gameplay module exports, bundled or shipped as `<root>/<script>`. */
export interface SideModule {
  readonly version: number;
  /** The Boss class for this stage, or null for climbing stages. */
  bossClass?(level: SideLevel): BossClass | null;
  /** Installs the chapter's mechanics (weather, gravity flip, portals...) on a freshly created world. */
  attach?(world: World, level: SideLevel, context?: SideAttachContext): void;
  /** Optional effects built from the chapter's `art.fxFiles` textures; failures only drop the effects. */
  create?(images: readonly HTMLImageElement[]): unknown;
  /** Optional cleanup releasing references to effect textures created by create(). */
  dispose?(): void;
}

export const sideRoot = (chapter: SideChapter) => sideChapter(chapter).root;

/** Throws when the module is missing; callers show 「加载失败，点此重试」. */
export function loadSideModule(chapter: SideChapter): SideModule {
  const def = sideChapter(chapter);
  const load = typeof require === "function" ? require : undefined;
  const mod = load?.(`./${def.root}/${def.script}`) as SideModule | undefined;
  if (!mod || typeof mod.version !== "number") throw new Error(`外传 ${chapter} 模块加载失败`);
  return mod;
}

function readLevels(chapter: SideChapter) {
  const ids = sideStageIds(chapter);
  const raw = platform.getFileSystemManager().readFileSync(`${sideRoot(chapter)}/levels.json`, "utf8");
  const data = JSON.parse(raw) as { version: number; levels: SideLevel[] };
  if (data.version !== 1 || !Array.isArray(data.levels) || data.levels.length !== ids.length) return null;
  const hasBoss = sideChapter(chapter).boss !== false;
  const valid = data.levels.every((level, i) => level?.id === ids[i] && level.stage === i + 1
    && level.kind === (hasBoss && i === ids.length - 1 ? "boss" : "climb") && Array.isArray(level.rows)
    && level.rows.every(row => Array.isArray(row) && row.length === 4 && row.every(Number.isFinite)
      && (row[2] === OBJECT.checkpointFlag || OBJECT_BOX_PIXELS[row[2]] !== undefined))
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.start)
    && level.rows.some(row => row[2] === OBJECT.platform && row[3] === MARKER.goal));
  return valid ? data.levels : null;
}

const packageLoads = new Map<SideChapter, Promise<SideLevel[] | null>>();

export function loadSideLevels(timeoutMs = 15000, chapter: SideChapter = 1) {
  let load = packageLoads.get(chapter);
  if (load) return load;
  load = new Promise<SideLevel[] | null>(resolve => {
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
        name: sideChapter(chapter).packageName,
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
    if (!levels) packageLoads.delete(chapter);
    return levels;
  });
  packageLoads.set(chapter, load);
  return load;
}
