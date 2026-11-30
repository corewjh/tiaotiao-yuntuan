// M3.15 Spoiler-free Easter Egg Reveal Cutscene: 「隐藏伙伴加入：阿闷！」(bundled in subpkg_amen).
import { ensureAmenAtlas, resolveAmenFrame, resolveAmenPortrait } from "./atlases.ts";
import type { AmenRevealArt } from "./types.ts";

const RAINBOW = ["#ff5c6a", "#ffa242", "#ffe24a", "#52d681", "#48c7ff", "#6e86ff", "#b87cff"] as const;
const INK = "#171c44";
const MUTED = "#4a5780";
const GUARD_MS = 450;
const BUTTON = { x: 184, y: 742, w: 400, h: 78 } as const;

function drawText(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number, color = INK, maxW?: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (maxW) ctx.fillText(label, x, y, maxW);
  else ctx.fillText(label, x, y);
  ctx.restore();
}

function easeOutBack(t: number) {
  const c = Math.max(0, Math.min(1, t));
  const u = c - 1;
  return 1 + 2.7 * u * u * u + 1.7 * u * u;
}

export class AmenReveal {
  open = false;
  elapsed = 0;

  show() {
    this.open = true;
    this.elapsed = 0;
    void ensureAmenAtlas("base");
  }

  advance(elapsedMs: number) {
    if (!this.open) return;
    this.elapsed += Math.max(0, elapsedMs);
  }

  touch(_x: number, _y: number) {
    if (!this.open) return false;
    if (this.elapsed < GUARD_MS) return true;
    this.open = false;
    return true;
  }

  draw(ctx: CanvasRenderingContext2D, art: AmenRevealArt, view = { x: 0, y: 0, width: 768, height: 1024 }) {
    if (!this.open) return;
    const t = this.elapsed;
    const fade = Math.min(1, t / 240);
    const pop = easeOutBack(t / 380);
    const cx = 384;

    ctx.save();
    // Full-screen translucent twilight-to-sunny clearing backdrop
    ctx.fillStyle = `rgba(22, 30, 72, ${0.68 * fade})`;
    ctx.fillRect(view.x - 40, view.y - 40, view.width + 80, view.height + 80);

    // Radiant rotating golden sunburst behind the card
    ctx.save();
    ctx.translate(cx, 400);
    ctx.rotate(t * 0.0004);
    ctx.globalAlpha = 0.24 * fade;
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = i % 2 === 0 ? "#ffe985" : "#a8e6ff";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -420);
      ctx.lineTo(42, -420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Main celebratory card with bounce-in entrance
    ctx.save();
    ctx.translate(cx, 500);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -500);
    art.panel(ctx, 54, 152, 660, 712);

    // Pastel clearing rainbow arch inside upper card
    ctx.save();
    ctx.beginPath();
    ctx.rect(86, 184, 596, 260);
    ctx.clip();
    for (let i = 0; i < RAINBOW.length; i++) {
      ctx.strokeStyle = RAINBOW[i];
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, 448, 215 - i * 7.5, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }
    ctx.restore();

    // Ribbon banner: 「隐藏伙伴加入！」
    art.sprite(ctx, "fx_ribbon", cx, 218, 520, 96);
    drawText(ctx, "隐藏伙伴加入！", cx, 216, 38, INK);

    // Animated hopping Amen showcase
    const hopCycle = (t % 1100) / 1100;
    const hop = Math.sin(hopCycle * Math.PI) * 32;
    const poseIdx = hopCycle < 0.2 ? 0 : hopCycle < 0.55 ? 1 : hopCycle < 0.8 ? 2 : 3;
    // Soft ground shadow
    ctx.save();
    ctx.fillStyle = "rgba(42, 54, 108, 0.16)";
    ctx.beginPath();
    ctx.ellipse(cx, 476, 62 * (1 - hop / 180), 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const frame = resolveAmenFrame(undefined, `cheer_4_${poseIdx}`) ?? resolveAmenPortrait();
    if (frame) {
      const { rect, anchor } = frame.frame;
      const w = 166;
      const h = rect.h * w / rect.w;
      const lx = cx - (anchor.x * w) / rect.w;
      const ly = (470 - hop) - (anchor.y * h) / rect.h;
      ctx.drawImage(frame.image, rect.x, rect.y, rect.w, rect.h, lx, ly, w, h);
    } else {
      art.sprite(ctx, "ui_char_4", cx, 396 - hop, 140);
    }

    // Sparkles orbiting Amen
    for (let i = 0; i < 6; i++) {
      const a = t * 0.002 + (i * Math.PI) / 3;
      const sx = cx + Math.cos(a) * 126;
      const sy = 382 + Math.sin(a) * 58;
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 0.006 + i);
      art.sprite(ctx, "fx_star_0", sx, sy, 14 + (i % 2) * 5);
      ctx.restore();
    }

    // Character name & warm story copy
    drawText(ctx, "阿闷", cx, 524, 46, INK);
    drawText(ctx, "“雨过天晴，第五朵云来报到啦！”", cx, 576, 26, MUTED, 580);

    // Skill summary pill
    ctx.save();
    ctx.fillStyle = "#eef4ff";
    ctx.strokeStyle = "#a9bce8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(104, 610, 560, 104, 18);
    else ctx.rect(104, 610, 560, 104);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawText(ctx, "无敌特技：小雷阵雨", cx, 642, 26, "#3a4d9c");
    drawText(ctx, "头顶迷你小雷云定时劈落小电光击飞周围小怪", cx, 678, 21, MUTED, 530);

    // Continue button
    art.panel(ctx, BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, "ui_btn_primary");
    drawText(ctx, "欢迎阿闷加入！", cx, BUTTON.y + BUTTON.h / 2, 30, INK);

    ctx.restore();
    ctx.restore();
  }
}
