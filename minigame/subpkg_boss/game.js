"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/bossFx/index.ts
var index_exports = {};
__export(index_exports, {
  BOSS_FX: () => BOSS_FX,
  BossFxController: () => BossFxController,
  NEUTRAL_TRANSFORM: () => NEUTRAL_TRANSFORM,
  computeBannerCenterX: () => computeBannerCenterX,
  computeCameraShakeOffset: () => computeCameraShakeOffset,
  computeDefeatTransform: () => computeDefeatTransform,
  computeEntryHealthRatio: () => computeEntryHealthRatio,
  computeEntryRayAlpha: () => computeEntryRayAlpha,
  computeEntryTransform: () => computeEntryTransform,
  computeEntryVignetteAlpha: () => computeEntryVignetteAlpha,
  createBossFx: () => createBossFx,
  fitBannerFontSize: () => fitBannerFontSize,
  shouldTriggerBurst: () => shouldTriggerBurst,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/bossFx/constants.ts
var BOSS_FX = {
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
    dandelion: "\u7ED2\u7ED2\u84B2\u516C\u82F1",
    lantern_owl: "\u706F\u7B3C\u732B\u5934\u9E70\u300C\u5495\u565C\u300D",
    lotus_bell: "\u83B2\u84EC\u949F",
    conch: "\u6D77\u87BA\u4E0D\u5012\u7FC1",
    gloom_cloud: "\u4E4C\u4E91\u56E2\u300C\u963F\u95F7\u300D",
    bubble_whale: "\u6CE1\u6CE1\u9CB8",
    hourglass_camel: "\u6C99\u6F0F\u9A86\u9A7C",
    storm_king: "\u98CE\u66B4\u5927\u738B\u300C\u8F70\u9686\u300D"
  },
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
    healthFillFrames: 24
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
    floatScaleStart: 1,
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
    burstShakeAmplitude: 9
  }
};

