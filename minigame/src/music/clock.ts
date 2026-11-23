// M3.4e Chunk 21: Unified WebAudio BPM 100 half-beat grid clock, landing quantization, and interrupt recovery.
// Zero runtime imports from core or side*. Never uses setTimeout or setInterval.
import type { CloudMusicPlayer } from "./player.ts";

export const BEAT_BPM = 100;
export const BEAT_SEC = 60 / BEAT_BPM; // 0.6 s per beat
export const HALF_BEAT_SEC = BEAT_SEC / 2; // 0.3 s per half-beat slot
/** Landings within <= 60 ms after the previous half-beat grid point sound immediately. */
export const GRID_SNAP_TOLERANCE_SEC = 0.06;
/** Maximum half-beat slots a melody note may be deferred when the target slot is already occupied. */
export const MAX_DEFER_SLOTS = 2;
/** WebAudio scheduling lookahead window (150 ms, within DEV_SPEC 100-200 ms). */
export const BEAT_LOOKAHEAD_SEC = 0.15;
/** On-beat landing window (Chunk 24: <= 150 ms = 1/4 beat from nearest whole beat). */
export const ON_BEAT_TOLERANCE_SEC = 0.15;

const EPS = 1e-9;

export type QuantizeResult =
  | {
      readonly dropped: false;
      readonly anchoredNow: boolean;
      readonly immediate: boolean;
      readonly slot: number;
      readonly deferredSlots: number;
      readonly gridTimeSec: number;
      readonly whenSec: number;
    }
  | {
      readonly dropped: true;
      readonly anchoredNow: false;
      readonly baseSlot: number;
    };

export interface SpringAlignResult {
  readonly anchoredNow: boolean;
  readonly slot: number;
  readonly gridTimeSec: number;
  readonly whenSec: number;
}

/**
 * Pure half-beat grid clock anchored to the WebAudio context's currentTime on first landing.
 * - BPM 100 (beat = 0.6 s, half-beat = 0.3 s).
 * - Landing within <= 60 ms of the previous half-beat sounds immediately; otherwise waits for next half-beat.
 * - At most 1 melody note per half-beat slot; excess defers up to 2 slots, further excess is dropped.
 * - Spring flyovers align to the next grid point without occupying or competing for the 1-note-per-slot limit.
 * - Background/lockscreen recovery suspends the grid so the next landing rebuilds from currentTime.
 */
export class BeatGridClock {
  private origin: number | null = null;
  private readonly occupiedSlots = new Set<number>();

  get anchored(): boolean {
    return this.origin !== null;
  }

  get originSec(): number | null {
    return this.origin;
  }

  slotTime(slot: number): number {
    if (this.origin === null) return 0;
    return this.origin + slot * HALF_BEAT_SEC;
  }

  beatTime(beatIndex: number): number {
    if (this.origin === null) return 0;
    return this.origin + beatIndex * BEAT_SEC;
  }

  /** Explicitly anchors beat 0 / slot 0 at nowSec and clears slot occupancy. */
  anchorAt(nowSec: number) {
    this.origin = nowSec;
    this.occupiedSlots.clear();
  }

