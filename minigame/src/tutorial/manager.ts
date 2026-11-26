// M3.7 Chunk 67: Tutorial banner queue, timing, persistence, and skip/reset logic (lives in subpkg_tutorial).
// Pure TypeScript (Node strip-only safe: no enum, no namespace, no constructor parameter properties, no timers).
import type { World } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import type {
  TutorialIconKind, TutorialSeen, TutorialSnapshot, TutorialStageContext, TutorialTipSpec,
} from "../platform/tutorial.ts";

export const TUTORIAL_SEEN_KEY = "tutorialSeen";

export function clearTutorialSeenInStorage() {
  try { wxStorage()?.setStorageSync?.(TUTORIAL_SEEN_KEY, {}); }
  catch { /* ignore storage errors */ }
}

interface WxStorageLike {
  getStorageSync?(key: string): unknown;
  setStorageSync?(key: string, value: unknown): void;
}

function wxStorage(): WxStorageLike | undefined {
  return (globalThis as { wx?: WxStorageLike }).wx;
}

export function sanitizeTutorialSeen(raw: unknown): TutorialSeen | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: TutorialSeen = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === true && k.length > 0 && k.length <= 40) out[k] = true;
  }
  return out;
}

export function loadTutorialSeenFromStorage(hasClearedMainline: boolean): { seen: TutorialSeen; veteranMainlineBlocked: boolean } {
  try {
    const parsed = sanitizeTutorialSeen(wxStorage()?.getStorageSync?.(TUTORIAL_SEEN_KEY));
    if (parsed) return { seen: parsed, veteranMainlineBlocked: false };
    return { seen: {}, veteranMainlineBlocked: hasClearedMainline };
  } catch {
    return { seen: {}, veteranMainlineBlocked: hasClearedMainline };
  }
}

export function saveTutorialSeenToStorage(seen: Readonly<TutorialSeen>) {
  try { wxStorage()?.setStorageSync?.(TUTORIAL_SEEN_KEY, { ...seen }); }
  catch { /* ignore storage errors */ }
}

/** M3.7 Chunk 67 timing constants (TODO(verify)). */
export const TUTORIAL_TIMING = {
  maxDurationMs: 4000,
  queueGapMs: 1000,
  enterMs: 220,
  fadeOutMs: 260,
  startDelayMs: 500,
  cueVolume: 0.35,
} as const;

/** M3.7 Chunk 67 banner layout in 768×1024 design space (upper third, clear of HUD & powerHint). TODO(verify) */
export const TUTORIAL_BANNER = {
  x: 64,
  y: 276,
  w: 640,
  h: 102,
  skipW: 108,
  skipH: 52,
  skipPadRight: 18,
  skipTouchPad: 8,
} as const;

export interface TutorialRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface ActiveTutorialBanner {
  readonly spec: TutorialTipSpec;
  elapsedMs: number;
  fadingOut: boolean;
  fadeElapsedMs: number;
}

export function tutorialSkipRect(bannerY: number = TUTORIAL_BANNER.y): TutorialRect {
  return {
    x: TUTORIAL_BANNER.x + TUTORIAL_BANNER.w - TUTORIAL_BANNER.skipPadRight - TUTORIAL_BANNER.skipW,
    y: bannerY + Math.floor((TUTORIAL_BANNER.h - TUTORIAL_BANNER.skipH) / 2),
    w: TUTORIAL_BANNER.skipW,
    h: TUTORIAL_BANNER.skipH,
  };
}

export function tutorialBannerAlpha(active: Readonly<ActiveTutorialBanner>): { alpha: number; slideY: number } {
  if (active.fadingOut) {
    const t = Math.max(0, Math.min(1, active.fadeElapsedMs / TUTORIAL_TIMING.fadeOutMs));
    return { alpha: 1 - t, slideY: -10 * t };
  }
  const t = Math.max(0, Math.min(1, active.elapsedMs / TUTORIAL_TIMING.enterMs));
  const ease = 1 - (1 - t) * (1 - t);
  return { alpha: ease, slideY: -16 * (1 - ease) };
}

export class TutorialManager {
  private seen: TutorialSeen = {};
  private veteranMainlineBlocked = false;
  private onSaveSeen: ((seen: TutorialSeen) => void) | null = null;
  private onPlayCue: (() => void) | null = null;
  private active: ActiveTutorialBanner | null = null;
  private readonly queue: TutorialTipSpec[] = [];
  private gapRemainingMs = 0;

  private stageCtx: TutorialStageContext | null = null;
  private controlScheme: ControlScheme = "drag";
  private autoDoubleJump = true;

  get current(): Readonly<ActiveTutorialBanner> | null {
    return this.active;
  }

  get queuedCount(): number {
    return this.queue.length;
  }

  syncContext(ctx: Pick<TutorialStageContext, "hasClearedMainline" | "seen" | "veteranMainlineBlocked" | "onSaveSeen" | "onPlayCue">) {
    if (ctx.seen !== undefined) {
      this.seen = { ...ctx.seen };
      this.veteranMainlineBlocked = Boolean(ctx.veteranMainlineBlocked);
    } else {
      const loaded = loadTutorialSeenFromStorage(ctx.hasClearedMainline);
      this.seen = loaded.seen;
      this.veteranMainlineBlocked = loaded.veteranMainlineBlocked;
    }
    this.onSaveSeen = ctx.onSaveSeen ?? saveTutorialSeenToStorage;
    this.onPlayCue = ctx.onPlayCue ?? null;
  }

