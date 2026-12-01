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

// minigame/src/side2/index.ts
var index_exports = {};
__export(index_exports, {
  FlipBeast: () => FlipBeast,
  attach: () => attach,
  bossClass: () => bossClass,
  create: () => create2,
  createBossFx: () => createBossFx,
  dispose: () => dispose,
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
  const angle2 = seedTick * 2.399963229728653;
  return {
    dx: Math.cos(angle2) * mag,
    dy: Math.sin(angle2 * 1.37) * mag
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
  const angle2 = Math.sin(floatAge * Math.PI * 2 / d.floatSwayPeriodTicks) * maxRad;
  const t = clamp01(floatAge / d.floatScaleSpanTicks);
  const scale = d.floatScaleStart + (d.floatScaleEnd - d.floatScaleStart) * t;
  return { scale, dx: 0, dy: 0, alpha: 1, whiten: false, angle: angle2 };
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
      const angle2 = i / d.burstParticleCount * Math.PI * 2 + (this.nextRand() - 0.5) * 0.28;
      const speed = 7 + this.nextRand() * 14;
      const isStar = i % 2 === 0;
      this.spawnParticle({
        x: cx + (this.nextRand() - 0.5) * 20,
        y: cy + (this.nextRand() - 0.5) * 20,
        vx: Math.cos(angle2) * speed,
        vy: Math.sin(angle2) * speed - 3.5,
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
      const sin2 = Math.sin(a);
      const grad = ctx.createLinearGradient(cos * inner, sin2 * inner, cos * len, sin2 * len);
      grad.addColorStop(0, d.freezeRayInnerColor);
      grad.addColorStop(1, d.freezeRayOuterColor);
      ctx.strokeStyle = grad;
      ctx.lineWidth = (i % 2 === 0 ? 7 : 4.5) * (1 - t * 0.7);
      ctx.beginPath();
      ctx.moveTo(cos * inner, sin2 * inner);
      ctx.lineTo(cos * len, sin2 * len);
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
function createBossFx() {
  return new BossFxController();
}

// minigame/src/core/constants.ts
var VIEW = 128;
var ORIGINAL_WIDTH = 240;
var ORIGINAL_HEIGHT = 320;
var CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3, amen: 4 };
var PINK_INVINCIBLE_JUMP = -11;
var SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  mageInvBonusTicks: 33,
  mageMaxExtraJumps: 3,
  mageBlastRx: 22,
  mageBlastRy: 20,
  grapeMoveRiseSpeed: -9.8,
  shockwaveRiseSpeed: -10,
  shockwaveHalfW: 1.8,
  shockwaveHalfH: 1.25,
  ninjaTurnTicks: 6,
  ninjaMoveScale: 1.22,
  ninjaDashSpeed: 7,
  ninjaDashVy: -2,
  ninjaDashTicks: 6,
  ninjaDashRadius: 18,
  mintPassiveMagnetRadius: 24,
  mintPassiveMagnetStep: 3,
  sleepShieldBlinkTicks: 50,
  milkSpringHangTicks: 2,
  milkSlowRatio: 0.6,
  milkStarExtendTicks: 4,
  milkMaxExtendTicks: 40,
  scatterInterval: 20,
  scatterSpeed: 6,
  scatterMaxShots: 12,
  scatterAngles: [-Math.PI / 4, 0, Math.PI / 4],
  mechaAuraRadius: 20,
  mechaOrbitRadius: 22,
  mechaOrbitSpeed: 0.32,
  mechaOrbHitRadius: 8
};
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var RISE_BOXES = [[28, 27], [28, 29], [29, 27]];
var PLAYER_BOX_PIXELS = {
  standing: [[28, 36]],
  // q.java:472–476 and ac.java:112, default role's first frame.
  rise: RISE_BOXES,
  spring: RISE_BOXES,
  double: RISE_BOXES,
  autoRise: RISE_BOXES,
  boost: [[29, 36]],
  fall: [[29, 33]],
  hurt: [[35, 37]],
  dead: [[31, 33]]
};
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var TAKEOFF_SPEED_FRAMES = 2;
var RUN = 4;
var LAND_WINDOW = 8;
var LAND_BASE = 2;
var PLATFORM_OFFSET = 3;
var PLATFORM_SINK_FRAMES = 3;
var FINISH_LAND_OFFSET = 1;
var AUTO_RISE_CAMERA_END = VIEW / 4;
var UNDERSIDE_BUFFER = 10;
var OBJECT = {
  platform: 0,
  vanish: 1,
  spike: 2,
  spring: 3,
  boost: 4,
  ring: 5,
  checkpointFlag: 6,
  medal: 7,
  orb: 9,
  firstEnemy: 10,
  lastEnemy: 16,
  finishFlag: 17,
  thinCloud: 19,
  flipCloud: 20
};
var MARKER = { start: -1, checkpoint: -2, upperCheckpoint: -3, autoRise: -4, goal: -5 };
var CLOUD_BOX_PIXELS = [46, 18];
var OBJECT_BOX_PIXELS = {
  0: CLOUD_BOX_PIXELS,
  1: [46, 18],
  2: [46, 18],
  3: CLOUD_BOX_PIXELS,
  4: [67, 20],
  5: [70, 20],
  7: [21, 21],
  9: [22, 22],
  10: [41, 38],
  11: [41, 35],
  12: [28, 26],
  13: [59, 37],
  14: [26, 52],
  15: [32, 37],
  16: [31, 47],
  17: [56, 68],
  [OBJECT.thinCloud]: CLOUD_BOX_PIXELS,
  [OBJECT.flipCloud]: CLOUD_BOX_PIXELS
};
var PATROL_SPEED = 1;
var PATROL_ABOVE_PX = 65;
var VANISH_TICKS = 49;
var FLIP = {
  switchTicks: 6,
  hoverTicks: 12,
  invertedDeathMargin: 20,
  vanishTicks: VANISH_TICKS,
  boss: {
    patrolY: 28,
    firstFlip: 64,
    flipIntervals: [180, 180, 150],
    flipWarning: 40,
    shotInterval: 90,
    shotSpacing: 15,
    grace: 30,
    pulse: { interval: 180, warning: 16, duration: 20, gravityScale: 2 }
  }
};
var VANISH_VISIBLE_TICKS = 3;
var SPRING_PRESSED_TICKS = 3;
var RING_BREAK_TICKS = 3;
var RING_VERTICAL_PADDING = 6;
var RING_POINTS = [[3, 1e3], [6, 800], [9, 600], [Infinity, 400]];
var INVINCIBLE_TICKS = 160;
var ENEMY_HIT_X = 3;
var ENEMY_HIT_Y = -12;
var ENEMY_HIT_GRAVITY = 2;
var BLINK_TICKS = 50;
var HURT_SPEED = -6;
var DEATH_SPEED = -13;
var HURT_RUN = RUN / 2;
var DIFFICULTY = {
  normal: { bossHp: 60, wait: 1, projectileSpeed: 1, hazardBox: 1, gloomSummonTicks: 160 },
  easy: { bossHp: 40, wait: 1.5, projectileSpeed: 0.75, hazardBox: 0.8, gloomSummonTicks: 240 }
};
var PLAYER_DAMAGE_SCALE = 0.8;
var MEDAL_LOSS = 10;
var SMALL_SCATTER = 4;
var EXTRA_LIFE_MEDALS = 50;
var EXTRA_LIFE_FLASH_FRAMES = 19;
var MEDAL_POINTS = 100;
var ENEMY_POINTS = 2e3;
var COMBO_LABEL = { offset: 26, velocity: -20, gravity: 5, visible: 30 };
var SCATTER = { min: 5, max: 60, slow: 6, fast: 12, precision: 100, margin: 30 };
var JOYSTICK = {
  area: 136,
  radius: 55,
  knob: 22,
  horizontal: 0.35,
  jump: -0.55,
  rearm: -0.35,
  angle: Math.PI / 6
};
var ENDLESS_CLOUD = {
  startMeters: 200,
  maxBelowCamera: VIEW,
  catcherDrop: VIEW / 2,
  reviveDrop: VIEW,
  warningDistance: VIEW / 2
};
var PERKS = {
  firstOfferHeight: 1e3,
  // TODO(verify): world units
  offerGapIncrease: 500,
  // TODO(verify): world units
  maxOfferGap: 2500,
  // TODO(verify): DEV_SPEC M2.12, world units
  maxChoices: 3,
  // TODO(verify)
  maxOwned: 5,
  // TODO(verify)
  consumableMaxCharges: 3,
  // TODO(verify): DEV_SPEC M2.10c
  maxRerolls: 1,
  // TODO(verify): per run
  shieldBlinkTicks: 50,
  // TODO(verify)
  frenzyMedalLossMultiplier: 2,
  // TODO(verify)
  cards: {
    shield: { name: "\u4E91\u62A4\u76FE", category: "consumable", effect: "\u62B5\u4F24" },
    keeper: { name: "\u661F\u661F\u4FDD\u7BA1", category: "defense", values: [MEDAL_LOSS, 7, 5, 3] },
    // TODO(verify)
    catcher: { name: "\u515C\u5E95\u4E91", category: "consumable", effect: "\u6258\u56DE" },
    invTime: { name: "\u65E0\u654C\u5EF6\u957F", category: "defense", values: [INVINCIBLE_TICKS, 200, 250, 300] },
    // TODO(verify)
    spring: { name: "\u5F39\u529B\u4E91", category: "movement", values: [JUMP.spring, -14, -15, -16] },
    // TODO(verify)
    airJump: { name: "\u7A7A\u4E2D\u8865\u8DF3", category: "consumable", effect: "\u8865\u8DF3" },
    light: { name: "\u8F7B\u76C8", category: "movement", values: [1, 1.1, 1.2, 1.3] },
    // TODO(verify)
    magnet: { name: "\u661F\u661F\u78C1\u94C1", category: "score", values: [0, 6, 12, 18] },
    // TODO(verify)
    ringCore: { name: "\u73AF\u5FC3\u5438\u9644", category: "score", values: [0, 1, 2, 3] },
    // TODO(verify): offset from RING_POINTS
    bounty: { name: "\u649E\u602A\u5956\u91D1", category: "score", values: [1, 1.5, 2, 2.5] },
    // TODO(verify)
    frenzy: { name: "\u9AD8\u7A7A\u72C2\u70ED", category: "tradeoff", values: [1, 1.3, 1.6, 2] },
    // TODO(verify)
    allIn: { name: "\u5B64\u6CE8\u4E00\u63B7", category: "tradeoff", values: [0, 2] },
    // TODO(verify): one-time shield charges
    fbStars: { name: "\u661F\u661F\u8865\u7ED9", category: "fallback", values: [10] },
    // TODO(verify)
    fbScore: { name: "\u79EF\u5206\u5956\u52B1", category: "fallback", values: [1e3] }
    // TODO(verify)
  }
};

// minigame/src/core/flip.ts
var GravityFlip = class {
  constructor() {
    this.direction = 1;
    this.gravityScale = 1;
    this.switchAt = null;
  }
  queue(tick) {
    var _a;
    (_a = this.switchAt) != null ? _a : this.switchAt = tick + FLIP.switchTicks;
  }
  cancel() {
    this.switchAt = null;
  }
  advance(tick) {
    if (this.switchAt !== null && tick >= this.switchAt) this.toggle();
  }
  toggle() {
    this.direction = this.direction === 1 ? -1 : 1;
    this.switchAt = null;
  }
  reset() {
    this.direction = 1;
    this.gravityScale = 1;
    this.switchAt = null;
  }
};

// minigame/src/fx/side2.ts
var W = 768;
var H = 1024;
var SX2 = W / 128;
var SY2 = H / 128;
var FX2 = {
  tintMax: 0.16,
  tintTicks: 12,
  rippleTicks: 20,
  rippleStart: 24,
  rippleSpan: 330,
  rippleAlpha: 0.72,
  flashTicks: 6,
  flashMax: 0.15,
  arrowTicks: 8,
  cloudGlowTicks: 10,
  warnTicks: 40,
  warnBlinks: 2,
  motes: 10,
  streaks: 6,
  speedLines: 6,
  maxClouds: 4,
  flowBase: 3,
  flowPerVy: 0.45
};
var FX2_MAX_DRAWS = FX2.motes + FX2.streaks + FX2.speedLines + 1 + 2 + FX2.maxClouds * 2;
var base = 1;
var clamp = (x) => Math.max(0, Math.min(1, x));
var smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
var unit = (i, salt) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;
function tintLevel(from, direction, age) {
  const target = direction === -1 ? 1 : 0;
  return from + (target - from) * smooth(age / FX2.tintTicks);
}
function rippleRadius(age) {
  const t = clamp(age / FX2.rippleTicks);
  return FX2.rippleStart + FX2.rippleSpan * (1 - (1 - t) ** 2);
}
function rippleAlpha(age) {
  return age < 0 || age >= FX2.rippleTicks ? 0 : FX2.rippleAlpha * (1 - age / FX2.rippleTicks) ** 1.5;
}
function flashAlpha(age) {
  return age < 0 || age >= FX2.flashTicks ? 0 : FX2.flashMax * (1 - age / FX2.flashTicks);
}
function arrowScale(age, direction) {
  return direction * (age >= FX2.arrowTicks ? 1 : -Math.cos(Math.PI * Math.max(0, age) / FX2.arrowTicks));
}
function cloudGlow(age) {
  return age < 0 || age >= FX2.cloudGlowTicks ? 0 : 1 - age / FX2.cloudGlowTicks;
}
function breath(tick, index) {
  return 0.5 + 0.5 * Math.sin(tick / 9 + index * 1.7);
}
function warnBlink(age) {
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * FX2.warnBlinks * clamp(age / FX2.warnTicks));
}
function flowSpeed(vy) {
  return FX2.flowBase + FX2.flowPerVy * Math.min(9, Math.abs(vy));
}
function flowSign(direction, warning) {
  return warning ? -direction : direction;
}
var wrap = (x, span) => (x % span + span) % span;
var FlipFxState = class {
  constructor() {
    this.world = null;
    this.player = null;
    this.objects = null;
    this.phase = 0;
    this.tick = 0;
    this.direction = 1;
    this.tintFrom = 0;
    this.flipTick = -1e9;
    this.pending = -1;
    this.trigger = null;
    this.triggerTick = -1e9;
    this.warnTick = -1e9;
    this.warnAmount = 0;
    this.pulseAmount = 0;
    this.drift = 0;
    this.speed = 0;
    this.sign = 1;
    this.synced = false;
  }
  clear(direction = 1) {
    this.direction = direction;
    this.tintFrom = direction === -1 ? 1 : 0;
    this.flipTick = this.triggerTick = this.warnTick = -1e9;
    this.pending = -1;
    this.trigger = null;
    this.warnAmount = this.pulseAmount = this.drift = this.speed = 0;
    this.sign = direction;
  }
  tint(tick) {
    return tintLevel(this.tintFrom, this.direction, tick - this.flipTick);
  }
  /** Overall airflow visibility: inverted fall segments plus a Boss warning window. */
  flowAlpha(tick) {
    return Math.max(this.tint(tick) > 1e-3 ? this.tint(tick) : 0, this.warnAmount * 0.8);
  }
  /** Idempotent per tick: render hooks may call it several times a frame. Returns false when the world has no flip. */
  update(world) {
    var _a, _b, _c;
    const flip = world.player.flip;
    if (!flip) {
      this.world = null;
      return false;
    }
    const boss = (_a = world.arena) == null ? void 0 : _a.boss;
    const phase = (_b = boss == null ? void 0 : boss.phaseNumber) != null ? _b : 0;
    if (world !== this.world || world.player !== this.player || world.objects !== this.objects || world.tick < this.tick || phase !== this.phase) {
      this.world = world;
      this.player = world.player;
      this.objects = world.objects;
      this.phase = phase;
      this.tick = world.tick;
      this.clear(flip.direction);
      this.synced = true;
      return true;
    }
    if (this.synced && world.tick === this.tick) return true;
    const dt = Math.min(world.tick - this.tick, 5);
    this.tick = world.tick;
    this.synced = true;
    if (flip.direction !== this.direction) {
      this.tintFrom = this.tint(world.tick);
      this.direction = flip.direction;
      this.flipTick = this.pending >= 0 && this.pending <= world.tick ? this.pending : world.tick;
      this.pending = -1;
    } else if (flip.switchAt === null) this.pending = -1;
    if (flip.switchAt !== null && flip.switchAt !== this.pending) {
      this.pending = flip.switchAt;
      this.triggerTick = flip.switchAt - FLIP.switchTicks;
      this.trigger = this.nearestFlipCloud(world);
    }
    const fighting = boss && ((_c = world.arena) == null ? void 0 : _c.phase) === "fight" && !boss.exited;
    const warning = !!(fighting && boss.flipWarning);
    if (warning && this.warnTick < 0) this.warnTick = world.tick;
    if (!warning) this.warnTick = -1e9;
    this.warnAmount = clamp(this.warnAmount + (warning ? 1 / 6 : -1 / 4) * dt);
    this.pulseAmount = clamp(this.pulseAmount + (flip.gravityScale > 1 ? 1 / 3 : -1 / 4) * dt);
    this.sign = flowSign(this.direction, warning);
    this.speed = flowSpeed(world.player.vy);
    this.drift += this.sign * this.speed * dt;
    return true;
  }
  nearestFlipCloud(world) {
    let best = null, distance = Infinity;
    const p = world.player;
    for (const obj of world.objects) {
      if (obj.type !== OBJECT.flipCloud || obj.consumed) continue;
      const d = Math.abs(obj.x + 23 - p.x) + Math.abs(obj.y - p.y);
      if (d < distance) {
        distance = d;
        best = obj;
      }
    }
    return best;
  }
};
function create(images) {
  const [ring, mote, streak, edge, chevron, glow] = images;
  const state = new FlipFxState();
  function lines(ctx, count, offset, alpha, sign, salt, lengthScale) {
    ctx.save();
    if (sign > 0) {
      ctx.translate(0, H);
      ctx.scale(1, -1);
    }
    const span = H + 160, length = 96 * lengthScale;
    for (let i = 0; i < count; i++) {
      const top = wrap(unit(i, salt + 1) * span + offset * (0.7 + 0.6 * unit(i, salt)), span) - 80;
      ctx.globalAlpha = base * (alpha * (0.35 + 0.5 * unit(i, salt + 2)));
      ctx.drawImage(streak, unit(i, salt + 3) * (W - 12), sign > 0 ? H - top - length : top, 12, length);
    }
    ctx.restore();
  }
  return {
    textures: images.length,
    state,
    sky(ctx, world, width, height) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const level = state.tint(world.tick);
      if (level <= 1e-3) return;
      ctx.fillStyle = `rgba(68, 75, 160, ${FX2.tintMax * level * base})`;
      ctx.fillRect(0, 0, width, height);
    },
    behind(ctx, world, camera, alpha) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const tick = world.tick + alpha;
      const flow = state.flowAlpha(tick);
      ctx.save();
      if (flow > 0.01) {
        const offset = state.drift + state.sign * state.speed * alpha;
        for (let i = 0; i < FX2.motes; i++) {
          const rate = 0.5 + 0.8 * unit(i, 11);
          const y = wrap(unit(i, 12) * (H + 60) + offset * rate, H + 60) - 30;
          const size = 10 + 14 * unit(i, 13);
          ctx.globalAlpha = base * (flow * (0.3 + 0.5 * unit(i, 14)) * (0.7 + 0.3 * Math.sin(tick / 7 + i)));
          ctx.drawImage(mote, unit(i, 15) * W - size / 2, y - size / 2, size, size);
        }
        lines(ctx, FX2.streaks, offset, flow * 0.55, state.sign, 21, 1);
      }
      let drawn = 0;
      const direction = state.direction;
      for (const obj of world.objects) {
        if (obj.type !== OBJECT.flipCloud || obj.consumed || drawn >= FX2.maxClouds) continue;
        const cx = (obj.px + (obj.x - obj.px) * alpha + 23) * SX2;
        const cy = (obj.py + (obj.y - obj.py) * alpha - camera) * SY2 + 24;
        if (cy < -80 || cy > H + 80) continue;
        const pulse = breath(tick, drawn);
        const lit = obj === state.trigger ? cloudGlow(tick - state.triggerTick) : 0;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = base * Math.min(1, 0.14 + 0.1 * pulse + 0.75 * lit);
        ctx.drawImage(glow, cx - 96, cy - 48);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = base * (0.3 + 0.14 * pulse + 0.3 * lit);
        const scale = 0.96 + 0.1 * pulse;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, arrowScale(tick - state.flipTick, direction) * scale);
        ctx.drawImage(chevron, -24, -12, 48, 24);
        ctx.restore();
        drawn++;
      }
      ctx.restore();
    },
    front(ctx, world, alpha, px, py) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const tick = world.tick + alpha;
      ctx.save();
      if (state.warnAmount > 0.01) {
        const blink = state.warnTick < 0 ? 1 : warnBlink(tick - state.warnTick);
        ctx.globalAlpha = base * (state.warnAmount * (0.25 + 0.6 * blink));
        ctx.drawImage(edge, 0, 0, W, 150);
        ctx.save();
        ctx.translate(0, H);
        ctx.scale(1, -1);
        ctx.drawImage(edge, 0, 0, W, 150);
        ctx.restore();
      }
      if (state.pulseAmount > 0.01) {
        lines(ctx, FX2.speedLines, tick * 38 * state.direction, state.pulseAmount * 0.6, state.direction, 31, 1.6);
      }
      const age = tick - state.flipTick;
      if (age >= 0 && age < FX2.rippleTicks) {
        const radius = rippleRadius(age);
        ctx.globalAlpha = base * rippleAlpha(age);
        ctx.drawImage(ring, px - radius, py - radius, radius * 2, radius * 2);
      }
      const flash = flashAlpha(age);
      if (flash > 0) {
        ctx.globalAlpha = base * flash;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
  };
}

