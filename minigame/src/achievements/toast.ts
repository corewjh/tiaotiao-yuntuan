// M3.12 Achievement non-blocking top toast banner (lives in subpkg_achievements).
import { ACHIEVEMENT_TUNING } from "./catalog.ts";
import type { AchievementArt, AchievementDef } from "./types.ts";

interface ToastEntry {
  readonly def: AchievementDef;
  elapsed: number;
}

const DESIGN_WIDTH = 768;
const TOAST_W = 532;
const TOAST_H = 78;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawMiniStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? r : r * 0.48;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#171c44";
  ctx.stroke();
}

export class AchievementToastQueue {
  queue: AchievementDef[] = [];
  active: ToastEntry | null = null;
  gapMs = 0;

  enqueue(defs: readonly AchievementDef[]) {
    for (const def of defs) {
      if (this.active?.def.id === def.id || this.queue.some(item => item.id === def.id)) continue;
      this.queue.push(def);
    }
    if (!this.active && this.gapMs <= 0 && this.queue.length) {
      this.active = { def: this.queue.shift()!, elapsed: 0 };
    }
  }

  advance(elapsedMs: number) {
    if (elapsedMs <= 0) return;
    const total = ACHIEVEMENT_TUNING.toastSlideMs * 2 + ACHIEVEMENT_TUNING.toastHoldMs;
    if (this.active) {
      this.active.elapsed += elapsedMs;
      if (this.active.elapsed >= total) {
        this.active = null;
        this.gapMs = ACHIEVEMENT_TUNING.toastGapMs;
      }
      return;
    }
    if (this.gapMs > 0) {
      this.gapMs = Math.max(0, this.gapMs - elapsedMs);
    }
    if (this.gapMs <= 0 && this.queue.length) {
      this.active = { def: this.queue.shift()!, elapsed: 0 };
    }
  }

  hasActive() {
    return this.active !== null || this.queue.length > 0;
  }

  draw(ctx: CanvasRenderingContext2D, _art: AchievementArt, topY = 92) {
    if (!this.active) return;
    const { def, elapsed } = this.active;
    const slide = ACHIEVEMENT_TUNING.toastSlideMs;
    const hold = ACHIEVEMENT_TUNING.toastHoldMs;
    let progress = 1;
    if (elapsed < slide) progress = elapsed / slide;
    else if (elapsed > slide + hold) progress = Math.max(0, 1 - (elapsed - slide - hold) / slide);
    const eased = 1 - Math.pow(1 - progress, 3);
    const x = (DESIGN_WIDTH - TOAST_W) / 2;
    const y = topY - (1 - eased) * 52;

    ctx.save();
    ctx.globalAlpha *= eased;
    // Soft drop shadow
    ctx.fillStyle = "rgba(23,28,68,0.22)";
    roundRect(ctx, x, y + 5, TOAST_W, TOAST_H, 22);
    ctx.fill();

    // Cream pill body
    ctx.fillStyle = "#fff9e6";
    roundRect(ctx, x, y, TOAST_W, TOAST_H, 22);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();

    // Left badge circle
    const bx = x + 44;
    const by = y + TOAST_H / 2;
    ctx.beginPath();
    ctx.arc(bx, by, 25, 0, Math.PI * 2);
    ctx.fillStyle = def.accent;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();
    drawMiniStar(ctx, bx, by, 14, "#fff7c2");

    // Text block
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b56a00";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(def.hidden ? "隐藏成就达成！" : "成就达成！", x + 82, y + 25);
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(def.title, x + 82, y + 54, 290);

    // Right reward badge
    const rx = x + TOAST_W - 134;
    const ry = y + 18;
    ctx.fillStyle = "#ffd659";
    roundRect(ctx, rx, ry, 118, 42, 14);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`+${def.reward} ★`, rx + 59, ry + 22);
    ctx.restore();
  }
}