  onEnterStage(ctx: TutorialStageContext) {
    this.stageCtx = ctx;
    this.controlScheme = ctx.controlScheme;
    this.autoDoubleJump = ctx.autoDoubleJump;
    this.syncContext(ctx);
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
  }

  onLeaveStage() {
    this.stageCtx = null;
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
  }

  onWorldTick(_world: Readonly<World>, scheme?: ControlScheme, autoDoubleJump?: boolean) {
    if (scheme !== undefined) this.controlScheme = scheme;
    if (autoDoubleJump !== undefined) this.autoDoubleJump = autoDoubleJump;
    void this.stageCtx;
    void this.controlScheme;
    void this.autoDoubleJump;
  }

  isEligible(tip: Pick<TutorialTipSpec, "id" | "scope">): boolean {
    if (this.seen[tip.id] === true) return false;
    if (tip.scope === "mainline" && (this.seen.skipped === true || this.veteranMainlineBlocked)) return false;
    return true;
  }

  enqueue(spec: TutorialTipSpec): boolean {
    if (!this.isEligible(spec)) return false;
    if (this.active?.spec.id === spec.id) return false;
    if (this.queue.some(item => item.id === spec.id)) return false;
    if (!this.active && this.gapRemainingMs <= 0) {
      this.activate(spec);
    } else {
      this.queue.push(spec);
    }
    return true;
  }

  private activate(spec: TutorialTipSpec) {
    this.active = { spec, elapsedMs: 0, fadingOut: false, fadeElapsedMs: 0 };
    if (!this.seen[spec.id]) {
      this.seen[spec.id] = true;
      this.onSaveSeen?.({ ...this.seen });
    }
    this.onPlayCue?.();
  }

  dismissActiveEarly(id?: string): boolean {
    if (!this.active || this.active.fadingOut) return false;
    if (id !== undefined && this.active.spec.id !== id) return false;
    this.active.fadingOut = true;
    this.active.fadeElapsedMs = 0;
    return true;
  }

  skipActive(): boolean {
    if (!this.active) return false;
    const scope = this.active.spec.scope;
    const id = this.active.spec.id;
    this.seen[id] = true;
    if (scope === "mainline") {
      this.seen.skipped = true;
      for (let i = this.queue.length - 1; i >= 0; i--) {
        if (this.queue[i].scope === "mainline") this.queue.splice(i, 1);
      }
    }
    this.onSaveSeen?.({ ...this.seen });
    this.active = null;
    this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
    return true;
  }

  handleTap(x: number, y: number, bannerY: number = TUTORIAL_BANNER.y): boolean {
    if (!this.active || this.active.fadingOut) return false;
    const rect = tutorialSkipRect(bannerY);
    const pad = TUTORIAL_BANNER.skipTouchPad;
    const hit = x >= rect.x - pad && x <= rect.x + rect.w + pad
      && y >= rect.y - pad && y <= rect.y + rect.h + pad;
    if (!hit) return false;
    return this.skipActive();
  }

  advance(elapsedMs: number, frozen: boolean) {
    if (frozen) return;
    const dt = Math.max(0, elapsedMs);
    if (this.active) {
      if (this.active.fadingOut) {
        this.active.fadeElapsedMs += dt;
        if (this.active.fadeElapsedMs >= TUTORIAL_TIMING.fadeOutMs) {
          this.active = null;
          this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
        }
        return;
      }
      this.active.elapsedMs += dt;
      const maxDur = this.active.spec.maxDurationMs ?? TUTORIAL_TIMING.maxDurationMs;
      const fadeAt = Math.max(0, maxDur - TUTORIAL_TIMING.fadeOutMs);
      if (this.active.elapsedMs >= fadeAt) {
        this.active.fadingOut = true;
        this.active.fadeElapsedMs = Math.max(0, this.active.elapsedMs - fadeAt);
        if (this.active.fadeElapsedMs >= TUTORIAL_TIMING.fadeOutMs) {
          this.active = null;
          this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
        }
      }
      return;
    }

    if (this.gapRemainingMs > 0) {
      this.gapRemainingMs = Math.max(0, this.gapRemainingMs - dt);
    }
    if (this.gapRemainingMs <= 0) {
      while (this.queue.length > 0) {
        const next = this.queue.shift()!;
        if (this.isEligible(next)) {
          this.activate(next);
          break;
        }
      }
    }
  }

  resetSeen() {
    this.seen = {};
    this.veteranMainlineBlocked = false;
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
    this.onSaveSeen?.({});
  }

  getSnapshot(): TutorialSnapshot {
    return {
      activeId: this.active?.spec.id ?? null,
      activeText: this.active?.spec.text ?? null,
      activeScope: this.active?.spec.scope ?? null,
      fadingOut: Boolean(this.active?.fadingOut),
      queueIds: this.queue.map(item => item.id),
      skipped: this.seen.skipped === true,
      veteranMainlineBlocked: this.veteranMainlineBlocked,
    };
  }
}

export type { TutorialIconKind };
