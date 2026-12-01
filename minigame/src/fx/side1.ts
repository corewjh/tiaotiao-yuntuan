// M3.2b 外传 1「天气」特效打磨（[本作]，参数全部 TODO(verify)，GAME_RULES §15 / DEV_SPEC M3.2b §1）。
// 打磨项：① 雨（锥形雨丝 + 落云水花）② 烈日（柔和光晕与热浪、云被晒的微光和火花）③ 雷（分叉闪电、多帧闪烁、余光、预警光晕）
// ④ Boss 雷雨云精（出招光晕、受击火花）。风只在 render/wind.ts 调了淡入淡出。
// 位置和透明度只由模拟 tick 和世界状态算出：没有 Math.random，每帧不分配对象（Map 用 forEach 回调，不建迭代器）。
import { OBJECT, VIEW, WEATHER } from "../core/constants.ts";
import type { StageObject, World } from "../core/types.ts";
import type { Weather } from "../core/weather.ts";

const W = 768, H = 1024, SX = W / VIEW, SY = H / VIEW;
export const FX1 = {
  rainFar: 18, rainNear: 10, rainSlant: 0.26,
  splashTicks: 9,
  glowStart: 47, meltTicks: WEATHER.sun.meltTicks, maxGlowClouds: 4, sunMotes: 6,
  boltTicks: 4, afterglowTicks: 12, flashTicks: 4, flashMax: 0.32, warnTicks: WEATHER.lightning.warningTicks,
  hitTicks: 14, hitSparks: 6, bossRainTicks: 16,
} as const;
// Per-hook worst case, summed per weather mode in FX1_MAX_DRAWS (spec: ≤ 40 new drawImage calls per frame).
export const FX1_DRAWS = {
  rain: FX1.rainFar + FX1.rainNear + 2,
  sun: 1 + FX1.sunMotes + FX1.maxGlowClouds * 4,
  lightning: 2 * 3,
  boss: 1 + FX1.hitSparks,
} as const;
export const FX1_MAX_DRAWS = Math.max(FX1_DRAWS.rain, FX1_DRAWS.sun, FX1_DRAWS.lightning) + FX1_DRAWS.boss;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const unit = (i: number, salt: number) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;

// ---- pure curves ----
/** Splash 0 → 1 over 9 ticks: [scale, alpha]. */
export function splashScale(age: number) { return 0.7 + 0.9 * clamp(age / FX1.splashTicks); }
export function splashAlpha(age: number) {
  return age < 0 || age >= FX1.splashTicks ? 0 : 0.95 * (1 - age / FX1.splashTicks) ** 1.4;
}
/** Warm glow on a thin cloud: ramps in over the exposure, full while melting; `remaining` is the melt countdown. */
export function meltGlow(remaining: number) {
  if (remaining > FX1.glowStart) return 0;
  return remaining <= FX1.meltTicks ? 1 : smooth((FX1.glowStart - remaining) / (FX1.glowStart - FX1.meltTicks));
}
/** Sparks rise from a melting cloud: progress 0..1 of the 17-tick melt. */
export function meltProgress(remaining: number) { return remaining > FX1.meltTicks ? 0 : 1 - remaining / FX1.meltTicks; }
/** Soft warning halo over the 20 ticks before a strike: gentle pulse, never above 0.5. */
export function warnGlow(untilStrike: number, tick: number) {
  if (untilStrike <= 0 || untilStrike > FX1.warnTicks) return 0;
  return 0.5 * smooth(1 - untilStrike / FX1.warnTicks) * (0.78 + 0.22 * Math.sin(tick * 0.8));
}
const BOLT_ALPHA = [1, 0.4, 0.85, 0.3] as const;
const BOLT_WIDTH = [9, 5, 7, 4] as const;
/** Two-bright-frames flicker over 4 ticks (bright, dim, bright, faint). */
export function boltAlpha(age: number) {
  return age < 0 || age >= FX1.boltTicks ? 0 : BOLT_ALPHA[Math.floor(age)];
}
export function boltWidth(age: number) { return BOLT_WIDTH[Math.min(FX1.boltTicks - 1, Math.max(0, Math.floor(age)))]; }
/** Afterglow of the struck cloud: starts at 0.8 and fades over 12 ticks. */
export function afterglow(age: number) {
  return age < 0 || age >= FX1.afterglowTicks ? 0 : 0.8 * (1 - age / FX1.afterglowTicks) ** 1.5;
}
/** Screen flash: 0.32 at the strike tick, gone after 4 ticks (the old flash was one full-strength tick). */
export function flashAlpha(age: number) {
  return age < 0 || age >= FX1.flashTicks ? 0 : FX1.flashMax * (1 - age / FX1.flashTicks);
}
export function hitRadius(age: number) { return 18 + 70 * (1 - (1 - clamp(age / FX1.hitTicks)) ** 2); }
export function hitAlpha(age: number) { return age < 0 || age >= FX1.hitTicks ? 0 : 1 - age / FX1.hitTicks; }
/** Boss rain wind-up: glow grows over the 16 warning ticks. */
export function windUpGlow(age: number, tick: number) {
  return age < 0 ? 0 : 0.55 * smooth(age / FX1.bossRainTicks) * (0.8 + 0.2 * Math.sin(tick));
}