// minigame/src/core/objects.ts
var isPlatform = (type) => type >= OBJECT.platform && type <= OBJECT.spring || type === OBJECT.thinCloud || type === OBJECT.flipCloud;
var isEnemy = (type) => type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy;
function objectBox(type) {
  const [width, height] = OBJECT_BOX_PIXELS[type];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}
function objectBounds(obj, scale = 1) {
  const size = objectBox(obj.type);
  const width = size.width * scale;
  const height = size.height * scale;
  return { width, height, left: obj.x + (size.width - width) / 2, top: obj.y + (size.height - height) / 2 };
}
function createObject(x, y, type, param) {
  return {
    x,
    y,
    px: x,
    py: y,
    type,
    param,
    startX: x,
    direction: param > x ? 1 : -1,
    age: 0,
    vanish: 0,
    sink: 0,
    breaks: 0,
    pressed: 0,
    used: false,
    consumed: false,
    curseLocked: false,
    flagRaisedAt: null,
    hit: null
  };
}
function advanceObject(obj, camera, bottomMargin = 0, restingY = obj.y, enemySpeedScale2 = 1) {
  var _a;
  obj.px = obj.x;
  obj.py = obj.y;
  if (obj.consumed) return;
  if (obj.flipVanish !== void 0 && --obj.flipVanish === 0) {
    obj.consumed = true;
    return;
  }
  if (obj.breaks > 0 && --obj.breaks === 0) obj.consumed = true;
  if (obj.vanish > 0) obj.vanish--;
  if (obj.sink > 0) obj.sink--;
  if (obj.pressed > 0) obj.pressed--;
  const screenY2 = Math.floor(restingY * ORIGINAL_HEIGHT / VIEW) - Math.floor(camera * ORIGINAL_HEIGHT / VIEW);
  if (screenY2 > ORIGINAL_HEIGHT + bottomMargin * ORIGINAL_HEIGHT / VIEW) {
    obj.consumed = true;
    return;
  }
  if (obj.type === OBJECT.checkpointFlag) return;
  if (obj.hit) {
    obj.x += obj.hit.vx;
    obj.y += obj.hit.vy;
    obj.hit.vy += ENEMY_HIT_GRAVITY;
    obj.hit.age++;
    return;
  }
  if (screenY2 < -OBJECT_BOX_PIXELS[obj.type][1] - PATROL_ABOVE_PX) return;
  obj.age++;
  const enemy = isEnemy(obj.type);
  if (obj.param <= 0 || !isPlatform(obj.type) && !enemy) return;
  const step = obj.direction * PATROL_SPEED * (enemy ? enemySpeedScale2 : 1);
  const patrolX = ((_a = obj.patrolX) != null ? _a : obj.x) + step;
  if (obj.patrolX !== void 0) obj.patrolX = patrolX;
  obj.x += step;
  if (patrolX > Math.max(obj.param, obj.startX)) obj.direction = -1;
  else if (patrolX < Math.min(obj.param, obj.startX)) obj.direction = 1;
}

// minigame/src/core/runModifiers.ts
var { cards } = PERKS;
var DEFAULT_RUN_MODIFIERS = Object.freeze({
  medalLoss: cards.keeper.values[0],
  invincibleTicks: cards.invTime.values[0],
  springSpeed: cards.spring.values[0],
  airJumpCharges: 0,
  movementScale: cards.light.values[0],
  medalReach: cards.magnet.values[0],
  ringReach: cards.ringCore.values[0],
  enemyScoreScale: cards.bounty.values[0],
  finalScoreScale: cards.frenzy.values[0],
  shieldBlinkTicks: 0,
  consumeShield: () => false,
  consumeCatcher: () => false,
  consumeAirJump: () => {
  }
});

// minigame/src/core/player.ts
function playerBox(player) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [width, height] = frames[player.age % frames.length];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}
function playerDamageBox(player, pixels = false) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [w, h] = frames[player.age % frames.length];
  const { width, height } = pixels ? { width: w, height: h } : playerBox(player);
  return {
    width: width * PLAYER_DAMAGE_SCALE,
    height: height * PLAYER_DAMAGE_SCALE,
    insetX: width * (1 - PLAYER_DAMAGE_SCALE) / 2,
    removedTop: height * (1 - PLAYER_DAMAGE_SCALE)
  };
}
function startBounce(player, kind, modifiers = DEFAULT_RUN_MODIFIERS, moving = false) {
  player.state = kind;
  const S2 = SKIN_SKILLS, s = player.skin;
  const speed = kind === "rise" && player.character === CHARACTER.pink ? player.invincible > 0 ? s === "palette-pink" ? S2.shockwaveRiseSpeed : s === "skin-pink-ninja" ? JUMP.rise : PINK_INVINCIBLE_JUMP : s === "palette-pink" && moving ? S2.grapeMoveRiseSpeed : JUMP.rise : kind === "spring" ? modifiers.springSpeed : JUMP[kind];
  player.vy = speed * (player.flip ? player.flip.direction : 1);
  player.age = player.extraJumps = player.ninjaTurn = 0;
  player.jumpBuffer = null;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
  player.skinDash = void 0;
  player.springHang = kind === "spring" && s === "skin-lazy-milk" ? S2.milkSpringHangTicks : 0;
}
function knockFromBoss(p, alwaysLeft) {
  const direction = alwaysLeft || p.vx > 0 ? -1 : 1;
  p.bossKnock = { E: 8, direction, firstFrame: true };
  p.vx = p.coast = direction * 6;
  p.state = "double";
  p.jumpBuffer = null;
  p.vy = JUMP.double * (p.flip ? p.flip.direction : 1);
  p.age = p.heldGravity = 0;
}

