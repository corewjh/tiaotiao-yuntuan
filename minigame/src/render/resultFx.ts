import { isScoreRolling } from "../core/score.ts";
import type { Settlement } from "../core/types.ts";
import { RESULT_FX } from "../scenes/resultFx.ts";
import type { ResultFx } from "../scenes/resultFx.ts";
import { CELEBRATION, CHEER_LEAD, resultCheerPose, resultFireworks } from "../scenes/resultCelebration.ts";
import type { Firework, ResultLayout } from "../scenes/resultCelebration.ts";
import type { Artwork } from "./artwork.ts";
import { drawCrowns, text } from "./renderer.ts";
import { drawCheer } from "./victory.ts";
import { cachedGradient, clamp01, drawConfetti, drawSun, easeOutBack, easeOutCubic, FX_COLORS, fxCount, noise } from "./celebration.ts";
import type { FxViewport } from "./celebration.ts";
export { CELEBRATION } from "../scenes/resultCelebration.ts";

function clipOutsidePanel(ctx: CanvasRenderingContext2D, view: FxViewport, layout: ResultLayout) {
  const p = layout.panel, right = view.x + view.width, bottom = view.y + view.height;
  ctx.beginPath();
  ctx.rect(view.x, view.y, view.width, Math.max(0, p.y - view.y));
  ctx.rect(view.x, p.y, Math.max(0, p.x - view.x), p.h);
  ctx.rect(p.x + p.w, p.y, Math.max(0, right - p.x - p.w), p.h);
  ctx.rect(view.x, p.y + p.h, view.width, Math.max(0, bottom - p.y - p.h));
  ctx.clip();
}