interface BossLike {
  id?: string; hp: number; exited?: boolean; x: number; y: number; px: number; py: number;
  rainWarning?: boolean; boltAge?: number; boltX?: number;
}

/** Observes the Boss (hp drops, wind-up start); reset whenever the Boss or the world is rebuilt. */
export class BossFxState {
  private world: unknown = null;
  private boss: unknown = null;
  private tick = 0;
  hp = 0;
  hitTick = -1e9;
  windUpTick = -1e9;
  boltTick = -1e9;

  clear() { this.hitTick = this.windUpTick = this.boltTick = -1e9; }

  update(world: Readonly<World>, boss: BossLike) {
    if (world !== this.world || boss !== this.boss || world.tick < this.tick) {
      this.world = world; this.boss = boss; this.hp = boss.hp; this.clear();
    }
    this.tick = world.tick;
    if (boss.hp < this.hp) this.hitTick = world.tick;
    this.hp = boss.hp;
    if (boss.rainWarning) { if (this.windUpTick < 0) this.windUpTick = world.tick; } else this.windUpTick = -1e9;
    if ((boss.boltAge ?? -1) === 0) this.boltTick = world.tick;
  }
}

export interface Side1Hooks {
  readonly textures: number;
  readonly boss: BossFxState;
  /** Rain streaks and splash, sun light and shimmer and cloud glow, lightning halo / bolt / afterglow. Drawn behind the clouds. */
  draw(ctx: CanvasRenderingContext2D, weather: Weather, camera: number, tick: number): void;
  /** Soft multi-tick lightning flash over the world. */
  flash(ctx: CanvasRenderingContext2D, weather: Weather): void;
  /** Thunder-cloud Boss wind-up halo and hit sparks. */
  bossDraw(ctx: CanvasRenderingContext2D, world: Readonly<World>, camera: number, alpha: number): void;
}

