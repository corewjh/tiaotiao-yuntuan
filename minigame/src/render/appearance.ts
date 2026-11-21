import type { Appearance } from "../core/shop.ts";
import type { CharacterId } from "../core/types.ts";
import type { Artwork } from "./artwork.ts";

type Trail = NonNullable<Appearance["trail"]>;
type Frame = NonNullable<Appearance["frame"]>;
const INK = "#171c44";

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius * 0.28, y - radius * 0.28);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x + radius * 0.28, y + radius * 0.28);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius * 0.28, y + radius * 0.28);
  ctx.lineTo(x - radius, y);
  ctx.lineTo(x - radius * 0.28, y - radius * 0.28);
  ctx.closePath();
}

export function drawJumpTrail(ctx: CanvasRenderingContext2D, trail: Trail, x: number, y: number,
                              dx: number, dy: number, age: number) {
  if (Math.hypot(dx, dy) < 2) return;
  ctx.save();
  const opacity = ctx.globalAlpha;
  const distance = Math.min(3.5, 110 / Math.hypot(dx, dy));
  for (let i = 0; i < 9; i++) {
    const phase = ((age / 4 + i / 9) % 1 + 1) % 1;
    const cx = x - dx * phase * distance + Math.sin(i * 3 + age / 6) * (4 + phase * 12);
    const cy = y - dy * phase * distance;
    const radius = 3 + (1 - phase) * 7;
    ctx.globalAlpha = opacity * (1 - phase) * 0.86;
    ctx.fillStyle = trail.colors[i % trail.colors.length];
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (trail.shape === "stars") sparkle(ctx, cx, cy, radius);
    else if (trail.shape === "rain") {
      ctx.moveTo(cx, cy - radius);
      ctx.quadraticCurveTo(cx + radius * 1.5, cy + radius, cx, cy + radius);
      ctx.quadraticCurveTo(cx - radius * 1.5, cy + radius, cx, cy - radius);
    } else ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPortraitFrame(ctx: CanvasRenderingContext2D, art: Artwork, frame: Frame,
                                 character: CharacterId, x: number, y: number, size: number) {
  ctx.save();
  ctx.lineWidth = size * 0.04;
  ctx.strokeStyle = INK;
  ctx.fillStyle = frame.border;
  ctx.beginPath();
  ctx.arc(x, y, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fffaf1";
  ctx.beginPath();
  ctx.arc(x, y, size * 0.39, 0, Math.PI * 2);
  ctx.fill();
  art.sprite(ctx, `ui_char_${character}`, x, y, size * 0.73);
  ctx.fillStyle = frame.accent;
  ctx.beginPath();
  sparkle(ctx, x + size * 0.35, y - size * 0.35, size * 0.15);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