// minigame/src/side2/climbView.ts
var GOAL_FADE_TICKS = 6;
var CLOUD_HEIGHT = objectBox(OBJECT.platform).height;
function overlapsGoalRow(p, goalY) {
  const box = playerBox(p);
  return p.y > goalY && p.y - box.height < goalY + CLOUD_HEIGHT;
}
function setGoalSolid(world, solid) {
  for (const obj of world.objects) {
    if (isPlatform(obj.type) && obj.param === MARKER.goal) obj.consumed = !solid;
  }
}
function createFlipClimbMod(world) {
  var _a, _b;
  const savedGoal = !world.arena ? world.goal : null;
  let hover = null;
  let prevDirection = (_b = (_a = world.player.flip) == null ? void 0 : _a.direction) != null ? _b : 1;
  let waitGoalClear = false;
  let goalFadeAge = GOAL_FADE_TICKS;
  function syncGoalRow(w) {
    var _a2, _b2;
    if (w.arena || savedGoal === null) return;
    const dir = (_b2 = (_a2 = w.player.flip) == null ? void 0 : _a2.direction) != null ? _b2 : 1;
    if (dir === -1) {
      prevDirection = -1;
      waitGoalClear = false;
      goalFadeAge = 0;
      w.goal = null;
      setGoalSolid(w, false);
      return;
    }
    if (prevDirection === -1) {
      prevDirection = 1;
      waitGoalClear = overlapsGoalRow(w.player, savedGoal);
      goalFadeAge = 0;
    } else if (waitGoalClear && !overlapsGoalRow(w.player, savedGoal)) {
      waitGoalClear = false;
      goalFadeAge = 0;
    }
    if (waitGoalClear) {
      w.goal = null;
      setGoalSolid(w, false);
    } else {
      w.goal = savedGoal;
      setGoalSolid(w, true);
      if (goalFadeAge < GOAL_FADE_TICKS) goalFadeAge++;
    }
  }
  return {
    getHover() {
      return hover;
    },
    getGoalVisual(w) {
      var _a2;
      if (w.arena || savedGoal === null) return { goalY: null, intangible: false, fadeAlpha: 1 };
      const inverted = ((_a2 = w.player.flip) == null ? void 0 : _a2.direction) === -1;
      const intangible = inverted || waitGoalClear;
      return {
        goalY: savedGoal,
        intangible,
        fadeAlpha: intangible ? 0 : Math.min(1, goalFadeAge / GOAL_FADE_TICKS)
      };
    },
    onLand(w, obj) {
      const flip = w.player.flip;
      if (obj.type !== OBJECT.flipCloud || !flip) return;
      const p = w.player;
      flip.cancel();
      p.vx = p.vy = p.coast = 0;
      p.heldGravity = 0;
      p.jumpBuffer = null;
      p.state = "standing";
      hover = { remaining: FLIP.hoverTicks, startedAt: w.tick, targetDirection: flip.direction === 1 ? -1 : 1 };
    },
    stepBefore(w) {
      syncGoalRow(w);
      if (!hover) return;
      const p = w.player;
      if (p.state === "dead" || w.result !== "playing" || !p.flip) {
        hover = null;
        return;
      }
      if (hover.remaining > 0) {
        hover.remaining--;
        p.vx = p.vy = p.coast = 0;
        p.heldGravity = 0;
        p.jumpBuffer = null;
        p.state = "standing";
        return;
      }
      hover = null;
      startBounce(p, "rise");
      p.landed = false;
      p.flip.queue(w.tick - 1);
    },
    isOutOfView(w) {
      var _a2, _b2, _c;
      if (((_a2 = w.player.flip) == null ? void 0 : _a2.direction) !== -1) return void 0;
      if (((_b2 = w.arena) == null ? void 0 : _b2.phase) === "fight" && ((_c = w.arena.boss) == null ? void 0 : _c.ceilingRescue)) return void 0;
      if (!w.arena && savedGoal !== null && w.player.y < savedGoal) return true;
      return w.player.y > w.camera + VIEW + FLIP.invertedDeathMargin;
    },
    onHurt() {
      hover = null;
    },
    onReset(w) {
      hover = null;
      prevDirection = 1;
      waitGoalClear = false;
      goalFadeAge = GOAL_FADE_TICKS;
      if (!w.arena && savedGoal !== null) w.goal = savedGoal;
    }
  };
}

