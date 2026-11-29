// M3.8 Boss presentation controller (Blocks 73–74: entry & defeat FX).
// Purely visual: never mutates boss.x/y, world.camera, hitboxes, or logic frame counts.
import type { Boss } from "../core/boss/boss.ts";
import type { World, WorldSound } from "../core/types.ts";
import type { Artwork } from "../render/artwork.ts";
import type { BossFx, BossSpriteTransform } from "../render/bossFx.ts";
import { BOSS_FX } from "./constants.ts";
import {
  clamp01,
  computeBannerCenterX,
  computeCameraShakeOffset,
  computeDefeatTransform,
  computeEntryHealthRatio,
  computeEntryRayAlpha,
  computeEntryTransform,
  computeEntryVignetteAlpha,
  easeOutQuad,
  fitBannerFontSize,
  NEUTRAL_TRANSFORM,
  shouldTriggerBurst,
} from "./math.ts";

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  age: number;
  life: number;
  kind: "cloud" | "star";
  color: string;
  rotation: number;
  vRot: number;
}

export interface FxShockwave {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
  lineWidth: number;
  color: string;
}

export interface FxRadialRays {
  x: number;
  y: number;
  age: number;
  duration: number;
  count: number;
  maxLength: number;
  angleOffset: number;
}

const SX = BOSS_FX.designWidth / BOSS_FX.viewUnits;
const SY = BOSS_FX.designHeight / BOSS_FX.viewUnits;

function bossAnchorScreen(boss: Readonly<Boss>, camera: number, alpha: number) {
  return {
    x: (boss.px + (boss.x - boss.px) * alpha) * SX,
    y: (boss.py + (boss.y - boss.py) * alpha - camera) * SY,
  };
}

function bossCenterScreen(art: Artwork, boss: Readonly<Boss>, camera: number, alpha: number) {
  const anchor = bossAnchorScreen(boss, camera, alpha);
  const key = `boss_${boss.id}_${boss.animation.action === "hurt" ? "hurt" : boss.framesByAction ? boss.animation.action : "idle_0"}`;
  const fallbackKey = `boss_${boss.id}_hurt`;
  const metrics = art.spriteMetrics?.(key) ?? art.spriteMetrics?.(fallbackKey);
  if (!metrics) return { anchorX: anchor.x, anchorY: anchor.y, cx: anchor.x, cy: anchor.y - 80, topY: anchor.y - 160, offsetX: 0, offsetY: -80 };
  return {
    anchorX: anchor.x,
    anchorY: anchor.y,
    cx: anchor.x + metrics.offsetX,
    cy: anchor.y + metrics.offsetY,
    topY: anchor.y + metrics.topY,
    offsetX: metrics.offsetX,
    offsetY: metrics.offsetY,
  };
}

function effectiveDefeatAge(boss: Readonly<Boss>): number | null {
  if (boss.defeatAge !== null) return boss.defeatAge;
  return boss.hp === 0 ? 0 : null;
}

