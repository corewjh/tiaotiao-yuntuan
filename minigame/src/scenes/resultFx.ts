import { isScoreRolling } from "../core/score.ts";
import type { CharacterId, Settlement } from "../core/types.ts";
import { updateFxQuality } from "../render/celebration.ts";
import type { FxQuality } from "../render/celebration.ts";

// TODO(verify): Review crown spacing, bounce and three-crown flash on device.
export const RESULT_FX = { crownDelay: 300, crownInterval: 350, crownPeak: 1.3, flash: 450, stars: 12 } as const;
export const CROWN_SOUNDS = ["medal_1", "medal_2", "medal_3"] as const;
export type CrownSound = typeof CROWN_SOUNDS[number];
export interface ResultFx {
  character: CharacterId;
  time: number;
  crownTime: number;
  rollingFinished: boolean;
  emitted: number;
  skipped: boolean;
  friendPending: boolean;
  cloudEntrance: boolean;
  quality: FxQuality;
  seed: number;
  /** Render time the score roll / crowns+friend finished naturally; SKIPPED_AT after a fast-forward (M2.8f F13/F15). */
  rolledAt: number | null;
  friendAt: number | null;
  /** Render time buttons became tappable (score rolled and crowns lit), M2.8f F14. */
  readyAt: number | null;
}
/** Marks a reveal reached by fast-forward: drawn at its final state without a pop. */
export const SKIPPED_AT = -1e9;

export function createResultFx(character: CharacterId = 0): ResultFx {
  return { character, time: 0, crownTime: -RESULT_FX.crownDelay, rollingFinished: false,
    emitted: 0, skipped: false, friendPending: false, cloudEntrance: false,
    quality: { slow: 0, reduced: false }, seed: Math.random() * 10000, rolledAt: null, friendAt: null, readyAt: null };
}

export function resultCrownsReady(fx: Readonly<ResultFx>, score: Readonly<Settlement>) {
  return !isScoreRolling(score) && (fx.skipped || fx.crownTime >= score.crowns * RESULT_FX.crownInterval);
}

export function advanceResultFx(fx: ResultFx, score: Readonly<Settlement>, elapsed: number, paused = false): CrownSound[] {
  if (paused) return [];
  const delta = Math.max(0, elapsed);
  updateFxQuality(fx.quality, delta);
  fx.time += delta;
  fx.rollingFinished = !isScoreRolling(score);
  let sounds: CrownSound[] = [];
  if (!fx.skipped) {
    fx.crownTime = fx.time - RESULT_FX.crownDelay;
    const visible = Math.max(0, Math.min(score.crowns, Math.floor(fx.crownTime / RESULT_FX.crownInterval) + 1));
    sounds = CROWN_SOUNDS.slice(fx.emitted, visible);
    fx.emitted = visible;
  }
  const revealAt = fx.skipped ? SKIPPED_AT : fx.time;
  if (fx.rolledAt === null && fx.rollingFinished) fx.rolledAt = revealAt;
  if (fx.friendAt === null && score.newFriend !== undefined && resultCrownsReady(fx, score)) fx.friendAt = revealAt;
  if (fx.readyAt === null && resultCrownsReady(fx, score)) fx.readyAt = revealAt;
  return sounds;
}

/** Age of a reveal for its pop-in; Infinity once settled or after a fast-forward. */
export function revealAge(fx: Readonly<ResultFx>, at: number | null) {
  return at === null || at === SKIPPED_AT ? Infinity : fx.time - at;
}

export function skipResultFx(fx: ResultFx, score: Readonly<Settlement>) {
  fx.skipped = true;
  fx.rollingFinished = true;
  fx.crownTime = score.crowns * RESULT_FX.crownInterval;
  fx.emitted = score.crowns;
}
