import { LEVEL_UP, levelUpPulse, levelUpTextTransform } from "../scenes/levelUp.ts";
import type { LevelUpPresentation } from "../scenes/levelUp.ts";
import { hudRectsOverlap } from "../scenes/endlessHud.ts";
import type { HudRect } from "../scenes/endlessHud.ts";
import { cachedGradient } from "./celebration.ts";
import type { FxViewport } from "./celebration.ts";

export function clipOutsideCardColumn(ctx: CanvasRenderingContext2D, area: FxViewport, column: HudRect | null) {
  const { x, y, width, height } = area;
  const right = x + width, bottom = y + height;
  ctx.beginPath();
  if (!column || !hudRectsOverlap({ left: x, right, top: y, bottom }, column)) {
    ctx.rect(x, y, width, height);
  } else {
    const left = Math.max(x, column.left), top = Math.max(y, column.top);
    const innerRight = Math.min(right, column.right), innerBottom = Math.min(bottom, column.bottom);
    if (top > y) ctx.rect(x, y, width, top - y);
    if (innerBottom < bottom) ctx.rect(x, innerBottom, width, bottom - innerBottom);
    if (left > x) ctx.rect(x, top, left - x, innerBottom - top);
    if (innerRight < right) ctx.rect(innerRight, top, right - innerRight, innerBottom - top);
  }
  ctx.clip();
}

function drawAccent(ctx: CanvasRenderingContext2D, area: FxViewport, elapsed: number, pulse: number, column: HudRect | null) {
  const { x, y, width, height } = area;
  const right = x + width, bottom = y + height;
  const edge = Math.min(width * .17, height * .2);
  const strips = [
    { rect: [x, y, edge, height], axis: [x, y, x + edge, y] },
    { rect: [right - edge, y, edge, height], axis: [right, y, right - edge, y] },
    { rect: [x, y, width, edge], axis: [x, y, x, y + edge] },
    { rect: [x, bottom - edge, width, edge], axis: [x, bottom, x, bottom - edge] },
  ];
  ctx.globalAlpha = pulse;
  for (const { rect, axis } of strips) {
    const [x0, y0, x1, y1] = axis;
    ctx.fillStyle = cachedGradient(ctx, `level-up:${axis.join(":")}`, () => {
      const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
      gradient.addColorStop(0, "rgba(166, 52, 22, .59)");
      gradient.addColorStop(.48, "rgba(246, 127, 49, .24)");
      gradient.addColorStop(1, "rgba(255, 172, 71, 0)");
      return gradient;
    });
    ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffcf85";
  const travel = elapsed / LEVEL_UP.accent * height * .47;
  const leftArrow = column ? Math.max(x + 34, column.right + 24) : x + 34;
  for (const arrowX of [leftArrow, right - 34]) {
    for (let i = 0; i < 4; i++) {
      const tip = y + height * (.64 + .12 * i) - travel;
      ctx.globalAlpha = pulse * (1 - i * .14);
      ctx.beginPath();
      ctx.moveTo(arrowX - 12, tip + 13);
      ctx.lineTo(arrowX, tip);
      ctx.lineTo(arrowX + 12, tip + 13);
      ctx.stroke();
    }
  }
}

function drawTitle(ctx: CanvasRenderingContext2D, area: FxViewport, tier: number, elapsed: number) {
  const { x, y, width, height } = area;
  const restY = y + Math.min(205, Math.max(96, height * .24));
  const motion = levelUpTextTransform(elapsed, restY, y + height + 65);
  ctx.translate(x + width / 2, motion.y);
  ctx.scale(motion.scale, motion.scale);
  ctx.globalAlpha = motion.alpha;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#fff8eb";
  const gradient = ctx.createLinearGradient(0, -51, 0, 42);
  gradient.addColorStop(0, "#ffbe61");
  gradient.addColorStop(.47, "#fa802f");
  gradient.addColorStop(1, "#d83b27");
  ctx.fillStyle = gradient;
  ctx.lineWidth = 4;
  ctx.font = "900 26px sans-serif";
  ctx.strokeText("LEVEL UP", 0, -42);
  ctx.fillText("LEVEL UP", 0, -42);
  ctx.lineWidth = 7;
  ctx.font = "900 59px sans-serif";
  const label = `难度 Lv.${tier}`;
  ctx.strokeText(label, 0, 9);
  ctx.fillText(label, 0, 9);
}

export function drawLevelUp(ctx: CanvasRenderingContext2D, fx: Readonly<LevelUpPresentation>,
                            view: FxViewport, hudBottom: number, column: HudRect | null = null) {
  const pulse = levelUpPulse(fx);
  const title = fx.textElapsed !== null && fx.textElapsed < LEVEL_UP.duration ? fx.textElapsed : null;
  if (pulse <= 0 && title === null) return;
  const y = Math.max(view.y, hudBottom + 8);
  const area = { ...view, y, height: view.y + view.height - y };
  if (area.height <= 0) return;
  ctx.save();
  clipOutsideCardColumn(ctx, area, column);
  if (pulse > 0) drawAccent(ctx, area, fx.accentElapsed, pulse, column);
  if (title !== null) drawTitle(ctx, area, fx.tier, title);
  ctx.restore();
}
