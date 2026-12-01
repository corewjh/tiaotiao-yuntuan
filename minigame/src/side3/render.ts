import { VIEW } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import type { StageObject, World } from "../core/types.ts";
import { FX3, RING_FX, burstAlpha, burstRadius, collapseRing, collapseScale, exitBreath, phaseFlashAlpha, phaseRingAlpha,
  phaseRingRadius, ringBurstProgress, softenColor, suctionAlpha, suctionPhase, telegraphGrowth, trailAlpha } from "./fx.ts";
import type { Side3Fx } from "./fx.ts";
import { movingPortalX, PORTAL } from "./portal.ts";
import type { PortalController, PortalPairState } from "./portal.ts";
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

const COSMIC_CORE = "#1b2458";
const STAR_GOLD = "#ffe87a";

function drawStarSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + i * (Math.PI / 4), rad = i % 2 === 0 ? r : r * 0.34;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number,
                  c0: string, c1: string, c2?: string) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  g.addColorStop(0, c0);
  if (c2) { g.addColorStop(0.5, c1); g.addColorStop(1, c2); } else g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r1, 0, Math.PI * 2);
  ctx.fill();
}

interface PortalArt {
  hasSprite?(key: string): boolean;
  sprite?(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w?: number, h?: number): void;
  panel?(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
}

function drawStarGateEntry(ctx: CanvasRenderingContext2D, ci: number, x: number, cy: number,
                           t: number, cool: boolean, chg: boolean, sc = 1, art?: PortalArt) {
  const raw = PORTAL.colors[ci], col = cool ? SOFT_COLORS[ci] : raw;
  const r = RING_FX.radius * (chg ? 1.12 : 1) * sc, y = cy - 28 * sc, spin = t * RING_FX.innerSpin * (cool ? 0.4 : 1);
  const k = `s3_portal_in_${ci}`, has = !!(art && art.hasSprite && art.sprite && art.hasSprite(k));
  ctx.save();
  ctx.globalAlpha *= cool ? (has ? 0.55 : 0.85) : 1;
  ctx.save(); ctx.translate(x, cy - 4); ctx.scale(1, 0.32);
  drawGlow(ctx, 0, 0, r * 0.15, r * 1.45, rgba(raw, cool ? 0.2 : 0.46), rgba(raw, 0));
  ctx.restore();
  if (has) {
    const bob = Math.sin(t * 0.16 + ci * 2) * 2.4 * sc, pul = 1 + 0.045 * Math.sin(t * 0.22 + ci);
    drawGlow(ctx, x, y + bob, r * 0.4, r + 24 * sc, rgba(raw, 0), rgba(raw, chg ? 0.46 : 0.26), rgba(raw, 0));
    art!.sprite!(ctx, k, x, y + bob, 98 * sc * pul * (chg ? 1.1 : 1));
    for (let i = 0; i < 3; i++) {
      const a = -spin * 0.7 + i * 2.094;
      drawStarSpark(ctx, x + Math.cos(a) * (r + 12 * sc), y + bob + Math.sin(a) * (r + 4 * sc), (i ? 4.2 : 5.8) * sc, i ? WHITE : STAR_GOLD, a);
    }
    ctx.restore(); return;
  }
  drawGlow(ctx, x, y, r * 0.35, r + 24 * sc, rgba(raw, 0), cool ? "rgba(235,238,245,0.22)" : rgba(raw, chg ? 0.52 : 0.34), rgba(raw, 0));
  ctx.fillStyle = cool ? "rgba(42,54,108,0.55)" : "rgba(27,36,88,0.86)";
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, 6.29); ctx.fill();
  drawGlow(ctx, x, y, 2, r - 4, rgba(WHITE, cool ? 0.45 : 0.85), rgba(raw, cool ? 0.28 : 0.62), rgba(COSMIC_CORE, 0));
  ctx.lineCap = "round"; ctx.strokeStyle = col; ctx.lineWidth = 3.6 * sc;
  for (let i = 0; i < 3; i++) { const a = spin + i * 2.094; ctx.beginPath(); ctx.arc(x, y, r * 0.66, a, a + 1.38); ctx.stroke(); }
  ctx.strokeStyle = WHITE; ctx.lineWidth = 2 * sc;
  for (let i = 0; i < 2; i++) { const a = -spin * 1.25 + i * 3.14; ctx.beginPath(); ctx.arc(x, y, r * 0.38, a, a + 1.63); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.strokeStyle = INK; ctx.lineWidth = 11 * sc; ctx.stroke();
  ctx.strokeStyle = WHITE; ctx.lineWidth = 7.5 * sc; ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 4.2 * sc; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = -spin * 0.75 + i * 2.094;
    drawStarSpark(ctx, x + Math.cos(a) * (r + 5 * sc), y + Math.sin(a) * (r + 5 * sc), (i ? 4.8 : 6.5) * sc, i ? WHITE : STAR_GOLD, a);
  }
  drawStarSpark(ctx, x, y, 5.5 * sc, WHITE, spin * 0.5);
  ctx.restore();
}