// data/boss_anim.json
var boss_anim_default = { version: 1, units: "\u539F\u7248 240\xD7320 \u5C4F\u5E55\u50CF\u7D20\uFF1B\u539F\u70B9=Boss \u4F4D\u7F6E\uFF1By \u5411\u4E0B\uFF1Bsteps=[\u5E27\u53F7, \u505C\u7559\u6E38\u620F\u5E27\u6570]", scale_to_design: 3.2, bosses: { dandelion: { cls: "s", dat: "boss0", notes: "s.java\uFF1A\u53EA\u6709\u4E0A\u5347\u6001 5/6 \u78B0 body \u624D\u6263\u8840\uFF1Bhurt \u6301\u7EED 20 \u5E27\u540E\u56DE idle\uFF1B\u8840\u91CF\u22640 \u65F6\u4FDD\u6301 hurt \u52A8\u4F5C\u5411\u4E0A\u98D8\u51FA\uFF08y\u22121/\u5E27\uFF09\u3002", frames: [{ bounds: [-35, -54, 70, 54], boxes: [[[-19, -45, 38, 41]]] }, { bounds: [-29, -54, 58, 54], boxes: [[[-19, -47, 38, 43]]] }, { bounds: [-35, -54, 70, 54], boxes: [[[-19, -48, 38, 45]]] }, { bounds: [-29, -54, 58, 54], boxes: [[[-20, -46, 40, 42]]] }, { bounds: [-37, -54, 73, 54], boxes: [] }, { bounds: [-38, -54, 76, 54], boxes: [] }], actions: { idle: { index: 0, loop: true, steps: [[0, 1], [1, 1], [2, 1], [3, 1]] }, hurt: { index: 1, loop: true, steps: [[4, 1], [5, 1]] } }, groups: { "0": "body" } }, lantern_owl: { cls: "r", dat: "boss1", notes: "r.java\uFF1A0=\u5DE1\u822A\u5230\u4E0B\u4E00\u89D2\uFF0C1=\u5728\u89D2\u4E0A\u8FDE\u53D1\u5F39\uFF08\u6BCF 6 \u5E27 1 \u9897\uFF0C\u5171 3\u20136 \u9897\uFF0C\u6301\u7EED 32 \u5E27\uFF09\uFF0C2=\u53D7\u51FB 32 \u5E27\uFF08i.java\uFF09\u540E\u6062\u590D\u539F\u52A8\u4F5C\uFF1B\u6B7B\u4EA1\u4E5F\u7528 2\u3002\u539F\u7248 attack \u5E27\u5F15\u7528\u7684 boss1_1/boss1_2.png \u4E0D\u5B58\u5728\uFF0C\u84C4\u529B\u5149\u6548\u4ECE\u672A\u663E\u793A\uFF0C\u53EF\u9009\u505A\u3002", frames: [{ bounds: [-23, -56, 48, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-22, -56, 44, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-23, -56, 48, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-22, -56, 44, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-23, -56, 48, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-22, -56, 44, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-23, -56, 48, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-22, -56, 44, 56], boxes: [[[-17, -46, 34, 41]]] }, { bounds: [-25, -53, 51, 54], boxes: [] }, { bounds: [-28, -53, 55, 53], boxes: [] }], actions: { move: { index: 0, loop: true, steps: [[0, 2], [1, 2]] }, attack: { index: 1, loop: true, steps: [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2]] }, hurt: { index: 2, loop: true, steps: [[8, 2], [9, 2]] } }, groups: { "0": "body" } }, lotus_bell: { cls: "p", dat: "boss2_0", notes: "p.java\uFF1A\u72B6\u6001 1 \u505C 20 \u5E27\u540E\u8FDB\u72B6\u6001 2\uFF1B\u72B6\u6001 2 \u6309\u5E8F\u5217 [0,3,0,3,1,2,1,2] \u4F9D\u6B21\u653E\uFF1A\u672C\u4F53\u52A8\u4F5C 2+k\u3001\u53E0\u52A0\u5C42\u52A8\u4F5C k\uFF08\u4E0D\u5FAA\u73AF\uFF09\uFF0C\u53E0\u52A0\u5C42\u64AD\u5230\u7B2C 8 \u6B65\u6362\u4E0B\u4E00\u4E2A\u3002\u53EA\u5728\u72B6\u6001 2 \u5224\u672C\u4F53 body\uFF1B\u53E0\u52A0\u5C42\u4E24\u7EC4\u6846\u90FD\u4F24\u73A9\u5BB6\u3002", frames: [{ bounds: [-74, -181, 147, 179], boxes: [[[-44, -176, 84, 41]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -183, 146, 181], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-74, -181, 147, 179], boxes: [[[-43, -174, 84, 38]]] }, { bounds: [-73, -179, 146, 177], boxes: [] }, { bounds: [-73, -179, 146, 177], boxes: [] }], actions: { sleep: { index: 0, loop: true, steps: [[0, 1]] }, wake: { index: 1, loop: true, steps: [[1, 21]] }, attack_a: { index: 2, loop: true, steps: [[10, 2], [11, 1], [12, 1], [13, 1], [14, 1], [15, 1], [16, 1], [17, 1], [18, 2]] }, attack_b: { index: 3, loop: true, steps: [[28, 2], [29, 1], [30, 1], [31, 1], [32, 1], [33, 1], [34, 1], [35, 1], [36, 2]] }, attack_c: { index: 4, loop: true, steps: [[46, 2], [47, 1], [48, 1], [49, 1], [50, 1], [51, 1], [52, 1], [53, 1], [54, 2]] }, attack_d: { index: 5, loop: true, steps: [[64, 2], [65, 1], [66, 1], [67, 1], [68, 1], [69, 1], [70, 1], [71, 1], [72, 2]] }, hurt: { index: 6, loop: true, steps: [[73, 2], [74, 2]] } }, groups: { "0": "body" }, overlay: { dat: "boss2_1", frames: [{ bounds: null, boxes: [] }, { bounds: [-8, -92, 18, 28], boxes: [[[-8, -92, 18, 28]]] }, { bounds: [-8, -92, 18, 60], boxes: [[[-8, -92, 18, 60]]] }, { bounds: [-8, -92, 18, 92], boxes: [[[-8, -92, 18, 92]]] }, { bounds: [-8, -92, 18, 124], boxes: [[[-8, -92, 18, 124]]] }, { bounds: [-8, -92, 18, 92], boxes: [[[-8, -92, 18, 92]]] }, { bounds: [-8, -92, 18, 60], boxes: [[[-8, -92, 18, 60]]] }, { bounds: [-8, -92, 18, 38], boxes: [] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-7, -92, 34, 35], boxes: [[[-7, -92, 16, 16], [3, -82, 14, 16], [11, -75, 16, 18]]] }, { bounds: [-7, -92, 58, 59], boxes: [[[-7, -92, 14, 15], [1, -83, 16, 15], [11, -74, 16, 17], [19, -66, 16, 17], [29, -57, 15, 18], [35, -49, 16, 16]]] }, { bounds: [-7, -92, 81, 82], boxes: [[[-7, -92, 17, 17], [1, -84, 16, 17], [10, -75, 16, 17], [17, -67, 17, 16], [26, -58, 17, 16], [34, -51, 16, 17], [43, -42, 16, 17], [50, -34, 17, 16], [59, -25, 15, 15]]] }, { bounds: [-7, -92, 94, 95], boxes: [[[-7, -92, 17, 18], [2, -83, 17, 18], [10, -74, 18, 17], [19, -65, 18, 18], [28, -57, 17, 18], [37, -47, 18, 17], [45, -39, 18, 17], [55, -30, 17, 18], [63, -22, 17, 18], [72, -12, 15, 15]]] }, { bounds: [-7, -92, 81, 82], boxes: [[[-7, -92, 17, 17], [1, -84, 16, 17], [10, -75, 16, 17], [17, -67, 17, 16], [26, -58, 17, 16], [34, -51, 16, 17], [43, -42, 16, 17], [50, -34, 17, 16], [59, -25, 15, 15]]] }, { bounds: [-7, -92, 58, 59], boxes: [[[-7, -92, 14, 15], [1, -83, 16, 15], [11, -74, 16, 17], [19, -66, 16, 17], [29, -57, 15, 18], [35, -49, 16, 16]]] }, { bounds: [-7, -92, 34, 35], boxes: [[[-7, -92, 16, 16], [3, -82, 14, 16], [11, -75, 16, 18]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-1, -94, 38, 18], boxes: [[[-1, -94, 38, 18]]] }, { bounds: [-7, -94, 60, 18], boxes: [[[-7, -94, 60, 18]]] }, { bounds: [-7, -94, 92, 18], boxes: [[[-7, -94, 92, 18]]] }, { bounds: [-7, -94, 124, 18], boxes: [[[-7, -94, 124, 18]]] }, { bounds: [-7, -94, 92, 18], boxes: [[[-7, -94, 92, 18]]] }, { bounds: [-7, -94, 60, 18], boxes: [[[-7, -94, 60, 18]]] }, { bounds: [-1, -94, 38, 18], boxes: [[[-1, -94, 38, 18]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-6, -113, 35, 36], boxes: [[[12, -113, 17, 18], [4, -105, 18, 17], [-6, -95, 16, 18]]] }, { bounds: [-6, -136, 58, 59], boxes: [[[35, -136, 17, 17], [27, -128, 18, 17], [18, -119, 18, 17], [10, -111, 18, 17], [1, -102, 19, 16], [-6, -94, 18, 17]]] }, { bounds: [-6, -159, 81, 82], boxes: [[[58, -159, 17, 17], [50, -151, 18, 17], [41, -142, 18, 17], [33, -134, 18, 17], [24, -125, 19, 16], [16, -117, 19, 16], [8, -109, 19, 16], [0, -101, 19, 16], [-6, -93, 16, 16]]] }, { bounds: [-6, -173, 95, 96], boxes: [[[72, -173, 17, 17], [64, -165, 18, 17], [55, -156, 17, 17], [47, -148, 17, 18], [38, -139, 17, 18], [29, -130, 18, 18], [20, -121, 19, 16], [11, -112, 20, 15], [3, -105, 21, 15], [-6, -95, 19, 18]]] }, { bounds: [-6, -159, 81, 82], boxes: [[[58, -159, 17, 17], [50, -151, 18, 17], [41, -142, 18, 17], [33, -134, 18, 17], [24, -125, 19, 16], [16, -117, 19, 16], [8, -109, 19, 16], [0, -101, 19, 16], [-6, -93, 16, 16]]] }, { bounds: [-6, -136, 58, 59], boxes: [[[35, -136, 17, 17], [27, -128, 18, 17], [18, -119, 18, 17], [10, -111, 18, 17], [1, -102, 19, 16], [-6, -94, 18, 17]]] }, { bounds: [-6, -113, 35, 36], boxes: [[[12, -113, 17, 18], [4, -105, 18, 17], [-6, -95, 16, 18]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-8, -121, 18, 38], boxes: [[[-8, -121, 18, 38]]] }, { bounds: [-8, -138, 18, 60], boxes: [[[-8, -138, 18, 60]]] }, { bounds: [-8, -170, 18, 92], boxes: [[[-8, -170, 18, 92]]] }, { bounds: [-8, -202, 18, 124], boxes: [[[-8, -203, 18, 125]]] }, { bounds: [-8, -170, 18, 92], boxes: [[[-8, -170, 18, 92]]] }, { bounds: [-8, -138, 18, 60], boxes: [[[-8, -138, 18, 60]]] }, { bounds: [-8, -121, 18, 38], boxes: [[[-8, -121, 18, 38]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-26, -113, 35, 36], boxes: [[[-26, -113, 16, 18], [-18, -105, 17, 18], [-10, -96, 19, 19]]] }, { bounds: [-49, -136, 58, 59], boxes: [[[-49, -136, 18, 19], [-38, -126, 17, 19], [-28, -116, 18, 20], [-17, -104, 17, 18], [-7, -94, 16, 17]]] }, { bounds: [-72, -159, 81, 82], boxes: [[[-72, -159, 19, 20], [-60, -147, 19, 19], [-48, -135, 18, 20], [-37, -124, 18, 19], [-26, -112, 19, 18], [-13, -101, 15, 18], [-7, -93, 16, 16]]] }, { bounds: [-85, -172, 94, 95], boxes: [[[-85, -172, 17, 18], [-76, -163, 18, 19], [-65, -152, 18, 19], [-55, -141, 19, 18], [-43, -130, 18, 18], [-33, -119, 19, 18], [-21, -108, 18, 19], [-9, -95, 18, 18]]] }, { bounds: [-72, -159, 81, 82], boxes: [[[-72, -159, 19, 20], [-60, -147, 19, 19], [-48, -135, 18, 20], [-37, -124, 18, 19], [-26, -112, 19, 18], [-13, -101, 15, 18], [-7, -93, 16, 16]]] }, { bounds: [-49, -136, 58, 59], boxes: [[[-49, -136, 18, 19], [-38, -126, 17, 19], [-28, -116, 18, 20], [-17, -104, 17, 18], [-7, -94, 16, 17]]] }, { bounds: [-26, -113, 35, 36], boxes: [[[-26, -113, 16, 18], [-18, -105, 17, 18], [-10, -96, 19, 19]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-43, -94, 46, 18], boxes: [[[-43, -94, 46, 18]]] }, { bounds: [-51, -94, 60, 18], boxes: [[[-51, -94, 60, 18]]] }, { bounds: [-82, -94, 91, 18], boxes: [[[-82, -94, 91, 18]]] }, { bounds: [-110, -94, 123, 18], boxes: [[[-110, -94, 123, 18]]] }, { bounds: [-82, -94, 91, 18], boxes: [[[-82, -94, 91, 18]]] }, { bounds: [-51, -94, 60, 18], boxes: [[[-51, -94, 60, 18]]] }, { bounds: [-43, -94, 46, 18], boxes: [[[-43, -94, 46, 18]]] }, { bounds: null, boxes: [] }, { bounds: null, boxes: [] }, { bounds: [-25, -93, 35, 36], boxes: [[[-7, -93, 17, 17], [-15, -85, 18, 17], [-25, -76, 18, 19]]] }, { bounds: [-48, -93, 58, 59], boxes: [[[-8, -93, 18, 18], [-19, -82, 18, 19], [-28, -73, 19, 18], [-38, -63, 20, 17], [-48, -52, 17, 18]]] }, { bounds: [-71, -93, 81, 82], boxes: [[[-9, -93, 19, 18], [-20, -81, 20, 17], [-30, -71, 19, 18], [-41, -61, 20, 18], [-53, -49, 19, 19], [-65, -37, 20, 18], [-71, -29, 17, 18]]] }, { bounds: [-84, -93, 94, 95], boxes: [[[-9, -93, 19, 18], [-20, -82, 19, 19], [-30, -71, 19, 18], [-42, -60, 20, 19], [-52, -49, 19, 18], [-64, -38, 20, 18], [-74, -27, 19, 18], [-84, -17, 17, 19]]] }, { bounds: [-71, -93, 81, 82], boxes: [[[-9, -93, 19, 18], [-20, -81, 20, 17], [-30, -71, 19, 18], [-41, -61, 20, 18], [-53, -49, 19, 19], [-65, -37, 20, 18], [-71, -29, 17, 18]]] }, { bounds: [-48, -93, 58, 59], boxes: [[[-8, -93, 18, 18], [-19, -82, 18, 19], [-28, -73, 19, 18], [-38, -63, 20, 17], [-48, -52, 17, 18]]] }, { bounds: [-25, -93, 35, 36], boxes: [[[-7, -93, 17, 17], [-15, -85, 18, 17], [-25, -76, 18, 19]]] }, { bounds: null, boxes: [] }], actions: { whip_down_right: { index: 0, loop: false, steps: [[9, 2], [10, 1], [11, 1], [12, 1], [13, 1], [14, 1], [15, 1], [16, 1], [17, 2]] }, whip_up_right: { index: 1, loop: false, steps: [[27, 2], [28, 1], [29, 1], [30, 1], [31, 1], [32, 1], [33, 1], [34, 1], [35, 2]] }, whip_up_left: { index: 2, loop: false, steps: [[45, 2], [46, 1], [47, 1], [48, 1], [49, 1], [50, 1], [51, 1], [52, 1], [53, 2]] }, whip_down_left: { index: 3, loop: false, steps: [[63, 2], [64, 1], [65, 1], [66, 1], [67, 1], [68, 1], [69, 1], [70, 1], [71, 2]] } }, groups: { "0": "hazard", "1": "hazard" } } }, conch: { cls: "o", dat: "boss3", notes: "o.java\uFF1Aintro \u64AD\u5B8C\u8FDB\u653B\u51FB\uFF1B\u653B\u51FB a/b \u4EA4\u66FF\uFF08\u6BCF\u6B21\u53D7\u51FB\u540E\u4E5F\u6362\u8FB9\uFF09\uFF1Bbody \u88AB\u4E0A\u5347\u6001\u649E\u5230\u6263\u8840\u5E76\u5728\u73A9\u5BB6\u4F4D\u7F6E\u653E 4 \u5E27\u649E\u51FB\u7279\u6548\uFF1B\u78B0\u5230 hazard \u7EC4 1/2 \u53D7\u4F24\u3002hurt \u4E5F\u7528\u4E8E\u6B7B\u4EA1\uFF08\u64AD 32 \u5E27\u540E\u8FC7\u5173\uFF09\u3002", frames: [{ bounds: [-106, -116, 288, 126], boxes: [] }, { bounds: [-106, -116, 236, 126], boxes: [] }, { bounds: [-106, -116, 192, 126], boxes: [] }, { bounds: [-106, -116, 153, 126], boxes: [[[-31, -108, 61, 22]], [], [[-53, -53, 44, 47]]] }, { bounds: [-106, -116, 153, 148], boxes: [[[-32, -108, 62, 22]], [], [[-74, -16, 57, 47]]] }, { bounds: [-106, -116, 153, 162], boxes: [[[-32, -108, 62, 22]], [], [[-52, -2, 60, 47]]] }, { bounds: [-106, -116, 153, 181], boxes: [[[-32, -108, 62, 22]], [], [[-28, 17, 60, 47]]] }, { bounds: [-106, -116, 153, 204], boxes: [[[-32, -108, 62, 22]], [], [[-15, 39, 50, 38]]] }, { bounds: [-106, -116, 153, 181], boxes: [[[-32, -108, 62, 22]], [[-28, 17, 60, 47]], []] }, { bounds: [-106, -116, 153, 162], boxes: [[[-32, -108, 62, 22]], [[-52, -2, 60, 47]], []] }, { bounds: [-106, -116, 153, 148], boxes: [[[-32, -108, 62, 22]], [[-78, -16, 61, 47]], []] }, { bounds: [-106, -116, 153, 126], boxes: [[[-31, -108, 61, 22]], [], [[-53, -53, 43, 47]]] }, { bounds: [-131, -138, 178, 148], boxes: [[[-31, -108, 61, 22]], [], [[-128, -137, 33, 48]]] }, { bounds: [-143, -149, 190, 159], boxes: [[[-31, -108, 61, 22]], [], [[-143, -149, 41, 59]]] }, { bounds: [-151, -156, 198, 166], boxes: [[[-31, -108, 61, 22]], [], [[-151, -156, 40, 59]]] }, { bounds: [-166, -170, 213, 180], boxes: [[[-31, -108, 61, 22]], [], [[-166, -170, 40, 59]]] }, { bounds: [-173, -165, 220, 175], boxes: [[[-31, -108, 61, 22]], [], [[-159, -164, 26, 41]]] }, { bounds: [-166, -170, 213, 180], boxes: [[[-31, -108, 61, 22]], [[-166, -170, 41, 60]], []] }, { bounds: [-151, -156, 198, 166], boxes: [[[-31, -108, 61, 22]], [[-151, -156, 41, 59]], []] }, { bounds: [-143, -149, 190, 159], boxes: [[[-31, -108, 61, 22]], [[-143, -149, 41, 59]], []] }, { bounds: [-131, -138, 178, 148], boxes: [[[-31, -108, 61, 22]], [[-129, -138, 34, 49]], []] }, { bounds: [-106, -116, 153, 126], boxes: [[[-31, -108, 61, 22]], [], [[-53, -53, 43, 47]]] }, { bounds: [-106, -116, 152, 126], boxes: [] }, { bounds: [-106, -116, 152, 126], boxes: [] }, { bounds: [-106, -116, 153, 181], boxes: [[[-32, -108, 62, 22]], [[-28, 17, 60, 47]], []] }, { bounds: [-106, -116, 153, 162], boxes: [[[-32, -108, 62, 22]], [[-52, -2, 60, 47]], []] }, { bounds: [-106, -116, 153, 148], boxes: [[[-32, -108, 62, 22]], [[-78, -16, 61, 47]], []] }, { bounds: [-106, -116, 153, 126], boxes: [[[-31, -108, 61, 22]], [], [[-53, -53, 43, 47]]] }, { bounds: [-166, -170, 213, 180], boxes: [[[-31, -108, 61, 22]], [[-166, -170, 41, 60]], []] }, { bounds: [-151, -156, 198, 166], boxes: [[[-31, -108, 61, 22]], [[-151, -156, 41, 59]], []] }, { bounds: [-143, -149, 190, 159], boxes: [[[-31, -108, 61, 22]], [[-143, -149, 41, 59]], []] }, { bounds: [-131, -138, 178, 148], boxes: [[[-31, -108, 61, 22]], [[-129, -138, 34, 49]], []] }], actions: { intro: { index: 0, loop: false, steps: [[0, 2], [1, 2], [2, 2], [3, 2]] }, attack_a: { index: 1, loop: false, steps: [[4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [4, 3], [5, 3], [6, 3], [7, 3], [24, 3], [25, 3], [26, 3], [27, 3]] }, attack_b: { index: 2, loop: false, steps: [[12, 3], [13, 3], [14, 3], [15, 3], [16, 3], [17, 3], [18, 3], [19, 3], [20, 3], [12, 3], [13, 3], [14, 3], [15, 3], [16, 3], [28, 3], [29, 3], [30, 3], [31, 3]] }, hurt: { index: 3, loop: true, steps: [[22, 2], [23, 2]] } }, groups: { "0": "body", "1": "hazard", "2": "hazard" } }, gloom_cloud: { cls: "m", dat: "boss4", notes: "m.java\uFF1A\u5728 (32,48)/(96,48) \u95F4\u5F80\u8FD4\uFF0C\u968F\u673A\u505C 32\u201380 \u5E27\u540E attack 16 \u5E27\uFF1B\u53EA\u5728\u72B6\u6001 1/2 \u5224 body\u3002", frames: [{ bounds: [-35, -45, 78, 67], boxes: [[[-27, -41, 39, 40]]] }, { bounds: [-35, -46, 78, 68], boxes: [[[-27, -42, 38, 41]]] }, { bounds: [-35, -44, 78, 66], boxes: [] }, { bounds: [-35, -44, 78, 66], boxes: [] }], actions: { idle: { index: 0, loop: true, steps: [[0, 1]] }, attack: { index: 1, loop: true, steps: [[1, 1]] }, hurt: { index: 2, loop: true, steps: [[2, 2], [3, 2]] } }, groups: { "0": "body" } }, bubble_whale: { cls: "w", dat: "boss5", notes: "w.java\uFF1Arest \u5E27\u6CA1\u6709\u5224\u5B9A\u6846\uFF08\u4F11\u606F\u65F6\u78B0\u4E0D\u5230\u3001\u4E5F\u6253\u4E0D\u5230\uFF09\uFF1B\u83F1\u5F62\u5DE1\u822A\u65F6\u7528 move\uFF08\u6709\u6846\uFF09\uFF0C\u8D77\u70B9\u4E0E\u56DE\u5230\u9876\u90E8\u5404\u653E 3 \u53D1\u5F39\uFF1B\u56DE\u5230\u8D77\u70B9\u540E rest 48 \u5E27\u3002", frames: [{ bounds: [-35, -87, 70, 87], boxes: [] }, { bounds: [-35, -86, 70, 83], boxes: [[[-31, -82, 61, 74]]] }, { bounds: [-35, -87, 70, 87], boxes: [[[-28, -87, 56, 80]]] }, { bounds: [-35, -87, 70, 87], boxes: [] }, { bounds: [-35, -86, 70, 86], boxes: [] }], actions: { rest: { index: 0, loop: true, steps: [[0, 1]] }, move: { index: 1, loop: true, steps: [[1, 3], [2, 3]] }, hurt: { index: 2, loop: true, steps: [[3, 3], [4, 3]] } }, groups: { "0": "body" } }, hourglass_camel: { cls: "v", dat: "boss6", notes: "v.java\uFF1Ay=32 \u5728 x=32/96 \u95F4\u5F80\u8FD4\uFF0C\u6BCF 80 \u5E27\u8865 2 \u4E2A\u7C7B\u578B 16 \u5C0F\u602A\u3002", frames: [{ bounds: [-31, -60, 64, 83], boxes: [[[-14, -60, 29, 60]]] }, { bounds: [-29, -58, 61, 81], boxes: [[[-15, -60, 30, 60]]] }, { bounds: [-31, -57, 64, 80], boxes: [] }, { bounds: [-31, -57, 64, 80], boxes: [] }], actions: { idle: { index: 0, loop: true, steps: [[0, 2], [1, 2]] }, hurt: { index: 1, loop: true, steps: [[2, 2], [3, 2]] } }, groups: { "0": "body" } }, storm_king: { cls: "u", dat: "boss7", notes: "u.java \u7EE7\u627F r\uFF1A\u540C\u5495\u565C\u7684\u65B9\u5F62\u5DE1\u822A\u4E0E\u8FDE\u53D1\u5F39\uFF0C\u53E6\u6BCF 160 \u5E27\u8865 2 \u4E2A\u7C7B\u578B 11 \u5C0F\u602A\u3002body \u7EC4\u6709\u4E24\u4E2A\u6846\uFF08\u5934\uFF0B\u8EAB\uFF09\u3002\u539F\u7248 attack \u5E27\u5F15\u7528\u7684 boss7_1.png \u4E0D\u5B58\u5728\uFF0C\u4ECE\u672A\u663E\u793A\u3002", frames: [{ bounds: [-20, -55, 40, 55], boxes: [[[-13, -50, 27, 31], [-6, -19, 12, 18]]] }, { bounds: [-20, -54, 40, 54], boxes: [[[-12, -48, 25, 29], [-6, -19, 12, 18]]] }, { bounds: [-20, -55, 40, 55], boxes: [[[-13, -49, 26, 31], [-6, -18, 12, 18]]] }, { bounds: [-20, -54, 40, 54], boxes: [[[-12, -48, 25, 31], [-6, -17, 12, 17]]] }, { bounds: [-20, -55, 40, 55], boxes: [[[-12, -49, 28, 29], [-6, -20, 12, 19]]] }, { bounds: [-20, -54, 40, 54], boxes: [[[-13, -48, 28, 30], [-6, -18, 12, 18]]] }, { bounds: [-20, -55, 40, 55], boxes: [[[-13, -50, 26, 32], [-6, -18, 11, 18]]] }, { bounds: [-20, -54, 40, 54], boxes: [[[-14, -48, 31, 29], [-6, -19, 12, 18]]] }, { bounds: [-19, -52, 40, 52], boxes: [] }, { bounds: [-19, -52, 40, 52], boxes: [] }], actions: { move: { index: 0, loop: true, steps: [[0, 2], [1, 2]] }, attack: { index: 1, loop: true, steps: [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2]] }, hurt: { index: 2, loop: true, steps: [[8, 2], [9, 2]] } }, groups: { "0": "body" } } }, projectiles: { lightning_ball: { users: ["lantern_owl", "storm_king"], src: "j.java", frames: 3, ticks_per_frame: 1, size_px: [43, 43], hit: "\u4E2D\u5FC3 \xB120 \u50CF\u7D20", motion: "\u4ECE Boss \u4F4D\u7F6E\u5411\u5F53\u524D\u89D2\u5BF9\u5E94\u7684\u5C4F\u5916\u70B9\u76F4\u7EBF\u98DE\u884C\uFF0C\u901F\u5EA6 4/\u5E27\uFF08l.void_a(4096)\uFF09" }, heart_bubble: { users: ["bubble_whale"], src: "d.java", frames: 2, ticks_per_frame: 3, size_px: [35, 30], hit: "\u4E2D\u5FC3 \xB115 \u50CF\u7D20", motion: "\u6BCF\u6B21\u968F\u673A\u9009\u5C4F\u5185\u4E00\u70B9\u6162\u901F\u98D8\u53BB\uFF08\u901F\u5EA6\u7EA6 1.2/\u5E27\uFF09\uFF0C\u5230\u70B9\u518D\u6362\uFF0C\u5B58\u6D3B 64\u201396 \u5E27" }, impact: { users: ["conch"], src: "o.java c()", frames: 4, ticks_per_frame: 1, size_px: [113, 92], hit: "\u65E0\uFF08\u7EAF\u7279\u6548\uFF09", motion: "\u73A9\u5BB6\u649E\u4E2D\u6D77\u87BA\u65F6\u5728\u73A9\u5BB6\u4F4D\u7F6E\u64AD 4 \u5E27" } } };

// minigame/src/core/boss/animation.ts
var BOSS_DESIGN_SCALE = boss_anim_default.scale_to_design;
var BOSS_PIXELS_X = ORIGINAL_WIDTH / VIEW;
var BOSS_PIXELS_Y = ORIGINAL_HEIGHT / VIEW;
var IMPACT_ANIMATION = boss_anim_default.projectiles.impact;
var LIGHTNING_ANIMATION = boss_anim_default.projectiles.lightning_ball;
var BUBBLE_ANIMATION = boss_anim_default.projectiles.heart_bubble;
var SIDE_POSES = /* @__PURE__ */ new Map();
function registerBossPoses(id, poses) {
  SIDE_POSES.set(id, poses);
}
var BossAnimation = class _BossAnimation {
  constructor(animation, firstAction) {
    this.stepIndex = 0;
    this.frameAge = 0;
    this.done = false;
    this.data = animation;
    this.action = firstAction;
  }
  static body(id, action) {
    const poses = id in boss_anim_default.bosses ? boss_anim_default.bosses[id] : SIDE_POSES.get(id);
    if (!poses) throw new Error(`no poses: ${id}`);
    return new _BossAnimation(poses, action);
  }
  static lotusVine(action) {
    return new _BossAnimation(boss_anim_default.bosses.lotus_bell.overlay, action);
  }
  get frame() {
    return this.data.actions[this.action].steps[this.stepIndex][0];
  }
  get duration() {
    return this.data.actions[this.action].steps.reduce((sum, [, hold]) => sum + hold, 0);
  }
  get boxes() {
    return this.data.frames[this.frame].boxes.flatMap((group, index) => {
      const kind = this.data.groups[index];
      if (kind !== "body" && kind !== "hazard") return [];
      return group.map(([x, y, width, height]) => ({ kind, x, y, width, height }));
    });
  }
  play(action) {
    this.action = action;
    this.stepIndex = this.frameAge = 0;
    this.done = false;
  }
  holdLastFrame() {
    this.stepIndex = this.data.actions[this.action].steps.length - 1;
    this.frameAge = 0;
    this.done = true;
  }
  // Each step is already in 60 ms ticks, including the source's extra hold tick.
  tick(waitScale = 1) {
    if (this.done) return;
    const { steps, loop } = this.data.actions[this.action];
    if (++this.frameAge < Math.trunc(steps[this.stepIndex][1] * waitScale)) return;
    this.frameAge = 0;
    if (this.stepIndex + 1 < steps.length) this.stepIndex++;
    else if (loop) this.stepIndex = 0;
    else this.done = true;
  }
};

// minigame/src/core/boss/registry.ts
var SIDE_BOSS_TYPES = /* @__PURE__ */ new Map();
function registerBossType(id, create3) {
  SIDE_BOSS_TYPES.set(id, create3);
}

// minigame/src/core/effects.ts
var screenX = (x) => Math.floor(x * ORIGINAL_WIDTH / VIEW);
var screenY = (world) => Math.floor(world.player.y * ORIGINAL_HEIGHT / VIEW) - Math.floor(world.camera * ORIGINAL_HEIGHT / VIEW);
function setComboLabel(world, points) {
  const x = screenX(world.player.x);
  const y = screenY(world) - COMBO_LABEL.offset;
  world.combo = { x, y, px: x, py: y, age: 0, vy: COMBO_LABEL.velocity, points };
}
function scatterMedals(world, count) {
  const int = (min, max) => min + Math.floor(world.random() * (max - min + 1));
  const x = screenX(world.player.x);
  const y = screenY(world);
  world.coins = Array.from({ length: count }, () => {
    const distance = int(SCATTER.min, SCATTER.max);
    const rise = int(SCATTER.min, SCATTER.max);
    const speed = int(SCATTER.slow, SCATTER.fast);
    const middle = x + Math.trunc(distance / 2);
    const end = x + distance;
    const midSquare = x ** 2 - middle ** 2;
    const endSquare = x ** 2 - end ** 2;
    const b = Math.trunc(-rise * endSquare * SCATTER.precision / ((x - end) * midSquare - (x - middle) * endSquare));
    const a = Math.trunc((rise * SCATTER.precision - b * (x - middle)) / midSquare);
    const c = y * SCATTER.precision - a * x ** 2 - b * x;
    return { x, y, px: x, py: y, sampleX: x, speed, direction: int(0, 1) ? 1 : -1, a, b, c };
  });
}

// minigame/src/core/score.ts
function addMedal(world) {
  world.medals++;
  world.sounds.push("medal");
  const points = ++world.medalChain * MEDAL_POINTS;
  world.score += points;
  setComboLabel(world, points);
  if (!world.endless && world.medals >= EXTRA_LIFE_MEDALS && !world.extraLifeAwarded) {
    world.extraLifeAwarded = true;
    world.extraLifeFlash = EXTRA_LIFE_FLASH_FRAMES;
    world.lives++;
    world.sounds.push("extra_life");
  }
}
function addEnemyScore(world) {
  const points = ++world.enemyChain * ENEMY_POINTS * world.modifiers.enemyScoreScale;
  world.score += points;
  setComboLabel(world, points);
}
function pointsForRing(distance, reach = 0) {
  return RING_POINTS.find(([limit]) => distance < limit + reach)[1];
}

// minigame/src/core/collide.ts
function enterDeath(world) {
  const p = world.player, a = world.arena;
  if (p.state === "dead") return;
  if (a && a.phase === "fight" && a.boss) world.session.bossHp = a.boss.hp;
  p.state = "dead";
  p.jumpBuffer = null;
  p.vy = DEATH_SPEED;
  p.age = p.vx = p.coast = p.blink = 0;
  world.sounds.push("death");
}
function hurt(world, contact) {
  const p = world.player, sm = world.sideMod;
  if (world.endless && world.endless.perks && p.invincible > 0 || p.blink > 0 || p.state === "dead") return;
  if (p.sleepShield) {
    p.sleepShield = false;
    p.blink = SKIN_SKILLS.sleepShieldBlinkTicks;
    return;
  }
  if (world.modifiers.consumeShield()) {
    p.blink = world.modifiers.shieldBlinkTicks;
    return;
  }
  if (contact) {
    p.y = contact.y;
    if (contact.spike) world.sounds.push("spike");
  }
  if (world.medals === 0) {
    if (sm && sm.onHurt) sm.onHurt(world);
    enterDeath(world);
    return;
  }
  p.state = "hurt";
  if (sm && sm.onHurt) sm.onHurt(world);
  p.jumpBuffer = null;
  p.vy = HURT_SPEED * (p.flip ? p.flip.direction : 1);
  p.blink = BLINK_TICKS + (p.skin === "skin-amen-rainbow" ? AMEN_RAINBOW_BLINK_BONUS : 0);
  p.age = 0;
  world.sounds.push("hurt");
  scatterMedals(world, world.medals >= MEDAL_LOSS ? MEDAL_LOSS : SMALL_SCATTER);
  world.medals = Math.max(0, world.medals - world.modifiers.medalLoss);
  world.sounds.push("medal_scatter");
}
function land(world, obj) {
  const p = world.player, direction = p.flip ? p.flip.direction : 1;
  const surface = direction === 1 ? obj.y : obj.y + objectBox(obj.type).height;
  if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
    if (!world.endless) {
      const snaps = world.checkpointSnapshots;
      if (!snaps[obj.param]) snaps[obj.param] = { medals: world.medals, score: world.score, seconds: world.seconds, extraLifeAwarded: world.extraLifeAwarded };
      world.lastCheckpointSnapshot = snaps[obj.param];
    }
    world.checkpoint = obj.param;
    const right = obj.x + objectBox(obj.type).width;
    const flag = world.objects.find((item) => item.type === OBJECT.checkpointFlag && Math.abs(item.y - obj.y) <= 8 && item.x > obj.x && item.x <= right);
    if (flag && flag.flagRaisedAt === null) {
      flag.flagRaisedAt = world.tick;
      world.sounds.push("medal");
    }
  }
  if (world.finishOnGoalLanding && obj.param === MARKER.goal && world.result === "playing") {
    world.result = "finishing";
    world.sounds.push("clear");
  }
  if (obj.type === OBJECT.vanish) {
    obj.vanish = VANISH_TICKS;
    if (direction === -1) obj.flipVanish = VANISH_VISIBLE_TICKS;
    world.sounds.push("vanish");
  }
  if (obj.type === OBJECT.spring) obj.pressed = SPRING_PRESSED_TICKS;
  if (world.weather) world.weather.land(obj);
  const boss = world.arena ? world.arena.boss : null;
  if (world.result === "finishing" || boss && boss.hp === 0) {
    p.y = surface + direction * FINISH_LAND_OFFSET;
    p.vx = p.vy = p.coast = p.age = 0;
    p.state = "standing";
    p.jumpBuffer = null;
    return;
  }
  p.y = surface + direction * (PLATFORM_OFFSET + LAND_BASE);
  if (obj.type === OBJECT.flipCloud && p.flip) p.flip.queue(world.tick);
  if (obj.type === OBJECT.spring) {
    startBounce(p, "spring", world.modifiers);
    firePeachPop(world);
    world.sounds.push("spring");
  } else {
    const moving = obj.param > 0;
    obj.sink = PLATFORM_SINK_FRAMES;
    startBounce(p, "rise", world.modifiers, moving);
    if (p.skin === "palette-pink") {
      if (p.invincible > 0) triggerShockwave(world, surface);
      else if (moving) pushSkinFx(p, "grape_ripple", p.x, surface);
    } else if (p.skin === "skin-amen-rainbow") pushSkinFx(p, "amen_rainbow_land", p.x, surface);
    world.sounds.push("jump");
  }
  if (world.sideMod && world.sideMod.onLand) world.sideMod.onLand(world, obj);
}
function knockEnemy(world, obj) {
  const halfPlayer = playerBox(world.player).width >> 1;
  const vx = world.player.x < obj.x + halfPlayer ? ENEMY_HIT_X : -ENEMY_HIT_X;
  obj.hit = { age: 0, vx, vy: ENEMY_HIT_Y };
  world.sounds.push("enemy_hit");
}
function collide(world, objects = world.objects, boxScale = 1) {
  var _a;
  const p = world.player, direction = p.flip ? p.flip.direction : 1;
  for (const obj of objects) {
    if (p.state === "dead") break;
    if (obj.consumed || obj.hit || obj.vanish > 0 || obj.type === OBJECT.finishFlag || obj.type === OBJECT.checkpointFlag) continue;
    const { width, height, left, top: objectTop } = objectBounds(obj, boxScale);
    const y = p.y * direction;
    const top = direction === 1 ? objectTop : -objectTop - height;
    const objY = direction === 1 ? obj.y : -obj.y - height;
    const box = playerBox(p);
    const damage = playerDamageBox(p);
    const quarter = box.width >> 2;
    const half = box.width >> 1;
    const inside = (margin) => p.x > left - margin && p.x < left + width + margin;
    const inLandingWindow = y > top && y < top + LAND_WINDOW;
    const head = y - box.height;
    const overlapsFromBelow = head > top - UNDERSIDE_BUFFER && head < top + height;
    const falling = p.state === "fall";
    const autoRising = p.state === "autoRise";
    const rising = !p.landed && !falling && !autoRising && p.state !== "standing" && p.state !== "hurt" && y < p.py * direction;
    const invincible = p.invincible > 0;
    if (isPlatform(obj.type)) {
      if (autoRising) continue;
      if ((falling || p.state === "hurt") && inLandingWindow && inside(quarter)) {
        land(world, obj);
      } else if (obj.type === OBJECT.spike && rising && p.blink === 0 && !invincible && inside(-damage.insetX) && overlapsFromBelow && y - damage.height > top - UNDERSIDE_BUFFER && y - damage.height < top + height) {
        hurt(world, { y: (objY - LAND_BASE) * direction, spike: true });
      }
      continue;
    }
    if (obj.type === OBJECT.medal) {
      const reach = world.modifiers.medalReach;
      const fallingPickup = falling && y > top - reach && y < top + LAND_WINDOW + reach;
      if (inside(half + reach) && (fallingPickup || (rising || autoRising) && overlapsFromBelow)) {
        obj.consumed = true;
        addMedal(world);
        if (p.skin === "skin-lazy-milk" && p.invincible > 0) {
          const used = p.invExtend || 0, add = Math.min(SKIN_SKILLS.milkStarExtendTicks, SKIN_SKILLS.milkMaxExtendTicks - used);
          if (add > 0) {
            p.invincible += add;
            p.invExtend = used + add;
          }
        }
      }
    } else if (obj.type === OBJECT.orb) {
      if ((rising || autoRising || falling) && inside(half) && head < objY + height && y > objY) {
        obj.consumed = true;
        p.invincible = world.modifiers.invincibleTicks + (p.skin === "skin-white-mage" ? SKIN_SKILLS.mageInvBonusTicks : 0);
        if (p.skin === "skin-white-mage") pushSkinFx(p, "mage_aura", p.x, p.y - 16 * direction);
        p.scatterTimer = 0;
        p.invExtend = 0;
        p.amenTimer = 0;
        world.sounds.push("inv_get");
      }
    } else if (obj.type === OBJECT.boost) {
      if (rising && inside(quarter) && overlapsFromBelow) {
        if (!obj.used && inside(0)) {
          obj.used = true;
          world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))), world.modifiers.ringReach);
        }
        p.y = (objY - LAND_BASE) * direction;
        startBounce(p, "boost");
        firePeachPop(world);
        world.sounds.push("boost");
      }
    } else if (obj.type === OBJECT.ring) {
      if (!obj.used && inside(0) && y > objY - RING_VERTICAL_PADDING && y < objY + height + RING_VERTICAL_PADDING) {
        obj.used = true;
        obj.breaks = RING_BREAK_TICKS;
        world.score += pointsForRing(Math.abs(p.x - (obj.x + Math.floor(width / 2))), world.modifiers.ringReach);
        world.sounds.push("ring_score");
      }
    } else if (isEnemy(obj.type) && p.blink === 0 && inside(quarter)) {
      if (rising && overlapsFromBelow || falling && inLandingWindow && invincible) {
        knockEnemy(world, obj);
        if (((_a = world.arena) == null ? void 0 : _a.phase) !== "fight") addEnemyScore(world);
      } else if (falling && inLandingWindow && inside(quarter * PLAYER_DAMAGE_SCALE)) {
        hurt(world, { y: (top + LAND_BASE) * direction });
      }
    }
  }
}

