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

// minigame/src/side1/index.ts
var index_exports = {};
__export(index_exports, {
  ThunderCloud: () => ThunderCloud,
  Weather: () => Weather,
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
var WEATHER = {
  rain: { sink: 1.2, recover: 0.3, maxDepth: 90 },
  sun: { exposureTicks: 51, meltTicks: 17 },
  wind: { interval: 120, duration: 40, warningTicks: 25, speed: 1.2 },
  lightning: { interval: 75, warningTicks: 20, springTicks: 68, flickerTicks: 20 },
  bossRain: { minWait: 24, maxWait: 56, warningTicks: 16, spread: 48 },
  bossWind: { secondTick: 20, lowerOffset: 60 },
  bossBolt: { interval: 90, warningTicks: 24, radiusPx: 20 },
  bossGrace: 30
};
var PATROL_SPEED = 1;
var PATROL_ABOVE_PX = 65;
var VANISH_TICKS = 49;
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

// minigame/src/fx/side1.ts
var W = 768;
var H = 1024;
var SX2 = W / VIEW;
var SY2 = H / VIEW;
var FX1 = {
  rainFar: 18,
  rainNear: 10,
  rainSlant: 0.26,
  splashTicks: 9,
  glowStart: 47,
  meltTicks: WEATHER.sun.meltTicks,
  maxGlowClouds: 4,
  sunMotes: 6,
  boltTicks: 4,
  afterglowTicks: 12,
  flashTicks: 4,
  flashMax: 0.32,
  warnTicks: WEATHER.lightning.warningTicks,
  hitTicks: 14,
  hitSparks: 6,
  bossRainTicks: 16
};
var FX1_DRAWS = {
  rain: FX1.rainFar + FX1.rainNear + 2,
  sun: 1 + FX1.sunMotes + FX1.maxGlowClouds * 4,
  lightning: 2 * 3,
  boss: 1 + FX1.hitSparks
};
var FX1_MAX_DRAWS = Math.max(FX1_DRAWS.rain, FX1_DRAWS.sun, FX1_DRAWS.lightning) + FX1_DRAWS.boss;
var clamp = (x) => Math.max(0, Math.min(1, x));
var smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
var unit = (i, salt) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;
function splashScale(age) {
  return 0.7 + 0.9 * clamp(age / FX1.splashTicks);
}
function splashAlpha(age) {
  return age < 0 || age >= FX1.splashTicks ? 0 : 0.95 * (1 - age / FX1.splashTicks) ** 1.4;
}
function meltGlow(remaining) {
  if (remaining > FX1.glowStart) return 0;
  return remaining <= FX1.meltTicks ? 1 : smooth((FX1.glowStart - remaining) / (FX1.glowStart - FX1.meltTicks));
}
function meltProgress(remaining) {
  return remaining > FX1.meltTicks ? 0 : 1 - remaining / FX1.meltTicks;
}
function warnGlow(untilStrike, tick) {
  if (untilStrike <= 0 || untilStrike > FX1.warnTicks) return 0;
  return 0.5 * smooth(1 - untilStrike / FX1.warnTicks) * (0.78 + 0.22 * Math.sin(tick * 0.8));
}
var BOLT_ALPHA = [1, 0.4, 0.85, 0.3];
var BOLT_WIDTH = [9, 5, 7, 4];
function boltAlpha(age) {
  return age < 0 || age >= FX1.boltTicks ? 0 : BOLT_ALPHA[Math.floor(age)];
}
function boltWidth(age) {
  return BOLT_WIDTH[Math.min(FX1.boltTicks - 1, Math.max(0, Math.floor(age)))];
}
function afterglow(age) {
  return age < 0 || age >= FX1.afterglowTicks ? 0 : 0.8 * (1 - age / FX1.afterglowTicks) ** 1.5;
}
function flashAlpha(age) {
  return age < 0 || age >= FX1.flashTicks ? 0 : FX1.flashMax * (1 - age / FX1.flashTicks);
}
function hitRadius(age) {
  return 18 + 70 * (1 - (1 - clamp(age / FX1.hitTicks)) ** 2);
}
function hitAlpha(age) {
  return age < 0 || age >= FX1.hitTicks ? 0 : 1 - age / FX1.hitTicks;
}
function windUpGlow(age, tick) {
  return age < 0 ? 0 : 0.55 * smooth(age / FX1.bossRainTicks) * (0.8 + 0.2 * Math.sin(tick));
}
var BossFxState = class {
  constructor() {
    this.world = null;
    this.boss = null;
    this.tick = 0;
    this.hp = 0;
    this.hitTick = -1e9;
    this.windUpTick = -1e9;
    this.boltTick = -1e9;
  }
  clear() {
    this.hitTick = this.windUpTick = this.boltTick = -1e9;
  }
  update(world, boss) {
    var _a;
    if (world !== this.world || boss !== this.boss || world.tick < this.tick) {
      this.world = world;
      this.boss = boss;
      this.hp = boss.hp;
      this.clear();
    }
    this.tick = world.tick;
    if (boss.hp < this.hp) this.hitTick = world.tick;
    this.hp = boss.hp;
    if (boss.rainWarning) {
      if (this.windUpTick < 0) this.windUpTick = world.tick;
    } else this.windUpTick = -1e9;
    if (((_a = boss.boltAge) != null ? _a : -1) === 0) this.boltTick = world.tick;
  }
};
function create(images) {
  const [rainFar, rainNear, splash, warm, cool, spark] = images;
  const boss = new BossFxState();
  let base = 1, c, cam = 0, now = 0, wTick = 0, glowDrawn = 0, flashPeak = 0;
  function drawSpark(x, y, size) {
    c.drawImage(spark, x - size / 2, y - size / 2, size, size);
  }
  const eachMelt = (remaining, cloud) => {
    if (glowDrawn >= FX1.maxGlowClouds || cloud.consumed) return;
    const glow = meltGlow(remaining);
    const x = (cloud.x + 23) * SX2, y = (cloud.y - cam) * SY2 + 28;
    if (glow <= 0 || y < -90 || y > H + 90) return;
    glowDrawn++;
    c.globalAlpha = base * (0.55 * glow * (0.85 + 0.15 * Math.sin(now * 0.5 + glowDrawn)));
    c.drawImage(warm, x - 100, y - 70, 200, 140);
    const progress = meltProgress(remaining);
    if (progress > 0) {
      for (let i = 0; i < 3; i++) {
        const phase = clamp(progress * 1.4 - i * 0.2);
        c.globalAlpha = base * (Math.sin(Math.PI * phase) * 0.9);
        drawSpark(x + (i - 1) * 34 + 6 * Math.sin(now * 0.4 + i), y - 10 - 70 * phase, 18 + 8 * unit(i, 3));
      }
    }
  };
  const eachStrike = (strikeAt, cloud) => {
    const x = (cloud.x + 23) * SX2, top = (cloud.y - cam) * SY2;
    const untilStrike = strikeAt - wTick;
    const warn = warnGlow(untilStrike, now);
    if (warn > 0) {
      c.globalAlpha = base * warn;
      c.drawImage(cool, x - 90, top - 40, 180, 130);
    }
    const age = wTick - strikeAt;
    if (age < 0) return;
    const after = afterglow(age);
    if (after > 0) {
      c.globalAlpha = base * after;
      c.drawImage(cool, x - 110, top - 50, 220, 150);
      c.globalAlpha = base * (after * 0.9);
      drawSpark(x + 30, top - 8 - age * 3, 30);
      drawSpark(x - 40, top + 4 - age * 2, 22);
    }
    const alpha = boltAlpha(age);
    if (alpha <= 0) return;
    bolt(x, top, alpha, boltWidth(age), Math.floor(cloud.x * 10));
  };
  function bolt(x, bottom, alpha, width, seed) {
    const steps = 8;
    const pts = [[x + (unit(0, seed) - 0.5) * 64, -20]];
    for (let i = 1; i <= steps; i++) {
      const y = -20 + (bottom + 20) * i / steps;
      const px = i === steps ? x : x + (unit(i, seed) - 0.5) * 68 * (1 - i / steps * 0.75);
      pts.push([px, y]);
    }
    const drawPath = () => {
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      for (const [idx, side] of [[3, 1], [5, -1]]) {
        const [fx2, fy] = pts[idx];
        c.moveTo(fx2, fy);
        c.lineTo(fx2 + side * 28, fy + 38);
        c.lineTo(fx2 + side * 22, fy + 58);
        c.lineTo(fx2 + side * 52, fy + 94);
      }
      c.stroke();
    };
    c.lineCap = "round";
    c.lineJoin = "round";
    const layers = [
      ["rgba(76, 130, 255, 0.76)", width * 2.4 + 6, alpha * 0.9],
      ["#ffe34d", width * 1.3 + 2, alpha],
      ["#ffffff", Math.max(2.2, width * 0.52), alpha]
    ];
    for (const [color, lw, a] of layers) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.globalAlpha = base * a;
      drawPath();
    }
    c.globalAlpha = base * alpha * 0.85;
    c.strokeStyle = "rgba(76, 130, 255, 0.78)";
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(x, bottom + 6, 36 + (1 - alpha) * 28, 12 + (1 - alpha) * 8, 0, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = "#ffe34d";
    c.lineWidth = 2.6;
    c.stroke();
  }
  const eachFlash = (strikeAt) => {
    flashPeak = Math.max(flashPeak, flashAlpha(wTick - strikeAt));
  };
  return {
    textures: images.length,
    boss,
    draw(ctx, weather, camera, tick) {
      base = ctx.globalAlpha;
      c = ctx;
      cam = camera;
      now = tick;
      wTick = weather.tick;
      const mode = weather.options.mode;
      ctx.save();
      if (mode === "rain") {
        for (let layer = 0; layer < 2; layer++) {
          const count = layer ? FX1.rainNear : FX1.rainFar;
          const image = layer ? rainNear : rainFar;
          const length = layer ? 96 : 64;
          ctx.globalAlpha = base * (layer ? 0.8 : 0.5);
          for (let i = 0; i < count; i++) {
            const fall = unit(i, 50 + layer) * (H + 200) + tick * (14 + 15 * layer + i % 4) * 0.9;
            const y = fall % (H + 200) - 100;
            const x = ((unit(i, 40 + layer) * (W + 60) - fall * Math.tan(FX1.rainSlant)) % (W + 60) + W + 60) % (W + 60) - 30;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(FX1.rainSlant);
            ctx.scale(1, -1);
            ctx.drawImage(image, -image.width / 2, -length, image.width, length);
            ctx.restore();
          }
        }
      }
      ctx.restore();
      ctx.save();
      if (mode === "rain") {
        const s = weather.splash;
        if (s) {
          for (let ring = 0; ring < 2; ring++) {
            const age = tick - s.tick - ring * 3;
            const alpha = splashAlpha(age);
            if (alpha <= 0) continue;
            const scale = splashScale(age) * (ring ? 1.25 : 1);
            ctx.globalAlpha = base * (alpha * (ring ? 0.6 : 1));
            const w = 64 * scale, h = 32 * scale;
            ctx.drawImage(splash, s.x * SX2 - w / 2, (s.y - camera) * SY2 - h + 6, w, h);
          }
        }
      } else if (mode === "sun") {
        ctx.globalAlpha = base * 0.5;
        ctx.drawImage(warm, W - W * 0.95, -W * 0.85, W * 1.9, W * 1.9);
        ctx.strokeStyle = "#fff6ce";
        ctx.lineWidth = 9;
        for (let i = 0; i < 4; i++) {
          const y = H * 0.42 + i * 130;
          const ripple = Math.sin(tick / 20 + i * 1.3) * 8;
          ctx.globalAlpha = base * (0.1 + 0.05 * Math.sin(tick / 31 + i));
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(W * 0.3, y - ripple, W * 0.7, y + ripple, W, y);
          ctx.stroke();
        }
        for (let i = 0; i < FX1.sunMotes; i++) {
          const rise = (tick * (0.5 + 0.3 * unit(i, 60)) + unit(i, 61) * H) % (H + 80);
          ctx.globalAlpha = base * (0.25 + 0.35 * Math.sin(tick / 10 + i * 2) ** 2);
          drawSpark(unit(i, 62) * W + 14 * Math.sin(tick / 25 + i), H - rise + 20, 12 + 10 * unit(i, 63));
        }
        glowDrawn = 0;
        weather.melting.forEach(eachMelt);
      } else if (weather.strikes.size > 0) {
        weather.strikes.forEach(eachStrike);
      }
      ctx.restore();
    },
    flash(ctx, weather) {
      if (weather.strikes.size === 0) return;
      base = ctx.globalAlpha;
      wTick = weather.tick;
      flashPeak = 0;
      weather.strikes.forEach(eachFlash);
      if (flashPeak <= 0) return;
      ctx.save();
      ctx.globalAlpha = base * flashPeak;
      ctx.fillStyle = "#fffae3";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    bossDraw(ctx, world, camera, alpha) {
      var _a, _b, _c, _d;
      const thunder = (_a = world.arena) == null ? void 0 : _a.boss;
      if (!thunder || thunder.id !== "thunder_cloud") return;
      boss.update(world, thunder);
      if (thunder.exited) return;
      base = ctx.globalAlpha;
      c = ctx;
      const tick = world.tick + alpha;
      const bx = (thunder.px + (thunder.x - thunder.px) * alpha) * SX2;
      const by = (thunder.py + (thunder.y - thunder.py) * alpha - camera) * SY2;
      ctx.save();
      const wind = windUpGlow(boss.windUpTick < 0 ? -1 : tick - boss.windUpTick, tick);
      const bolt2 = ((_b = thunder.boltAge) != null ? _b : -1) >= 0 && ((_c = thunder.boltAge) != null ? _c : 0) < WEATHER.bossBolt.warningTicks ? 0.6 * smooth(((_d = thunder.boltAge) != null ? _d : 0) / WEATHER.bossBolt.warningTicks) : 0;
      if (wind > 0 || bolt2 > 0) {
        ctx.globalAlpha = base * Math.max(wind, bolt2);
        ctx.drawImage(bolt2 > wind ? warm : cool, bx - 110, by - 80, 220, 170);
      }
      const age = tick - boss.hitTick;
      if (age >= 0 && age < FX1.hitTicks) {
        const radius = hitRadius(age), fade = hitAlpha(age);
        for (let i = 0; i < FX1.hitSparks; i++) {
          const angle2 = (i + unit(i, 70) * 0.5) * (Math.PI * 2 / FX1.hitSparks);
          ctx.globalAlpha = base * fade;
          drawSpark(bx + Math.cos(angle2) * radius * 1.2, by + Math.sin(angle2) * radius * 0.9, 26 + 10 * unit(i, 71));
        }
      }
      ctx.restore();
    }
  };
}

// minigame/src/side1/wind.ts
function drawWind(ctx, images, tick, width, height) {
  const { interval, warningTicks, duration } = WEATHER.wind;
  const cycle = Math.floor((tick + warningTicks) / interval);
  const age = tick - cycle * interval;
  if (cycle < 1 || age >= duration + 20) return;
  const warning = age < 0;
  const fade = warning ? 1 + age / warningTicks : Math.min(1, (duration + 20 - age) / 20);
  if (fade <= 0) return;
  const eased = fade * fade * (3 - 2 * fade);
  ctx.save();
  const opacity = ctx.globalAlpha;
  if (cycle % 2 === 0) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  for (let layer = 0; layer < (warning ? 1 : 2); layer++) {
    const band = images[layer];
    const travel = width + band.width;
    ctx.globalAlpha = opacity * eased * (layer ? 0.74 : 0.46);
    for (let i = 0; i < 4; i++) {
      const offset = (i * 233 + (age + warningTicks) * (layer ? 24 : 12)) % travel;
      const x = offset * (warning ? fade : 1) - band.width;
      ctx.drawImage(band, x, height * (0.08 + 0.23 * i + layer * 0.09));
    }
  }
  if (!warning) {
    ctx.globalAlpha = opacity * eased * 0.85;
    for (let i = 0; i < 8; i++) {
      const item = images[2 + i % 3];
      const x = (i * 173 + age * (16 + i % 5)) % (width + 64) - 32;
      const y = height * (i + 0.6) / 8 + 15 * Math.sin(age / 9 + i);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + age * (i % 2 ? 0.06 : -0.045));
      ctx.drawImage(item, -item.width / 2, -item.height / 2);
      ctx.restore();
    }
  }
  ctx.restore();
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

// minigame/src/core/weatherHook.ts
var factory = null;
function registerWeather(create3) {
  factory = create3;
}

// minigame/src/side1/weather.ts
function isWindCloud(type) {
  return type === OBJECT.platform || type === OBJECT.vanish || type === OBJECT.spring || type === OBJECT.thinCloud;
}
var Weather = class _Weather {
  constructor(options) {
    this.tick = 0;
    this.gust = null;
    this.rainClouds = /* @__PURE__ */ new Map();
    this.melting = /* @__PURE__ */ new Map();
    this.strikes = /* @__PURE__ */ new Map();
    this.splash = null;
    this.lightningTicks = 0;
    this.lastCloud = null;
    this.windOrigins = /* @__PURE__ */ new Map();
    this.options = options;
  }
  /** A lost life rebuilds the level weather from its options (dry clouds, first gust again). */
  restart() {
    return new _Weather(this.options);
  }
  eligible(cloud) {
    var _a;
    return !cloud.consumed && cloud.param >= 0 && cloud.y <= ((_a = this.options.aboveY) != null ? _a : Infinity);
  }
  visible(cloud, camera) {
    const { width, height } = objectBox(cloud.type);
    return cloud.x < VIEW && cloud.x + width > 0 && cloud.y < camera + VIEW && cloud.y + height > camera;
  }
  springFlicker(cloud) {
    var _a;
    const elapsed = this.tick - ((_a = this.strikes.get(cloud)) != null ? _a : Infinity);
    return elapsed >= WEATHER.lightning.springTicks - WEATHER.lightning.flickerTicks && elapsed < WEATHER.lightning.springTicks;
  }
  land(cloud) {
    var _a;
    if (this.options.mode === "rain") {
      if (this.rainClouds.has(cloud)) {
        this.lastCloud = cloud;
      } else if (cloud.type === OBJECT.platform && this.eligible(cloud)) {
        this.lastCloud = cloud;
        this.rainClouds.set(cloud, { baseY: cloud.y, depth: 0 });
      } else {
        this.lastCloud = null;
      }
      if (this.lastCloud) this.splash = { x: cloud.x + objectBox(cloud.type).width / 2, y: cloud.y, tick: this.tick };
    } else if (this.options.mode === "sun" && cloud.type === OBJECT.thinCloud && this.eligible(cloud)) {
      const { meltTicks } = WEATHER.sun;
      this.melting.set(cloud, Math.min((_a = this.melting.get(cloud)) != null ? _a : meltTicks, meltTicks));
    }
  }
  step(objects, camera, random, playerY = camera + VIEW) {
    this.tick++;
    const { mode } = this.options;
    if (mode === "rain") this.stepRain();
    if (mode === "sun") this.stepSun(objects, camera);
    if (mode === "wind" || mode === "windLightning") this.stepWind(objects);
    if (mode === "lightning" || mode === "windLightning") this.stepLightning(objects, camera, random, playerY);
  }
  stop() {
    var _a;
    for (const [cloud, rain] of this.rainClouds) cloud.py = cloud.y = rain.baseY;
    for (const [cloud, originalX] of this.windOrigins) {
      cloud.px = cloud.x = (_a = cloud.patrolX) != null ? _a : originalX;
      delete cloud.patrolX;
    }
    for (const cloud of this.strikes.keys()) {
      if (cloud.type !== OBJECT.spring) continue;
      cloud.type = OBJECT.platform;
      cloud.pressed = 0;
    }
    this.rainClouds.clear();
    this.windOrigins.clear();
    this.strikes.clear();
    this.melting.clear();
    this.gust = this.lastCloud = null;
    this.splash = null;
  }
  stepRain() {
    var _a;
    const { sink, recover } = WEATHER.rain;
    const maxDepth = (_a = this.options.rainSinkMax) != null ? _a : WEATHER.rain.maxDepth;
    for (const [cloud, rain] of this.rainClouds) {
      if (cloud.consumed) {
        this.rainClouds.delete(cloud);
        if (this.lastCloud === cloud) this.lastCloud = null;
        continue;
      }
      const change = cloud === this.lastCloud ? sink : -recover;
      rain.depth = Math.max(0, Math.min(maxDepth, Math.round((rain.depth + change) * 10) / 10));
      cloud.y = rain.baseY + rain.depth;
      if (rain.depth === 0) this.rainClouds.delete(cloud);
    }
  }
  stepSun(objects, camera) {
    const { exposureTicks, meltTicks } = WEATHER.sun;
    for (const [cloud, remaining] of this.melting) {
      if (cloud.consumed || remaining === 1) {
        cloud.consumed = true;
        this.melting.delete(cloud);
      } else this.melting.set(cloud, remaining - 1);
    }
    for (const cloud of objects) {
      if (cloud.type === OBJECT.thinCloud && this.eligible(cloud) && !this.melting.has(cloud) && this.visible(cloud, camera)) {
        this.melting.set(cloud, exposureTicks + meltTicks);
      }
    }
  }
  stepWind(objects) {
    var _a;
    const { interval, duration, warningTicks, speed } = WEATHER.wind;
    const cycle = Math.floor(this.tick / interval);
    const phase = this.tick % interval;
    const active = cycle > 0 && phase < duration;
    const warning = phase >= interval - warningTicks;
    const direction = (cycle + Number(warning)) % 2 === 1 ? 1 : -1;
    this.gust = active || warning ? { direction, warning } : null;
    if (!active) return;
    for (const cloud of objects) {
      if (!isWindCloud(cloud.type) || !this.eligible(cloud)) continue;
      if (!this.windOrigins.has(cloud)) this.windOrigins.set(cloud, cloud.x);
      if (cloud.param > 0) (_a = cloud.patrolX) != null ? _a : cloud.patrolX = cloud.x;
      cloud.x += direction * speed;
      const width = objectBox(cloud.type).width;
      if (cloud.x > VIEW || cloud.x < -width) {
        cloud.x += (cloud.x > VIEW ? -1 : 1) * (VIEW + width);
        cloud.px = cloud.x;
      }
    }
  }
  stepLightning(objects, camera, random, playerY) {
    var _a, _b;
    const { interval, warningTicks, springTicks } = WEATHER.lightning;
    for (const [cloud, strikeAt] of this.strikes) {
      if (cloud.consumed || this.tick === strikeAt + springTicks) {
        if (cloud.type === OBJECT.spring) {
          cloud.type = OBJECT.platform;
          cloud.pressed = 0;
        }
        this.strikes.delete(cloud);
      } else if (this.tick === strikeAt) {
        cloud.type = OBJECT.spring;
        cloud.sink = 0;
      }
    }
    if (this.lightningTicks === 0 && playerY >= ((_a = this.options.lightningAboveY) != null ? _a : Infinity)) return;
    if (++this.lightningTicks % interval !== 0 || playerY >= ((_b = this.options.lightningAboveY) != null ? _b : Infinity)) return;
    const above = [], remaining = [];
    for (const cloud of objects) {
      if (cloud.type !== OBJECT.platform || !this.eligible(cloud) || this.strikes.has(cloud) || !this.visible(cloud, camera)) continue;
      const pool = cloud.y >= playerY - VIEW && cloud.y < playerY ? above : remaining;
      pool.push(cloud);
    }
    for (let i = 0; i < 2; i++) {
      const pool = above.length ? above : remaining;
      if (!pool.length) break;
      const index = Math.floor(random() * pool.length);
      this.strikes.set(pool[index], this.tick + warningTicks);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
  }
};
registerWeather((options) => new Weather(options));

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

// minigame/src/core/boss/registry.ts
var SIDE_BOSS_TYPES = /* @__PURE__ */ new Map();
function registerBossType(id, create3) {
  SIDE_BOSS_TYPES.set(id, create3);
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
function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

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

// minigame/src/side1/thunderCloud.ts
var WeatherShot = class extends Projectile {
  constructor(x, y, direction, difficulty) {
    super(x, y, difficulty);
    this.frame = 0;
    this.radius = LIGHTNING_RADIUS;
    this.kind = direction === 0 ? "raindrop" : "whirlwind";
    const edge = VIEW + LIGHTNING_RADIUS;
    const speed = LIGHTNING_SPEED * DIFFICULTY[difficulty].projectileSpeed;
    this.motion.aim(
      direction === 0 ? x : direction < 0 ? -LIGHTNING_RADIUS : edge,
      direction === 0 ? edge : y,
      speed
    );
  }
  update() {
    return this.motion.step();
  }
};
var PhaseWeather = class extends Weather {
  constructor() {
    super(...arguments);
    this.remaining = WEATHER.bossGrace;
  }
  step(objects, camera, random, playerY = camera + VIEW) {
    if (this.remaining > 0) {
      this.remaining--;
      return;
    }
    super.step(objects, camera, random, playerY);
  }
};
var POSES = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] }
  },
  frames: [{ boxes: [[[-27, -41, 39, 40]]] }, { boxes: [[[-27, -42, 38, 41]]] }, { boxes: [] }],
  groups: { 0: "body" }
};
registerBossPoses("thunder_cloud", POSES);
var ThunderCloud = class extends HorizontalBoss {
  constructor(difficulty = "normal") {
    super("thunder_cloud", 32, difficulty);
    this.ownsWeather = true;
    this.framesByAction = true;
    this.arenaFocus = [60, 0];
    this.displayName = "\u96F7\u96E8\u4E91";
    this.activePhase = 0;
    this.rainTimer = null;
    this.boltX = 0;
    this.boltAge = -1;
  }
  get phaseNumber() {
    if (this.hp <= 0) return 0;
    if (this.hp * 3 <= this.maxHp) return 3;
    return this.hp * 3 <= this.maxHp * 2 ? 2 : 1;
  }
  get rainWarning() {
    return this.rainTimer !== null && this.rainTimer <= WEATHER.bossRain.warningTicks;
  }
  syncWeather(world) {
    var _a;
    const phase = this.phaseNumber;
    if (phase === this.activePhase) return;
    (_a = world.weather) == null ? void 0 : _a.stop();
    world.weather = phase ? new PhaseWeather(phase === 1 ? { mode: "rain", rainSinkMax: 20 } : { mode: phase === 2 ? "wind" : "lightning" }) : null;
    this.activePhase = phase;
    this.boltAge = -1;
    this.rainTimer = null;
    this.play("idle");
  }
  onPatrol(world) {
    var _a, _b;
    if (this.activePhase !== 1 || !((_a = world.weather) == null ? void 0 : _a.tick)) return;
    const { minWait, maxWait, warningTicks } = WEATHER.bossRain;
    (_b = this.rainTimer) != null ? _b : this.rainTimer = randomInt(world.random, this.wait(minWait), this.wait(maxWait)) + warningTicks;
    if (--this.rainTimer === warningTicks) this.play("attack");
  }
  update(world) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.update(world);
    if (this.rainTimer === 0) {
      for (const offset of [0, -WEATHER.bossRain.spread, WEATHER.bossRain.spread]) {
        this.projectiles.push(new WeatherShot(this.x + offset, this.y, 0, this.difficulty));
      }
      this.rainTimer = null;
      this.play("idle");
    }
    const weather = world.weather;
    if (this.activePhase === 3 && weather && weather.tick > 0) {
      if (weather.tick % this.wait(WEATHER.bossBolt.interval) === 0) {
        this.boltX = world.player.x;
        this.boltAge = 0;
      } else if (this.boltAge >= 0) {
        this.boltAge++;
        if (this.boltAge >= WEATHER.bossBolt.warningTicks + LIGHTNING_ANIMATION.frames * LIGHTNING_ANIMATION.ticks_per_frame) {
          this.boltAge = -1;
        }
      }
    }
    if (this.activePhase !== 2 || !(weather == null ? void 0 : weather.gust)) return;
    const tick = weather.tick % WEATHER.wind.interval;
    if (tick === WEATHER.wind.interval - WEATHER.wind.warningTicks) this.play("attack");
    else if (!weather.gust.warning && (tick === 0 || tick === WEATHER.bossWind.secondTick)) {
      const y = this.y + (tick === 0 ? 0 : WEATHER.bossWind.lowerOffset);
      this.projectiles.push(new WeatherShot(this.x, y, weather.gust.direction, this.difficulty));
      this.play("idle");
    }
  }
  collide(world) {
    if (super.collide(world)) return true;
    const player = world.player;
    if (this.boltAge !== WEATHER.bossBolt.warningTicks || !this.canReceiveContact(player)) return false;
    const distance = Math.abs(player.x - this.boltX) * BOSS_PIXELS_X;
    if (distance > WEATHER.bossBolt.radiusPx * DIFFICULTY[this.difficulty].hazardBox) return false;
    hurt(world);
    return true;
  }
  onHit(world) {
    this.syncWeather(world);
  }
  updateDefeat(world, age) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
};
registerBossType("thunder_cloud", ThunderCloud);

