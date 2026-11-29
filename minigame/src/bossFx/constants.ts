// M3.8 Boss presentation constants — all timing, color, and count values are TODO(verify).
// Lives in subpkg_boss/game.js and side chapter bundles; never imported by the main package.
export const BOSS_FX = {
  /** Design canvas & logic constants (mirrored to avoid pulling main-package constants/atlases into subpackages). */
  designWidth: 768,
  designHeight: 1024,
  viewUnits: 128,
  tickMs: 60,
  /** Hard particle cap across the whole screen (DEV_SPEC M3.8 constraint 6). TODO(verify) */
  maxParticles: 80,
  /** Hard single-flash cap in logic frames (DEV_SPEC M3.8 constraint 6). TODO(verify) */
  maxSingleFlashFrames: 2,

  /** Mainline Boss Chinese names (docs/BOSSES.md §2). Side Bosses provide boss.displayName in their own subpkg. */
  mainNames: {
    dandelion: "绒绒蒲公英",
    lantern_owl: "灯笼猫头鹰「咕噜」",
    lotus_bell: "莲蓬钟",
    conch: "海螺不倒翁",
    gloom_cloud: "乌云团「阿闷」",
    bubble_whale: "泡泡鲸",
    hourglass_camel: "沙漏骆驼",
    storm_king: "风暴大王「轰隆」",
  } as Readonly<Record<string, string>>,

  /** Block 73: Boss entry FX (fight frames 0–40+; banner finishes at 52). All TODO(verify). */
  entry: {
    vignetteFadeStart: 30,
    vignetteEnd: 40,
    vignetteAlpha: 0.45,
    vignetteColor: "rgba(18, 22, 52, 1)",

    rayCount: 8,
    rayColor: "#fff2d4",
    rayAlpha: 0.35,
    rayDegPerSec: 40,
    rayFadeInEnd: 8,
    rayFadeOutStart: 28,
    rayEnd: 40,
    rayHalfAngleRad: 0.19,
    rayLength: 940,

    popPeakFrame: 8,
    popPeakScale: 1.18,
    popSquashFrame: 12,
    popSquashScale: 0.92,
    popSettleFrame: 16,
    /** Single whiten burst ≤2 frames (frames 1..2 for popping bosses, 0..1 for presentDuringClimb). TODO(verify) */
    whitenStartPop: 1,
    whitenStartPresent: 0,
    whitenFrames: 2,

    shockwaveFrame: 8,
    shockwaveDuration: 14,
    shockwaveMaxRadiusRatio: 0.45,
    shockwaveLineWidth: 10,
    shockwaveColor: "#ffffff",
    cloudParticleCount: 12,
    cloudParticleLife: 20,
    shakeFrames: 6,
    shakeAmplitude: 6,

    bannerStartFrame: 6,
    bannerSlideInFrames: 8,
    bannerHoldFrames: 30,
    bannerSlideOutFrames: 8,
    bannerYRatio: 0.28,
    bannerMaxWidthRatio: 0.8,
    bannerHeight: 88,
    bannerSkewPx: 26,
    bannerBg: "#2B3566",
    bannerBorder: "#ffffff",
    bannerAccent: "#ffd76a",
    bannerTextFill: "#fff8e6",
    bannerTextStroke: "#ffffff",
    bannerFontMax: 40,
    bannerFontMin: 22,
    bannerIconSize: 64,

    healthFillFrames: 24,
  },

  /** Block 74: Boss defeat FX (reserved for Block 74 implementation). All TODO(verify). */
  defeat: {
    freezeEndFrame: 2,
    freezeWhitenFrames: 2,
    freezeRayCount: 10,
    freezeRayDuration: 8,
    freezeRayMaxLengthRatio: 0.3,
    freezeRayInnerColor: "#ffffff",
    freezeRayOuterColor: "#ffd76a",
    freezeShakeFrames: 10,
    freezeShakeAmplitude: 10,

    stunStartFrame: 3,
    stunEndFrame: 30,
    stunShakePx: 6,
    stunShakeFlipEvery: 2,
    stunFlashEvery: 6,
    stunFlashFrames: 1,
    stunStarCount: 3,
    stunOrbitPeriodSec: 0.6,
    stunOrbitRadiusX: 54,
    stunOrbitRadiusY: 16,
    stunStarColor: "#ffd76a",
    stunStarStroke: "#2B3566",
    stunStarRadius: 11,

    floatStartFrame: 31,
    floatSwayMaxDeg: 10,
    floatSwayPeriodTicks: 14,
    floatScaleStart: 1.0,
    floatScaleEnd: 0.85,
    floatScaleSpanTicks: 40,
    floatTrailEvery: 3,
    floatTrailLife: 18,

    burstTopEdgeRatio: 0.15,
    burstFallbackAge: 90,
    /** Top-edge burst waits until the freeze hit (0..2) and dizzy phase (3..30) have played, so near-top Bosses still show the dizzy stars. TODO(verify) */
    burstSpatialMinAge: 31,
    burstParticleCount: 36,
    burstParticleLife: 40,
    burstGravity: 0.65,
    burstShockwaveDuration: 16,
    burstShockwaveMaxRadiusRatio: 0.5,
    burstShockwaveLineWidth: 12,
    burstShockwaveColor: "#ffd76a",
    burstWhiteFlashFrames: 1,
    burstWhiteFlashAlpha: 0.45,
    burstShakeFrames: 8,
    burstShakeAmplitude: 9,
  },
} as const;
