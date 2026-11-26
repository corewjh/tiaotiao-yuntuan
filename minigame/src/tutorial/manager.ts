// M3.7 Chunks 67–68: Tutorial banner queue, timing, persistence, mainline triggers, and skip/reset logic (subpkg_tutorial).
// Pure TypeScript (Node strip-only safe: no enum, no namespace, no constructor parameter properties, no timers).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import { isEnemy } from "../core/objects.ts";
import { canDoubleJump } from "../core/player.ts";
import type { World } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import type {
  TutorialIconKind, TutorialSeen, TutorialSnapshot, TutorialStageContext, TutorialTipSpec,
} from "../platform/tutorial.ts";
import {
  mainlineCheckpointTip, mainlineDjumpTip, mainlineEnemyTip, mainlineMoveTip, mainlineRingTip,
  mainlineSpringTip, mainlineStarTip, sideEntryTip,
} from "./copy.ts";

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

/** M3.7 Chunk 67–68 timing & threshold constants (TODO(verify)). */
export const TUTORIAL_TIMING = {
  maxDurationMs: 4000,
  queueGapMs: 1000,
  enterMs: 220,
  fadeOutMs: 260,
  startDelayMs: 500,
  moveDismissDistance: 16,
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
  private stageElapsedMs = 0;
  private horizontalTravel = 0;
  private landingCount = 0;
  private prevMedals = 0;
  private prevCheckpoint: number = MARKER.start;
  private worldInitialized = false;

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

  private resetStageRunState() {
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
    this.stageElapsedMs = 0;
    this.horizontalTravel = 0;
    this.landingCount = 0;
    this.prevMedals = 0;
    this.prevCheckpoint = MARKER.start;
    this.worldInitialized = false;
  }

  onEnterStage(ctx: TutorialStageContext) {
    this.stageCtx = ctx;
    this.controlScheme = ctx.controlScheme;
    this.autoDoubleJump = ctx.autoDoubleJump;
    this.syncContext(ctx);
    this.resetStageRunState();
  }

  onLeaveStage() {
    this.stageCtx = null;
    this.resetStageRunState();
  }

  onWorldTick(world: Readonly<World>, scheme?: ControlScheme, autoDoubleJump?: boolean) {
    if (scheme !== undefined) this.controlScheme = scheme;
    if (autoDoubleJump !== undefined) this.autoDoubleJump = autoDoubleJump;
    const ctx = this.stageCtx;
    if (!ctx) return;

    if (!this.worldInitialized) {
      this.worldInitialized = true;
      this.prevMedals = world.medals;
      this.prevCheckpoint = world.checkpoint;
    }

    // Track horizontal travel & early-dismiss move tip once cumulative movement reaches >= 16 units.
    this.horizontalTravel += Math.abs(world.player.x - world.player.px);
    if (this.horizontalTravel >= TUTORIAL_TIMING.moveDismissDistance) {
      this.dismissActiveEarly("move");
    }

    // Track platform landings & proactive double-jump tip (mainline only; never proactively in boss/endless).
    if (world.player.landed) this.landingCount++;
    if (world.sounds.includes("double_jump")) {
      this.dismissActiveEarly("djump");
    } else if (ctx.mode === "mainline" && this.landingCount >= 2 && canDoubleJump(world.player, world.modifiers)) {
      this.enqueue(mainlineDjumpTip(this.controlScheme, this.autoDoubleJump));
    }

    // Encounter-triggered mainline tips (also shown on first unseen encounter in boss & endless).
    if (ctx.mode === "mainline" || ctx.mode === "boss" || ctx.mode === "endless") {
      if (world.sounds.includes("medal") || world.medals > this.prevMedals) {
        this.dismissActiveEarly("star");
      }
      if (world.sounds.includes("spring")) {
        this.dismissActiveEarly("spring");
      }
      if (world.sounds.includes("boost")) {
        this.dismissActiveEarly("ring");
      }

      const top = world.camera;
      const bottom = world.camera + VIEW;
      for (const obj of world.objects) {
        if (obj.consumed || obj.y < top || obj.y > bottom) continue;
        if (obj.type === OBJECT.medal) {
          this.enqueue(mainlineStarTip(ctx.economyOpen));
        } else if (obj.type === OBJECT.spring) {
          this.enqueue(mainlineSpringTip());
        } else if (obj.type === OBJECT.boost) {
          this.enqueue(mainlineRingTip());
        } else if (isEnemy(obj.type) && obj.hit === null) {
          this.enqueue(mainlineEnemyTip());
        }
        // Note: OBJECT.orb already displays the dedicated powerHint banner; never duplicate.
      }

      if (world.checkpoint !== this.prevCheckpoint && world.checkpoint !== MARKER.start) {
        this.enqueue(mainlineCheckpointTip());
      }
    }

    this.prevMedals = world.medals;
    this.prevCheckpoint = world.checkpoint;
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
    if (this.stageCtx) {
      this.stageElapsedMs += dt;
      if (this.stageElapsedMs >= TUTORIAL_TIMING.startDelayMs) {
        if (this.stageCtx.mode === "mainline" && this.stageCtx.levelId === 1
          && this.horizontalTravel < TUTORIAL_TIMING.moveDismissDistance) {
          this.enqueue(mainlineMoveTip(this.controlScheme));
        } else {
          const sideTip = sideEntryTip(this.stageCtx.mode);
          if (sideTip) this.enqueue(sideTip);
        }
      }
    }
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