function drawRoleTrack(ctx: CanvasRenderingContext2D, ci: number, left: number, right: number, y: number) {
  ctx.save();
  ctx.strokeStyle = rgba(PORTAL.colors[ci], 0.30);
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(left, y - 26);
  ctx.lineTo(right, y - 26);
  ctx.stroke();
  ctx.restore();
}

function drawStarGateExit(ctx: CanvasRenderingContext2D, pair: Readonly<PortalPairState>, x: number, cy: number, t: number, art?: PortalArt) {
  const col = PORTAL.colors[pair.color], y = cy - 22, k = `s3_portal_out_${pair.color}`;
  const has = !!(art && art.hasSprite && art.sprite && art.hasSprite(k));
  ctx.save();
  if (pair.ephemeralExit && pair.exit.consumed) {
    const b = exitBreath(t), r = 24 + 4 * b;
    drawGlow(ctx, x, y, 4, r + 18, rgba(col, 0.34 + 0.18 * b), rgba(col, 0));
    if (has) { ctx.globalAlpha *= 0.52 + 0.32 * b; art!.sprite!(ctx, k, x, y, 54 + 6 * b); }
    else {
      ctx.globalAlpha *= 0.72 + 0.25 * b; ctx.lineDashOffset = -t; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
      ctx.strokeStyle = WHITE; ctx.lineWidth = 6.5; ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.setLineDash([]);
      drawStarSpark(ctx, x, y, 8 + 2 * b, col, t * 0.08);
      drawStarSpark(ctx, x, y, 4.5, WHITE, t * 0.08);
    }
    ctx.restore(); return;
  }
  const bob = Math.sin(t * 0.2 + pair.id) * 2.5;
  drawGlow(ctx, x, y + bob, 4, 38, rgba(col, 0.46), rgba(col, 0));
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const ph = (t * 0.07 + (i + 1) * 0.33) % 1, sy = y + 4 - ph * 26;
    ctx.globalAlpha = 0.7 * Math.sin(3.14 * ph); ctx.strokeStyle = i ? col : WHITE; ctx.lineWidth = i ? 2.2 : 3;
    ctx.beginPath(); ctx.moveTo(x + i * 14, sy); ctx.lineTo(x + i * 14, sy - 11); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (has) art!.sprite!(ctx, k, x, y + bob, 56 * (1 + 0.04 * Math.sin(t * 0.25 + pair.id)));
  else {
    ctx.beginPath(); ctx.arc(x, y + bob, 16, 0, 6.29);
    ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.stroke();
    ctx.strokeStyle = WHITE; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.fillStyle = col; ctx.fill();
    drawStarSpark(ctx, x, y + bob, 8.5, WHITE, t * 0.06);
  }
  ctx.restore();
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

function drawRoleTelegraph(ctx: CanvasRenderingContext2D, colorIndex: number,
                           ex: number, ey: number, ox: number, oy: number, grow: number, t: number) {
  const color = PORTAL.colors[colorIndex];
  const ringAlpha = 0.35 + 0.58 * grow;
  ctx.save();
  ctx.lineDashOffset = -t;
  ctx.setLineDash([8, 6]);
  drawDashedCircle(ctx, ex, ey - 26, RING_FX.radius + 24 * (1 - grow), color, ringAlpha);
  drawDashedCircle(ctx, ox, oy - 18, 20 + 16 * (1 - grow), color, ringAlpha);
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.4 + 0.55 * grow;
  drawStarSpark(ctx, ex, ey - 26, 7 * (0.6 + 0.4 * grow), color, t * 0.12);
  drawStarSpark(ctx, ox, oy - 18, 6 * (0.6 + 0.4 * grow), WHITE, -t * 0.12);
  ctx.restore();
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

export function portalFlashAlpha(remaining: number): number {
  if (remaining <= 0) return 0;
  return PORTAL.flashMaxAlpha * Math.min(1, remaining / PORTAL.flashTicks);
}

function drawPortalFlash(ctx: CanvasRenderingContext2D, portals: Readonly<PortalController>) {
  if (!portals.flash) return;
  const flashAlpha = portalFlashAlpha(portals.flash.remaining);
  if (flashAlpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= flashAlpha;
  ctx.fillStyle = PORTAL.colors[portals.flash.color];
  ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
  ctx.restore();
}

/** M3.3f §3: Ring Beast color-matched Star-Ring pair (no directional arrows; identical with or without textures). */
function drawRolePair(ctx: CanvasRenderingContext2D, portals: Readonly<PortalController>, pair: Readonly<PortalPairState>,
                      world: Readonly<World>, ex: number, ey: number, ox: number, oy: number, alpha: number, halfW: number, art?: PortalArt) {
  const t = world.tick + alpha;
  if (pair.moveRange > 0) {
    drawRoleTrack(ctx, pair.color, pair.moveOriginX * SX + halfW, (pair.moveOriginX + pair.moveRange) * SX + halfW, ey);
  }
  drawStarGateExit(ctx, pair, ox, oy, t, art);
  drawRoleExitBurst(ctx, pair, ox, oy - 22, world.tick, alpha, teleportAge(pair, world.tick, alpha));
  drawStarGateEntry(ctx, pair.color, ex, ey, t, portals.isCooling(pair, world.tick), !!(portals.pending && portals.pending.pair === pair), 1, art);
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

  const pArt = art as PortalArt | undefined;
  if (fx) drawPortalBehindFx(ctx, fx, portals, world, camera, alpha, pArt);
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
      drawRolePair(ctx, portals, pair, world, ex, ey, ox, oy, alpha, halfW, pArt);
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

    // Same-screen dashed starlight link between entrance and exit
    if (entryVisible && exitVisible) {
      ctx.save();
      ctx.globalAlpha *= cooling ? 0.2 : 0.45;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(ex, ey - 28);
      ctx.lineTo(ox, oy - 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Unified Cosmic Star-Ring entrance & matching Star-Beacon exit
    if (entryVisible) {
      drawStarGateEntry(ctx, pair.color, ex, ey, t, cooling, !!(portals.pending && portals.pending.pair === pair), 1, pArt);
    }
    if (exitVisible) {
      drawStarGateExit(ctx, pair, ox, oy, t, pArt);
    }
  }

  if (hint) {
    const x = hint.x * SX;
    const y = (hint.y - camera) * SY;
    if (y > 112 && y < DESIGN_HEIGHT - 44) {
      if (pArt && pArt.panel) pArt.panel(ctx, x - 180, y - 22, 360, 44, "ui_btn_secondary");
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
  const boss = world.arena ? world.arena.boss : null;
  if (!boss || boss.id !== "ring_beast" || boss.exited) return;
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
  const boss = world.arena ? world.arena.boss : null;
  if (boss && boss.id === "ring_beast" && !boss.exited) {
    const ringBoss = boss as RingBeast;
    for (const tele of ringBoss.portalTelegraphs) {
      const pulse = 0.25 + 0.35 * (1 - tele.remaining / tele.total);
      const color = PORTAL.colors[tele.color];
      const ex = tele.entry.x * SX + halfW;
      const ey = (tele.entry.y - camera) * SY + halfH;
      const ox = tele.exitX * SX + halfW;
      const oy = (tele.exitY - camera) * SY + halfH;
      if (tele.role) {
        drawRoleTelegraph(ctx, tele.color, ex, ey, ox, oy, telegraphGrowth(tele.remaining, tele.total),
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

  drawPortalFlash(ctx, portals);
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

export function drawPortalBehindFx(ctx: CanvasRenderingContext2D, fx: Side3Fx, portals: Readonly<PortalController>,
                                   world: Readonly<World>, camera: number, alpha: number, art?: PortalArt) {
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
    const charging = !!(portals.pending && portals.pending.pair === pair);
    if (pair.role) {
      ctx.globalAlpha = base;
      drawRolePair(ctx, portals, pair, world, ex, ey, ox, oy, alpha, halfW, art);
      continue;
    }

    // 3-3 moving entrance: soft track plus afterimages at the positions it held a few ticks ago.
    if (pair.moveRange > 0 && entryVisible) {
      const left = pair.moveOriginX * SX + halfW, right = (pair.moveOriginX + pair.moveRange) * SX + halfW;
      ctx.globalAlpha = base * 0.24;
      ctx.drawImage(fx.halo[color], left - 30, ey - 40, right - left + 60, 24);
      for (let k = 1; k <= FX3.ghostCount; k++) {
        const gx = movingPortalX(pair.moveOriginX, pair.moveRange, world.tick - k * FX3.ghostStep) * SX + halfW;
        sprite(ctx, fx.swirl[color], gx, ey - 28, 56, base * 0.24 * (1 - k / (FX3.ghostCount + 1)), t * FX3.swirlSpin - k * 0.4);
      }
    }

    // Same-screen link: starlight motes drift from the entrance ring to its matching exit beacon.
    if (entryVisible && oy >= 0 && oy <= DESIGN_HEIGHT) {
      for (let i = 0; i < FX3.linkMotes; i++) {
        const p = (t / FX3.linkPeriod + i / FX3.linkMotes) % 1;
        sprite(ctx, fx.mote, ex + (ox - ex) * p, (ey - 28) + ((oy - 22) - (ey - 28)) * p, 9, base * (cooling ? 0.18 : 0.55) * Math.sin(Math.PI * p));
      }
    }

    if (entryVisible) {
      const strength = cooling ? 0.35 : charging ? 1 : 0.92;
      const scale = collapseScale(age) * (charging ? 1.12 : 1);
      ctx.globalAlpha = base;
      sprite(ctx, fx.halo[color], ex, ey - 28, 98 * scale, base * strength * (0.48 + 0.14 * Math.sin(t * 0.21)));
      for (let i = 0; i < FX3.suctionMotes; i++) {
        const phase = suctionPhase(cooling ? t * 0.5 : t, i);
        const radius = FX3.suctionRadius * scale * (1 - phase);
        const angle = i * 1.2566 + phase * 4 + t * 0.05;
        sprite(ctx, fx.mote, ex + Math.cos(angle) * radius, (ey - 28) + Math.sin(angle) * radius * 0.62,
          (10 - 4.5 * phase) * scale, base * strength * suctionAlpha(phase));
      }
      ctx.globalAlpha = base;
      drawStarGateEntry(ctx, color, ex, ey, t, cooling, charging, scale, art);
      const shrink = collapseRing(age);
      if (shrink > 0) sprite(ctx, fx.ring[color], ex, ey - 28, 20 + 88 * shrink, base * shrink);
    }

    if (exitVisible) {
      ctx.globalAlpha = base;
      sprite(ctx, fx.halo[color], ox, oy - 22, 56, base * 0.48);
      drawStarGateExit(ctx, pair, ox, oy, t, art);
      for (let i = 0; i < 2; i++) {
        const rise = (t * 0.6 + i * 20) % 40;
        sprite(ctx, fx.spark, ox + (i ? 22 : -22), oy - 22 - rise, 12, base * 0.8 * (1 - rise / 40));
      }
      // Teleport arrival: burst ring, sparks flung outward, short streaks under the launched player.
      const burst = burstAlpha(age);
      if (burst > 0) {
        sprite(ctx, fx.ring[color], ox, oy - 18, burstRadius(age) * 2, base * burst);
        for (let i = 0; i < FX3.burstSparks; i++) {
          const angle = i * (Math.PI * 2 / FX3.burstSparks) + 0.3;
          const r = 14 + age * 7;
          sprite(ctx, fx.spark, ox + Math.cos(angle) * r, oy - 18 + Math.sin(angle) * r * 0.7, 16, base * burst);
        }
      }
      const trail = trailAlpha(age);
      for (let i = -1; trail > 0 && i <= 1; i++) {
        sprite(ctx, fx.streak, ox + i * 12, oy - 48 - age * 9, 14, base * trail * (i ? 0.55 : 0.9), 0, 76);
      }
    }
  }

  // Ring shots (环弹): a coloured glow under each shot and one trailing mote.
  const boss = world.arena ? world.arena.boss : null;
  if (boss && boss.id === "ring_beast" && !boss.exited) {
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

  const boss = world.arena ? world.arena.boss : null;
  if (boss && boss.id === "ring_beast" && !boss.exited) {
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
        drawRoleTelegraph(ctx, tele.color, ex, ey, ox, oy, grow, t);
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

  drawPortalFlash(ctx, portals);
}
