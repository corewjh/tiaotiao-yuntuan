// M3.7: Minimal main-package loader & type contracts for subpkg_tutorial.
import type { World } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import { loadObservedSubpackage } from "./diagnostics.ts";

export type TutorialMode = "mainline" | "boss" | "endless" | "side1" | "side2" | "side3" | "side4";
export type TutorialScope = "mainline" | "side";
export type TutorialIconKind = "drag_x" | "wheel_x" | "tap_up" | "wheel_up" | "star" | "spring" | "ring" | "enemy" | "flag" | "spark";

export interface TutorialSeen {
  skipped?: boolean;
  [id: string]: boolean | undefined;
}

export interface TutorialStageContext {
  readonly mode: TutorialMode;
  readonly levelId: number;
  readonly controlScheme: ControlScheme;
  readonly autoDoubleJump: boolean;
  readonly economyOpen: boolean;
  readonly hasClearedMainline: boolean;
  readonly onPlayCue?: () => void;
  readonly seen?: TutorialSeen;
  readonly veteranMainlineBlocked?: boolean;
  readonly onSaveSeen?: (seen: TutorialSeen) => void;
}

export interface TutorialTipSpec {
  readonly id: string;
  readonly scope: TutorialScope;
  readonly text: string;
  readonly icon?: TutorialIconKind;
  readonly maxDurationMs?: number;
}

export interface TutorialSnapshot {
  readonly activeId: string | null;
  readonly activeText: string | null;
  readonly activeScope: TutorialScope | null;
  readonly fadingOut: boolean;
  readonly queueIds: readonly string[];
  readonly skipped: boolean;
  readonly veteranMainlineBlocked: boolean;
}

export interface TutorialModule {
  readonly version: number;
  onEnterStage(ctx: TutorialStageContext): void;
  onLeaveStage(): void;
  onWorldTick(world: Readonly<World>, scheme?: ControlScheme, autoDoubleJump?: boolean): void;
  advance(elapsedMs: number, frozen: boolean): void;
  handleTap(x: number, y: number, bannerY?: number): boolean;
  draw(ctx: CanvasRenderingContext2D, art: unknown, stage?: Readonly<World>, bannerY?: number): void;
  resetSeen(): void;
  getSnapshot(): TutorialSnapshot;
}

let cache: TutorialModule | null = null, pending: Promise<TutorialModule | null> | null = null;
export function resetTutorialLoaderCache() { cache = pending = null; }
export function ensureTutorialModule(): Promise<TutorialModule | null> {
  if (cache) return Promise.resolve(cache);
  return pending || (pending = new Promise<TutorialModule | null>(done => {
    try {
      const p = "./subpkg_tutorial/tutorial.js";
      loadObservedSubpackage({
        name: "tutorial", fail: () => done(null),
        success: () => {
          try {
            const m = typeof require === "function" ? require(p) as TutorialModule : null;
            cache = m && typeof m.version === "number" ? m : null;
          } catch { cache = null; }
          done(cache);
        },
      });
    } catch { done(null); }
  }).then(m => m || (pending = null)));
}
