import type { Settlement } from "../core/types.ts";
import { RESULT_FX } from "../scenes/resultFx.ts";
import type { ResultFx } from "../scenes/resultFx.ts";
import { CELEBRATION, CHEER_LEAD, resultCheerPose, resultFireworks } from "../scenes/resultCelebration.ts";
import type { Firework, ResultLayout } from "../scenes/resultCelebration.ts";
import type { Artwork } from "./artwork.ts";
import { drawCrowns, text } from "./renderer.ts";
import { drawCheer } from "./victory.ts";
import { drawConfetti, drawSun, FX_COLORS, fxCount, noise } from "./celebration.ts";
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

function drawFirework(ctx: CanvasRenderingContext2D, burst: Firework, fx: Readonly<ResultFx>) {
  const count = fxCount(burst.count, fx.quality), seconds = (fx.time - burst.at) / 1000;
  const point = (i: number, t: number) => {
    const angle = i * Math.PI * 2 / count, radius = (200 + noise(i + burst.at) * 100) * t * (1 - 0.3 * t);
    return { x: burst.x + Math.cos(angle) * radius, y: burst.y + Math.sin(angle) * radius + 50 * t * t };
  };
  ctx.save(); ctx.globalAlpha = (1 - seconds * 1000 / CELEBRATION.fireworkLife) * 0.8;
  ctx.strokeStyle = ctx.fillStyle = FX_COLORS[burst.color]; ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const p = point(i, seconds), previous = point(i, Math.max(0, seconds - 0.032));
    ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, 2 + i % 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawResultBackdrop(ctx: CanvasRenderingContext2D, fx: Readonly<ResultFx>, view: FxViewport, layout: ResultLayout) {
  ctx.save(); clipOutsidePanel(ctx, view, layout);
  for (const burst of resultFireworks(fx)) drawFirework(ctx, burst, fx);
  const opening = fx.time < CELEBRATION.rainOpening;
  const count = fxCount(opening ? CELEBRATION.particles : CELEBRATION.rainLoop, fx.quality);
  for (let i = 0; i < count; i++) {
    const x = (noise(i + fx.seed) * view.width + Math.sin(fx.time / 700 + i) * 22 + view.width) % view.width + view.x;
    const y = opening ? view.y - 12 - noise(i + 30) * 130 + fx.time / 3000 * (view.height + 180)
      : view.y - 20 + ((fx.time - 3000) * 0.035 + i / count * view.height) % (view.height + 40);
    drawConfetti(ctx, i, x, y, fx.time / 1000, opening ? 0.75 : 0.4);
  }
  ctx.restore();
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
  drawCheer(ctx, art, fx.character, resultCheerPose(fx.time + CHEER_LEAD), layout.character.x, layout.character.y, CELEBRATION.characterWidth);
}

export function drawResultNumber(ctx: CanvasRenderingContext2D, label: string, y: number, size: number, layout: ResultLayout) {
  ctx.save(); ctx.font = `bold ${size}px sans-serif`;
  const measured = ctx.measureText(label).width;
  text(ctx, label, layout.valueX, y, size * Math.min(1, layout.valueWidth / Math.max(1, measured)));
  ctx.restore();
}

export function crownScale(age: number) {
  const t = Math.max(0, Math.min(1, age / RESULT_FX.crownInterval));
  return t < 0.55 ? t / 0.55 * RESULT_FX.crownPeak
    : RESULT_FX.crownPeak - (t - 0.55) / 0.45 * (RESULT_FX.crownPeak - 1);
}

export function drawResultCrowns(ctx: CanvasRenderingContext2D, art: Artwork, fx: Readonly<ResultFx>,
                                  score: Readonly<Settlement>, x: number, y: number) {
  ctx.save(); ctx.beginPath(); ctx.rect(x - 124, y - 24, 248, 48); ctx.clip();
  for (const burst of resultFireworks(fx, score, y).filter(burst => burst.crown)) drawFirework(ctx, burst, fx);
  ctx.restore();
  drawCrowns(ctx, art, 0, x, y, 64);
  for (let slot = 0; slot < score.crowns; slot++) {
    const age = fx.crownTime - slot * RESULT_FX.crownInterval;
    if (age < 0) continue;
    const cx = x + (slot - 1) * 64 * 1.18;
    const scale = fx.skipped ? 1 : crownScale(age);
    const breath = !fx.skipped && score.crowns === 3 && age > RESULT_FX.crownInterval
      ? 1 + Math.sin(fx.time / 380) * 0.025 : 1;
    art.sprite(ctx, "ui_crown_on", cx, y, 64 * scale * breath);
    if (fx.skipped || age >= RESULT_FX.crownInterval) continue;
    const t = age / RESULT_FX.crownInterval;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 136, y - 30, 272, 60); ctx.clip();
    ctx.globalAlpha = (1 - t) * 0.55;
    art.sprite(ctx, "player_inv", cx, y + 45, 80 + t * 70);
    const count = fxCount(RESULT_FX.stars, fx.quality);
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      art.sprite(ctx, "fx_star_0", cx + Math.cos(angle) * (30 + t * 48),
        y + Math.sin(angle) * (22 + t * 38), 10 + i % 3 * 3);
    }
    ctx.restore();
  }
  const flashAge = fx.crownTime - (3 - 1) * RESULT_FX.crownInterval;
  if (!fx.skipped && score.crowns === 3 && flashAge >= 0 && flashAge < RESULT_FX.flash) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 136, y - 30, 272, 60); ctx.clip();
    ctx.globalAlpha = 0.45 * (1 - flashAge / RESULT_FX.flash);
    art.sprite(ctx, "player_inv", x, y + 100, 240);
    ctx.restore();
  }
}
