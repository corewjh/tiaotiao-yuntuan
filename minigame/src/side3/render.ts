import { VIEW } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import type { World } from "../core/types.ts";
import { PORTAL } from "./portal.ts";
import type { PortalController } from "./portal.ts";
import type { RingBeast } from "./ringBeast.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const INK = "#171c44";
const tween = (from: number, to: number, alpha: number) => from + (to - from) * alpha;

interface PanelArtwork {
  panel?(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
}

export function portalFlashAlpha(remaining: number): number {
  if (remaining <= 0) return 0;
  return PORTAL.flashMaxAlpha * Math.min(1, remaining / PORTAL.flashTicks);
}

export function drawPortalBehind(
  ctx: CanvasRenderingContext2D,
  art: unknown,
  portals: Readonly<PortalController>,
  world: Readonly<World>,
  camera: number,
  alpha: number,
  hint?: { x: number; y: number; text: string },
) {
  const t = world.tick + alpha;
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;

  for (const pair of portals.pairs) {
    if (pair.entry.consumed || pair.exit.consumed) continue;
    const color = PORTAL.colors[pair.color];
    const ex = tween(pair.entry.px, pair.entry.x, alpha) * SX + halfW;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW;
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    const entryVisible = ey >= -80 && ey <= DESIGN_HEIGHT + 80;
    const exitVisible = oy >= 0 && oy <= DESIGN_HEIGHT;
    const cooling = world.tick < pair.cooldownUntil;

    // 3-3 moving entrance range ghost
    if (pair.moveRange > 0 && entryVisible) {
      const leftX = pair.moveOriginX * SX + halfW;
      const rightX = (pair.moveOriginX + pair.moveRange) * SX + halfW;
      ctx.save();
      ctx.globalAlpha *= 0.24;
      ctx.strokeStyle = color;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(leftX, ey);
      ctx.lineTo(rightX, ey);
      ctx.stroke();
      ctx.restore();
    }

    // Same-screen dashed link between entrance and exit
    if (entryVisible && exitVisible) {
      ctx.save();
      ctx.globalAlpha *= cooling ? 0.2 : 0.45;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ox, oy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Entrance swirling vortex (slowly rotating, deterministic from tick)
    if (entryVisible) {
      ctx.save();
      ctx.translate(ex, ey - 6);
      ctx.globalAlpha *= cooling ? 0.35 : 0.92;
      ctx.rotate(t * 0.14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      for (let arm = 0; arm < 3; arm++) {
        const start = arm * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(0, 0, 18, start, start + Math.PI * 0.48);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Exit same-color marker badge (no vortex)
    if (exitVisible) {
      ctx.save();
      ctx.translate(ox, oy - 4);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-3, -3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (hint) {
    const x = hint.x * SX;
    const y = (hint.y - camera) * SY;
    if (y > 112 && y < DESIGN_HEIGHT - 44) {
      (art as PanelArtwork)?.panel?.(ctx, x - 180, y - 22, 360, 44, "ui_btn_secondary");
      ctx.save();
      ctx.fillStyle = INK;
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hint.text, x, y);
      ctx.restore();
    }
  }
}

export function drawPortalFront(
  ctx: CanvasRenderingContext2D,
  portals: Readonly<PortalController>,
  world: Readonly<World>,
  camera: number,
  alpha: number,
) {
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;

  // Off-screen exit indicator arrow along top edge
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || pair.exit.consumed) continue;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = Math.max(36, Math.min(DESIGN_WIDTH - 36, tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW));
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    if (ey >= 0 && ey <= DESIGN_HEIGHT && oy < 0) {
      const bob = Math.sin((world.tick + alpha) * 0.25) * 4;
      const y = 30 + bob;
      ctx.save();
      ctx.fillStyle = PORTAL.colors[pair.color];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox, y - 14);
      ctx.lineTo(ox - 16, y + 10);
      ctx.lineTo(ox + 16, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Boss portal shadow telegraph & shockwave warning
  const boss = world.arena?.boss;
  if (boss?.id === "ring_beast" && !boss.exited) {
    const ringBoss = boss as RingBeast;
    if (ringBoss.portalTelegraph) {
      const tele = ringBoss.portalTelegraph;
      const pulse = 0.25 + 0.35 * (1 - tele.remaining / tele.total);
      const color = PORTAL.colors[tele.color];
      const ex = tele.entry.x * SX + halfW;
      const ey = (tele.entry.y - camera) * SY + halfH;
      const ox = tele.exitX * SX + halfW;
      const oy = (tele.exitY - camera) * SY + halfH;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(ex, ey, 36, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(ox, oy, 36, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (ringBoss.shockwaveTelegraph) {
      const sw = ringBoss.shockwaveTelegraph;
      const bx = tween(boss.px, boss.x, alpha) * SX;
      const by = (tween(boss.py, boss.y, alpha) - camera) * SY;
      const ratio = 1 - sw.remaining / sw.total;
      const radius = 56 + ratio * 38;
      ctx.save();
      ctx.globalAlpha *= 0.45 + 0.4 * Math.sin(world.tick * 0.8) ** 2;
      ctx.strokeStyle = "#ff77c8";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(bx, by, radius, sw.gapAngle + sw.gapHalfAngle, sw.gapAngle - sw.gapHalfAngle + Math.PI * 2);
      ctx.stroke();
      // Highlight the lower-semicircle safe gap in cyan
      ctx.strokeStyle = "#3de0d4";
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(bx, by, radius, sw.gapAngle - sw.gapHalfAngle, sw.gapAngle + sw.gapHalfAngle);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // Teleport full-screen color flash (6 ticks, alpha <= 0.2)
  if (portals.flash) {
    const flashAlpha = portalFlashAlpha(portals.flash.remaining);
    if (flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha *= flashAlpha;
      ctx.fillStyle = PORTAL.colors[portals.flash.color];
      ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      ctx.restore();
    }
  }
}
