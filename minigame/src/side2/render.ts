// M3.3b: Side 2 presentation hooks (moved out of render/renderer.ts; ships in subpkg_side2/side2.js).
import { MARKER, OBJECT, VIEW } from "../core/constants.ts";
import { isPlatform, objectBox } from "../core/objects.ts";
import type { World, WorldMod } from "../core/types.ts";
import type { Side2Hooks } from "../fx/side2.ts";
import type { FlipHoverState, GoalVisualState } from "./climbView.ts";
import { FlipBeast } from "./flipBeast.ts";

const W = 768;
const H = 1024;
const SX = W / VIEW;
const SY = H / VIEW;
const INK = "#171c44"; // render/renderer.ts text() colour
const CLOUD = objectBox(OBJECT.platform);
// M3.3f §1: the inverted bottom warning is a warm glow fading upward (~6 units), not a solid strip.
export const BOTTOM_GLOW_UNITS = 6;
export const BOTTOM_GLOW_HEIGHT = BOTTOM_GLOW_UNITS * SY;
export const HOVER_FLASH_TICKS = 8;
export const HOVER_FLASH_MAX = 0.24; // ≤ 0.25 at the screen edge, centre stays clear
const BLUE = [72, 168, 255] as const;
const ORANGE = [255, 148, 48] as const;
const ARROW_POP_TICKS = 4;

export function hoverFlashAlpha(age: number) {
  if (age < 0 || age >= HOVER_FLASH_TICKS) return 0;
  const t = age / HOVER_FLASH_TICKS;
  return HOVER_FLASH_MAX * (1 - t) * (1 - t);
}

export function directionFlashColor(targetDirection: 1 | -1, alpha: number) {
  const [r, g, b] = targetDirection === 1 ? BLUE : ORANGE;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Elastic pop of the hover arrow: grows from 0.35 with a small overshoot, settling at 1 after 4 ticks. */
export function arrowPop(age: number) {
  if (age <= 0) return 0.35;
  if (age >= ARROW_POP_TICKS) return 1;
  const u = age / ARROW_POP_TICKS - 1;
  return 0.35 + 0.65 * (1 + 2.70158 * u * u * u + 1.70158 * u * u);
}

/** Breathing alpha (0.32..0.62) of the warm bottom glow while climbing inverted. */
export function bottomGlowAlpha(t: number) {
  return 0.32 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.32));
}

/** Alpha of the inverted top danger band; blinks once the player enters the screen before the goal line. */
export function topDangerAlpha(tick: number, nearGoal: boolean) {
  return nearGoal ? 0.28 + 0.42 * (0.5 + 0.5 * Math.sin(tick * 1.1)) : 0.34;
}

interface SpriteArt {
  sprite?(ctx: CanvasRenderingContext2D, key: string, x: number, y: number,
          w?: number, h?: number, effect?: boolean | "gray"): void;
}