// minigame/src/side1/render.ts
var W2 = 768;
var H2 = 1024;
var SX3 = W2 / VIEW;
var SY3 = H2 / VIEW;
function drawWeather(ctx, art, weather, camera, alpha, fx2) {
  var _a;
  if (camera >= ((_a = weather.options.aboveY) != null ? _a : Infinity)) return;
  const tick = weather.tick + alpha;
  const { mode } = weather.options;
  ctx.save();
  if (mode === "rain") {
    ctx.fillStyle = "rgba(23,30,62,0.24)";
    ctx.fillRect(0, 0, W2, H2);
    for (let layer = 0; !fx2 && layer < 2; layer++) {
      ctx.strokeStyle = layer ? "#d2efff88" : "#769bc999";
      ctx.lineWidth = layer ? 4 : 2;
      ctx.beginPath();
      for (let i = 0; i < (layer ? 56 : 100); i++) {
        const x = (i * 107 + layer * 61 + 21 - tick * layer + W2 * 1e4) % W2;
        const y = (i * 127 + tick * (14 + 15 * layer + i % 4)) % H2;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8 - layer * 7, y + 29 + layer * 23);
      }
      ctx.stroke();
    }
    const splash = weather.splash;
    if (!fx2 && splash && tick - splash.tick < 7) {
      const t = tick - splash.tick;
      ctx.fillStyle = "#e5f7ff";
      ctx.globalAlpha *= 1 - t / 7;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(
          splash.x * SX3 + i * (8 + 3 * t),
          (splash.y - camera) * SY3 - t * (9 - t),
          3 + Math.abs(i) % 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha /= 1 - t / 7;
    }
  } else if (mode === "sun" && !fx2) {
    const light = ctx.createRadialGradient(W2, 0, 18, W2, 0, W2);
    light.addColorStop(0, "#fff2a492");
    light.addColorStop(1, "#fff2a400");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W2, H2);
    ctx.strokeStyle = "#fff6ce55";
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const y = H2 * 0.4 + i * 118;
      const ripple = Math.sin(tick / 12 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W2 * 0.3, y - ripple, W2 * 0.7, y + ripple, W2, y);
      ctx.stroke();
    }
  }
  if (mode === "wind" || mode === "windLightning") drawWind(ctx, art.windImages, tick, W2, H2);
  fx2 == null ? void 0 : fx2.draw(ctx, weather, camera, tick);
  let flash = false;
  if (!fx2) for (const [cloud, strikeAt] of weather.strikes) {
    if (weather.tick < strikeAt) continue;
    const x = (cloud.x + objectBox(cloud.type).width / 2) * SX3, y = (cloud.y - camera) * SY3;
    const struck = weather.tick === strikeAt;
    ctx.strokeStyle = "#ffeb87";
    ctx.lineWidth = struck ? 10 : 3;
    ctx.beginPath();
    if (struck) {
      flash = true;
      ctx.moveTo(x - 32, 0);
      ctx.lineTo(x + 26, y * 0.35);
      ctx.lineTo(x - 18, y * 0.65);
      ctx.lineTo(x, y);
    } else for (let i = 0; i < 5; i++) {
      const sx = x - 82 + (i * 47 + tick * 11) % 164;
      const sy = y - 15 + i % 2 * 59;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 7, sy - 11);
      ctx.lineTo(sx + 12, sy - 7);
      ctx.lineTo(sx + 17, sy - 14);
    }
    ctx.stroke();
  }
  ctx.restore();
  return flash;
}
function drawWeatherCloud(ctx, art, obj, weather, x, y) {
  var _a, _b, _c;
  if (obj.type === OBJECT.thinCloud) {
    const remaining = (_a = weather == null ? void 0 : weather.melting.get(obj)) != null ? _a : Infinity;
    ctx.save();
    if (remaining <= WEATHER.sun.meltTicks) {
      ctx.shadowColor = `rgba(255,64,47,${1 - remaining / 25})`;
      ctx.shadowBlur = 12;
    }
    art.sprite(ctx, "plat_thin", x, y);
    ctx.restore();
    return true;
  }
  if (!weather || obj.type !== OBJECT.platform) return false;
  const rain = (_c = (_b = weather.rainClouds.get(obj)) == null ? void 0 : _b.depth) != null ? _c : 0;
  const strikeAt = weather.strikes.get(obj);
  if (strikeAt !== void 0 && weather.tick < strikeAt && weather.tick % 4 < 2) {
    art.sprite(ctx, "plat_normal", x, y, void 0, void 0, [255, 202, 69]);
    return true;
  }
  if (rain > 0) {
    const frame = obj.param > 0 ? "plat_move" : "plat_normal";
    art.sprite(ctx, frame, x, y);
    ctx.save();
    ctx.globalAlpha *= rain / WEATHER.rain.maxDepth;
    art.sprite(ctx, frame, x, y, void 0, void 0, "wet");
    ctx.restore();
    return true;
  }
  return false;
}
function drawStormBolt(ctx, x0, y0, x1, y1, width, jitter, seed, segs = 10, forks = true) {
  const pts = [[x0, y0]];
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const off = (Math.sin(seed * 13.7 + i * 5.3) * 0.78 + (i % 2 === 0 ? 0.45 : -0.45)) * jitter;
    pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
  }
  pts.push([x1, y1]);
  const strokePath = () => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    if (forks && segs >= 6) {
      for (const idx of [3, 6]) {
        if (idx >= pts.length - 1) continue;
        const [fx2, fy] = pts[idx];
        const side = (idx + Math.floor(seed)) % 2 === 0 ? 1 : -1;
        const fx1 = fx2 + side * (jitter * 1.15);
        const fy1 = fy + 58;
        ctx.moveTo(fx2, fy);
        ctx.lineTo(fx1, fy1);
        ctx.lineTo(fx1 + side * (jitter * 0.65), fy1 + 48);
      }
    }
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(76, 130, 255, 0.76)";
  ctx.lineWidth = width + 11;
  strokePath();
  ctx.strokeStyle = "#ffe34d";
  ctx.lineWidth = width + 4;
  strokePath();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2.4, width * 0.52);
  strokePath();
}
function drawThunderWarnings(ctx, art, boss, camera, alpha) {
  if (boss.exited) return;
  const bx = (boss.px + (boss.x - boss.px) * alpha) * W2 / VIEW;
  const by = (boss.py + (boss.y - boss.py) * alpha - camera) * H2 / VIEW;
  if (boss.boltAge >= 0) {
    const column = boss.boltX * W2 / VIEW;
    const floor = H2 - 18;
    const elapsed = boss.boltAge - WEATHER.bossBolt.warningTicks;
    const t = boss.boltAge + alpha;
    ctx.save();
    if (elapsed < 0) {
      const charge = Math.max(0, Math.min(1, t / WEATHER.bossBolt.warningTicks));
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.95) ** 2;
      const halfCol = 44 - 10 * charge;
      ctx.globalAlpha *= (0.12 + 0.16 * charge) * pulse;
      ctx.fillStyle = "#5a9bff";
      ctx.fillRect(column - halfCol, 0, halfCol * 2, H2);
      ctx.globalAlpha = 0.35 + 0.5 * charge * pulse;
      drawStormBolt(ctx, column, 0, column, floor, 2.5 + 2 * charge, 14 + 8 * charge, Math.floor(t * 0.8), 9, false);
      ctx.globalAlpha = 0.5 + 0.45 * charge;
      ctx.strokeStyle = "rgba(76, 130, 255, 0.75)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(column, floor, 42 * (1.2 - 0.35 * charge), 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      const total = LIGHTNING_ANIMATION.frames * LIGHTNING_ANIMATION.ticks_per_frame;
      const life = Math.max(0, 1 - elapsed / Math.max(1, total));
      const flicker = elapsed % 2 === 0 ? 1 : 0.78;
      ctx.globalAlpha *= 0.28 * life * flicker;
      ctx.fillStyle = "#76b4ff";
      ctx.fillRect(column - 56, 0, 112, H2);
      ctx.globalAlpha = Math.min(1, (0.55 + 0.45 * life) * flicker);
      const seed = Math.floor(t * 1.4);
      drawStormBolt(ctx, column, -12, column, floor, 10 * (0.65 + 0.35 * life), 24, seed, 11, true);
      ctx.globalAlpha *= 0.72;
      drawStormBolt(ctx, column + (seed % 2 ? 12 : -12), -12, column, floor, 4.5, 32, seed + 19, 8, false);
      const ringR = 30 + (1 - life) * 58;
      ctx.globalAlpha = 0.85 * life;
      ctx.strokeStyle = "rgba(76, 130, 255, 0.8)";
      ctx.lineWidth = 8 * life + 2;
      ctx.beginPath();
      ctx.ellipse(column, floor, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3.5 * life + 1.5;
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + seed * 0.7;
        const d = 18 + (1 - life) * 52 + i % 2 * 14;
        ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#ffe34d";
        ctx.beginPath();
        ctx.arc(column + Math.cos(a) * d, floor + Math.sin(a) * d * 0.32 - 8, 4.5 * life + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (boss.rainWarning) art.sprite(ctx, "boss_shot_raindrop_0", bx, by + 18, 34);
}
function weatherHooks(world, fx2) {
  let lightningFlash = false;
  return {
    drawBackdrop(ctx, art, _world, camera, alpha) {
      lightningFlash = !!world.weather && !!drawWeather(ctx, art, world.weather, camera, alpha, fx2());
    },
    drawCloud(ctx, art, obj, x, y) {
      return (!!world.weather || obj.type === OBJECT.thinCloud) && drawWeatherCloud(ctx, art, obj, world.weather, x, y);
    },
    cloudHighlight(obj) {
      const weather = world.weather;
      return !!(weather == null ? void 0 : weather.springFlicker(obj)) && weather.tick % 4 < 2;
    },
    drawBeforeBoss(ctx, art, _world, camera, alpha) {
      var _a;
      const boss = (_a = world.arena) == null ? void 0 : _a.boss;
      if (boss instanceof ThunderCloud) drawThunderWarnings(ctx, art, boss, camera, alpha);
    },
    drawAfterBoss(ctx, _art, _world, camera, alpha) {
      var _a;
      (_a = fx2()) == null ? void 0 : _a.bossDraw(ctx, world, camera, alpha);
    },
    drawOverlay(ctx) {
      var _a;
      if (world.weather) (_a = fx2()) == null ? void 0 : _a.flash(ctx, world.weather);
      if (lightningFlash) {
        ctx.fillStyle = "#fffae38c";
        ctx.fillRect(0, 0, W2, H2);
      }
    }
  };
}

// minigame/src/side1/index.ts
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
  return level.kind === "boss" ? ThunderCloud : null;
}
function attach(world, level, context) {
  if (level.weather) world.weather = new Weather(level.weather);
  const hooks = weatherHooks(world, () => fx);
  let prevWarn = false;
  let prevMelting = /* @__PURE__ */ new Set();
  let lastZapTick = -1;
  world.sideMod = {
    ...hooks,
    stepAfter(w) {
      var _a, _b;
      (_a = hooks.stepAfter) == null ? void 0 : _a.call(hooks, w);
      const wt = w.weather;
      const playFx = context == null ? void 0 : context.playSideFx;
      if (!wt || !playFx) return;
      const warn = Boolean((_b = wt.gust) == null ? void 0 : _b.warning);
      if (warn && !prevWarn) playFx("s1_wind", 0.72);
      prevWarn = warn;
      let melted = false;
      for (const obj of prevMelting) {
        if (!wt.melting.has(obj) && obj.consumed) {
          melted = true;
          break;
        }
      }
      if (melted) playFx("s1_melt", 0.78);
      prevMelting = new Set(wt.melting.keys());
      if (wt.tick !== lastZapTick) {
        for (const strikeAt of wt.strikes.values()) {
          if (strikeAt === wt.tick) {
            lastZapTick = wt.tick;
            playFx("s1_zap", 0.85);
            break;
          }
        }
      }
    }
  };
}
