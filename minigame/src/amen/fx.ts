// M3.15 Character 4 (阿闷) in-game VFX: 小雷阵雨, 晴后彩虹, 雷雨小霸王 (bundled in subpkg_amen).
import { VIEW } from "../core/constants.ts";
import type { World } from "../core/types.ts";

const SX = 768 / VIEW;
const SY = 1024 / VIEW;
const RAINBOW_7 = ["#ff525e", "#ff9b3d", "#ffe042", "#47d176", "#3ec3ff", "#607bff", "#b470ff"] as const;

function drawMiniStormCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, tick: number) {
  const bob = Math.sin(tick * 0.25) * 4;
  const y = cy + bob;
  ctx.save();
  // Cute falling rain streaks under mini cloud
  ctx.strokeStyle = "#88d8ff";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const phase = ((tick * 0.22 + (i + 1) * 0.37) % 1);
    const rx = cx + i * 16 - phase * 4;
    const ry = y + 18 + phase * 26;
    ctx.globalAlpha = 0.85 * (1 - phase * 0.6);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry + 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Fluffy scalloped mini storm cloud with thick #171c44 outline
  ctx.fillStyle = "#8790b8";
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx - 18, y + 4, 14, Math.PI * 0.5, Math.PI * 1.6);
  ctx.arc(cx - 2, y - 6, 18, Math.PI * 1.05, Math.PI * 1.95);
  ctx.arc(cx + 18, y + 3, 14, Math.PI * 1.4, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Soft top-left cloud highlight
  ctx.fillStyle = "rgba(235, 240, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(cx - 6, y - 10, 9, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Tiny pulsing golden spark bolt peek under cloud
  if (Math.floor(tick / 3) % 2 === 0) {
    ctx.fillStyle = "#ffe452";
    ctx.strokeStyle = "#171c44";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 2, y + 8);
    ctx.lineTo(cx - 6, y + 19);
    ctx.lineTo(cx, y + 19);
    ctx.lineTo(cx - 4, y + 29);
    ctx.lineTo(cx + 8, y + 15);
    ctx.lineTo(cx + 2, y + 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawLightningSegment(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number,
                              width: number, jitter: number, seed: number) {
  const segs = 5;
  const pts: [number, number][] = [[x0, y0]];
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const off = (Math.sin(seed * 13.7 + i * 5.3) * 0.8 + (i % 2 === 0 ? 0.5 : -0.5)) * jitter;
    pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
  }
  pts.push([x1, y1]);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Outer deep navy/electric halo
  ctx.strokeStyle = "rgba(76, 130, 255, 0.72)";
  ctx.lineWidth = width + 7;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();
  // Mid bright gold bolt
  ctx.strokeStyle = "#ffe34d";
  ctx.lineWidth = width + 2;
  ctx.stroke();
  // Crisp white core
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, width * 0.5);
  ctx.stroke();
}

export function drawAmenFx(ctx: CanvasRenderingContext2D, world: Readonly<World>, x: number, y: number,
                           dir: -1 | 1, camera: number, _alpha: number) {
  const p = world.player;
  if (p.state === "dead") return;
  const tick = world.tick;
  const cy = y - 48 * dir;

  // 1. Base / Crown invincible mini storm cloud hovering above Amen
  if (p.invincible > 0 && p.skin !== "skin-amen-rainbow" && p.skin !== "skin-amen-storm") {
    drawMiniStormCloud(ctx, x, y - 134 * dir, tick);
  }

  // 2. Rainbow skin passive: soft pastel rainbow aura during extended post-hurt blink
  if (p.skin === "skin-amen-rainbow" && p.blink > 0) {
    ctx.save();
    const r = 56 + Math.sin(tick * 0.35) * 4;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < RAINBOW_7.length; i++) {
      ctx.strokeStyle = RAINBOW_7[i];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, cy, r - i * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Event-driven burst FX (amen_bolt, amen_rainbow_land, amen_rainbow_wave, amen_arc, amen_strike)
  const fxList = p.skinFx;
  if (!fxList || !fxList.length) return;
  for (const fx of fxList) {
    const t = fx.age / 14;
    const alpha = Math.max(0, 1 - t);
    const fxX = fx.x * SX;
    const fxY = (fx.y - camera) * SY;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === "amen_bolt" && fx.tx !== undefined && fx.ty !== undefined) {
      const tx = fx.tx * SX;
      const ty = (fx.ty - camera) * SY;
      drawLightningSegment(ctx, fxX, fxY, tx, ty, 4, 14, fx.age + fx.tx);
      ctx.beginPath();
      ctx.arc(tx, ty, 12 + t * 28, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffe452";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (fx.kind === "amen_rainbow_land") {
      for (let i = 0; i < RAINBOW_7.length; i++) {
        ctx.strokeStyle = RAINBOW_7[i];
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + 4 * dir, 22 + t * 44 - i * 2.4, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === "amen_rainbow_wave") {
      const baseR = 42 + t * 175;
      ctx.strokeStyle = "rgba(23, 28, 68, 0.45)";
      ctx.lineWidth = 24 * (1 - t * 0.35);
      ctx.beginPath();
      ctx.arc(fxX, fxY, baseR, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < RAINBOW_7.length; i++) {
        ctx.strokeStyle = RAINBOW_7[i];
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(fxX, fxY, baseR + (3 - i) * 2.8, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === "amen_arc") {
      drawLightningSegment(ctx, fxX - 58, fxY + 18 * dir, fxX + 58, fxY + 18 * dir, 3.5, 16, fx.age * 3);
      ctx.beginPath();
      ctx.ellipse(fxX, fxY + 16 * dir, 34 + t * 76, 12 + t * 22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (fx.kind === "amen_strike") {
      drawLightningSegment(ctx, fxX, -40, fxX, fxY, 6.5, 18, fx.age * 5 + fx.x);
      ctx.beginPath();
      ctx.arc(fxX, fxY, 18 + t * 52, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 232, 96, 0.28)";
      ctx.fill();
      ctx.strokeStyle = "#ffe042";
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}