function text(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

function drawGoalOutline(ctx: CanvasRenderingContext2D, cx: number, topY: number, alpha: number) {
  const w = CLOUD.width * SX;
  const h = CLOUD.height * SY;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = "rgba(220, 232, 255, 0.9)";
  ctx.fillStyle = "rgba(180, 200, 255, 0.16)";
  ctx.lineWidth = 3;
  if (typeof ctx.setLineDash === "function") ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.rect(cx - w / 2, topY, w, h);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Rounded chunky arrow in the icon style (white rim, navy line, bright body, glossy streak). Local space points
 * along +y from the tail (y = 0) to the tip (y = 64); `dir` mirrors it vertically. Exactly one fill() call.
 */
function roundArrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, scale: number,
                    rgb: readonly [number, number, number]) {
  const [r, g, b] = rgb;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale * dir);
  // Soft coloured halo behind the arrow (gradient rect, no blur filters).
  const halo = ctx.createRadialGradient(0, 34, 4, 0, 34, 58);
  halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.42)`);
  halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(-58, -24, 116, 116);
  ctx.beginPath();
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.lineTo(9, 30);
  ctx.lineTo(24, 30);
  ctx.lineTo(0, 64);
  ctx.lineTo(-24, 30);
  ctx.lineTo(-9, 30);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 17;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.fill();
  // Glossy highlight along the shaft and the head's left face.
  ctx.beginPath();
  ctx.moveTo(-3.5, 5);
  ctx.lineTo(-3.5, 32);
  ctx.lineTo(-13, 33);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
}

function drawDirectionArrow(ctx: CanvasRenderingContext2D, x: number, centerY: number, targetDirection: 1 | -1,
                            age: number) {
  const pop = arrowPop(age);
  // Stretches out of the body toward the new gravity, then keeps a gentle springy bob.
  const reach = 30 + 22 * Math.min(1, age / ARROW_POP_TICKS) + Math.sin(age * 0.9) * 4;
  roundArrow(ctx, x, centerY + targetDirection * reach, targetDirection, 0.85 * pop,
    targetDirection === 1 ? BLUE : ORANGE);
}

/** Full-screen colour flash that comes in from the edges; the centre stays clear. */
function drawEdgeFlash(ctx: CanvasRenderingContext2D, targetDirection: 1 | -1, alpha: number) {
  const gradient = ctx.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, Math.hypot(W, H) / 2);
  gradient.addColorStop(0, directionFlashColor(targetDirection, 0));
  gradient.addColorStop(0.55, directionFlashColor(targetDirection, alpha * 0.4));
  gradient.addColorStop(1, directionFlashColor(targetDirection, alpha));
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Warm red glow rising from the bottom edge and breathing slowly. */
function drawBottomGlow(ctx: CanvasRenderingContext2D, t: number) {
  const a = bottomGlowAlpha(t);
  const gradient = ctx.createLinearGradient(0, H, 0, H - BOTTOM_GLOW_HEIGHT);
  gradient.addColorStop(0, `rgba(255, 92, 76, ${a})`);
  gradient.addColorStop(0.18, `rgba(255, 112, 84, ${a * 0.72})`);
  gradient.addColorStop(0.55, `rgba(255, 150, 104, ${a * 0.26})`);
  gradient.addColorStop(1, "rgba(255, 170, 120, 0)");
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, H - BOTTOM_GLOW_HEIGHT, W, BOTTOM_GLOW_HEIGHT);
  ctx.restore();
}

export function flipHooks(world: Readonly<World>, fx: () => Side2Hooks | undefined,
                          getHover?: () => FlipHoverState | null,
                          getGoal?: (w: Readonly<World>) => GoalVisualState): WorldMod {
  let bossWarnStart = -1e9;
  return {
    // M3.2b: 12-tick fade instead of the hard-switch indigo tint (renderer keeps the tint when effects are missing).
    drawSky(ctx, _art, _world, width, height) {
      const hooks = fx();
      hooks?.sky(ctx, world, width, height);
      return !!hooks;
    },
    drawCloud(ctx, art, obj, x, y) {
      const flip = world.player.flip;
      if (!flip || world.arena) return false;
      const spriteArt = art as SpriteArt | null;
      if (obj.type === OBJECT.finishFlag && flip.direction === -1) {
        spriteArt?.sprite?.(ctx, "flag_goal", x, y, undefined, undefined, "gray");
        return true;
      }
      if (isPlatform(obj.type) && obj.param === MARKER.goal) {
        const goal = getGoal?.(world);
        if (goal && goal.fadeAlpha < 1) {
          drawGoalOutline(ctx, x, y, 0.7 * (1 - goal.fadeAlpha));
          if (goal.fadeAlpha > 0 && spriteArt?.sprite) {
            ctx.save();
            ctx.globalAlpha *= goal.fadeAlpha;
            spriteArt.sprite(ctx, "plat_goal", x, y);
            ctx.restore();
          }
          return true;
        }
      }
      return false;
    },
    drawBehind(ctx, _art, _world, camera, alpha) {
      fx()?.behind(ctx, world, camera, alpha);
      const goal = getGoal?.(world);
      if (goal && goal.intangible && goal.goalY !== null) {
        for (const obj of world.objects) {
          if (!isPlatform(obj.type) || obj.param !== MARKER.goal) continue;
          const cx = (obj.x + CLOUD.width / 2) * SX;
          const cy = (obj.y - camera) * SY;
          if (cy < -120 || cy > H + 120) continue;
          drawGoalOutline(ctx, cx, cy, 0.7);
        }
      }
    },
    drawFront(ctx, _art, _world, camera, alpha, playerX, playerY) {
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
        if (flash > 0) drawEdgeFlash(ctx, targetDirection, flash);
        drawDirectionArrow(ctx, playerX, playerY - 56 * flip.direction, targetDirection, age);
      }

      if (flip.direction === -1 && !flipArena) {
        // M3.3e §2: danger band from screen top to goal line (blinks once within one screen of goal).
        const goal = getGoal?.(world);
        if (goal && goal.goalY !== null) {
          const goalScreenY = (goal.goalY - camera) * SY;
          const nearGoal = world.player.y <= goal.goalY + VIEW || camera <= goal.goalY + VIEW;
          const bandHeight = goalScreenY > 24 ? Math.min(H, goalScreenY) : 24;
          const dangerAlpha = topDangerAlpha(world.tick + alpha, nearGoal);
          ctx.save();
          ctx.fillStyle = `rgba(232, 54, 68, ${dangerAlpha})`;
          ctx.fillRect(0, 0, W, bandHeight);
          if (goalScreenY > 0 && goalScreenY < H) {
            ctx.fillStyle = `rgba(255, 196, 196, ${Math.min(1, dangerAlpha + 0.35)})`;
            ctx.fillRect(0, goalScreenY - 4, W, 4);
          }
          ctx.restore();
        }

        drawBottomGlow(ctx, world.tick + alpha);
      }

      if (flip.direction === -1 && world.player.state !== "dead" && playerY > H) {
        // Same rounded arrow, pointing down at the player's column just above the bottom edge.
        const x = Math.max(20, Math.min(W - 20, playerX));
        const bob = Math.sin((world.tick + alpha) * 0.9) * 3;
        roundArrow(ctx, x, H - 54 + bob, 1, 0.6, ORANGE);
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