  /** Quantizes a normal melody landing onto the BPM 100 half-beat grid. */
  quantizeLanding(nowSec: number): QuantizeResult {
    if (this.origin === null || nowSec < this.origin - EPS) {
      this.origin = nowSec;
      this.occupiedSlots.clear();
      this.occupiedSlots.add(0);
      return {
        dropped: false,
        anchoredNow: true,
        immediate: true,
        slot: 0,
        deferredSlots: 0,
        gridTimeSec: nowSec,
        whenSec: nowSec,
      };
    }

    const elapsed = nowSec - this.origin;
    const prevSlot = Math.max(0, Math.floor((elapsed + EPS) / HALF_BEAT_SEC));
    const prevTime = this.origin + prevSlot * HALF_BEAT_SEC;
    const dtPrev = nowSec - prevTime;
    const withinSnap = dtPrev <= GRID_SNAP_TOLERANCE_SEC + EPS;
    const baseSlot = withinSnap ? prevSlot : prevSlot + 1;

    if (this.occupiedSlots.size > 32) {
      for (const s of this.occupiedSlots) {
        if (s < prevSlot - 8) this.occupiedSlots.delete(s);
      }
    }

    for (let defer = 0; defer <= MAX_DEFER_SLOTS; defer++) {
      const candidate = baseSlot + defer;
      if (!this.occupiedSlots.has(candidate)) {
        this.occupiedSlots.add(candidate);
        const gridTimeSec = this.origin + candidate * HALF_BEAT_SEC;
        const immediate = defer === 0 && withinSnap;
        const whenSec = immediate ? nowSec : Math.max(nowSec, gridTimeSec);
        return {
          dropped: false,
          anchoredNow: false,
          immediate,
          slot: candidate,
          deferredSlots: defer,
          gridTimeSec,
          whenSec,
        };
      }
    }

    return { dropped: true, anchoredNow: false, baseSlot };
  }

  /**
   * Aligns the start of a spring flyover run to the half-beat grid.
   * Exempt from the 1-note-per-slot cap (DEV_SPEC M3.4e Chunk 22 #5).
   */
  quantizeSpringStart(nowSec: number): SpringAlignResult {
    if (this.origin === null || nowSec < this.origin - EPS) {
      this.origin = nowSec;
      this.occupiedSlots.clear();
      return {
        anchoredNow: true,
        slot: 0,
        gridTimeSec: nowSec,
        whenSec: nowSec,
      };
    }

    const elapsed = nowSec - this.origin;
    const prevSlot = Math.max(0, Math.floor((elapsed + EPS) / HALF_BEAT_SEC));
    const prevTime = this.origin + prevSlot * HALF_BEAT_SEC;
    const dtPrev = nowSec - prevTime;
    const withinSnap = dtPrev <= GRID_SNAP_TOLERANCE_SEC + EPS;
    const slot = withinSnap ? prevSlot : prevSlot + 1;
    const gridTimeSec = this.origin + slot * HALF_BEAT_SEC;
    const whenSec = withinSnap ? nowSec : Math.max(nowSec, gridTimeSec);
    return {
      anchoredNow: false,
      slot,
      gridTimeSec,
      whenSec,
    };
  }

  /** Normalized phase [0, 1) within the current whole beat (0 when unanchored). */
  beatPhase(nowSec: number): number {
    if (this.origin === null) return 0;
    const beats = (nowSec - this.origin) / BEAT_SEC;
    const frac = beats - Math.floor(beats);
    return frac < 0 ? frac + 1 : frac;
  }

  /** Distance in seconds to the nearest whole beat (0 when unanchored). */
  distanceToNearestBeat(nowSec: number): number {
    if (this.origin === null) return 0;
    const beats = (nowSec - this.origin) / BEAT_SEC;
    const nearest = Math.round(beats);
    return Math.abs(nowSec - (this.origin + nearest * BEAT_SEC));
  }

  /** Returns true when nowSec is within <= 150 ms (1/4 beat) of the nearest whole beat. */
  isOnBeat(nowSec: number): boolean {
    if (this.origin === null) return false;
    return this.distanceToNearestBeat(nowSec) <= ON_BEAT_TOLERANCE_SEC + EPS;
  }

  /** Marks the grid unanchored so the next landing rebuilds from currentTime (background/lockscreen recovery). */
  suspend() {
    this.origin = null;
    this.occupiedSlots.clear();
  }

  reset() {
    this.suspend();
  }
}

/**
 * Standard background/lockscreen resume recovery (DEV_SPEC M3.4e Chunk 21 #5):
 * resumes the WebAudio context, discards scheduled-but-unplayed voices, and suspends the grid
 * so the next landing rebuilds from currentTime.
 */
export function handleAudioResume(player: CloudMusicPlayer, clock: BeatGridClock): number {
  clock.suspend();
  return player.resumeContext();
}