// minigame/src/core/characterPowers.ts
var S = SKIN_SKILLS;
var AMEN_RAINBOW_BLINK_BONUS = 20;
function pushSkinFx(p, kind, x = p.x, y = p.y, tx, ty) {
  const l = p.skinFx || (p.skinFx = []);
  l.push(tx !== void 0 ? { kind, x, y, age: 0, tx, ty } : { kind, x, y, age: 0 });
  if (l.length > 12) l.shift();
}
var enemySpeedScale = (p) => p.skin === "skin-lazy-milk" && p.invincible > 0 && p.state !== "dead" ? 1 - S.milkSlowRatio : 1;
function eachLiveEnemy(world, fn) {
  for (const o of world.objects) if (isEnemy(o.type) && !o.consumed && !o.hit && fn(o, null)) return true;
  const boss = world.arena && world.arena.phase === "fight" ? world.arena.boss : null;
  if (boss && boss.hp > 0) {
    for (const m of boss.minions) if (m && isEnemy(m.type) && !m.consumed && !m.hit && fn(m, boss)) return true;
  }
  return false;
}
function knockBox(world, cx, cy, rx, ry) {
  eachLiveEnemy(world, (o, b) => {
    const { left, top, width, height } = objectBounds(o, b ? b.minionCollisionScale : 1);
    if (left <= cx + rx && left + width >= cx - rx && top <= cy + ry && top + height >= cy - ry) knockEnemy(world, o);
  });
}
function triggerShockwave(world, surface) {
  const pl = objectBox(OBJECT.platform);
  knockBox(world, world.player.x, surface, pl.width * S.shockwaveHalfW, pl.height * S.shockwaveHalfH);
  pushSkinFx(world.player, "shockwave", world.player.x, surface);
}
function firePeachPop(world) {
  const p = world.player;
  if (p.skin !== "palette-egg" || p.state === "dead" || world.curseShots.length >= S.scatterMaxShots) return;
  const dir = p.flip ? p.flip.direction : 1;
  world.curseShots.push({ x: p.x, y: p.y, px: p.x, py: p.y, target: null, boss: null, vx: 0, vy: -S.scatterSpeed * dir });
  world.sounds.push("curse_fire");
  pushSkinFx(p, "peach_pop");
}

