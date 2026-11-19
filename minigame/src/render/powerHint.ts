import { CHARACTER_POWERS } from "../scenes/characterIntro.ts";
import { POWER_BANNER, POWER_HINT, powerBannerTransform, powerGlowAlpha } from "../scenes/powerHint.ts";
import type { PowerHint } from "../scenes/powerHint.ts";
import type { Artwork } from "./artwork.ts";
import { text } from "./renderer.ts";

const POWER_COLORS = ["164,232,255", "255,142,196", "186,167,255", "255,225,125"] as const;

export function drawPowerGlow(ctx: CanvasRenderingContext2D, hint: Readonly<PowerHint>, remaining: number,
                               width: number, height: number) {
  const alpha = powerGlowAlpha(remaining, hint.elapsed);
  if (alpha <= 0) return;
  const edge = Math.min(POWER_HINT.glowWidth, width * 0.05);
  const rgb = POWER_COLORS[hint.character];
  const strips = [
    { rect: [0, 0, width, edge], gradient: [0, 0, 0, edge] },
    { rect: [0, height - edge, width, edge], gradient: [0, height, 0, height - edge] },
    { rect: [0, 0, edge, height], gradient: [0, 0, edge, 0] },
    { rect: [width - edge, 0, edge, height], gradient: [width, 0, width - edge, 0] },
  ];
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const strip of strips) {
    const [x0, y0, x1, y1] = strip.gradient;
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, `rgba(${rgb},0.7)`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gradient;
    const [x, y, w, h] = strip.rect;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

export function drawPowerBanner(ctx: CanvasRenderingContext2D, art: Artwork, hint: Readonly<PowerHint>) {
  if (hint.elapsed >= POWER_HINT.duration) return;
  const transform = powerBannerTransform(hint.elapsed);
  const box = POWER_BANNER;
  ctx.save();
  ctx.translate(box.x + box.w / 2 + transform.x, box.y + box.h / 2);
  ctx.scale(transform.scale, transform.scale);
  ctx.globalAlpha = transform.alpha;
  art.panel(ctx, -box.w / 2, -box.h / 2, box.w, box.h, "ui_btn_secondary");
  art.sprite(ctx, `ui_char_${hint.character}`, -box.w / 2 + 64, 0, 84);
  text(ctx, `无敌！${CHARACTER_POWERS[hint.character].short}`, 62, 0, 39);
  ctx.restore();
}
