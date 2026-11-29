// M3.8 Pure math helpers for Boss entry & defeat animations (Node-testable, zero wx/DOM).
import type { BossSpriteTransform } from "../render/bossFx.ts";
import { BOSS_FX } from "./constants.ts";

export const NEUTRAL_TRANSFORM: BossSpriteTransform = {
  scale: 1,
  dx: 0,
  dy: 0,
  alpha: 1,
  whiten: false,
  angle: 0,
};

export function clamp01(value: number): number {
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

export function easeOutQuad(t: number): number {
  const u = clamp01(t);
  return 1 - (1 - u) * (1 - u);
}

export function easeInQuad(t: number): number {
  const u = clamp01(t);
  return u * u;
}

/** Block 73: Vignette edge alpha during fight frames 0–40 (0.45 -> fade out 30–40). */
export function computeEntryVignetteAlpha(frame: number): number {
  const { vignetteFadeStart, vignetteEnd, vignetteAlpha } = BOSS_FX.entry;
  if (frame < 0 || frame >= vignetteEnd) return 0;
  if (frame <= vignetteFadeStart) return vignetteAlpha;
  return vignetteAlpha * (1 - (frame - vignetteFadeStart) / (vignetteEnd - vignetteFadeStart));
}

/** Block 73: Soft rotating rays behind Boss during fight frames 0–40 (fade in 0–8, fade out 28–40). */
export function computeEntryRayAlpha(frame: number): number {
  const { rayFadeInEnd, rayFadeOutStart, rayEnd, rayAlpha } = BOSS_FX.entry;
  if (frame < 0 || frame >= rayEnd) return 0;
  if (frame < rayFadeInEnd) return rayAlpha * clamp01(frame / rayFadeInEnd);
  if (frame <= rayFadeOutStart) return rayAlpha;
  return rayAlpha * clamp01((rayEnd - frame) / (rayEnd - rayFadeOutStart));
}

/** Block 73: Entry bounce scale & whiten. Present-during-climb bosses (Lotus Bell) skip 0->1.18 pop. */
export function computeEntryTransform(frame: number, presentDuringClimb: boolean): BossSpriteTransform {
  const e = BOSS_FX.entry;
  if (frame < 0) return NEUTRAL_TRANSFORM;
  const whitenStart = presentDuringClimb ? e.whitenStartPresent : e.whitenStartPop;
  const whiten = frame >= whitenStart && frame < whitenStart + e.whitenFrames;
  if (presentDuringClimb) {
    return { scale: 1, dx: 0, dy: 0, alpha: 1, whiten, angle: 0 };
  }
  let scale = 1;
  if (frame <= e.popPeakFrame) {
    scale = e.popPeakScale * easeOutQuad(frame / e.popPeakFrame);
  } else if (frame <= e.popSquashFrame) {
    const u = (frame - e.popPeakFrame) / (e.popSquashFrame - e.popPeakFrame);
    scale = e.popPeakScale + (e.popSquashScale - e.popPeakScale) * u;
  } else if (frame <= e.popSettleFrame) {
    const u = (frame - e.popSquashFrame) / (e.popSettleFrame - e.popSquashFrame);
    scale = e.popSquashScale + (1 - e.popSquashScale) * u;
  }
  return { scale, dx: 0, dy: 0, alpha: 1, whiten, angle: 0 };
}

/** Block 73: Health bar fill ratio during first 24 fight frames (0 -> current hp / maxHp). */
export function computeEntryHealthRatio(frame: number, hp: number, maxHp: number): number | undefined {
  if (frame < 0 || frame >= BOSS_FX.entry.healthFillFrames) return undefined;
  const target = maxHp > 0 ? clamp01(hp / maxHp) : 0;
  return target * easeOutQuad(frame / BOSS_FX.entry.healthFillFrames);
}

/** Block 73: Clean slide-in X interpolation: from right edge off-screen to center, hold, then slide out left. */
export function computeBannerCenterX(frame: number, designWidth = BOSS_FX.designWidth): { x: number; alpha: number } | null {
  const e = BOSS_FX.entry;
  const local = frame - e.bannerStartFrame;
  const total = e.bannerSlideInFrames + e.bannerHoldFrames + e.bannerSlideOutFrames;
  if (local < 0 || local >= total) return null;
  const center = designWidth / 2;
  const offRight = designWidth + center * 0.8;
  const offLeft = -center * 0.8;
  if (local < e.bannerSlideInFrames) {
    const u = easeOutQuad(local / e.bannerSlideInFrames);
    return { x: offRight + (center - offRight) * u, alpha: clamp01(u * 1.4) };
  }
  const holdEnd = e.bannerSlideInFrames + e.bannerHoldFrames;
  if (local < holdEnd) return { x: center, alpha: 1 };
  const outU = easeInQuad((local - holdEnd) / e.bannerSlideOutFrames);
  return { x: center + (offLeft - center) * outU, alpha: clamp01(1 - outU) };
}

/** Fit Chinese Boss name inside banner width (<= 80% screen width). */
export function fitBannerFontSize(textLength: number, maxTextWidth: number): number {
  const { bannerFontMax, bannerFontMin } = BOSS_FX.entry;
  if (textLength <= 0) return bannerFontMax;
  const estimated = Math.floor(maxTextWidth / textLength);
  return Math.max(bannerFontMin, Math.min(bannerFontMax, estimated));
}

/** Deterministic camera shake offset for active shake timer. */
export function computeCameraShakeOffset(remaining: number, duration: number, amplitude: number, seedTick: number): { dx: number; dy: number } {
  if (remaining <= 0 || duration <= 0 || amplitude <= 0) return { dx: 0, dy: 0 };
  const decay = clamp01(remaining / duration);
  const mag = amplitude * decay;
  // Deterministic alternating impulses that never bias in one direction
  const angle = seedTick * 2.399963229728653; // golden angle radians
  return {
    dx: Math.cos(angle) * mag,
    dy: Math.sin(angle * 1.37) * mag,
  };
}
