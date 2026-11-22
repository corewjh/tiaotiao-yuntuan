// M3.2b 外传 2「重力翻转」特效（[本作]，参数全部 TODO(verify)，GAME_RULES §16 / DEV_SPEC M3.2b §2）。
// 位置、透明度只由模拟 tick 和世界状态算出（同 render/wind.ts）：没有 Math.random，每帧不分配对象。
import { FLIP, OBJECT } from "../core/constants.ts";
import type { StageObject, World } from "../core/types.ts";

const W = 768, H = 1024, SX = W / 128, SY = H / 128;
export const FX2 = {
  tintMax: 0.16, tintTicks: 12,
  rippleTicks: 20, rippleStart: 24, rippleSpan: 330, rippleAlpha: 0.72,
  flashTicks: 6, flashMax: 0.15,
  arrowTicks: 8, cloudGlowTicks: 10,
  warnTicks: 40, warnBlinks: 2,
  motes: 10, streaks: 6, speedLines: 6, maxClouds: 4,
  flowBase: 3, flowPerVy: 0.45,
} as const;
// Upper bound for the drawImage calls of one frame (checked by tests; the spec allows 40).
export const FX2_MAX_DRAWS = FX2.motes + FX2.streaks + FX2.speedLines + 1 + 2 + FX2.maxClouds * 2;

let base = 1; // caller's globalAlpha at hook entry (scene fades multiply into every effect)
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const unit = (i: number, salt: number) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;

// ---- pure curves (all take ticks since the event) ----
/** Indigo sky overlay level 0..1: fades over 12 ticks from `from` to the level of the new gravity. */
export function tintLevel(from: number, direction: 1 | -1, age: number) {
  const target = direction === -1 ? 1 : 0;
  return from + (target - from) * smooth(age / FX2.tintTicks);
}
export function rippleRadius(age: number) {
  const t = clamp(age / FX2.rippleTicks);
  return FX2.rippleStart + FX2.rippleSpan * (1 - (1 - t) ** 2);
}
export function rippleAlpha(age: number) {
  return age < 0 || age >= FX2.rippleTicks ? 0 : FX2.rippleAlpha * (1 - age / FX2.rippleTicks) ** 1.5;
}
export function flashAlpha(age: number) {
  return age < 0 || age >= FX2.flashTicks ? 0 : FX2.flashMax * (1 - age / FX2.flashTicks);
}
/** Vertical scale of the cloud arrow: starts mirrored (old gravity) and swings to the new direction. */
export function arrowScale(age: number, direction: 1 | -1) {
  return direction * (age >= FX2.arrowTicks ? 1 : -Math.cos(Math.PI * Math.max(0, age) / FX2.arrowTicks));
}
export function cloudGlow(age: number) {
  return age < 0 || age >= FX2.cloudGlowTicks ? 0 : 1 - age / FX2.cloudGlowTicks;
}
export function breath(tick: number, index: number) {
  return 0.5 + 0.5 * Math.sin(tick / 9 + index * 1.7);
}
/** Two blinks over the 40-tick warning: 0 → 1 → 0 → 1 → 0. */
export function warnBlink(age: number) {
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * FX2.warnBlinks * clamp(age / FX2.warnTicks));
}
export function flowSpeed(vy: number) { return FX2.flowBase + FX2.flowPerVy * Math.min(9, Math.abs(vy)); }
/** Direction airflow drifts in screen space: with gravity, reversed once a Boss warning starts. */
export function flowSign(direction: 1 | -1, warning: boolean) { return warning ? -direction : direction; }
const wrap = (x: number, span: number) => ((x % span) + span) % span;

interface FlipLike { direction: 1 | -1; gravityScale: number; switchAt: number | null }
interface BossLike { phaseNumber?: number; flipWarning?: boolean; exited?: boolean }

export class FlipFxState {
  private world: unknown = null;
  private player: unknown = null;
  private objects: unknown = null;
  private phase = 0;
  tick = 0;
  direction: 1 | -1 = 1;
  tintFrom = 0;
  flipTick = -1e9;
  pending = -1;
  trigger: StageObject | null = null;
  triggerTick = -1e9;
  warnTick = -1e9;
  warnAmount = 0;
  pulseAmount = 0;
  drift = 0;
  speed = 0;
  sign = 1;
  private synced = false;

