// M3.7 Chunk 67: Tutorial banner rendering (powerHint-aligned visual style + pure canvas icons, zero new images).
// Lives exclusively in subpkg_tutorial. All visual numbers: TODO(verify).
import type { TutorialIconKind } from "../platform/tutorial.ts";
import { TUTORIAL_BANNER, tutorialBannerAlpha, tutorialSkipRect } from "./manager.ts";
import type { ActiveTutorialBanner } from "./manager.ts";

interface ArtLike {
  hasSprite?(key: string): boolean;
  sprite?(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w?: number, h?: number): void;
  panel?(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
}

const INK = "#171c44";
const ACCENT = "#3b7be5";
const WARM_BG = "rgba(255, 251, 238, 0.95)";
const BORDER = "#2b3566";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawIcon(ctx: CanvasRenderingContext2D, kind: TutorialIconKind | undefined, cx: number, cy: number, elapsedMs: number) {
  const bob = Math.sin(elapsedMs / 240) * 3;
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.fillStyle = ACCENT;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "drag_x" || kind === "wheel_x") {
    // Left-right horizontal gesture arrows + knob
    const dx = Math.sin(elapsedMs / 220) * 6;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx - 14, cy - 6);
    ctx.lineTo(cx - 20, cy);
    ctx.lineTo(cx - 14, cy + 6);
    ctx.moveTo(cx + 14, cy - 6);
    ctx.lineTo(cx + 20, cy);
    ctx.lineTo(cx + 14, cy + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + dx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ff9f43";
    ctx.fill();
  } else if (kind === "tap_up" || kind === "wheel_up" || kind === "spring" || kind === "ring") {
    // Upward arrow + subtle pulse ring
    const dy = Math.sin(elapsedMs / 200) * 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 + dy);
    ctx.lineTo(cx, cy - 14 + dy);
    ctx.moveTo(cx - 10, cy - 4 + dy);
    ctx.lineTo(cx, cy - 15 + dy);
    ctx.lineTo(cx + 10, cy - 4 + dy);
    ctx.stroke();
    if (kind === "ring") {
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 16, 0, Math.PI * 2);
      ctx.strokeStyle = "#f2b705";
      ctx.stroke();
    }
  } else if (kind === "star") {
    // Simple 5-point star
    ctx.fillStyle = "#f6b93b";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + bob * 0.5 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === "enemy") {
    // Warning triangle + exclamation
    ctx.fillStyle = "#e85d5d";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 16, cy + 13);
    ctx.lineTo(cx - 16, cy + 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 2, cy - 6, 4, 10);
    ctx.fillRect(cx - 2, cy + 7, 4, 4);
  } else if (kind === "flag") {
    // Checkpoint flag
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 15);
    ctx.lineTo(cx - 8, cy - 15);
    ctx.stroke();
    ctx.fillStyle = "#2bb673";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 15);
    ctx.lineTo(cx + 14, cy - 7);
    ctx.lineTo(cx - 8, cy + 1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Default sparkle / hint diamond
    ctx.fillStyle = "#ff9f43";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15 + bob * 0.4);
    ctx.lineTo(cx + 12, cy + bob * 0.4);
    ctx.lineTo(cx, cy + 15 + bob * 0.4);
    ctx.lineTo(cx - 12, cy + bob * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawTutorialBanner(
  ctx: CanvasRenderingContext2D,
  art: unknown,
  active: Readonly<ActiveTutorialBanner>,
  bannerY: number = TUTORIAL_BANNER.y,
) {
  const { alpha, slideY } = tutorialBannerAlpha(active);
  if (alpha <= 0.01) return;

  const box = { x: TUTORIAL_BANNER.x, y: bannerY + slideY, w: TUTORIAL_BANNER.w, h: TUTORIAL_BANNER.h };
  const skip = tutorialSkipRect(bannerY + slideY);
  const artLike = art as ArtLike | undefined;

  ctx.save();
  ctx.globalAlpha *= alpha;

  // PowerHint-inspired banner ribbon plate (reuses existing fx_ribbon when available, else clean rounded plate)
  if (artLike?.hasSprite?.("fx_ribbon") && artLike.sprite) {
    artLike.sprite(ctx, "fx_ribbon", box.x + box.w / 2, box.y + box.h / 2, box.w + 18, box.h + 18);
  } else {
    roundRect(ctx, box.x, box.y, box.w, box.h, 24);
    ctx.fillStyle = WARM_BG;
    ctx.fill();
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Left canvas gesture / concept icon (zero new images)
  const iconCx = box.x + 52;
  const centerY = box.y + box.h / 2;
  drawIcon(ctx, active.spec.icon, iconCx, centerY, active.elapsedMs);

  // Center short tip copy (<= 16 Chinese chars)
  const textLeft = box.x + 92;
  const textRight = skip.x - 14;
  const textCx = (textLeft + textRight) / 2;
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.strokeText?.(active.spec.text, textCx, centerY);
  ctx.fillStyle = INK;
  ctx.fillText(active.spec.text, textCx, centerY);

  // Right small 「跳过」 button
  if (artLike?.panel) {
    artLike.panel(ctx, skip.x, skip.y, skip.w, skip.h, "ui_btn_secondary");
  } else {
    roundRect(ctx, skip.x, skip.y, skip.w, skip.h, 14);
    ctx.fillStyle = "#e8effd";
    ctx.fill();
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.font = "bold 23px sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText("跳过", skip.x + skip.w / 2, skip.y + skip.h / 2);

  ctx.restore();
}