// minigame/src/bossFx/math.ts
var NEUTRAL_TRANSFORM = {
  scale: 1,
  dx: 0,
  dy: 0,
  alpha: 1,
  whiten: false,
  angle: 0
};
function clamp01(value) {
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}
function easeOutQuad(t) {
  const u = clamp01(t);
  return 1 - (1 - u) * (1 - u);
}
function easeInQuad(t) {
  const u = clamp01(t);
  return u * u;
}
function computeEntryVignetteAlpha(frame) {
  const { vignetteFadeStart, vignetteEnd, vignetteAlpha } = BOSS_FX.entry;
  if (frame < 0 || frame >= vignetteEnd) return 0;
  if (frame <= vignetteFadeStart) return vignetteAlpha;
  return vignetteAlpha * (1 - (frame - vignetteFadeStart) / (vignetteEnd - vignetteFadeStart));
}
function computeEntryRayAlpha(frame) {
  const { rayFadeInEnd, rayFadeOutStart, rayEnd, rayAlpha } = BOSS_FX.entry;
  if (frame < 0 || frame >= rayEnd) return 0;
  if (frame < rayFadeInEnd) return rayAlpha * clamp01(frame / rayFadeInEnd);
  if (frame <= rayFadeOutStart) return rayAlpha;
  return rayAlpha * clamp01((rayEnd - frame) / (rayEnd - rayFadeOutStart));
}
function computeEntryTransform(frame, presentDuringClimb) {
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
function computeEntryHealthRatio(frame, hp, maxHp) {
  if (frame < 0 || frame >= BOSS_FX.entry.healthFillFrames) return void 0;
  const target = maxHp > 0 ? clamp01(hp / maxHp) : 0;
  return target * easeOutQuad(frame / BOSS_FX.entry.healthFillFrames);
}
function computeBannerCenterX(frame, designWidth = BOSS_FX.designWidth) {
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
function fitBannerFontSize(textLength, maxTextWidth) {
  const { bannerFontMax, bannerFontMin } = BOSS_FX.entry;
  if (textLength <= 0) return bannerFontMax;
  const estimated = Math.floor(maxTextWidth / textLength);
  return Math.max(bannerFontMin, Math.min(bannerFontMax, estimated));
}
function computeCameraShakeOffset(remaining, duration, amplitude, seedTick) {
  if (remaining <= 0 || duration <= 0 || amplitude <= 0) return { dx: 0, dy: 0 };
  const decay = clamp01(remaining / duration);
  const mag = amplitude * decay;
  const angle = seedTick * 2.399963229728653;
  return {
    dx: Math.cos(angle) * mag,
    dy: Math.sin(angle * 1.37) * mag
  };
}
function computeDefeatTransform(defeatAge, bursted) {
  if (bursted) {
    return { scale: 1, dx: 0, dy: 0, alpha: 0, whiten: false, angle: 0 };
  }
  const d = BOSS_FX.defeat;
  if (defeatAge < 0) return NEUTRAL_TRANSFORM;
  if (defeatAge <= d.freezeEndFrame) {
    const whiten = defeatAge < d.freezeWhitenFrames;
    return { scale: 1, dx: 0, dy: 0, alpha: 1, whiten, angle: 0 };
  }
  if (defeatAge <= d.stunEndFrame) {
    const local = Math.floor(defeatAge) - d.stunStartFrame;
    const sign = Math.floor(local / d.stunShakeFlipEvery) % 2 === 0 ? 1 : -1;
    const whiten = local % d.stunFlashEvery < d.stunFlashFrames;
    return { scale: 1, dx: sign * d.stunShakePx, dy: 0, alpha: 1, whiten, angle: 0 };
  }
  const floatAge = defeatAge - d.floatStartFrame;
  const maxRad = d.floatSwayMaxDeg * Math.PI / 180;
  const angle = Math.sin(floatAge * Math.PI * 2 / d.floatSwayPeriodTicks) * maxRad;
  const t = clamp01(floatAge / d.floatScaleSpanTicks);
  const scale = d.floatScaleStart + (d.floatScaleEnd - d.floatScaleStart) * t;
  return { scale, dx: 0, dy: 0, alpha: 1, whiten: false, angle };
}
function shouldTriggerBurst(input) {
  const d = BOSS_FX.defeat;
  if (input.exited) return true;
  if (input.defeatAge >= d.burstFallbackAge) return true;
  if (input.defeatAge < d.burstSpatialMinAge) return false;
  const band = BOSS_FX.designHeight * d.burstTopEdgeRatio;
  return input.inverted ? input.screenY >= BOSS_FX.designHeight - band : input.screenY <= band;
}

// minigame/src/bossFx/controller.ts
var SX = BOSS_FX.designWidth / BOSS_FX.viewUnits;
var SY = BOSS_FX.designHeight / BOSS_FX.viewUnits;
function bossAnchorScreen(boss, camera, alpha) {
  return {
    x: (boss.px + (boss.x - boss.px) * alpha) * SX,
    y: (boss.py + (boss.y - boss.py) * alpha - camera) * SY
  };
}
function bossCenterScreen(art, boss, camera, alpha) {
  var _a, _b, _c;
  const anchor = bossAnchorScreen(boss, camera, alpha);
  const key = `boss_${boss.id}_${boss.animation.action === "hurt" ? "hurt" : boss.framesByAction ? boss.animation.action : "idle_0"}`;
  const fallbackKey = `boss_${boss.id}_hurt`;
  const metrics = (_c = (_a = art.spriteMetrics) == null ? void 0 : _a.call(art, key)) != null ? _c : (_b = art.spriteMetrics) == null ? void 0 : _b.call(art, fallbackKey);
  if (!metrics) return { anchorX: anchor.x, anchorY: anchor.y, cx: anchor.x, cy: anchor.y - 80, topY: anchor.y - 160, offsetX: 0, offsetY: -80 };
  return {
    anchorX: anchor.x,
    anchorY: anchor.y,
    cx: anchor.x + metrics.offsetX,
    cy: anchor.y + metrics.offsetY,
    topY: anchor.y + metrics.topY,
    offsetX: metrics.offsetX,
    offsetY: metrics.offsetY
  };
}
function effectiveDefeatAge(boss) {
  if (boss.defeatAge !== null) return boss.defeatAge;
  return boss.hp === 0 ? 0 : null;
}
function drawCloudParticle(ctx, p, alpha) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = p.color;
  ctx.translate(p.x, p.y);
  const r = p.size;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(-r * 0.72, r * 0.16, r * 0.72, 0, Math.PI * 2);
  ctx.arc(r * 0.72, r * 0.16, r * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawFivePointStar(ctx, x, y, outerR, innerR, rotation, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
var BossFxController = class {
  constructor() {
    this.particles = [];
    this.shockwaves = [];
    this.impactRays = null;
    this.whiteFlashRemaining = 0;
    this.bursted = false;
    this.burstAtDefeatAge = null;
    this.shakeRemaining = 0;
    this.shakeDuration = 0;
    this.shakeAmplitude = 0;
    this.shakeTick = 0;
    this.fightActive = false;
    this.lastArenaFrames = -1;
    this.entryShockwaveFired = false;
    this.defeatStarted = false;
    this.lastCenterOffset = { x: 0, y: -80 };
    this.rngState = 1369949137;
  }
  reset() {
    this.particles.length = 0;
    this.shockwaves.length = 0;
    this.impactRays = null;
    this.whiteFlashRemaining = 0;
    this.bursted = false;
    this.burstAtDefeatAge = null;
    this.shakeRemaining = 0;
    this.shakeDuration = 0;
    this.shakeAmplitude = 0;
    this.shakeTick = 0;
    this.fightActive = false;
    this.lastArenaFrames = -1;
    this.entryShockwaveFired = false;
    this.defeatStarted = false;
    this.lastCenterOffset = { x: 0, y: -80 };
  }
  nextRand() {
    this.rngState = Math.imul(this.rngState, 1664525) + 1013904223 >>> 0;
    return this.rngState / 4294967296;
  }
  triggerShake(frames, amplitude) {
    if (amplitude >= this.shakeAmplitude || this.shakeRemaining <= 0) {
      this.shakeRemaining = frames;
      this.shakeDuration = frames;
      this.shakeAmplitude = amplitude;
    }
  }
  spawnParticle(p) {
    if (this.particles.length >= BOSS_FX.maxParticles) {
      this.particles.shift();
    }
    this.particles.push(p);
  }
  spawnEntryCloudBurst(anchorX, anchorY) {
    const { cloudParticleCount, cloudParticleLife } = BOSS_FX.entry;
    for (let i = 0; i < cloudParticleCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 0.25 + this.nextRand() * 0.85;
      const speedX = side * (6 + this.nextRand() * 9) * spread;
      const speedY = -2.5 - this.nextRand() * 4.5;
      this.spawnParticle({
        x: anchorX + side * (12 + this.nextRand() * 24),
        y: anchorY - 4 + (this.nextRand() - 0.5) * 16,
        vx: speedX,
        vy: speedY,
        gravity: 0.12,
        size: 10 + this.nextRand() * 10,
        age: 0,
        life: cloudParticleLife + Math.floor(this.nextRand() * 6),
        kind: "cloud",
        color: "#ffffff",
        rotation: 0,
        vRot: 0
      });
    }
  }
  spawnFloatTrailParticle(cx, cy, index) {
    const isStar = index % 2 === 0;
    this.spawnParticle({
      x: cx + (this.nextRand() - 0.5) * 44,
      y: cy + 16 + this.nextRand() * 18,
      vx: (this.nextRand() - 0.5) * 2.4,
      vy: 1.5 + this.nextRand() * 2.2,
      gravity: 0.08,
      size: isStar ? 8 + this.nextRand() * 5 : 9 + this.nextRand() * 7,
      age: 0,
      life: BOSS_FX.defeat.floatTrailLife,
      kind: isStar ? "star" : "cloud",
      color: isStar ? "#ffd76a" : "#fff7e8",
      rotation: this.nextRand() * Math.PI * 2,
      vRot: (this.nextRand() - 0.5) * 0.25
    });
  }
  spawnDefeatBurst(cx, cy) {
    const d = BOSS_FX.defeat;
    for (let i = 0; i < d.burstParticleCount; i++) {
      const angle = i / d.burstParticleCount * Math.PI * 2 + (this.nextRand() - 0.5) * 0.28;
      const speed = 7 + this.nextRand() * 14;
      const isStar = i % 2 === 0;
      this.spawnParticle({
        x: cx + (this.nextRand() - 0.5) * 20,
        y: cy + (this.nextRand() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        gravity: d.burstGravity,
        size: isStar ? 9 + this.nextRand() * 8 : 11 + this.nextRand() * 11,
        age: 0,
        life: d.burstParticleLife - Math.floor(this.nextRand() * 10),
        kind: isStar ? "star" : "cloud",
        color: isStar ? i % 4 === 0 ? "#ffd76a" : "#fff5b8" : "#ffffff",
        rotation: this.nextRand() * Math.PI * 2,
        vRot: (this.nextRand() - 0.5) * 0.35
      });
    }
    this.shockwaves.push({
      x: cx,
      y: cy,
      age: 0,
      duration: d.burstShockwaveDuration,
      maxRadius: BOSS_FX.designWidth * d.burstShockwaveMaxRadiusRatio,
      lineWidth: d.burstShockwaveLineWidth,
      color: d.burstShockwaveColor
    });
    this.whiteFlashRemaining = Math.min(d.burstWhiteFlashFrames, BOSS_FX.maxSingleFlashFrames);
    this.triggerShake(d.burstShakeFrames, d.burstShakeAmplitude);
  }
  onTick(world) {
    var _a;
    const sounds = [];
    const arena = world.arena;
    if (!arena || arena.phase !== "fight" || !arena.boss) {
      if (this.fightActive) this.reset();
      return sounds;
    }
    if (!this.fightActive || arena.frames < this.lastArenaFrames) {
      this.reset();
      this.fightActive = true;
    }
    this.lastArenaFrames = arena.frames;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.96;
      p.rotation += p.vRot;
      if (p.age >= p.life) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age++;
      if (sw.age >= sw.duration) this.shockwaves.splice(i, 1);
    }
    if (this.impactRays) {
      this.impactRays.age++;
      if (this.impactRays.age >= this.impactRays.duration) this.impactRays = null;
    }
    if (this.whiteFlashRemaining > 0) this.whiteFlashRemaining--;
    if (this.shakeRemaining > 0) {
      this.shakeRemaining--;
      this.shakeTick++;
    }
    const boss = arena.boss;
    const anchor = bossAnchorScreen(boss, world.camera, 1);
    const cx = anchor.x + this.lastCenterOffset.x;
    const cy = anchor.y + this.lastCenterOffset.y;
    const e = BOSS_FX.entry;
    if (!this.entryShockwaveFired && arena.frames >= e.shockwaveFrame) {
      this.entryShockwaveFired = true;
      this.shockwaves.push({
        x: anchor.x,
        y: anchor.y,
        age: 0,
        duration: e.shockwaveDuration,
        maxRadius: BOSS_FX.designWidth * e.shockwaveMaxRadiusRatio,
        lineWidth: e.shockwaveLineWidth,
        color: e.shockwaveColor
      });
      this.spawnEntryCloudBurst(anchor.x, anchor.y);
      this.triggerShake(e.shakeFrames, e.shakeAmplitude);
      sounds.push("enemy_hit");
    }
    const defeatAge = effectiveDefeatAge(boss);
    if (defeatAge !== null) {
      const d = BOSS_FX.defeat;
      if (!this.defeatStarted) {
        this.defeatStarted = true;
        this.impactRays = {
          x: cx,
          y: cy,
          age: 0,
          duration: d.freezeRayDuration,
          count: d.freezeRayCount,
          maxLength: BOSS_FX.designWidth * d.freezeRayMaxLengthRatio,
          angleOffset: this.nextRand() * Math.PI * 2
        };
        this.triggerShake(d.freezeShakeFrames, d.freezeShakeAmplitude);
        sounds.push("enemy_hit");
      }
      if (!this.bursted) {
        const inverted = ((_a = world.player.flip) == null ? void 0 : _a.direction) === -1;
        if (shouldTriggerBurst({ screenY: anchor.y, exited: boss.exited, defeatAge, inverted })) {
          this.bursted = true;
          this.burstAtDefeatAge = defeatAge;
          const clampedCy = Math.max(48, Math.min(BOSS_FX.designHeight - 48, cy));
          this.spawnDefeatBurst(cx, clampedCy);
          sounds.push("medal_scatter");
        } else if (defeatAge >= d.floatStartFrame && (defeatAge - d.floatStartFrame) % d.floatTrailEvery === 0) {
          this.spawnFloatTrailParticle(cx, cy, Math.floor((defeatAge - d.floatStartFrame) / d.floatTrailEvery));
        }
      }
    }
    return sounds;
  }
  cameraShake(alpha) {
    if (this.shakeRemaining <= 0) return null;
    const remaining = Math.max(0, this.shakeRemaining - alpha);
    return computeCameraShakeOffset(remaining, this.shakeDuration, this.shakeAmplitude, this.shakeTick);
  }
  healthRatio(world, boss, alpha) {
    const arena = world.arena;
    if (!arena || arena.phase !== "fight") return void 0;
    return computeEntryHealthRatio(arena.frames + alpha, boss.hp, boss.maxHp);
  }
  spriteTransform(boss, world, alpha = 0) {
    const arena = world == null ? void 0 : world.arena;
    if (!arena || arena.phase !== "fight") return NEUTRAL_TRANSFORM;
    const defeatAge = effectiveDefeatAge(boss);
    if (defeatAge !== null) {
      return computeDefeatTransform(defeatAge + alpha, this.bursted);
    }
    return computeEntryTransform(arena.frames + alpha, arena.presentDuringClimb);
  }
  drawBack(ctx, art, world, camera, alpha) {
    const arena = world.arena;
    const boss = arena == null ? void 0 : arena.boss;
    if (!arena || arena.phase !== "fight" || !boss) return;
    const center = bossCenterScreen(art, boss, camera, alpha);
    this.lastCenterOffset = { x: center.offsetX, y: center.offsetY };
    const frame = arena.frames + alpha;
    const vigAlpha = computeEntryVignetteAlpha(frame);
    if (vigAlpha > 0) {
      const w = BOSS_FX.designWidth;
      const h = BOSS_FX.designHeight;
      const pad = 28;
      ctx.save();
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, h * 0.68);
      grad.addColorStop(0, "rgba(18, 22, 52, 0)");
      grad.addColorStop(1, `rgba(18, 22, 52, ${vigAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
      ctx.restore();
    }
    const rayAlpha = computeEntryRayAlpha(frame);
    if (rayAlpha > 0 && !this.bursted) {
      const { rayCount, rayDegPerSec, rayHalfAngleRad, rayLength } = BOSS_FX.entry;
      const rot = frame * (BOSS_FX.tickMs / 1e3) * (rayDegPerSec * Math.PI / 180);
      ctx.save();
      ctx.translate(center.cx, center.cy);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, rayLength);
      grad.addColorStop(0, `rgba(255, 242, 212, ${rayAlpha})`);
      grad.addColorStop(0.55, `rgba(255, 242, 212, ${rayAlpha * 0.45})`);
      grad.addColorStop(1, "rgba(255, 242, 212, 0)");
      ctx.fillStyle = grad;
      for (let i = 0; i < rayCount; i++) {
        const a = i * Math.PI * 2 / rayCount;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - rayHalfAngleRad) * rayLength, Math.sin(a - rayHalfAngleRad) * rayLength);
        ctx.lineTo(Math.cos(a + rayHalfAngleRad) * rayLength, Math.sin(a + rayHalfAngleRad) * rayLength);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  drawNameBanner(ctx, art, boss, frame) {
    var _a, _b, _c;
    const pose = computeBannerCenterX(frame);
    if (!pose) return;
    const e = BOSS_FX.entry;
    const name = (_b = (_a = boss.displayName) != null ? _a : BOSS_FX.mainNames[boss.id]) != null ? _b : boss.id;
    const iconKey = `ui_boss_icon_${boss.id}`;
    const hasIcon = Boolean((_c = art.hasSprite) == null ? void 0 : _c.call(art, iconKey));
    const maxW = BOSS_FX.designWidth * e.bannerMaxWidthRatio;
    const h = e.bannerHeight;
    const iconPad = hasIcon ? e.bannerIconSize + 18 : 0;
    const innerPad = 44;
    let fontSize = fitBannerFontSize(name.length, maxW - innerPad * 2 - iconPad);
    ctx.save();
    ctx.font = `bold ${fontSize}px sans-serif`;
    if (typeof ctx.measureText === "function") {
      while (fontSize > e.bannerFontMin && ctx.measureText(name).width > maxW - innerPad * 2 - iconPad) {
        fontSize -= 2;
        ctx.font = `bold ${fontSize}px sans-serif`;
      }
    }
    const textW = typeof ctx.measureText === "function" ? ctx.measureText(name).width : name.length * fontSize;
    const bannerW = Math.min(maxW, Math.max(260, textW + iconPad + innerPad * 2));
    const cx = pose.x;
    const cy = BOSS_FX.designHeight * e.bannerYRatio;
    const left = cx - bannerW / 2;
    const right = cx + bannerW / 2;
    const top = cy - h / 2;
    const bottom = cy + h / 2;
    const skew = e.bannerSkewPx;
    ctx.globalAlpha *= pose.alpha;
    ctx.beginPath();
    ctx.moveTo(left + skew, top);
    ctx.lineTo(right + skew, top);
    ctx.lineTo(right - skew, bottom);
    ctx.lineTo(left - skew, bottom);
    ctx.closePath();
    ctx.fillStyle = e.bannerBg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = e.bannerBorder;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left - skew * 0.4 + 24, bottom - 10);
    ctx.lineTo(right - skew * 0.4 - 24, bottom - 10);
    ctx.lineWidth = 3;
    ctx.strokeStyle = e.bannerAccent;
    ctx.stroke();
    const contentWidth = textW + iconPad;
    const contentLeft = cx - contentWidth / 2;
    if (hasIcon) {
      art.sprite(ctx, iconKey, contentLeft + e.bannerIconSize / 2, cy, e.bannerIconSize, e.bannerIconSize);
    }
    const textX = contentLeft + iconPad + textW / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = e.bannerTextStroke;
    if (typeof ctx.strokeText === "function") ctx.strokeText(name, textX, cy);
    ctx.fillStyle = e.bannerBg;
    ctx.fillText(name, textX, cy);
    ctx.fillStyle = e.bannerTextFill;
    ctx.fillText(name, textX, cy - 1);
    ctx.restore();
  }
  drawImpactRays(ctx, rays, alpha) {
    const t = clamp01((rays.age + alpha) / rays.duration);
    if (t >= 1) return;
    const len = rays.maxLength * easeOutQuad(t);
    const inner = len * 0.25 * t;
    const d = BOSS_FX.defeat;
    ctx.save();
    ctx.translate(rays.x, rays.y);
    ctx.globalAlpha *= clamp01(1 - t * t);
    ctx.lineCap = "round";
    for (let i = 0; i < rays.count; i++) {
      const a = rays.angleOffset + i * Math.PI * 2 / rays.count;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const grad = ctx.createLinearGradient(cos * inner, sin * inner, cos * len, sin * len);
      grad.addColorStop(0, d.freezeRayInnerColor);
      grad.addColorStop(1, d.freezeRayOuterColor);
      ctx.strokeStyle = grad;
      ctx.lineWidth = (i % 2 === 0 ? 7 : 4.5) * (1 - t * 0.7);
      ctx.beginPath();
      ctx.moveTo(cos * inner, sin * inner);
      ctx.lineTo(cos * len, sin * len);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawDizzyStars(ctx, art, boss, camera, alpha, defeatAge) {
    const d = BOSS_FX.defeat;
    if (this.bursted || defeatAge < d.stunStartFrame || defeatAge > d.stunEndFrame) return;
    const center = bossCenterScreen(art, boss, camera, alpha);
    const orbitY = Math.max(40, center.topY - 12);
    const elapsedSec = (defeatAge + alpha - d.stunStartFrame) * (BOSS_FX.tickMs / 1e3);
    const phase = elapsedSec / d.stunOrbitPeriodSec * Math.PI * 2;
    for (let i = 0; i < d.stunStarCount; i++) {
      const a = phase + i * Math.PI * 2 / d.stunStarCount;
      const sx = center.cx + Math.cos(a) * d.stunOrbitRadiusX;
      const sy = orbitY + Math.sin(a) * d.stunOrbitRadiusY;
      const depthScale = 0.8 + 0.25 * Math.sin(a);
      drawFivePointStar(
        ctx,
        sx,
        sy,
        d.stunStarRadius * depthScale,
        d.stunStarRadius * 0.45 * depthScale,
        a * 0.5,
        d.stunStarColor,
        d.stunStarStroke
      );
    }
  }
  drawFront(ctx, art, world, camera, alpha) {
    const arena = world.arena;
    const boss = arena == null ? void 0 : arena.boss;
    if (!arena || arena.phase !== "fight" || !boss) return;
    if (this.impactRays) {
      this.drawImpactRays(ctx, this.impactRays, alpha);
    }
    const defeatAge = effectiveDefeatAge(boss);
    if (defeatAge !== null) {
      this.drawDizzyStars(ctx, art, boss, camera, alpha, defeatAge);
    }
    for (const sw of this.shockwaves) {
      const t = clamp01((sw.age + alpha) / sw.duration);
      const radius = sw.maxRadius * easeOutQuad(t);
      const lineW = sw.lineWidth * (1 - t);
      if (lineW <= 0.2) continue;
      ctx.save();
      ctx.globalAlpha *= clamp01(1 - t * 0.85);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.particles) {
      const t = clamp01((p.age + alpha) / p.life);
      const pAlpha = clamp01(1 - t * t);
      if (pAlpha <= 0.01) continue;
      if (p.kind === "cloud") {
        drawCloudParticle(ctx, p, pAlpha);
      } else {
        ctx.save();
        ctx.globalAlpha *= pAlpha;
        drawFivePointStar(ctx, p.x, p.y, p.size, p.size * 0.45, p.rotation, p.color, BOSS_FX.defeat.stunStarStroke);
        ctx.restore();
      }
    }
    if (defeatAge === null) {
      this.drawNameBanner(ctx, art, boss, arena.frames + alpha);
    }
    if (this.whiteFlashRemaining > 0) {
      const pad = 28;
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${BOSS_FX.defeat.burstWhiteFlashAlpha})`;
      ctx.fillRect(-pad, -pad, BOSS_FX.designWidth + pad * 2, BOSS_FX.designHeight + pad * 2);
      ctx.restore();
    }
  }
};

// minigame/src/bossFx/index.ts
var version = 1;
function createBossFx() {
  return new BossFxController();
}