// minigame/src/core/boss/boss.ts
var BOSS_HP = DIFFICULTY.normal.bossHp;
var HIT_DAMAGE = 10;
var DEFEAT_POINTS = 1e4;
var DEFEAT_HOLD_FRAMES = 32;
var Boss = class {
  constructor(id, x, y, action, difficulty = "normal") {
    this.hurtAge = null;
    this.defeatAge = null;
    this.exited = false;
    this.minions = [];
    this.projectiles = [];
    this.impacts = [];
    this.bodyEnabled = false;
    this.deferDefeat = false;
    this.hurtTicks = 32;
    this.minionCollisionScale = 1;
    this.difficulty = difficulty;
    this.hp = this.maxHp = DIFFICULTY[difficulty].bossHp;
    this.id = id;
    this.x = this.px = x;
    this.y = this.py = y;
    this.animation = BossAnimation.body(id, action);
    this.activeAction = action;
  }
  get flashing() {
    return this.hurtAge !== null && this.hurtAge % 2 === 1;
  }
  get appendageBoxes() {
    return this.hp > 0 ? this.animation.boxes.filter((box) => box.kind === "hazard") : [];
  }
  // Appendages only deal damage when a subclass exposes an active attack box.
  get hazards() {
    return [];
  }
  get damageHazards() {
    const scale = DIFFICULTY[this.difficulty].hazardBox;
    return this.hazards.map((box) => ({
      ...box,
      width: box.width * scale,
      height: box.height * scale,
      x: box.x + box.width * (1 - scale) / 2,
      y: box.y + box.height * (1 - scale) / 2
    }));
  }
  wait(ticks) {
    return Math.trunc(ticks * DIFFICULTY[this.difficulty].wait);
  }
  get animationWaitScale() {
    return 1;
  }
  play(action) {
    this.activeAction = action;
    if (this.hurtAge === null) this.animation.play(action);
  }
  canHitBody(p) {
    return p.state === "rise" || p.state === "double" || p.state === "spring";
  }
  onHit(_world) {
  }
  overlaps(p, box, damaging = false) {
    var _a;
    const y = Math.floor(p.y * BOSS_PIXELS_Y);
    const x = Math.floor(p.x * BOSS_PIXELS_X);
    const heights = PLAYER_BOX_PIXELS[p.state];
    const [, height] = heights[p.age % heights.length];
    const damage = playerDamageBox(p, true);
    const inset = damaging ? damage.insetX : 0;
    const left = Math.floor(this.x * BOSS_PIXELS_X) + box.x;
    const top = Math.floor(this.y * BOSS_PIXELS_Y) + box.y;
    const bodyHeight = damaging ? damage.height : height;
    const inverted = ((_a = p.flip) == null ? void 0 : _a.direction) === -1;
    return x > left + inset && x < left + box.width - inset && (inverted ? y + bodyHeight > top && y < top + box.height : y > top && y - bodyHeight < top + box.height);
  }
  collide(world) {
    const p = world.player;
    const attacksBody = this.canHitBody(p);
    if (!this.canReceiveContact(p)) return false;
    const bodyBoxes = this.bodyEnabled && this.hurtAge === null ? this.animation.boxes.filter((box) => box.kind === "body") : [];
    for (const box of [...bodyBoxes, ...this.damageHazards]) {
      if (!this.overlaps(p, box, box.kind === "hazard" || !attacksBody)) continue;
      if (box.kind === "hazard" || !attacksBody) hurt(world);
      else {
        knockFromBoss(p, this.id === "conch");
        world.sounds.push("enemy_hit");
        this.hp -= HIT_DAMAGE;
        this.hurtAge = 0;
        this.animation.play("hurt");
        this.onHit(world);
        if (this.hp === 0 && !this.deferDefeat) this.beginDefeat(world);
      }
      return true;
    }
    if (this.projectiles.some((shot) => shot.hits(p))) {
      hurt(world);
      return true;
    }
    return false;
  }
  canReceiveContact(player) {
    return player.blink === 0 && !player.landed && (this.canHitBody(player) || player.state === "fall");
  }
  spawnMinions(count, plan) {
    for (let i = 0; i < count; i++) {
      if (!this.minions[i]) this.minions[i] = createObject(...plan(i));
    }
  }
  updateMinions(world) {
    const slow = enemySpeedScale(world.player);
    for (const [index, minion] of this.minions.entries()) {
      if (!minion) continue;
      advanceObject(minion, world.camera, 0, minion.y, slow);
      if (minion.consumed) this.minions[index] = null;
      else collide(world, [minion], this.minionCollisionScale);
    }
  }
  updateProjectiles(world) {
    this.projectiles = this.projectiles.filter((shot) => !shot.step(world));
  }
  beginDefeat(world) {
    this.defeatAge = 0;
    this.hurtAge = null;
    this.minions.length = 0;
    this.projectiles = [];
    world.score += DEFEAT_POINTS;
  }
  step(world, fighting) {
    this.px = this.x;
    this.py = this.y;
    if (this.exited) return;
    for (const impact of this.impacts) impact.age++;
    this.impacts = this.impacts.filter((impact) => impact.age < IMPACT_ANIMATION.frames * IMPACT_ANIMATION.ticks_per_frame);
    this.animation.tick(this.animationWaitScale);
    if (this.hp === 0) {
      if (this.defeatAge === null) this.beginDefeat(world);
      this.updateDefeat(world, this.defeatAge++);
      return;
    }
    if (this.hurtAge !== null && ++this.hurtAge >= this.hurtTicks) {
      this.hurtAge = null;
      this.animation.play(this.activeAction);
    }
    this.update(world, fighting);
    if (fighting) {
      this.collide(world);
      this.updateMinions(world);
    }
  }
};