// [本作] TODO(verify): M2.8f F12. A 100 ms bloom at the burst centre, sparks that hold their alpha and
// shrink near the end, and one stroke + one fill per burst instead of two draw calls per spark.
export const FIREWORK_FLASH = 100;
function glowDisc(ctx: CanvasRenderingContext2D, key: string, rgb: string, x: number, y: number, rx: number, ry: number, alpha: number) {
  if (alpha <= 0 || rx <= 0 || ry <= 0) return;
  const glow = cachedGradient(ctx, `glow:${key}:${rgb}`, () => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${rgb},0.95)`); g.addColorStop(0.45, `rgba(${rgb},0.45)`); g.addColorStop(1, `rgba(${rgb},0)`);
    return g;
  });
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(rx, ry);
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
const hexRgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(",");

function drawFirework(ctx: CanvasRenderingContext2D, burst: Firework, fx: Readonly<ResultFx>) {
  const count = fxCount(burst.count, fx.quality), seconds = (fx.time - burst.at) / 1000;
  const life = clamp01(seconds * 1000 / CELEBRATION.fireworkLife), color = FX_COLORS[burst.color];
  const point = (i: number, t: number) => {
    const angle = i * Math.PI * 2 / count, radius = (200 + noise(i + burst.at) * 100) * t * (1 - 0.3 * t);
    return { x: burst.x + Math.cos(angle) * radius, y: burst.y + Math.sin(angle) * radius + 50 * t * t };
  };
  const bloom = (fx.time - burst.at) / FIREWORK_FLASH;
  if (bloom < 1) glowDisc(ctx, "spark", hexRgb(color), burst.x, burst.y, 30 + 22 * bloom, 30 + 22 * bloom, 1 - bloom);
  ctx.save(); ctx.globalAlpha = 0.85 * (1 - life ** 2.2);
  ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const p = point(i, seconds), previous = point(i, Math.max(0, seconds - 0.032));
    ctx.moveTo(previous.x, previous.y); ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.beginPath();
  const size = 1 - 0.5 * life;
  for (let i = 0; i < count; i++) {
    const p = point(i, seconds), r = (2 + i % 2) * size;
    ctx.moveTo(p.x + r, p.y); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

export function drawResultBackdrop(ctx: CanvasRenderingContext2D, fx: Readonly<ResultFx>, view: FxViewport, layout: ResultLayout) {
  ctx.save(); clipOutsidePanel(ctx, view, layout);
  for (const burst of resultFireworks(fx)) drawFirework(ctx, burst, fx);
  drawConfettiRain(ctx, fx, view);
  ctx.restore();
}

// [本作] TODO(verify): M2.8f F11. Opening pieces fall at their own speeds and sway, each leaving the
// bottom between 2.4 and 3.0 s; the slow loop pieces then fade in over 600 ms at spread positions,
// so the 40 -> 14 hand-off has no pop and the alpha never jumps. Counts per time are unchanged.
export const RAIN = { exitEarliest: 2400, loopFade: 600, loopSpeed: 0.035 } as const;
export function rainPiece(i: number, count: number, opening: boolean, fx: Pick<ResultFx, "time" | "seed">, view: FxViewport) {
  const sway = Math.sin(fx.time / (550 + noise(i + 61) * 400) + i) * (10 + noise(i + 71) * 20);
  const x = (noise(i + fx.seed) * view.width + sway + view.width) % view.width + view.x;
  if (opening) {
    const exit = RAIN.exitEarliest + noise(i + 51) * (CELEBRATION.rainOpening - RAIN.exitEarliest);
    const y = view.y - 12 - noise(i + 30) * 130 + fx.time / exit * (view.height + 180);
    return { x, y, alpha: fx.time < exit ? 0.75 : 0 };
  }
  const speed = RAIN.loopSpeed * (0.8 + 0.5 * noise(i + 91));
  const y = view.y - 20 + ((fx.time - CELEBRATION.rainOpening) * speed + i / count * view.height) % (view.height + 40);
  return { x, y, alpha: 0.4 * clamp01((fx.time - CELEBRATION.rainOpening) / RAIN.loopFade) };
}
function drawConfettiRain(ctx: CanvasRenderingContext2D, fx: Readonly<ResultFx>, view: FxViewport) {
  const opening = fx.time < CELEBRATION.rainOpening;
  const count = fxCount(opening ? CELEBRATION.particles : CELEBRATION.rainLoop, fx.quality);
  for (let i = 0; i < count; i++) {
    const piece = rainPiece(i, count, opening, fx, view);
    if (piece.alpha > 0) drawConfetti(ctx, i, piece.x, piece.y, fx.time / 1000, piece.alpha);
  }
}

export function drawResultTitle(ctx: CanvasRenderingContext2D, art: Artwork, fx: Readonly<ResultFx>, titleY: number, view: FxViewport) {
  ctx.save(); ctx.beginPath(); ctx.rect(view.x, view.y, view.width, Math.max(0, 207 - view.y)); ctx.clip();
  drawSun(ctx, 384, titleY, fx.time, 0.8, 0.35 / 0.55, false, 6); ctx.restore();
  art.sprite(ctx, "fx_ribbon", 384, titleY, 560, 120);
  art.sprite(ctx, "txt_clear", 384, titleY);
  drawResultShine(ctx, fx.time, titleY);
}

export function drawResultShine(ctx: CanvasRenderingContext2D, time: number, titleY: number) {
  ctx.save(); ctx.beginPath(); ctx.rect(284, titleY - 30, 200, 60); ctx.clip();
  ctx.globalAlpha = 0.22; ctx.fillStyle = "#ffffff";
  ctx.translate(180 + time % 2600 / 2600 * 420, titleY); ctx.rotate(-0.3);
  ctx.fillRect(-15, -45, 30, 90); ctx.restore();
}

export function drawResultCharacter(ctx: CanvasRenderingContext2D, art: Artwork, fx: Readonly<ResultFx>, layout: ResultLayout) {
  const { x, y, scale } = layout.character;
  const pose = resultCheerPose(fx.time + CHEER_LEAD);
  drawCheer(ctx, art, fx.character, { ...pose, lift: pose.lift * scale }, x, y, CELEBRATION.characterWidth * scale);
}

export const ROLL_COLOR = "#b8600f";
export function drawResultNumber(ctx: CanvasRenderingContext2D, label: string, y: number, size: number, layout: ResultLayout,
                                 scale = 1, color?: string) {
  ctx.save(); ctx.font = `bold ${size}px sans-serif`;
  const measured = ctx.measureText(label).width;
  text(ctx, label, layout.valueX, y, size * Math.min(1, layout.valueWidth / Math.max(1, measured)) * scale, color);
  ctx.restore();
}

// [本作] TODO(verify): M2.8f F13. Rolling values throb gently in amber; the total pops 1.3 -> 1 over
// 240 ms with one shine, and the hint fades in over 200 ms. Fast-forward shows the final state.
export const ROLL_FX = { pulse: 0.035, pop: 240, popPeak: 1.3, shine: 420, hintFade: 200 } as const;
export function rollPulse(time: number) { return 1 + ROLL_FX.pulse * (0.5 + 0.5 * Math.sin(time / 45)); }
export function totalPop(age: number) {
  return age >= ROLL_FX.pop ? 1 : ROLL_FX.popPeak - (ROLL_FX.popPeak - 1) * easeOutBack(age / ROLL_FX.pop, 2.2);
}
export function drawTotalShine(ctx: CanvasRenderingContext2D, age: number, y: number) {
  if (age < 0 || age >= ROLL_FX.shine) return;
  const t = age / ROLL_FX.shine;
  ctx.save(); ctx.beginPath(); ctx.rect(120, y - 32, 528, 64); ctx.clip();
  ctx.globalAlpha = 0.35 * Math.sin(t * Math.PI); ctx.fillStyle = "#ffffff";
  ctx.translate(100 + t * 580, y); ctx.rotate(-0.3); ctx.fillRect(-16, -50, 32, 100); ctx.restore();
}

// [本作] TODO(verify): M2.8f F8. Each crown drops 28 px and springs to ~1.3x with easeOutBack (peak at
// ~170 ms), lands at exactly 1 at 350 ms; a soft gold halo and a flattened star ring replace the
// clipped bubble sprite. While the total row is still hidden the effect band is taller.
export const CROWN_FX = { overshoot: 3.4, drop: 28, haloX: 70, haloY: 34 } as const;
export function crownScale(age: number) {
  const t = Math.max(0, Math.min(1, age / RESULT_FX.crownInterval));
  return t >= 1 ? 1 : Math.max(0, easeOutBack(t, CROWN_FX.overshoot));
}
export function crownDrop(age: number) {
  return -CROWN_FX.drop * (1 - easeOutCubic(age / (RESULT_FX.crownInterval * 0.5)));
}
export function crownBand(y: number, totalShown: boolean) {
  return totalShown ? { top: y - 30, bottom: y + 30 } : { top: y - 80, bottom: y + 60 };
}

export function drawResultCrowns(ctx: CanvasRenderingContext2D, art: Artwork, fx: Readonly<ResultFx>,
                                  score: Readonly<Settlement>, x: number, y: number) {
  const band = crownBand(y, !isScoreRolling(score)), bandHeight = band.bottom - band.top;
  const clipBand = (left: number, width: number) => { ctx.beginPath(); ctx.rect(left, band.top, width, bandHeight); ctx.clip(); };
  ctx.save(); clipBand(x - 124, 248);
  for (const burst of resultFireworks(fx, score, y).filter(burst => burst.crown)) drawFirework(ctx, burst, fx);
  ctx.restore();
  drawCrowns(ctx, art, 0, x, y, 64);
  for (let slot = 0; slot < score.crowns; slot++) {
    const age = fx.crownTime - slot * RESULT_FX.crownInterval;
    if (age < 0) continue;
    const cx = x + (slot - 1) * 64 * 1.18;
    const settled = fx.skipped || age >= RESULT_FX.crownInterval;
    const breath = score.crowns === 3 && (fx.skipped || age > RESULT_FX.crownInterval)
      ? 1 + Math.sin(fx.time / 380) * 0.025 : 1;
    if (!settled) {
      const t = age / RESULT_FX.crownInterval;
      ctx.save(); clipBand(x - 136, 272);
      glowDisc(ctx, "crown", "255,236,160", cx, y, CROWN_FX.haloX * (0.6 + t), CROWN_FX.haloY * (0.6 + t), 0.75 * (1 - t));
      const count = fxCount(RESULT_FX.stars, fx.quality);
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count;
        const sx = cx + Math.cos(angle) * (30 + t * 70), sy = y + Math.sin(angle) * (14 + t * 30);
        const edge = clamp01(Math.min(sy - band.top, band.bottom - sy) / 12);
        if (edge <= 0) continue;
        ctx.globalAlpha = (1 - t * t) * edge;
        art.sprite(ctx, "fx_star_0", sx, sy, 10 + i % 3 * 3);
      }
      ctx.restore();
    }
    const scale = settled ? breath : crownScale(age);
    const dy = settled ? 0 : crownDrop(age);
    ctx.save(); ctx.globalAlpha = settled ? 1 : clamp01(age / 60);
    art.sprite(ctx, "ui_crown_on", cx, y + dy, 64 * scale);
    ctx.restore();
  }
  const flashAge = fx.crownTime - (3 - 1) * RESULT_FX.crownInterval;
  if (!fx.skipped && score.crowns === 3 && flashAge >= 0 && flashAge < RESULT_FX.flash) {
    const k = flashAge / RESULT_FX.flash;
    ctx.save(); clipBand(x - 236, 472);
    glowDisc(ctx, "crown", "255,236,160", x, y, 190 * (0.7 + 0.3 * k), (bandHeight / 2) * (0.7 + 0.3 * k), 0.7 * (1 - k));
    ctx.restore();
  }
}