export function create(images: readonly HTMLImageElement[]): Side1Hooks {
  const [rainFar, rainNear, splash, warm, cool, spark] = images;
  const boss = new BossFxState();
  // Mutable draw context for Map.forEach callbacks (created once, so frames allocate nothing).
  let base = 1, c: CanvasRenderingContext2D, cam = 0, now = 0, wTick = 0, glowDrawn = 0, flashPeak = 0;

  function drawSpark(x: number, y: number, size: number) {
    c.drawImage(spark, x - size / 2, y - size / 2, size, size);
  }

  const eachMelt = (remaining: number, cloud: StageObject) => {
    if (glowDrawn >= FX1.maxGlowClouds || cloud.consumed) return;
    const glow = meltGlow(remaining);
    const x = (cloud.x + 23) * SX, y = (cloud.y - cam) * SY + 28;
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

  const eachStrike = (strikeAt: number, cloud: StageObject) => {
    const x = (cloud.x + 23) * SX, top = (cloud.y - cam) * SY;
    const untilStrike = strikeAt - wTick;
    const warn = warnGlow(untilStrike, now);
    if (warn > 0) {
      c.globalAlpha = base * (warn);
      c.drawImage(cool, x - 90, top - 40, 180, 130);
    }
    const age = wTick - strikeAt;
    if (age < 0) return;
    const after = afterglow(age);
    if (after > 0) {
      c.globalAlpha = base * (after);
      c.drawImage(cool, x - 110, top - 50, 220, 150);
      c.globalAlpha = base * (after * 0.9);
      drawSpark(x + 30, top - 8 - age * 3, 30);
      drawSpark(x - 40, top + 4 - age * 2, 22);
    }
    const alpha = boltAlpha(age);
    if (alpha <= 0) return;
    bolt(x, top, alpha, boltWidth(age), Math.floor(cloud.x * 10));
  };

  /** Amen-style 3-layer jagged branching bolt (electric blue halo + vivid gold core + crisp white arc) + impact ring. */
  function bolt(x: number, bottom: number, alpha: number, width: number, seed: number) {
    const steps = 8;
    const pts: [number, number][] = [[x + (unit(0, seed) - 0.5) * 64, -20]];
    for (let i = 1; i <= steps; i++) {
      const y = -20 + (bottom + 20) * i / steps;
      const px = i === steps ? x : x + (unit(i, seed) - 0.5) * 68 * (1 - i / steps * 0.75);
      pts.push([px, y]);
    }
    const drawPath = () => {
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      for (const [idx, side] of [[3, 1], [5, -1]] as const) {
        const [fx, fy] = pts[idx];
        c.moveTo(fx, fy);
        c.lineTo(fx + side * 28, fy + 38);
        c.lineTo(fx + side * 22, fy + 58);
        c.lineTo(fx + side * 52, fy + 94);
      }
      c.stroke();
    };
    c.lineCap = "round";
    c.lineJoin = "round";
    const layers: [string, number, number][] = [
      ["rgba(76, 130, 255, 0.76)", width * 2.4 + 6, alpha * 0.9],
      ["#ffe34d", width * 1.3 + 2, alpha],
      ["#ffffff", Math.max(2.2, width * 0.52), alpha],
    ];
    for (const [color, lw, a] of layers) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.globalAlpha = base * a;
      drawPath();
    }
    // Electric impact shock ring at struck cloud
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

  const eachFlash = (strikeAt: number) => {
    flashPeak = Math.max(flashPeak, flashAlpha(wTick - strikeAt));
  };

  return {
    textures: images.length,
    boss,
    draw(ctx, weather, camera, tick) {
      base = ctx.globalAlpha; c = ctx; cam = camera; now = tick; wTick = weather.tick;
      const mode = weather.options.mode;
      ctx.save();
      if (mode === "rain") {
        // Tapered streaks, head leading downhill: far layer small and faint, near layer long and bright.
        // Each streak is tilted by the slant and drifts left as it falls so it travels along its own length.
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
            ctx.drawImage(splash, s.x * SX - w / 2, (s.y - camera) * SY - h + 6, w, h);
          }
        }
      } else if (mode === "sun") {
        // Soft light from the top-right corner instead of a per-frame gradient, plus gentle shimmer.
        ctx.globalAlpha = base * (0.5);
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
      ctx.globalAlpha = base * (flashPeak);
      ctx.fillStyle = "#fffae3";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    bossDraw(ctx, world, camera, alpha) {
      const thunder = world.arena?.boss as unknown as BossLike | undefined;
      if (!thunder || thunder.id !== "thunder_cloud") return;
      boss.update(world, thunder);
      if (thunder.exited) return;
      base = ctx.globalAlpha;
      c = ctx;
      const tick = world.tick + alpha;
      const bx = (thunder.px + (thunder.x - thunder.px) * alpha) * SX;
      const by = (thunder.py + (thunder.y - thunder.py) * alpha - camera) * SY;
      ctx.save();
      const wind = windUpGlow(boss.windUpTick < 0 ? -1 : tick - boss.windUpTick, tick);
      const bolt = (thunder.boltAge ?? -1) >= 0 && (thunder.boltAge ?? 0) < WEATHER.bossBolt.warningTicks
        ? 0.6 * smooth((thunder.boltAge ?? 0) / WEATHER.bossBolt.warningTicks) : 0;
      if (wind > 0 || bolt > 0) {
        ctx.globalAlpha = base * (Math.max(wind, bolt));
        ctx.drawImage(bolt > wind ? warm : cool, bx - 110, by - 80, 220, 170);
      }
      const age = tick - boss.hitTick;
      if (age >= 0 && age < FX1.hitTicks) {
        const radius = hitRadius(age), fade = hitAlpha(age);
        for (let i = 0; i < FX1.hitSparks; i++) {
          const angle = (i + unit(i, 70) * 0.5) * (Math.PI * 2 / FX1.hitSparks);
          ctx.globalAlpha = base * (fade);
          drawSpark(bx + Math.cos(angle) * radius * 1.2, by + Math.sin(angle) * radius * 0.9, 26 + 10 * unit(i, 71));
        }
      }
      ctx.restore();
    },
  };
}
