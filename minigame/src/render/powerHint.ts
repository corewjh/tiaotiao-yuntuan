import { CHARACTER_POWERS } from "../scenes/characterIntro.ts";
import { bannerMotion, bannerTravel, POWER_BANNER, POWER_HINT, powerBannerLayout, powerBannerTransform, powerGlowAlpha } from "../scenes/powerHint.ts";
import type { PowerHint } from "../scenes/powerHint.ts";
import type { Artwork } from "./artwork.ts";
import { text } from "./renderer.ts";
import { cachedGradient, fxCount } from "./celebration.ts";
import { getSkinPack } from "./skinPack.ts";

const POWER_COLORS = ["164,232,255", "255,142,196", "186,167,255", "255,225,125", "186,194,236"] as const;
const TRAIL_ALPHA = [0.35, 0.22, 0.12, 0.06] as const;
const FULL_QUALITY = { reduced: false, slow: 0 } as const;

export function drawPowerGlow(ctx: CanvasRenderingContext2D, hint: Readonly<PowerHint>, remaining: number,
                               width: number, height: number) {
  const alpha = powerGlowAlpha(remaining, hint.glowElapsed ?? hint.elapsed);
  if (alpha <= 0) return;
  const edge = Math.min(POWER_HINT.glowWidth, width * 0.05);
  const rgb = POWER_COLORS[hint.character];
  const strips = [
    { rect: [0, 0, width, edge], gradient: [0, 0, 0, edge] },
    { rect: [0, height - edge, width, edge], gradient: [0, height, 0, height - edge] },
    { rect: [0, 0, edge, height], gradient: [0, 0, edge, 0] },
    { rect: [width - edge, 0, edge, height], gradient: [width, 0, width - edge, 0] },
  ];
  ctx.save(); ctx.globalAlpha = alpha;
  for (const [index, strip] of strips.entries()) {
    const gradient = cachedGradient(ctx, `power:${index}:${width}:${height}:${rgb}`, () => {
      const [x0, y0, x1, y1] = strip.gradient;
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(${rgb},0.7)`); g.addColorStop(1, `rgba(${rgb},0)`);
      return g;
    });
    ctx.fillStyle = gradient;
    const [x, y, w, h] = strip.rect;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

export function powerBannerParticleCount(hint: Readonly<PowerHint>) {
  const phase = powerBannerTransform(hint.elapsed).phase, quality = hint.quality ?? FULL_QUALITY;
  return phase === "done" ? 0 : phase === "hold" ? fxCount(6, quality) : fxCount(4, quality) + fxCount(6, quality);
}

// [本作] TODO(verify): fx_ribbon plate, 4 ghosts, 6 speed lines and stars, ±4 px portrait sway.
// [本作] TODO(verify): M2.8f F10. The hold shine is a 450 ms glint followed by a 750 ms rest.
export const BANNER_SHINE = { sweep: 450, period: 1200 } as const;
export function drawPowerBanner(ctx: CanvasRenderingContext2D, art: Artwork, hint: Readonly<PowerHint>,
                                  box: ReturnType<typeof powerBannerLayout> = powerBannerLayout(),
                                  view?: { x: number; width: number }) {
  const travel = bannerTravel(box, view);
  const transform = powerBannerTransform(hint.elapsed, travel);
  if (transform.phase === "done") return;
  const quality = hint.quality ?? FULL_QUALITY, moving = transform.phase !== "hold";
  const holdTime = Math.max(0, hint.elapsed - POWER_HINT.entrance);
  const bob = moving ? 0 : Math.sin(holdTime / 320) * 4;
  const portraitX = -box.w / 2 + 84;
  const motion = moving ? bannerMotion(hint.elapsed, travel) : null;
  ctx.save(); ctx.translate(box.x + box.w / 2 + transform.x, box.y + box.h / 2);
  ctx.scale(transform.scale, transform.scale);
  if (motion && motion.speed > 0.01) {
    ctx.save(); ctx.globalAlpha = transform.alpha * 0.6 * motion.speed;
    ctx.strokeStyle = `rgb(${POWER_COLORS[hint.character]})`;
    const lines = fxCount(6, quality);
    for (let i = 0; i < lines; i++) {
      const fullIndex = quality.reduced ? i * 2 : i, y = -55 + fullIndex * 22;
      const end = -box.w / 2 - 24 - Math.sin(hint.elapsed / 45 + i) * 14;
      ctx.lineWidth = 2 + fullIndex % 3;
      ctx.beginPath(); ctx.moveTo(end - (80 + fullIndex * 24) * motion.speed, y); ctx.lineTo(end, y); ctx.stroke();
    }
    ctx.restore();
    for (let i = fxCount(4, quality) - 1; i >= 0; i--) {
      ctx.save(); ctx.translate(motion.ghosts[i], 0); ctx.globalAlpha = TRAIL_ALPHA[i] * transform.alpha * motion.speed;
      art.sprite(ctx, "fx_ribbon", 0, 0, box.w, box.h);
      art.sprite(ctx, `ui_char_${hint.character}`, portraitX, 0, 84); ctx.restore();
    }
  }
  ctx.globalAlpha = transform.alpha;
  art.sprite(ctx, "fx_ribbon", 0, 0, box.w, box.h);
  art.sprite(ctx, `ui_char_${hint.character}`, portraitX, bob, 84);
  const sp = getSkinPack(), sm = sp ? sp.meta(hint.skin) : undefined;
  text(ctx, `无敌！${sm && sm.shortName ? sm.shortName : CHARACTER_POWERS[hint.character].short}`, 50, 0, 43);
  if (!moving) {
    const count = fxCount(6, quality);
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2;
      ctx.save(); ctx.globalAlpha = (0.5 + Math.sin(holdTime / 140 + i) * 0.4) * transform.alpha;
      art.sprite(ctx, "fx_star_0", portraitX + Math.cos(angle) * 54, bob + Math.sin(angle) * 48, 10 + i % 3 * 3);
      ctx.restore();
    }
    const glint = holdTime % BANNER_SHINE.period;
    if (glint < BANNER_SHINE.sweep) {
      const k = glint / BANNER_SHINE.sweep;
      ctx.save(); ctx.beginPath(); ctx.rect(-box.w / 2 + 140, -box.h / 2 + 8, box.w - 190, box.h - 16); ctx.clip();
      ctx.globalAlpha = 0.3 * Math.sin(k * Math.PI); ctx.fillStyle = "#FFFFFF";
      ctx.translate(-220 + k * 580, 0); ctx.rotate(-0.3);
      ctx.fillRect(-14, -70, 28, 140); ctx.restore();
    }
  }
  ctx.restore();
}
