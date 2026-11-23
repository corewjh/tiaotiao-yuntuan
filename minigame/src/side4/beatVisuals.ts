// M3.4e Chunk 24: Presentation-only cloud breathing (±3% per beat) and on-beat feedback
// (<= 150 ms from nearest whole beat -> weak high-octave doubling <= C6 + ~150 ms white flash on cloud).
// Never modifies core renderer, score, stars/medals, combo, or save data.
import type { StageObject } from "../core/types.ts";
import type { BeatGridClock } from "../music/index.ts";
import { OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI } from "../music/index.ts";

/** Breathing scale amplitude (±3% per beat on the grid). */
export const CLOUD_BREATH_AMPLITUDE = 0.03;
/** White flash duration on the landed cloud when hitting on-beat (~150 ms). */
export const CLOUD_FLASH_SEC = 0.15;

export interface CloudSpriteArt {
  sprite(
    ctx: CanvasRenderingContext2D,
    key: string,
    x: number,
    y: number,
    width?: number,
    height?: number,
    effect?: boolean | "gray" | "wet" | readonly [number, number, number],
  ): void;
}

/**
 * Computes the current cloud breathing scale factor in [0.97, 1.03] from the beat grid phase.
 * Peaks at +3% on each whole beat (phase 0) and dips to -3% on the half-beat (phase 0.5).
 * Returns 1.0 when the beat grid is not anchored (before first landing or in fallback mode).
 */
export function cloudBreathScale(clock: Readonly<BeatGridClock>, nowSec: number): number {
  if (!clock.anchored) return 1;
  const phase = clock.beatPhase(nowSec);
  return 1 + CLOUD_BREATH_AMPLITUDE * Math.cos(2 * Math.PI * phase);
}

/**
 * Computes the optional weak high-octave doubling for an on-beat landing:
 * returns { midi: midi + 12, db: OCTAVE_DOUBLE_DB } when onBeat && midi + 12 <= C6 (84), else null.
 */
export function onBeatOctaveDouble(
  midi: number,
  onBeat: boolean,
): { readonly midi: number; readonly db: number } | null {
  if (!onBeat || midi + 12 > SAMPLE_MAX_MIDI) return null;
  return { midi: midi + 12, db: OCTAVE_DOUBLE_DB };
}

/** Tracks per-cloud ~150 ms white flashes triggered by on-beat landings. */
export class CloudBeatVisuals {
  private readonly flashUntil = new Map<StageObject, number>();

  triggerFlash(obj: StageObject, nowSec: number) {
    this.flashUntil.set(obj, nowSec + CLOUD_FLASH_SEC);
  }

  flashStrength(obj: StageObject, nowSec: number): number {
    const until = this.flashUntil.get(obj);
    if (until === undefined) return 0;
    const remaining = until - nowSec;
    if (remaining <= 0) {
      this.flashUntil.delete(obj);
      return 0;
    }
    return Math.min(1, remaining / CLOUD_FLASH_SEC);
  }

  isFlashing(obj: StageObject, nowSec: number): boolean {
    return this.flashStrength(obj, nowSec) > 0;
  }

  clear() {
    this.flashUntil.clear();
  }

  /** Draws a colored cloud with beat breathing (±3% scale) and optional ~150 ms white flash overlay. */
  drawColoredCloud(
    ctx: CanvasRenderingContext2D,
    art: CloudSpriteArt,
    obj: StageObject,
    x: number,
    y: number,
    rgb: readonly [number, number, number],
    clock: Readonly<BeatGridClock>,
    nowSec: number,
  ) {
    const scale = cloudBreathScale(clock, nowSec);
    const flash = this.flashStrength(obj, nowSec);
    ctx.save();
    ctx.translate(x, y);
    if (Math.abs(scale - 1) > 1e-6) ctx.scale(scale, scale);
    art.sprite(ctx, "plat_normal", 0, 0, undefined, undefined, rgb);
    if (flash > 0) {
      ctx.globalAlpha = Math.min(1, 0.85 * flash);
      art.sprite(ctx, "plat_normal", 0, 0, undefined, undefined, true);
    }
    ctx.restore();
  }
}
