// M3.3b: Side 2 presentation hooks (moved out of render/renderer.ts; ships in subpkg_side2/side2.js).
import { VIEW } from "../core/constants.ts";
import type { World, WorldMod } from "../core/types.ts";
import type { Side2Hooks } from "../fx/side2.ts";
import type { FlipHoverState } from "./climbView.ts";
import { FlipBeast } from "./flipBeast.ts";

const W = 768;
const H = 1024;
const SY = H / VIEW;
const INK = "#171c44"; // render/renderer.ts text() colour
export const RED_BAND_UNITS = 2;
export const RED_BAND_HEIGHT = RED_BAND_UNITS * SY;
export const HOVER_FLASH_TICKS = 8;
export const HOVER_FLASH_MAX = 0.24;

export function hoverFlashAlpha(age: number) {
  return age < 0 || age >= HOVER_FLASH_TICKS ? 0 : HOVER_FLASH_MAX * (1 - age / HOVER_FLASH_TICKS);
}

export function directionFlashColor(targetDirection: 1 | -1, alpha: number) {
  return targetDirection === 1 ? `rgba(72, 168, 255, ${alpha})` : `rgba(255, 148, 48, ${alpha})`;
}

function text(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

function drawDirectionArrow(ctx: CanvasRenderingContext2D, x: number, y: number, targetDirection: 1 | -1, age: number) {
  const bob = Math.sin(age * 0.7) * 5 * targetDirection;
  const fill = targetDirection === 1 ? "#48a8ff" : "#ff9430";
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1, targetDirection);
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.lineTo(22, 4);
  ctx.lineTo(10, 4);
  ctx.lineTo(10, -24);
  ctx.lineTo(-10, -24);
  ctx.lineTo(-10, 4);
  ctx.lineTo(-22, 4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function flipHooks(world: Readonly<World>, fx: () => Side2Hooks | undefined,
                          getHover?: () => FlipHoverState | null): WorldMod {
  let bossWarnStart = -1e9;
  return {
    // M3.2b: 12-tick fade instead of the hard-switch indigo tint (renderer keeps the tint when effects are missing).
    drawSky(ctx, _art, _world, width, height) {
      const hooks = fx();
      hooks?.sky(ctx, world, width, height);
      return !!hooks;
    },
    drawBehind(ctx, _art, _world, camera, alpha) {
      fx()?.behind(ctx, world, camera, alpha);
    },
    drawFront(ctx, _art, _world, _camera, alpha, playerX, playerY) {
      fx()?.front(ctx, world, alpha, playerX, playerY);
      const flip = world.player.flip;
      if (!flip) return;
      const boss = world.arena?.boss;
      const flipArena = world.arena?.phase === "fight" && !!boss?.ceilingRescue;
      const bossWarning = !!(boss instanceof FlipBeast && flipArena && !boss.exited && boss.flipWarning);
      if (bossWarning) {
        if (bossWarnStart < 0 || world.tick < bossWarnStart) bossWarnStart = world.tick;
      } else {
        bossWarnStart = -1e9;
      }

      const hover = getHover?.() ?? null;
      if (world.player.state !== "dead" && (hover || bossWarning)) {
        const targetDirection: 1 | -1 = hover ? hover.targetDirection : (flip.direction === 1 ? -1 : 1);
        const age = Math.max(0, world.tick + alpha - (hover ? hover.startedAt : bossWarnStart));
        const flash = hoverFlashAlpha(age);
        if (flash > 0) {
          ctx.save();
          ctx.fillStyle = directionFlashColor(targetDirection, flash);
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
        drawDirectionArrow(ctx, playerX, playerY - 56 * flip.direction, targetDirection, age);
      }

      if (flip.direction === -1 && !flipArena) {
        ctx.save();
        ctx.fillStyle = "rgba(232, 54, 68, 0.78)";
        ctx.fillRect(0, H - RED_BAND_HEIGHT, W, RED_BAND_HEIGHT);
        ctx.fillStyle = "rgba(255, 168, 174, 0.92)";
        ctx.fillRect(0, H - RED_BAND_HEIGHT, W, 3);
        ctx.restore();
      }

      if (flip.direction === -1 && world.player.state !== "dead" && playerY > H) {
        const x = Math.max(13, Math.min(W - 13, playerX));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x - 11, H - 22);
        ctx.lineTo(x + 11, H - 22);
        ctx.lineTo(x, H - 8);
        ctx.closePath();
        ctx.fillStyle = "#ecedff";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    },
    drawHud(ctx) {
      const boss = world.arena?.boss;
      if (!(boss instanceof FlipBeast) || world.arena?.phase !== "fight" || boss.exited) return;
      if (boss.flipWarning) text(ctx, "重力即将翻转", W / 2, 804, 35);
      if (boss.pulseWarning) text(ctx, "重力脉冲即将到来", W / 2, 852, 30);
      else if ((world.player.flip?.gravityScale ?? 1) > 1) text(ctx, "重力 ×2", W / 2, 852, 30);
    },
  };
}
