import { TICK_MS } from "../core/constants.ts";
import type { CharacterId, World } from "../core/types.ts";
import { clamp01, easeOutBack, updateFxQuality } from "../render/celebration.ts";
import type { FxQuality } from "../render/celebration.ts";

// [本作] TODO(verify): 280 ms entrance, 3 s hold, 350 ms exit, ~6% overshoot and 0.4 exit cue.
export const POWER_HINT = { duration: 3630, entrance: 280, hold: 3000, exit: 350, exitStart: 3280,
  fade: 120, peak: 1.06, entranceX: -700, exitX: 900, exitVolume: 0.4,
  glowWidth: 28, warning: 2000 } as const;
export const POWER_BANNER = { x: 84, y: 112, w: 600, h: 140 } as const;
export interface PowerEvent { type: "power"; character: CharacterId }
export interface PowerHint {
  character: CharacterId;
  elapsed: number;
  glowElapsed?: number;
  exitSoundPlayed?: boolean;
  quality?: FxQuality;
}
export type PowerPhase = "enter" | "hold" | "exit" | "done";

export function powerHintEvent(world: Readonly<World>): PowerEvent | null {
  return world.sounds.includes("inv_get") ? { type: "power", character: world.character } : null;
}

export function refreshPowerHint(hint: PowerHint | null, event: PowerEvent): PowerHint {
  if (!hint || hint.elapsed >= POWER_HINT.duration) {
    return { character: event.character, elapsed: 0, glowElapsed: 0, exitSoundPlayed: false,
      quality: hint?.quality ?? { slow: 0, reduced: false } };
  }
  hint.character = event.character;
  // Keep a running entrance; a visible banner returns to a fresh hold without re-entering.
  if (hint.elapsed >= POWER_HINT.entrance) hint.elapsed = POWER_HINT.entrance;
  hint.glowElapsed = 0;
  hint.exitSoundPlayed = false;
  return hint;
}

export function advancePowerHint(hint: PowerHint, elapsed: number, paused: boolean): "boost" | null {
  if (paused) return null;
  const delta = Math.max(0, elapsed), before = hint.elapsed;
  hint.elapsed += delta;
  hint.glowElapsed = (hint.glowElapsed ?? before) + delta;
  hint.quality ??= { slow: 0, reduced: false };
  updateFxQuality(hint.quality, delta);
  if (!hint.exitSoundPlayed && before < POWER_HINT.duration && hint.elapsed >= POWER_HINT.exitStart) {
    hint.exitSoundPlayed = true;
    return "boost";
  }
  return null;
}

export function powerBannerTransform(elapsed: number) {
  if (elapsed < POWER_HINT.entrance) {
    const t = clamp01(elapsed / POWER_HINT.entrance);
    return { phase: "enter" as PowerPhase, x: POWER_HINT.entranceX * (1 - easeOutBack(t, 1.275)),
      scale: 1 + (POWER_HINT.peak - 1) * Math.sin(t * Math.PI), alpha: 1 };
  }
  if (elapsed < POWER_HINT.exitStart) return { phase: "hold" as PowerPhase, x: 0, scale: 1, alpha: 1 };
  const t = clamp01((elapsed - POWER_HINT.exitStart) / POWER_HINT.exit);
  return { phase: (elapsed < POWER_HINT.duration ? "exit" : "done") as PowerPhase,
    x: POWER_HINT.exitX * t ** 3, scale: 1,
    alpha: clamp01((POWER_HINT.duration - elapsed) / POWER_HINT.fade) };
}

export function powerBannerLayout(pauseBottom = 77, hudBottom = 76) {
  const expansion = (POWER_HINT.peak - 1) * POWER_BANNER.h / 2;
  return { ...POWER_BANNER, y: Math.max(POWER_BANNER.y, Math.max(pauseBottom, hudBottom) + 18 + expansion) };
}

export function powerGlowAlpha(remaining: number, elapsed: number) {
  if (remaining <= 0) return 0;
  return remaining * TICK_MS <= POWER_HINT.warning ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed / 90)) : 1;
}
