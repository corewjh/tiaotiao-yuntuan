import { clamp01, easeOutBack } from "../render/celebration.ts";

// [本作] TODO(verify): M2.10b block 3. Timings are render-time milliseconds.
export const LEVEL_UP = { enter: 340, hold: 1200, exit: 260, duration: 1800, accent: 660 } as const;

export interface LevelUpPresentation {
  tier: number;
  accentElapsed: number;
  /** Null holds only the latest tier while the power banner has priority. */
  textElapsed: number | null;
}

export function createLevelUp(): LevelUpPresentation {
  return { tier: 1, accentElapsed: LEVEL_UP.accent, textElapsed: LEVEL_UP.duration };
}

export function advanceLevelUp(fx: LevelUpPresentation, tier: number, elapsed: number, powerVisible: boolean, frozen: boolean) {
  if (frozen) return;
  const delta = Math.max(0, elapsed);
  if (tier > fx.tier) {
    fx.tier = tier;
    fx.accentElapsed = 0;
    fx.textElapsed = null;
  } else fx.accentElapsed = Math.min(LEVEL_UP.accent, fx.accentElapsed + delta);

  if (powerVisible) {
    if (fx.textElapsed !== null && fx.textElapsed < LEVEL_UP.duration) fx.textElapsed = null;
  } else if (fx.textElapsed === null) fx.textElapsed = 0;
  else fx.textElapsed = Math.min(LEVEL_UP.duration, fx.textElapsed + delta);
}

export function levelUpPulse(fx: Readonly<LevelUpPresentation>) {
  const t = clamp01(fx.accentElapsed / LEVEL_UP.accent);
  return 4 * t * (1 - t);
}

export function levelUpTextTransform(elapsed: number, restY: number, startY: number) {
  if (elapsed < LEVEL_UP.enter) {
    const t = clamp01(elapsed / LEVEL_UP.enter);
    return { y: startY + (restY - startY) * easeOutBack(t, 0.86), scale: 1 + .045 * Math.sin(t * Math.PI), alpha: 1 };
  }
  const exit = clamp01((elapsed - LEVEL_UP.enter - LEVEL_UP.hold) / LEVEL_UP.exit);
  return { y: restY - 104 * exit ** 2, scale: 1, alpha: 1 - exit };
}
