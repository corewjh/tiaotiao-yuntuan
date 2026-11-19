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
}

export function createResultFx(character: CharacterId = 0): ResultFx {
  return { character, time: 0, crownTime: -RESULT_FX.crownDelay, rollingFinished: false,
    emitted: 0, skipped: false, friendPending: false, cloudEntrance: false,
    quality: { slow: 0, reduced: false }, seed: Math.random() * 10000 };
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
  if (fx.skipped) return [];
  fx.crownTime = fx.time - RESULT_FX.crownDelay;
  const visible = Math.max(0, Math.min(score.crowns, Math.floor(fx.crownTime / RESULT_FX.crownInterval) + 1));
  const sounds = CROWN_SOUNDS.slice(fx.emitted, visible);
  fx.emitted = visible;
  return sounds;
}

export function skipResultFx(fx: ResultFx, score: Readonly<Settlement>) {
  fx.skipped = true;
  fx.rollingFinished = true;
  fx.crownTime = score.crowns * RESULT_FX.crownInterval;
  fx.emitted = score.crowns;
}