// minigame/src/core/boss/motion.ts
var FIXED = 1024;
var sin = (quarterDegrees) => {
  const radians = quarterDegrees * Math.PI / 720;
  return Math.sign(Math.sin(radians)) * Math.floor(Math.abs(Math.sin(radians)) * FIXED);
};
var tangent = Array.from({ length: 360 }, (_, i) => Math.floor(Math.tan(i * Math.PI / 720) * FIXED));
function angle(dx, dy) {
  if (dx === 0) return dy >= 0 ? 360 : 1080;
  const slope = Math.floor(Math.abs(dy * FIXED / dx));
  let low = 0;
  let high = 360;
  while (high - low > 1) {
    const middle = low + high >> 1;
    if (tangent[middle] > slope) high = middle;
    else low = middle;
  }
  if (dx < 0) return dy < 0 ? 720 + low : 720 - low;
  return dy < 0 ? 1440 - low : low;
}
var Motion = class {
  constructor(x, y) {
    this.vx = 0;
    this.vy = 0;
    this.xFixed = this.targetX = x * FIXED;
    this.yFixed = this.targetY = y * FIXED;
  }
  get x() {
    return Math.floor(this.xFixed / FIXED);
  }
  get y() {
    return Math.floor(this.yFixed / FIXED);
  }
  aim(x, y, speed) {
    this.targetX = x * FIXED;
    this.targetY = y * FIXED;
    const heading = angle(this.targetX - this.xFixed, this.targetY - this.yFixed);
    this.vx = Math.floor(speed * sin(360 - heading));
    this.vy = Math.floor(speed * sin(heading));
    if (this.vx === 0) this.xFixed = this.targetX;
    if (this.vy === 0) this.yFixed = this.targetY;
  }
  // The source reports arrival on the update after the final move.
  step() {
    if (this.xFixed === this.targetX && this.yFixed === this.targetY) return true;
    this.xFixed = this.vx < 0 ? Math.max(this.targetX, this.xFixed + this.vx) : Math.min(this.targetX, this.xFixed + this.vx);
    this.yFixed = this.vy < 0 ? Math.max(this.targetY, this.yFixed + this.vy) : Math.min(this.targetY, this.yFixed + this.vy);
    return false;
  }
};

// minigame/src/core/boss/horizontalBoss.ts
var HorizontalBoss = class extends Boss {
  constructor(id, height, difficulty = "normal") {
    super(id, 32, -10, "idle", difficulty);
    this.motion = new Motion(32, -10);
    this.phase = "entering";
    this.waitAge = 0;
    this.nextX = 96;
    this.height = height;
    this.motion.aim(32, height, 1);
  }
  onPatrol(_world) {
  }
  update(world) {
    if (this.phase === "entering") {
      if (this.motion.step()) this.phase = "waiting";
    } else if (this.phase === "waiting") {
      this.bodyEnabled = true;
      if (this.waitAge++ === this.wait(16)) {
        this.phase = "patrol";
        this.motion.aim(this.nextX, this.height, 1);
      }
    } else {
      if (this.motion.step()) {
        this.nextX = this.nextX === 96 ? 32 : 96;
        this.motion.aim(this.nextX, this.height, 1);
      }
      this.onPatrol(world);
    }
    this.x = this.motion.x;
    this.y = this.motion.y;
  }
  updateDefeat(_world, age) {
    this.exited = age >= DEFEAT_HOLD_FRAMES;
  }
};

// minigame/src/core/boss/projectile.ts
var Projectile = class {
  constructor(x, y, difficulty = "normal") {
    this.age = 0;
    this.difficulty = difficulty;
    this.motion = new Motion(x, y);
    this.px = x;
    this.py = y;
  }
  get x() {
    return this.motion.x;
  }
  get y() {
    return this.motion.y;
  }
  // j.java:82–86 and d.java:70–74 use only the player's feet and horizontal center.
  hits(player) {
    var _a, _b;
    const dx = Math.abs(Math.floor(player.x * BOSS_PIXELS_X) - Math.floor(this.x * BOSS_PIXELS_X));
    const dy = (Math.floor(player.y * BOSS_PIXELS_Y) - Math.floor(this.y * BOSS_PIXELS_Y)) * ((_b = (_a = player.flip) == null ? void 0 : _a.direction) != null ? _b : 1);
    const radius = this.radius * DIFFICULTY[this.difficulty].hazardBox;
    const damage = playerDamageBox(player, true);
    return dx < radius - damage.insetX && dy > -radius && dy < radius - damage.removedTop;
  }
  step(world) {
    this.px = this.x;
    this.py = this.y;
    this.age++;
    return this.update(world);
  }
};
var LIGHTNING_SPEED = 4;
var LIGHTNING_RADIUS = 20;

