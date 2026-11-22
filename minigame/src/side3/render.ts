import { VIEW } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import type { StageObject, World } from "../core/types.ts";
import { FX3, RING_FX, burstAlpha, burstRadius, collapseRing, collapseScale, exitBreath, phaseFlashAlpha, phaseRingAlpha,
  phaseRingRadius, ringBurstProgress, softenColor, suctionAlpha, suctionPhase, telegraphGrowth, trailAlpha } from "./fx.ts";
import type { Side3Fx } from "./fx.ts";
import { movingPortalX, PORTAL } from "./portal.ts";
import type { PortalController, PortalPairState, PortalRole } from "./portal.ts";
import type { RingBeast } from "./ringBeast.ts";

const DESIGN_WIDTH = 768;
const DESIGN_HEIGHT = 1024;
const SX = DESIGN_WIDTH / VIEW;
const SY = DESIGN_HEIGHT / VIEW;
const INK = "#171c44";
const WHITE = "#ffffff";
const SOFT_COLORS = PORTAL.colors.map(c => softenColor(c));
const tween = (from: number, to: number, alpha: number) => from + (to - from) * alpha;

function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Chunky arrow icon (white rim -> navy line -> colour fill) pointing up, down, or toward the exit side. */
function drawRoleIcon(ctx: CanvasRenderingContext2D, role: PortalRole, x: number, y: number, color: string,
                      lateralDir: number, scale = 1, alpha = 1) {
  const angle = role === "up" ? -Math.PI / 2 : role === "down" ? Math.PI / 2 : lateralDir >= 0 ? 0 : Math.PI;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(1, -12);
  ctx.lineTo(1, -5);
  ctx.lineTo(-12, -5);
  ctx.lineTo(-12, 5);
  ctx.lineTo(1, 5);
  ctx.lineTo(1, 12);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Glowing entry ring with a rotating inner pattern and the role icon in the middle. */
function drawRoleEntry(ctx: CanvasRenderingContext2D, pair: Readonly<PortalPairState>, x: number, y: number,
                       t: number, cooling: boolean, charging: boolean, exitDx: number) {
  const color = cooling ? SOFT_COLORS[pair.color] : PORTAL.colors[pair.color];
  const r = RING_FX.radius * (charging ? 1.12 : 1);
  ctx.save();
  ctx.globalAlpha *= cooling ? 0.85 : 1;
  const halo = ctx.createRadialGradient(x, y, r * 0.4, x, y, r + 24);
  halo.addColorStop(0, rgba(PORTAL.colors[pair.color], 0));
  halo.addColorStop(0.6, cooling ? "rgba(235, 238, 245, 0.22)" : rgba(PORTAL.colors[pair.color], charging ? 0.5 : 0.34));
  halo.addColorStop(1, rgba(PORTAL.colors[pair.color], 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r + 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.beginPath();
  ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 13;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.stroke();
  const spin = t * RING_FX.innerSpin * (cooling ? 0.4 : 1);
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    const a = spin + i * (Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.arc(x, y, r - 10, a, a + Math.PI * 0.42);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(INK, 0.35);
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const a = -spin * 0.7 + i * (Math.PI / 3);
    const c = Math.cos(a), s = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(x + c * (r - 4), y + s * (r - 4));
    ctx.lineTo(x + c * (r + 3), y + s * (r + 3));
    ctx.stroke();
  }
  ctx.restore();
  drawRoleIcon(ctx, pair.role!, x, y, color, exitDx, 0.95, cooling ? 0.8 : 1);
}

function drawRoleTrack(ctx: CanvasRenderingContext2D, colorIndex: number, left: number, right: number, y: number) {
  ctx.save();
  ctx.strokeStyle = rgba(PORTAL.colors[colorIndex], 0.28);
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(right, y);
  ctx.stroke();
  ctx.restore();
}

/** Exit marker: breathing dashed target while the upward exit cloud is absent, solid badge otherwise. */
function drawRoleExit(ctx: CanvasRenderingContext2D, pair: Readonly<PortalPairState>, x: number, y: number,
                      t: number, exitDx: number) {
  const color = PORTAL.colors[pair.color];
  ctx.save();
  if (pair.ephemeralExit && pair.exit.consumed) {
    const b = exitBreath(t);
    const r = 20 + 4 * b;
    ctx.globalAlpha *= 0.55 + 0.35 * b;
    ctx.lineDashOffset = -t * 0.9;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    drawRoleIcon(ctx, pair.role!, x, y, color, exitDx, 0.5, 0.45 + 0.35 * b);
    return;
  }
  const halo = ctx.createRadialGradient(x, y, 6, x, y, 34);
  halo.addColorStop(0, rgba(color, 0.4));
  halo.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  drawRoleIcon(ctx, pair.role!, x, y, WHITE, exitDx, 0.5);
}

function drawDashedCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawRoleTelegraph(ctx: CanvasRenderingContext2D, role: PortalRole, colorIndex: number,
                           ex: number, ey: number, ox: number, oy: number, grow: number, t: number) {
  const color = PORTAL.colors[colorIndex];
  const ringAlpha = 0.3 + 0.55 * grow;
  ctx.save();
  ctx.lineDashOffset = -t;
  ctx.setLineDash([8, 6]);
  drawDashedCircle(ctx, ex, ey - 6, RING_FX.radius + 26 * (1 - grow), color, ringAlpha);
  drawDashedCircle(ctx, ox, oy - 4, 20 + 18 * (1 - grow), color, ringAlpha);
  ctx.restore();
  drawRoleIcon(ctx, role, ex, ey - 6, color, ox - ex, 0.6 + 0.35 * grow, 0.35 + 0.6 * grow);
}

function drawBurst(ctx: CanvasRenderingContext2D, x: number, y: number, colorIndex: number, progress: number,
                   appear: boolean) {
  const ease = 1 - (1 - progress) * (1 - progress);
  const reach = appear ? RING_FX.burstReach : RING_FX.burstReach * 0.7;
  const color = PORTAL.colors[colorIndex];
  ctx.save();
  for (let i = 0; i < RING_FX.burstDots; i++) {
    const a = i * (Math.PI * 2 / RING_FX.burstDots) + (appear ? 0.2 : 0.5);
    const d = 8 + reach * ease * (i % 2 ? 0.75 : 1);
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = i % 2 ? color : WHITE;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, (appear ? 6 : 4.5) * (1 - progress) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const exitSeen = new WeakMap<StageObject, { consumed: boolean; changedAt: number }>();

function drawRoleExitBurst(ctx: CanvasRenderingContext2D, pair: Readonly<PortalPairState>, x: number, y: number,
                           tick: number, alpha: number, age: number) {
  if (pair.ephemeralExit) {
    let seen = exitSeen.get(pair.exit);
    if (!seen) {
      seen = { consumed: pair.exit.consumed, changedAt: -1e9 };
      exitSeen.set(pair.exit, seen);
    } else if (seen.consumed !== pair.exit.consumed) {
      seen.consumed = pair.exit.consumed;
      seen.changedAt = tick;
    }
    const progress = ringBurstProgress(tick - seen.changedAt + alpha);
    if (progress >= 0) drawBurst(ctx, x, y, pair.color, progress, !pair.exit.consumed);
    return;
  }
  const progress = ringBurstProgress(age);
  if (progress >= 0) drawBurst(ctx, x, y, pair.color, progress, true);
}

interface PanelArtwork {
  panel?(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
}

export function portalFlashAlpha(remaining: number): number {
  if (remaining <= 0) return 0;
  return PORTAL.flashMaxAlpha * Math.min(1, remaining / PORTAL.flashTicks);
}

/** M3.3f §3: Ring Beast role pair (entry ring, exit marker, appear/vanish bursts), identical with or without textures. */
function drawRolePair(ctx: CanvasRenderingContext2D, portals: Readonly<PortalController>, pair: Readonly<PortalPairState>,
                      world: Readonly<World>, ex: number, ey: number, ox: number, oy: number, alpha: number, halfW: number) {
  const t = world.tick + alpha;
  if (pair.moveRange > 0) {
    drawRoleTrack(ctx, pair.color, pair.moveOriginX * SX + halfW, (pair.moveOriginX + pair.moveRange) * SX + halfW, ey - 6);
  }
  drawRoleExit(ctx, pair, ox, oy - 4, t, ox - ex);
  drawRoleExitBurst(ctx, pair, ox, oy - 4, world.tick, alpha, teleportAge(pair, world.tick, alpha));
  drawRoleEntry(ctx, pair, ex, ey - 6, t, portals.isCooling(pair, world.tick), portals.pending?.pair === pair, ox - ex);
}

export function drawPortalBehind(
  ctx: CanvasRenderingContext2D,
  art: unknown,
  portals: Readonly<PortalController>,
  world: Readonly<World>,
  camera: number,
  alpha: number,
  hint?: { x: number; y: number; text: string },
  fx?: Side3Fx,
) {
  const t = world.tick + alpha;
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;

  if (fx) drawPortalBehindFx(ctx, fx, portals, world, camera, alpha);
  else for (const pair of portals.pairs) {
    if (pair.entry.consumed || (!pair.ephemeralExit && pair.exit.consumed)) continue;
    const color = PORTAL.colors[pair.color];
    const ex = tween(pair.entry.px, pair.entry.x, alpha) * SX + halfW;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW;
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    const entryVisible = ey >= -80 && ey <= DESIGN_HEIGHT + 80;
    const exitVisible = oy >= 0 && oy <= DESIGN_HEIGHT;
    const cooling = portals.isCooling(pair, world.tick);
    if (pair.role) {
      drawRolePair(ctx, portals, pair, world, ex, ey, ox, oy, alpha, halfW);
      continue;
    }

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

function drawRingCharge(ctx: CanvasRenderingContext2D, world: Readonly<World>, camera: number, alpha: number) {
  const boss = world.arena?.boss;
  if (boss?.id !== "ring_beast" || boss.exited) return;
  const progress = (boss as RingBeast).shotChargeProgress;
  if (progress === null) return;
  const x = tween(boss.px, boss.x, alpha) * SX;
  const y = (tween(boss.py, boss.y, alpha) - camera) * SY;
  ctx.save();
  ctx.globalAlpha *= 0.4 + 0.5 * progress;
  ctx.strokeStyle = PORTAL.colors[2];
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(x, y, 112 - 34 * progress, 78 - 20 * progress, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawPortalFront(
  ctx: CanvasRenderingContext2D,
  portals: Readonly<PortalController>,
  world: Readonly<World>,
  camera: number,
  alpha: number,
  fx?: Side3Fx,
) {
  drawRingCharge(ctx, world, camera, alpha);
  if (fx) {
    drawPortalFrontFx(ctx, fx, portals, world, camera, alpha);
    return;
  }
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;

  // Off-screen exit indicator arrow along top edge
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || (!pair.ephemeralExit && pair.exit.consumed)) continue;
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
    for (const tele of ringBoss.portalTelegraphs) {
      const pulse = 0.25 + 0.35 * (1 - tele.remaining / tele.total);
      const color = PORTAL.colors[tele.color];
      const ex = tele.entry.x * SX + halfW;
      const ey = (tele.entry.y - camera) * SY + halfH;
      const ox = tele.exitX * SX + halfW;
      const oy = (tele.exitY - camera) * SY + halfH;
      if (tele.role) {
        drawRoleTelegraph(ctx, tele.role, tele.color, ex, ey, ox, oy, telegraphGrowth(tele.remaining, tele.total),
          world.tick + alpha);
        continue;
      }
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

// ---------------------------------------------------------------------------------------------------------------
// M3.3b-E: textured portal effects (subpkg_side3/fx3_*.png). Used when the textures loaded; the canvas drawing above
// stays as the fallback. Everything is a function of world.tick + alpha and the controller / Boss state.

function sprite(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, size: number, alpha: number,
                angle = 0, height = size) {
  if (alpha <= 0 || size <= 0) return;
  ctx.globalAlpha = alpha;
  if (angle) {
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(image, -size / 2, -height / 2, size, height);
    ctx.rotate(-angle);
    ctx.translate(-x, -y);
  } else ctx.drawImage(image, x - size / 2, y - height / 2, size, height);
}

/** Age in ticks since this pair last teleported the player (the cooldown starts on that tick), or -1. */
export function teleportAge(pair: Readonly<PortalPairState>, tick: number, alpha: number) {
  if (pair.cooldownUntil <= 0) return -1;
  return tick - (pair.cooldownUntil - PORTAL.cooldownTicks) + alpha;
}

function drawVortex(ctx: CanvasRenderingContext2D, fx: Side3Fx, color: number, x: number, y: number, t: number,
                    strength: number, scale: number) {
  const base = ctx.globalAlpha;
  sprite(ctx, fx.halo[color], x, y, 104 * scale, base * strength * (0.55 + 0.15 * Math.sin(t * 0.21)));
  sprite(ctx, fx.swirl[color], x, y, 84 * scale, base * strength * 0.95, t * FX3.swirlSpin);
  sprite(ctx, fx.swirl[color], x, y, 58 * scale, base * strength * 0.7, -t * FX3.swirlSpin * 0.65 + 1.1);
  for (let i = 0; i < FX3.suctionMotes; i++) {
    const phase = suctionPhase(t, i);
    const radius = FX3.suctionRadius * scale * (1 - phase);
    const angle = i * 1.2566 + phase * 4 + t * 0.05;
    sprite(ctx, fx.mote, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.55,
      (11 - 5 * phase) * scale, base * strength * suctionAlpha(phase));
  }
  sprite(ctx, fx.mote, x, y, 20 * scale, base * strength);
  ctx.globalAlpha = base;
}

export function drawPortalBehindFx(ctx: CanvasRenderingContext2D, fx: Side3Fx, portals: Readonly<PortalController>,
                                   world: Readonly<World>, camera: number, alpha: number) {
  const t = world.tick + alpha;
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;
  ctx.save();
  const base = ctx.globalAlpha;
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || (!pair.ephemeralExit && pair.exit.consumed)) continue;
    const color = pair.color;
    const ex = tween(pair.entry.px, pair.entry.x, alpha) * SX + halfW;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW;
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    const entryVisible = ey >= -80 && ey <= DESIGN_HEIGHT + 80;
    const exitVisible = oy >= -80 && oy <= DESIGN_HEIGHT + 80;
    const cooling = portals.isCooling(pair, world.tick);
    const age = teleportAge(pair, world.tick, alpha);
    const charging = portals.pending?.pair === pair;
    if (pair.role) {
      ctx.globalAlpha = base;
      drawRolePair(ctx, portals, pair, world, ex, ey, ox, oy, alpha, halfW);
      continue;
    }

    // 3-3 moving entrance: soft track plus afterimages at the positions it held a few ticks ago.
    if (pair.moveRange > 0 && entryVisible) {
      const left = pair.moveOriginX * SX + halfW, right = (pair.moveOriginX + pair.moveRange) * SX + halfW;
      ctx.globalAlpha = base * 0.2;
      ctx.drawImage(fx.halo[color], left - 30, ey - 12, right - left + 60, 24);
      for (let k = 1; k <= FX3.ghostCount; k++) {
        const gx = movingPortalX(pair.moveOriginX, pair.moveRange, world.tick - k * FX3.ghostStep) * SX + halfW;
        sprite(ctx, fx.swirl[color], gx, ey - 6, 60, base * 0.26 * (1 - k / (FX3.ghostCount + 1)), t * FX3.swirlSpin - k * 0.4);
      }
    }

    // Same-screen link: motes drift from the entrance to its exit.
    if (entryVisible && oy >= 0 && oy <= DESIGN_HEIGHT) {
      for (let i = 0; i < FX3.linkMotes; i++) {
        const p = (t / FX3.linkPeriod + i / FX3.linkMotes) % 1;
        sprite(ctx, fx.mote, ex + (ox - ex) * p, ey + (oy - ey) * p, 9, base * (cooling ? 0.18 : 0.5) * Math.sin(Math.PI * p));
      }
    }

    if (entryVisible) {
      const strength = cooling ? 0.35 : charging ? 1 : 0.9;
      const scale = collapseScale(age) * (charging ? 1.15 : 1);
      ctx.globalAlpha = base;
      drawVortex(ctx, fx, color, ex, ey - 6, cooling ? t * 0.5 : t, strength, scale);
      const shrink = collapseRing(age);
      if (shrink > 0) sprite(ctx, fx.ring[color], ex, ey - 6, 20 + 90 * shrink, base * shrink);
    }

    if (exitVisible) {
      // Exit marker: a small bobbing ring badge with a white core and two rising sparkles.
      const bob = Math.sin(t * 0.18 + pair.id) * 2;
      sprite(ctx, fx.halo[color], ox, oy - 4, 52, base * 0.5);
      sprite(ctx, fx.ring[color], ox, oy - 4 + bob, 34 * (1 + 0.06 * Math.sin(t * 0.3)), base * 0.95);
      sprite(ctx, fx.mote, ox, oy - 4 + bob, 12, base);
      for (let i = 0; i < 2; i++) {
        const rise = (t * 0.6 + i * 20) % 40;
        sprite(ctx, fx.spark, ox + (i ? 22 : -22), oy - 10 - rise, 12, base * 0.8 * (1 - rise / 40));
      }
      // Teleport arrival: burst ring, sparks flung outward, short streaks under the launched player.
      const burst = burstAlpha(age);
      if (burst > 0) {
        sprite(ctx, fx.ring[color], ox, oy - 4, burstRadius(age) * 2, base * burst);
        for (let i = 0; i < FX3.burstSparks; i++) {
          const angle = i * (Math.PI * 2 / FX3.burstSparks) + 0.3;
          const r = 14 + age * 7;
          sprite(ctx, fx.spark, ox + Math.cos(angle) * r, oy - 4 + Math.sin(angle) * r * 0.7, 16, base * burst);
        }
      }
      const trail = trailAlpha(age);
      for (let i = -1; trail > 0 && i <= 1; i++) {
        sprite(ctx, fx.streak, ox + i * 12, oy - 34 - age * 9, 14, base * trail * (i ? 0.55 : 0.9), 0, 76);
      }
    }
  }

  // Ring shots (环弹): a coloured glow under each shot and one trailing mote.
  const boss = world.arena?.boss;
  if (boss?.id === "ring_beast" && !boss.exited) {
    const shots = boss.projectiles;
    const trails = shots.length <= 6;
    for (let i = 0; i < shots.length && i < FX3.maxShotGlows; i++) {
      const shot = shots[i];
      const x = tween(shot.px, shot.x, alpha) * SX, y = (tween(shot.py, shot.y, alpha) - camera) * SY;
      sprite(ctx, fx.halo[1], x, y, 46, base * 0.6);
      if (trails) sprite(ctx, fx.mote, x - (shot.x - shot.px) * SX * 1.6, y - (shot.y - shot.py) * SY * 1.6, 12, base * 0.55);
    }
  }
  ctx.restore();
}

export function drawPortalFrontFx(ctx: CanvasRenderingContext2D, fx: Side3Fx, portals: Readonly<PortalController>,
                                  world: Readonly<World>, camera: number, alpha: number) {
  const t = world.tick + alpha;
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;
  ctx.save();
  const base = ctx.globalAlpha;

  // Cross-screen arrow: glowing chevron pair at the top edge above the exit's column.
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || (!pair.ephemeralExit && pair.exit.consumed)) continue;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = Math.max(36, Math.min(DESIGN_WIDTH - 36, tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW));
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    if (ey >= 0 && ey <= DESIGN_HEIGHT && oy < 0) {
      const y = 34 + Math.sin(t * 0.25) * 4;
      const climb = (t * 0.08) % 1;
      sprite(ctx, fx.halo[pair.color], ox, y, 70, base * 0.55);
      sprite(ctx, fx.arrow[pair.color], ox, y, 40, base);
      sprite(ctx, fx.arrow[pair.color], ox, y - 10 - climb * 12, 30, base * 0.6 * (1 - climb));
    }
  }

  const boss = world.arena?.boss;
  if (boss?.id === "ring_beast" && !boss.exited) {
    const ringBoss = boss as RingBeast;
    const bx = tween(boss.px, boss.x, alpha) * SX;
    const by = (tween(boss.py, boss.y, alpha) - camera) * SY;
    // Door shadow (门影): navy shadows grow under each chosen entrance and where each exit will appear.
    for (const tele of ringBoss.portalTelegraphs) {
      const grow = telegraphGrowth(tele.remaining, tele.total);
      const ex = tele.entry.x * SX + halfW, ey = (tele.entry.y - camera) * SY + halfH;
      const ox = tele.exitX * SX + halfW, oy = (tele.exitY - camera) * SY + halfH;
      for (const [x, y] of [[ex, ey], [ox, oy]] as const) {
        sprite(ctx, fx.shadow, x, y + 6, 70 + 30 * grow, base * (0.3 + 0.45 * grow), 0, 22 + 10 * grow);
      }
      if (tele.role) {
        ctx.globalAlpha = base;
        drawRoleTelegraph(ctx, tele.role, tele.color, ex, ey, ox, oy, grow, t);
        continue;
      }
      sprite(ctx, fx.swirl[tele.color], ex, ey - 6, 50 + 30 * grow, base * 0.6 * grow, t * FX3.swirlSpin);
      sprite(ctx, fx.ring[tele.color], ox, oy - 4, 96 - 52 * grow, base * (0.25 + 0.6 * grow));
    }
    // Ring shockwave warning (门环冲击): a pink ring breathing around the Boss; the safe gap keeps the canvas arc.
    const sw = ringBoss.shockwaveTelegraph;
    if (sw) {
      const ratio = 1 - sw.remaining / sw.total;
      const radius = 56 + ratio * 38;
      sprite(ctx, fx.ring[1], bx, by, radius * 2.5, base * (0.45 + 0.4 * Math.sin(world.tick * 0.8) ** 2));
      for (const side of [-1, 1]) {
        const a = sw.gapAngle + side * sw.gapHalfAngle;
        sprite(ctx, fx.spark, bx + Math.cos(a) * radius, by + Math.sin(a) * radius, 20, base);
      }
      ctx.globalAlpha = base;
      ctx.strokeStyle = PORTAL.colors[0];
      ctx.lineWidth = 5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(bx, by, radius, sw.gapAngle - sw.gapHalfAngle, sw.gapAngle + sw.gapHalfAngle);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Phase change (换阶段): ring and sparks burst from the Boss in the new phase colour during the 30-tick grace.
    const phase = ringBoss.phaseNumber;
    const phaseAge = ringBoss.phaseGrace > 0 ? FX3.phaseTicks - ringBoss.phaseGrace + alpha : -1;
    const burst = phase > 0 ? phaseRingAlpha(phaseAge) : 0;
    if (burst > 0) {
      const color = (phase - 1) % 3;
      sprite(ctx, fx.ring[color], bx, by, phaseRingRadius(phaseAge) * 2, base * burst);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4 + phaseAge * 0.04;
        const r = 30 + phaseAge * 6;
        sprite(ctx, fx.spark, bx + Math.cos(angle) * r, by + Math.sin(angle) * r, 18, base * burst);
      }
      const flash = portals.flash ? 0 : phaseFlashAlpha(phaseAge);
      if (flash > 0) {
        ctx.globalAlpha = base * flash;
        ctx.fillStyle = PORTAL.colors[color];
        ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      }
    }
  }
  ctx.restore();

  // Teleport full-screen color flash (6 ticks, alpha <= 0.2), unchanged.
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