function drawCloudParticle(ctx: CanvasRenderingContext2D, p: FxParticle, alpha: number) {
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

export function drawFivePointStar(ctx: CanvasRenderingContext2D, x: number, y: number, outerR: number,
                                  innerR: number, rotation: number, fill: string, stroke?: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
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

export class BossFxController implements BossFx {
  particles: FxParticle[] = [];
  shockwaves: FxShockwave[] = [];
  impactRays: FxRadialRays | null = null;
  whiteFlashRemaining = 0;
  bursted = false;
  burstAtDefeatAge: number | null = null;
  private shakeRemaining = 0;
  private shakeDuration = 0;
  private shakeAmplitude = 0;
  private shakeTick = 0;
  private fightActive = false;
  private lastArenaFrames = -1;
  private entryShockwaveFired = false;
  private defeatStarted = false;
  private lastCenterOffset = { x: 0, y: -80 };
  private rngState = 0x51a7c3d1;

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

  private nextRand(): number {
    this.rngState = (Math.imul(this.rngState, 1664525) + 1013904223) >>> 0;
    return this.rngState / 0x100000000;
  }

  triggerShake(frames: number, amplitude: number) {
    if (amplitude >= this.shakeAmplitude || this.shakeRemaining <= 0) {
      this.shakeRemaining = frames;
      this.shakeDuration = frames;
      this.shakeAmplitude = amplitude;
    }
  }

  spawnParticle(p: FxParticle) {
    if (this.particles.length >= BOSS_FX.maxParticles) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private spawnEntryCloudBurst(anchorX: number, anchorY: number) {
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
        vRot: 0,
      });
    }
  }

  private spawnFloatTrailParticle(cx: number, cy: number, index: number) {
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
      vRot: (this.nextRand() - 0.5) * 0.25,
    });
  }

  private spawnDefeatBurst(cx: number, cy: number) {
    const d = BOSS_FX.defeat;
    for (let i = 0; i < d.burstParticleCount; i++) {
      const angle = (i / d.burstParticleCount) * Math.PI * 2 + (this.nextRand() - 0.5) * 0.28;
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
        color: isStar ? (i % 4 === 0 ? "#ffd76a" : "#fff5b8") : "#ffffff",
        rotation: this.nextRand() * Math.PI * 2,
        vRot: (this.nextRand() - 0.5) * 0.35,
      });
    }
    this.shockwaves.push({
      x: cx,
      y: cy,
      age: 0,
      duration: d.burstShockwaveDuration,
      maxRadius: BOSS_FX.designWidth * d.burstShockwaveMaxRadiusRatio,
      lineWidth: d.burstShockwaveLineWidth,
      color: d.burstShockwaveColor,
    });
    this.whiteFlashRemaining = Math.min(d.burstWhiteFlashFrames, BOSS_FX.maxSingleFlashFrames);
    this.triggerShake(d.burstShakeFrames, d.burstShakeAmplitude);
  }

  onTick(world: Readonly<World>): readonly WorldSound[] {
    const sounds: WorldSound[] = [];
    const arena = world.arena;
    if (!arena || arena.phase !== "fight" || !arena.boss) {
      if (this.fightActive) this.reset();
      return sounds;
    }
    // Detect fresh fight entry or checkpoint re-entry (arena.frames restarted).
    if (!this.fightActive || arena.frames < this.lastArenaFrames) {
      this.reset();
      this.fightActive = true;
    }
    this.lastArenaFrames = arena.frames;

    // Advance active particles, shockwaves, impact rays, white flash, and camera shake.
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

    // Block 73 item 4: Shockwave ring + 12 cloud particles + 6-frame camera shake + enemy_hit at fight frame 8.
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
        color: e.shockwaveColor,
      });
      this.spawnEntryCloudBurst(anchor.x, anchor.y);
      this.triggerShake(e.shakeFrames, e.shakeAmplitude);
      sounds.push("enemy_hit");
    }

    // Block 74: Defeat sequence (freeze-hit -> stun -> float -> burst).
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
          angleOffset: this.nextRand() * Math.PI * 2,
        };
        this.triggerShake(d.freezeShakeFrames, d.freezeShakeAmplitude);
        sounds.push("enemy_hit");
      }

      if (!this.bursted) {
        const inverted = world.player.flip?.direction === -1;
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

  cameraShake(alpha: number): { readonly dx: number; readonly dy: number } | null {
    if (this.shakeRemaining <= 0) return null;
    const remaining = Math.max(0, this.shakeRemaining - alpha);
    return computeCameraShakeOffset(remaining, this.shakeDuration, this.shakeAmplitude, this.shakeTick);
  }

  healthRatio(world: Readonly<World>, boss: Readonly<Boss>, alpha: number): number | undefined {
    const arena = world.arena;
    if (!arena || arena.phase !== "fight") return undefined;
    return computeEntryHealthRatio(arena.frames + alpha, boss.hp, boss.maxHp);
  }

  spriteTransform(boss: Readonly<Boss>, world?: Readonly<World>, alpha = 0): BossSpriteTransform {
    const arena = world?.arena;
    if (!arena || arena.phase !== "fight") return NEUTRAL_TRANSFORM;
    const defeatAge = effectiveDefeatAge(boss);
    if (defeatAge !== null) {
      return computeDefeatTransform(defeatAge + alpha, this.bursted);
    }
    return computeEntryTransform(arena.frames + alpha, arena.presentDuringClimb);
  }

  drawBack(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, alpha: number) {
    const arena = world.arena;
    const boss = arena?.boss;
    if (!arena || arena.phase !== "fight" || !boss) return;
    const center = bossCenterScreen(art, boss, camera, alpha);
    this.lastCenterOffset = { x: center.offsetX, y: center.offsetY };
    const frame = arena.frames + alpha;

    // 1. Entry Vignette (radial gradient, padded for camera shake).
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

    // 2. Rotating soft light rays behind Boss center.
    const rayAlpha = computeEntryRayAlpha(frame);
    if (rayAlpha > 0 && !this.bursted) {
      const { rayCount, rayDegPerSec, rayHalfAngleRad, rayLength } = BOSS_FX.entry;
      const rot = frame * (BOSS_FX.tickMs / 1000) * (rayDegPerSec * Math.PI / 180);
      ctx.save();
      ctx.translate(center.cx, center.cy);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, rayLength);
      grad.addColorStop(0, `rgba(255, 242, 212, ${rayAlpha})`);
      grad.addColorStop(0.55, `rgba(255, 242, 212, ${rayAlpha * 0.45})`);
      grad.addColorStop(1, "rgba(255, 242, 212, 0)");
      ctx.fillStyle = grad;
      for (let i = 0; i < rayCount; i++) {
        const a = (i * Math.PI * 2) / rayCount;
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

  private drawNameBanner(ctx: CanvasRenderingContext2D, art: Artwork, boss: Readonly<Boss>, frame: number) {
    const pose = computeBannerCenterX(frame);
    if (!pose) return;
    const e = BOSS_FX.entry;
    const name = boss.displayName ?? BOSS_FX.mainNames[boss.id] ?? boss.id;
    const iconKey = `ui_boss_icon_${boss.id}`;
    const hasIcon = Boolean(art.hasSprite?.(iconKey));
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

  private drawImpactRays(ctx: CanvasRenderingContext2D, rays: FxRadialRays, alpha: number) {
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
      const a = rays.angleOffset + (i * Math.PI * 2) / rays.count;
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

  private drawDizzyStars(ctx: CanvasRenderingContext2D, art: Artwork, boss: Readonly<Boss>, camera: number,
                         alpha: number, defeatAge: number) {
    const d = BOSS_FX.defeat;
    if (this.bursted || defeatAge < d.stunStartFrame || defeatAge > d.stunEndFrame) return;
    const center = bossCenterScreen(art, boss, camera, alpha);
    const orbitY = Math.max(40, center.topY - 12);
    const elapsedSec = (defeatAge + alpha - d.stunStartFrame) * (BOSS_FX.tickMs / 1000);
    const phase = (elapsedSec / d.stunOrbitPeriodSec) * Math.PI * 2;
    for (let i = 0; i < d.stunStarCount; i++) {
      const a = phase + (i * Math.PI * 2) / d.stunStarCount;
      const sx = center.cx + Math.cos(a) * d.stunOrbitRadiusX;
      const sy = orbitY + Math.sin(a) * d.stunOrbitRadiusY;
      const depthScale = 0.8 + 0.25 * Math.sin(a);
      drawFivePointStar(ctx, sx, sy, d.stunStarRadius * depthScale, d.stunStarRadius * 0.45 * depthScale,
        a * 0.5, d.stunStarColor, d.stunStarStroke);
    }
  }

  drawFront(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, alpha: number) {
    const arena = world.arena;
    const boss = arena?.boss;
    if (!arena || arena.phase !== "fight" || !boss) return;

    // 1. Freeze-hit radial rays (10 white -> gold streaks)
    if (this.impactRays) {
      this.drawImpactRays(ctx, this.impactRays, alpha);
    }

    // 2. Dizzy orbiting stars above Boss head during stun struggle (defeatAge 3..30)
    const defeatAge = effectiveDefeatAge(boss);
    if (defeatAge !== null) {
      this.drawDizzyStars(ctx, art, boss, camera, alpha, defeatAge);
    }

    // 3. Shockwaves (entry white ring & defeat golden ring)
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

    // 4. Particles (cloud puffs and golden stars; hard capped <= 80)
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

    // 5. Entry slanted nameplate banner
    if (defeatAge === null) {
      this.drawNameBanner(ctx, art, boss, arena.frames + alpha);
    }

    // 6. Single-frame burst white flash (alpha <= 0.5, padded for camera shake)
    if (this.whiteFlashRemaining > 0) {
      const pad = 28;
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${BOSS_FX.defeat.burstWhiteFlashAlpha})`;
      ctx.fillRect(-pad, -pad, BOSS_FX.designWidth + pad * 2, BOSS_FX.designHeight + pad * 2);
      ctx.restore();
    }
  }
}