  clear(direction: 1 | -1 = 1) {
    this.direction = direction;
    this.tintFrom = direction === -1 ? 1 : 0;
    this.flipTick = this.triggerTick = this.warnTick = -1e9;
    this.pending = -1;
    this.trigger = null;
    this.warnAmount = this.pulseAmount = this.drift = this.speed = 0;
    this.sign = direction;
  }

  tint(tick: number) { return tintLevel(this.tintFrom, this.direction, tick - this.flipTick); }
  /** Overall airflow visibility: inverted fall segments plus a Boss warning window. */
  flowAlpha(tick: number) { return Math.max(this.tint(tick) > 0.001 ? this.tint(tick) : 0, this.warnAmount * 0.8); }

  /** Idempotent per tick: render hooks may call it several times a frame. Returns false when the world has no flip. */
  update(world: Readonly<World>) {
    const flip = world.player.flip as unknown as FlipLike | undefined;
    if (!flip) { this.world = null; return false; }
    const boss = world.arena?.boss as unknown as BossLike | undefined;
    const phase = boss?.phaseNumber ?? 0;
    // New world, a revive (the player and objects are rebuilt), a rewind, or a Boss phase change (gravity reset): drop everything.
    if (world !== this.world || world.player !== this.player || world.objects !== this.objects
      || world.tick < this.tick || phase !== this.phase) {
      this.world = world; this.player = world.player; this.objects = world.objects; this.phase = phase;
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
    const fighting = boss && world.arena?.phase === "fight" && !boss.exited;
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

  private nearestFlipCloud(world: Readonly<World>) {
    let best: StageObject | null = null, distance = Infinity;
    const p = world.player;
    for (const obj of world.objects) {
      if (obj.type !== OBJECT.flipCloud || obj.consumed) continue;
      const d = Math.abs(obj.x + 23 - p.x) + Math.abs(obj.y - p.y);
      if (d < distance) { distance = d; best = obj; }
    }
    return best;
  }
}

export interface Side2Hooks {
  readonly textures: number;
  state: FlipFxState;
  /** Replaces the hard-switch indigo overlay of drawSky with a 12-tick fade. */
  sky(ctx: CanvasRenderingContext2D, world: Readonly<World>, width: number, height: number): void;
  /** Cloud pulse, trigger glow and arrow flip, plus the airflow; drawn over clouds, under the player. */
  behind(ctx: CanvasRenderingContext2D, world: Readonly<World>, camera: number, alpha: number): void;
  /** Warning bands, pulse speed lines, ripple and flash; drawn over the world, under the HUD. */
  front(ctx: CanvasRenderingContext2D, world: Readonly<World>, alpha: number, px: number, py: number): void;
}

export function create(images: readonly HTMLImageElement[]): Side2Hooks {
  const [ring, mote, streak, edge, chevron, glow] = images;
  const state = new FlipFxState();

  /** `offset` is the signed screen-space travel (positive = down); `sign` is the flow direction. */
  function lines(ctx: CanvasRenderingContext2D, count: number, offset: number, alpha: number, sign: number,
                 salt: number, lengthScale: number) {
    // Streak heads point up; mirror vertically when the flow runs downward so the head leads.
    ctx.save();
    if (sign > 0) { ctx.translate(0, H); ctx.scale(1, -1); }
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
      if (level <= 0.001) return;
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
        const cx = (obj.px + (obj.x - obj.px) * alpha + 23) * SX;
        const cy = (obj.py + (obj.y - obj.py) * alpha - camera) * SY + 24;
        if (cy < -80 || cy > H + 80) continue;
        const pulse = breath(tick, drawn);
        const lit = obj === state.trigger ? cloudGlow(tick - state.triggerTick) : 0;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = base * (Math.min(1, 0.14 + 0.1 * pulse + 0.75 * lit));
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
        // Pulse: fast lines pressed toward the gravity direction (drift has its own, slower accumulation).
        lines(ctx, FX2.speedLines, tick * 38 * state.direction, state.pulseAmount * 0.6, state.direction, 31, 1.6);
      }
      const age = tick - state.flipTick;
      if (age >= 0 && age < FX2.rippleTicks) {
        const radius = rippleRadius(age);
        ctx.globalAlpha = base * (rippleAlpha(age));
        ctx.drawImage(ring, px - radius, py - radius, radius * 2, radius * 2);
      }
      const flash = flashAlpha(age);
      if (flash > 0) {
        ctx.globalAlpha = base * (flash);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },
  };
}
