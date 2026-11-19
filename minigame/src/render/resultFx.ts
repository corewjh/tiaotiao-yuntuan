import type { Settlement } from "../core/types.ts";
import { RESULT_FX } from "../scenes/resultFx.ts";
import type { ResultFx } from "../scenes/resultFx.ts";
import type { Artwork } from "./artwork.ts";
import { drawCrowns } from "./renderer.ts";

export function crownScale(age: number) {
  const t = Math.max(0, Math.min(1, age / RESULT_FX.crownInterval));
  return t < 0.55 ? t / 0.55 * RESULT_FX.crownPeak
    : RESULT_FX.crownPeak - (t - 0.55) / 0.45 * (RESULT_FX.crownPeak - 1);
}

export function drawResultCrowns(ctx: CanvasRenderingContext2D, art: Artwork, fx: Readonly<ResultFx>,
                                  score: Readonly<Settlement>, x: number, y: number) {
  drawCrowns(ctx, art, 0, x, y, 64);
  for (let slot = 0; slot < score.crowns; slot++) {
    const age = fx.crownTime - slot * RESULT_FX.crownInterval;
    if (!fx.rollingFinished || age < 0) continue;
    const cx = x + (slot - 1) * 64 * 1.18;
    const scale = fx.skipped ? 1 : crownScale(age);
    const breath = !fx.skipped && score.crowns === 3 && age > RESULT_FX.crownInterval
      ? 1 + Math.sin(fx.time / 380) * 0.025 : 1;
    art.sprite(ctx, "ui_crown_on", cx, y, 64 * scale * breath);
    if (fx.skipped || age >= RESULT_FX.crownInterval) continue;
    const t = age / RESULT_FX.crownInterval;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.55;
    art.sprite(ctx, "player_inv", cx, y + 45, 80 + t * 70);
    for (let i = 0; i < RESULT_FX.stars; i++) {
      const angle = i * Math.PI * 2 / RESULT_FX.stars;
      art.sprite(ctx, "fx_star_0", cx + Math.cos(angle) * (30 + t * 48),
        y + Math.sin(angle) * (22 + t * 38), 10 + i % 3 * 3);
    }
    ctx.restore();
  }
  const flashAge = fx.crownTime - (3 - 1) * RESULT_FX.crownInterval;
  if (!fx.skipped && score.crowns === 3 && flashAge >= 0 && flashAge < RESULT_FX.flash) {
    ctx.save();
    ctx.globalAlpha = 0.45 * (1 - flashAge / RESULT_FX.flash);
    art.sprite(ctx, "player_inv", x, y + 100, 240);
    ctx.restore();
  }
}