// minigame/src/side2/flipBeast.ts
var RULE = FLIP.boss;
var INVERTED_PATROL_Y = (238 - 6) / BOSS_PIXELS_Y;
var PATROL_TRANSITION_TICKS = 30;
var CloudShot = class extends Projectile {
  constructor(x, y, direction, difficulty) {
    super(x, y, difficulty);
    this.kind = "flip_cloud";
    this.frame = 0;
    this.radius = LIGHTNING_RADIUS;
    const target = direction === 1 ? VIEW + LIGHTNING_RADIUS : -LIGHTNING_RADIUS;
    this.motion.aim(x, target, LIGHTNING_SPEED * DIFFICULTY[difficulty].projectileSpeed);
  }
  update() {
    return this.motion.step();
  }
};
var BODY = { boxes: [[[-32, -27, 64, 54]]] };
var POSES = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] }
  },
  frames: [BODY, BODY, { boxes: [] }],
  groups: { 0: "body" }
};
registerBossPoses("flip_beast", POSES);
var FlipBeast = class extends HorizontalBoss {
  constructor(difficulty = "normal") {
    super("flip_beast", RULE.patrolY, difficulty);
    this.fightCameraTop = true;
    this.consumesGoal = true;
    this.ceilingRescue = true;
    this.hudPrefix = "ui_side2_boss_hp";
    this.framesByAction = true;
    this.arenaFocus = [120, 0];
    this.displayName = "\u7FFB\u4E91\u517D";
    this.activePhase = 1;
    this.phaseTicks = 0;
    this.grace = 0;
  }
  get phaseNumber() {
    if (this.hp === 0) return 0;
    if (this.hp * 3 <= this.maxHp) return 3;
    return this.hp * 3 <= this.maxHp * 2 ? 2 : 1;
  }
  get flipInterval() {
    return this.wait(RULE.flipIntervals[this.activePhase - 1]);
  }
  get flipShift() {
    return this.flipInterval - this.wait(RULE.firstFlip);
  }
  get flipWarning() {
    if (this.activePhase === 0 || this.grace > 0) return false;
    const flipInterval = this.flipInterval;
    return (this.phaseTicks + this.flipShift) % flipInterval >= flipInterval - RULE.flipWarning;
  }
  get pulseWarning() {
    const interval = this.wait(RULE.pulse.interval);
    return this.activePhase === 3 && this.phaseTicks % interval >= interval - RULE.pulse.warning;
  }
  syncPhase(world) {
    var _a, _b;
    const phase = this.phaseNumber;
    if (this.activePhase === phase) return;
    this.activePhase = phase;
    this.phaseTicks = 0;
    this.grace = RULE.grace;
    if (((_a = world.player.flip) == null ? void 0 : _a.direction) === -1) this.y = RULE.patrolY;
    (_b = world.player.flip) == null ? void 0 : _b.reset();
    this.play("idle");
  }
  canHitBody(p) {
    var _a, _b;
    return super.canHitBody(p) && (p.y - p.py) * ((_b = (_a = p.flip) == null ? void 0 : _a.direction) != null ? _b : 1) < 0;
  }
  update(world) {
    var _a;
    this.syncPhase(world);
    this.updateProjectiles(world);
    super.update(world);
    if (this.grace > 0) {
      this.grace--;
      return;
    }
    const tick = ++this.phaseTicks;
    const flip = world.player.flip;
    const flipInterval = this.flipInterval;
    const shifted = tick + this.flipShift;
    if (flip && shifted % flipInterval === 0) flip.toggle();
    const invertedAge = shifted % (flipInterval * 2) - flipInterval;
    if ((flip == null ? void 0 : flip.direction) === -1 && invertedAge >= 0) {
      const progress = Math.min(invertedAge, flipInterval - invertedAge, PATROL_TRANSITION_TICKS) / PATROL_TRANSITION_TICKS;
      const eased = progress * progress * (3 - 2 * progress);
      this.y = RULE.patrolY + (INVERTED_PATROL_Y - RULE.patrolY) * eased;
    }
    if (flip && this.activePhase === 3) {
      const interval2 = this.wait(RULE.pulse.interval);
      flip.gravityScale = tick >= interval2 && tick % interval2 < RULE.pulse.duration ? RULE.pulse.gravityScale : 1;
    }
    const interval = this.wait(RULE.shotInterval);
    const spacing = this.wait(RULE.shotSpacing);
    const burstTick = tick % interval;
    const shooting = tick >= interval && burstTick % spacing === 0 && burstTick < spacing * this.activePhase;
    if (shooting) {
      this.play("attack");
      this.projectiles.push(new CloudShot(this.x, this.y, (_a = flip == null ? void 0 : flip.direction) != null ? _a : 1, this.difficulty));
    } else if (burstTick % spacing === 1 || tick < interval) {
      this.play("idle");
    }
  }
  onHit(world) {
    this.syncPhase(world);
  }
  updateDefeat(world, age) {
    this.syncPhase(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
};
registerBossType("flip_beast", FlipBeast);

// minigame/src/side2/render.ts
var W2 = 768;
var H2 = 1024;
var SX3 = W2 / VIEW;
var SY3 = H2 / VIEW;
var INK = "#171c44";
var CLOUD = objectBox(OBJECT.platform);
var BOTTOM_GLOW_UNITS = 6;
var BOTTOM_GLOW_HEIGHT = BOTTOM_GLOW_UNITS * SY3;
var HOVER_FLASH_TICKS = 8;
var HOVER_FLASH_MAX = 0.24;
var BLUE = [72, 168, 255];
var ORANGE = [255, 148, 48];
var ARROW_POP_TICKS = 4;
var GOAL_GHOST_LINE = "rgba(255, 255, 255, 0.85)";
var GOAL_GHOST_FILL = "rgba(255, 255, 255, 0.07)";
var FLAG_GHOST_ALPHA = 0.55;
var EMBER_COUNT = 16;
function hoverFlashAlpha(age) {
  if (age < 0 || age >= HOVER_FLASH_TICKS) return 0;
  const t = age / HOVER_FLASH_TICKS;
  return HOVER_FLASH_MAX * (1 - t) * (1 - t);
}
function directionFlashColor(targetDirection, alpha) {
  const [r, g, b] = targetDirection === 1 ? BLUE : ORANGE;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
function arrowPop(age) {
  if (age <= 0) return 0.35;
  if (age >= ARROW_POP_TICKS) return 1;
  const u = age / ARROW_POP_TICKS - 1;
  return 0.35 + 0.65 * (1 + 2.70158 * u * u * u + 1.70158 * u * u);
}
function bottomGlowAlpha(t) {
  return 0.32 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.32));
}
function topDangerAlpha(tick, nearGoal) {
  return nearGoal ? 0.28 + 0.42 * (0.5 + 0.5 * Math.sin(tick * 1.1)) : 0.34;
}
function text(ctx, label, x, y, size) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}
function drawGoalOutline(ctx, cx, topY, alpha, t) {
  const w = CLOUD.width * SX3;
  const h = CLOUD.height * SY3;
  const r = h / 2;
  const cy = topY + r + Math.sin(t * 0.09 + cx * 0.011) * 3;
  const left = cx - w / 2 + r;
  const right = cx + w / 2 - r;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.arc(left, cy, r, Math.PI / 2, Math.PI * 1.5);
  ctx.arc(cx - w * 0.14, cy - r * 0.35, r * 0.85, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(cx + w * 0.16, cy - r * 0.25, r * 0.75, Math.PI * 1.15, Math.PI * 1.95);
  ctx.arc(right, cy, r, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = GOAL_GHOST_FILL;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = GOAL_GHOST_LINE;
  ctx.lineWidth = 4;
  if (typeof ctx.setLineDash === "function") ctx.setLineDash([12, 9]);
  ctx.lineDashOffset = -t * 0.8;
  ctx.stroke();
  ctx.restore();
}
function drawSolidifyRing(ctx, cx, topY, progress) {
  if (progress <= 0 || progress >= 1) return;
  const h = CLOUD.height * SY3;
  const spread = 1 + 0.55 * (1 - (1 - progress) * (1 - progress));
  ctx.save();
  ctx.translate(cx, topY + h / 2);
  ctx.scale(spread, spread * 0.42);
  ctx.globalAlpha *= 0.85 * (1 - progress);
  ctx.beginPath();
  ctx.arc(0, 0, CLOUD.width * SX3 * 0.52, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 9 * (1 - progress) + 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 236, 160, 0.9)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}
function drawTopDanger(ctx, bandHeight, goalScreenY, t, nearGoal) {
  const a = topDangerAlpha(t, nearGoal);
  const wash = ctx.createLinearGradient(0, 0, 0, bandHeight);
  wash.addColorStop(0, `rgba(96, 14, 34, ${a})`);
  wash.addColorStop(0.7, `rgba(150, 30, 48, ${a * 0.7})`);
  wash.addColorStop(1, `rgba(214, 64, 70, ${a * 0.45})`);
  ctx.save();
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W2, bandHeight);
  if (goalScreenY > 0 && goalScreenY < H2) {
    const pulse = 0.5 + 0.5 * Math.sin(t * (nearGoal ? 0.9 : 0.25));
    const edge = ctx.createLinearGradient(0, goalScreenY - 28, 0, goalScreenY + 6);
    edge.addColorStop(0, "rgba(255, 120, 110, 0)");
    edge.addColorStop(0.8, `rgba(255, 150, 130, ${0.25 + 0.35 * pulse})`);
    edge.addColorStop(1, "rgba(255, 190, 170, 0)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, goalScreenY - 28, W2, 34);
  }
  const speed = nearGoal ? 2.2 : 1;
  for (let i = 0; i < EMBER_COUNT; i++) {
    const fall = 1.1 + i % 5 * 0.32;
    const span = bandHeight + 24;
    const y = (t * fall * speed + i * 137.7) % span - 12;
    const x = (i * 211.3 + 41) % W2 + Math.sin(t * 0.05 + i * 1.7) * 14;
    const life = 1 - Math.max(0, y) / Math.max(1, bandHeight);
    if (life <= 0) continue;
    const size = 3 + i % 3 * 1.5;
    const twinkle = 0.55 + 0.45 * Math.sin(t * 0.4 + i * 2.1);
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 226, 150, ${0.85 * life * twinkle})` : `rgba(255, 150, 90, ${0.75 * life * twinkle})`;
    ctx.fillRect(x - size, y - 1, size * 2, 2);
    ctx.fillRect(x - 1, y - size, 2, size * 2);
  }
  ctx.restore();
}
function roundArrow(ctx, x, y, dir, scale, rgb) {
  const [r, g, b] = rgb;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * dir);
  const halo = ctx.createRadialGradient(0, 34, 4, 0, 34, 58);
  halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.42)`);
  halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(-58, -24, 116, 116);
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.lineTo(9, 30);
  ctx.lineTo(24, 30);
  ctx.lineTo(0, 64);
  ctx.lineTo(-24, 30);
  ctx.lineTo(-9, 30);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 17;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3.5, 5);
  ctx.lineTo(-3.5, 32);
  ctx.lineTo(-13, 33);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
}
function drawDirectionArrow(ctx, x, centerY, targetDirection, age) {
  const pop = arrowPop(age);
  const reach = 30 + 22 * Math.min(1, age / ARROW_POP_TICKS) + Math.sin(age * 0.9) * 4;
  roundArrow(
    ctx,
    x,
    centerY + targetDirection * reach,
    targetDirection,
    0.85 * pop,
    targetDirection === 1 ? BLUE : ORANGE
  );
}
function drawEdgeFlash(ctx, targetDirection, alpha) {
  const gradient = ctx.createRadialGradient(W2 / 2, H2 / 2, H2 * 0.22, W2 / 2, H2 / 2, Math.hypot(W2, H2) / 2);
  gradient.addColorStop(0, directionFlashColor(targetDirection, 0));
  gradient.addColorStop(0.55, directionFlashColor(targetDirection, alpha * 0.4));
  gradient.addColorStop(1, directionFlashColor(targetDirection, alpha));
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W2, H2);
  ctx.restore();
}
function drawBottomGlow(ctx, t) {
  const a = bottomGlowAlpha(t);
  const gradient = ctx.createLinearGradient(0, H2, 0, H2 - BOTTOM_GLOW_HEIGHT);
  gradient.addColorStop(0, `rgba(255, 92, 76, ${a})`);
  gradient.addColorStop(0.18, `rgba(255, 112, 84, ${a * 0.72})`);
  gradient.addColorStop(0.55, `rgba(255, 150, 104, ${a * 0.26})`);
  gradient.addColorStop(1, "rgba(255, 170, 120, 0)");
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, H2 - BOTTOM_GLOW_HEIGHT, W2, BOTTOM_GLOW_HEIGHT);
  ctx.restore();
}
function flipHooks(world, fx2, getHover, getGoal) {
  let bossWarnStart = -1e9;
  return {
    // M3.2b: 12-tick fade instead of the hard-switch indigo tint (renderer keeps the tint when effects are missing).
    drawSky(ctx, _art, _world, width, height) {
      const hooks = fx2();
      hooks == null ? void 0 : hooks.sky(ctx, world, width, height);
      return !!hooks;
    },
    drawCloud(ctx, art, obj, x, y) {
      var _a;
      const flip = world.player.flip;
      if (!flip || world.arena) return false;
      const spriteArt = art;
      const goal = getGoal == null ? void 0 : getGoal(world);
      if (obj.type === OBJECT.finishFlag) {
        if (flip.direction === -1 || (goal == null ? void 0 : goal.intangible)) {
          ctx.save();
          ctx.globalAlpha *= FLAG_GHOST_ALPHA;
          (_a = spriteArt == null ? void 0 : spriteArt.sprite) == null ? void 0 : _a.call(spriteArt, ctx, "flag_goal", x, y, void 0, void 0, "gray");
          ctx.restore();
          return true;
        }
        if (goal && goal.goalY !== null && goal.fadeAlpha < 1 && (spriteArt == null ? void 0 : spriteArt.sprite)) {
          spriteArt.sprite(ctx, "flag_goal", x, y);
          ctx.save();
          ctx.globalAlpha *= 1 - goal.fadeAlpha;
          spriteArt.sprite(ctx, "flag_goal", x, y, void 0, void 0, true);
          ctx.restore();
          return true;
        }
        return false;
      }
      if (obj.type === OBJECT.flipCloud && (spriteArt == null ? void 0 : spriteArt.sprite)) {
        const inv = flip.direction === -1;
        const h = CLOUD.height * SY3;
        const cy = y + h / 2;
        const pulse = 0.5 + 0.5 * Math.sin(world.tick * 0.22 + x * 0.02);
        ctx.save();
        ctx.globalAlpha *= 0.24 + 0.14 * pulse;
        ctx.fillStyle = inv ? "#ff9f72" : "#78e4ff";
        ctx.beginPath();
        ctx.ellipse(x, cy, CLOUD.width * SX3 * 0.56, h * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (inv) {
          ctx.save();
          ctx.translate(x, y + h);
          ctx.scale(1, -1);
          spriteArt.sprite(ctx, "plat_flip", 0, 0);
          ctx.restore();
        } else {
          spriteArt.sprite(ctx, "plat_flip", x, y);
        }
        const dirSign = inv ? 1 : -1;
        const bob = Math.sin(world.tick * 0.28 + x * 0.03) * 3.5;
        const ay = cy + dirSign * (h * 0.68 + 6) + bob;
        ctx.save();
        ctx.globalAlpha *= 0.62 + 0.3 * pulse;
        ctx.strokeStyle = inv ? "#ffb07c" : "#80ecff";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x - 10, ay - dirSign * 4);
        ctx.lineTo(x, ay + dirSign * 4);
        ctx.lineTo(x + 10, ay - dirSign * 4);
        ctx.stroke();
        ctx.restore();
        return true;
      }
      if (isPlatform(obj.type) && obj.param === MARKER.goal) {
        if (goal && goal.fadeAlpha < 1) {
          const t = world.tick;
          drawGoalOutline(ctx, x, y, 0.75 * (1 - goal.fadeAlpha), t);
          if (goal.fadeAlpha > 0 && (spriteArt == null ? void 0 : spriteArt.sprite)) {
            ctx.save();
            ctx.globalAlpha *= goal.fadeAlpha;
            spriteArt.sprite(ctx, "plat_goal", x, y);
            ctx.restore();
          }
          if (!goal.intangible) drawSolidifyRing(ctx, x, y, goal.fadeAlpha + 1 / 12);
          return true;
        }
      }
      return false;
    },
    drawBehind(ctx, _art, _world, camera, alpha) {
      var _a;
      (_a = fx2()) == null ? void 0 : _a.behind(ctx, world, camera, alpha);
      const goal = getGoal == null ? void 0 : getGoal(world);
      if (goal && goal.intangible && goal.goalY !== null) {
        const t = world.tick + alpha;
        for (const obj of world.objects) {
          if (!isPlatform(obj.type) || obj.param !== MARKER.goal) continue;
          const cx = (obj.x + CLOUD.width / 2) * SX3;
          const cy = (obj.y - camera) * SY3;
          if (cy < -120 || cy > H2 + 120) continue;
          drawGoalOutline(ctx, cx, cy, 0.75, t);
        }
      }
    },
    drawFront(ctx, _art, _world, camera, alpha, playerX, playerY) {
      var _a, _b, _c, _d;
      (_a = fx2()) == null ? void 0 : _a.front(ctx, world, alpha, playerX, playerY);
      const flip = world.player.flip;
      if (!flip) return;
      const boss = (_b = world.arena) == null ? void 0 : _b.boss;
      const flipArena = ((_c = world.arena) == null ? void 0 : _c.phase) === "fight" && !!(boss == null ? void 0 : boss.ceilingRescue);
      const bossWarning = !!(boss instanceof FlipBeast && flipArena && !boss.exited && boss.flipWarning);
      if (bossWarning) {
        if (bossWarnStart < 0 || world.tick < bossWarnStart) bossWarnStart = world.tick;
      } else {
        bossWarnStart = -1e9;
      }
      const hover = (_d = getHover == null ? void 0 : getHover()) != null ? _d : null;
      if (world.player.state !== "dead" && (hover || bossWarning)) {
        const targetDirection = hover ? hover.targetDirection : flip.direction === 1 ? -1 : 1;
        const age = Math.max(0, world.tick + alpha - (hover ? hover.startedAt : bossWarnStart));
        const flash = hoverFlashAlpha(age);
        if (flash > 0) drawEdgeFlash(ctx, targetDirection, flash);
        drawDirectionArrow(ctx, playerX, playerY - 56 * flip.direction, targetDirection, age);
      }
      if (flip.direction === -1 && !flipArena) {
        const goal = getGoal == null ? void 0 : getGoal(world);
        if (goal && goal.goalY !== null) {
          const goalScreenY = (goal.goalY - camera) * SY3;
          const nearGoal = world.player.y <= goal.goalY + VIEW || camera <= goal.goalY + VIEW;
          const bandHeight = goalScreenY > 24 ? Math.min(H2, goalScreenY) : 24;
          drawTopDanger(ctx, bandHeight, goalScreenY, world.tick + alpha, nearGoal);
        }
        drawBottomGlow(ctx, world.tick + alpha);
      }
      if (flip.direction === -1 && world.player.state !== "dead" && playerY > H2) {
        const x = Math.max(20, Math.min(W2 - 20, playerX));
        const bob = Math.sin((world.tick + alpha) * 0.9) * 3;
        roundArrow(ctx, x, H2 - 54 + bob, 1, 0.6, ORANGE);
      }
    },
    drawHud(ctx) {
      var _a, _b, _c, _d;
      const boss = (_a = world.arena) == null ? void 0 : _a.boss;
      if (!(boss instanceof FlipBeast) || ((_b = world.arena) == null ? void 0 : _b.phase) !== "fight" || boss.exited) return;
      if (boss.flipWarning) text(ctx, "\u91CD\u529B\u5373\u5C06\u7FFB\u8F6C", W2 / 2, 804, 35);
      if (boss.pulseWarning) text(ctx, "\u91CD\u529B\u8109\u51B2\u5373\u5C06\u5230\u6765", W2 / 2, 852, 30);
      else if (((_d = (_c = world.player.flip) == null ? void 0 : _c.gravityScale) != null ? _d : 1) > 1) text(ctx, "\u91CD\u529B \xD72", W2 / 2, 852, 30);
    }
  };
}

// minigame/src/side2/index.ts
var version = 1;
var fx;
function create2(images) {
  fx = create(images);
  return fx;
}
function dispose() {
  fx = void 0;
}
function bossClass(level) {
  return level.kind === "boss" ? FlipBeast : null;
}
function attach(world, _level, context) {
  world.player.flip = new GravityFlip();
  const climb = createFlipClimbMod(world);
  const base2 = { ...climb, ...flipHooks(world, () => fx, () => climb.getHover(), (w) => climb.getGoalVisual(w)) };
  let prevDir = world.player.flip.direction;
  world.sideMod = {
    ...base2,
    stepAfter(w) {
      var _a, _b, _c;
      (_a = base2.stepAfter) == null ? void 0 : _a.call(base2, w);
      const dir = (_b = w.player.flip) == null ? void 0 : _b.direction;
      if (dir !== void 0 && dir !== prevDir) {
        prevDir = dir;
        (_c = context == null ? void 0 : context.playSideFx) == null ? void 0 : _c.call(context, dir === -1 ? "s2_flip_up" : "s2_flip_down", 0.85);
      }
    }
  };
}
