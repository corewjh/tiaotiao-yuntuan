// M3.14 arched history jump trails & animated shop trail previews (bundled in subpkg_skins, 0 B main-bundle cost).
import { VIEW } from "../core/constants.ts";
import type { Appearance } from "../core/shop.ts";
import type { World } from "../core/types.ts";

export type TrailCosmetic = NonNullable<Appearance["trail"]>;

interface TrailPoint {
  wx: number;
  wy: number;
  life: number;
}

const SX = 768 / VIEW;
const SY = 1024 / VIEW;
const MAX_POINTS = 18;
const MAX_JUMP_DIST = 26; // Reset buffer on respawn / portal teleport so no stray cross-screen line appears.
const LIFE_STEP = 1 / MAX_POINTS;

let trackedWorld: Readonly<World> | null = null;
let trackedTick = -1;
let trackedTrailId = "";
let points: TrailPoint[] = [];

export function resetTrailHistory() {
  trackedWorld = null;
  trackedTick = -1;
  trackedTrailId = "";
  points = [];
}

function drawFourStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRibbonLayer(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[],
                         width: number, color: string, baseAlpha: number, offsetX = 0, offsetY = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n; // 1 at head, -> 0 at tail
    const p0 = pts[i], p1 = pts[i + 1];
    ctx.globalAlpha = baseAlpha * t * t;
    ctx.lineWidth = Math.max(1.2, width * (0.28 + 0.72 * t));
    ctx.beginPath();
    ctx.moveTo(p0.x + offsetX * (1 - t * 0.3), p0.y + offsetY * (1 - t * 0.3));
    ctx.lineTo(p1.x + offsetX * (1 - t * 0.3), p1.y + offsetY * (1 - t * 0.3));
    ctx.stroke();
  }
  ctx.restore();
}

function sampleAlong(pts: readonly { x: number; y: number }[], u: number) {
  const maxIdx = pts.length - 1;
  const pos = Math.max(0, Math.min(maxIdx, u * maxIdx));
  const i = Math.min(maxIdx - 1, Math.floor(pos));
  const f = pos - i;
  const a = pts[i], b = pts[i + 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + dx * f, y: a.y + dy * f, nx: -dy / len, ny: dx / len };
}

function renderTrailCurve(ctx: CanvasRenderingContext2D, trail: TrailCosmetic,
                          pts: readonly { x: number; y: number }[], phase: number, scale = 1) {
  if (pts.length < 2) return;
  ctx.save();

  if (trail.id === "trail-rainbow") {
    // Pastel 5-band watercolor rainbow ribbon + translucent glossy bubbles at the tail.
    const cols = trail.colors;
    const spread = 3.2 * scale;
    for (let b = 0; b < cols.length; b++) {
      const off = (b - (cols.length - 1) / 2) * spread;
      drawRibbonLayer(ctx, pts, 4.4 * scale, cols[b], 0.42, off * 0.7, off * 0.55);
    }
    drawRibbonLayer(ctx, pts, 3.2 * scale, "#ffffff", 0.32);
    for (let i = 0; i < 6; i++) {
      const u = ((phase * 0.55 + i / 6) % 1) * 0.88 + 0.08;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 3 + i * 2.1) * (5 + u * 10) * scale;
      const bx = s.x + s.nx * sway;
      const by = s.y + s.ny * sway;
      const r = (3.4 + (1 - u) * 4.4) * scale;
      ctx.globalAlpha = (1 - u) * 0.52;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = (1 - u) * 0.72;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(bx - r * 0.32, by - r * 0.32, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trail.id === "trail-rain") {
    // Clear sky-blue water stream + soft glossy rain droplets + fine mist droplets (no harsh dark strokes).
    drawRibbonLayer(ctx, pts, 11 * scale, "#a3e8f9", 0.22);
    drawRibbonLayer(ctx, pts, 4.6 * scale, "#d8f6ff", 0.44);
    for (let i = 0; i < 7; i++) {
      const u = ((phase * 0.7 + i / 7) % 1) * 0.9 + 0.05;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.6 + i * 2.4) * (4 + u * 9) * scale;
      const dx = s.x + s.nx * sway;
      const dy = s.y + s.ny * sway;
      const r = (3.2 + (1 - u) * 4.2) * scale;
      ctx.globalAlpha = (1 - u) * 0.68;
      ctx.fillStyle = trail.colors[i % trail.colors.length];
      ctx.beginPath();
      ctx.moveTo(dx, dy - r * 1.35);
      ctx.quadraticCurveTo(dx + r * 1.15, dy + r * 0.35, dx, dy + r);
      ctx.quadraticCurveTo(dx - r * 1.15, dy + r * 0.35, dx, dy - r * 1.35);
      ctx.fill();
      ctx.globalAlpha = (1 - u) * 0.85;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(dx - r * 0.24, dy + r * 0.08, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const u = ((phase * 0.9 + i * 0.21) % 1) * 0.82 + 0.14;
      const s = sampleAlong(pts, u);
      const sway = Math.cos(phase * 3.1 + i * 1.9) * (8 + u * 12) * scale;
      ctx.globalAlpha = (1 - u) * 0.55;
      ctx.fillStyle = "#e8fbff";
      ctx.beginPath();
      ctx.arc(s.x + s.nx * sway, s.y + s.ny * sway, (1.8 + (1 - u) * 1.8) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trail.id === "crown-trail") {
    // 36-crown Royal Starlight: warm champagne-gold dual ribbon + sparkling golden stardust & fine glints.
    drawRibbonLayer(ctx, pts, 14 * scale, "#ffd36e", 0.26);
    drawRibbonLayer(ctx, pts, 5.5 * scale, "#fff9d6", 0.58);
    for (let i = 0; i < 8; i++) {
      const u = ((phase * 0.5 + i / 8) % 1) * 0.92 + 0.04;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.4 + i * 2.2) * (5 + u * 12) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.72 + 0.28 * Math.sin(phase * 7 + i * 1.7);
      const r = (4.2 + (1 - u) * 6.2) * scale * twinkle;
      ctx.globalAlpha = (1 - u) * 0.34;
      ctx.fillStyle = "#ffd36e";
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = (1 - u) * 0.88;
      ctx.fillStyle = i % 2 === 0 ? "#fffbe0" : "#ffd66b";
      drawFourStar(ctx, sx, sy, r, phase * 1.4 + i);
    }
  } else if (trail.id === "crown-trail-comet") {
    // 50-crown Royal Comet: dreamy star-violet outer aura + luminous champagne-gold comet core + drifting star shards.
    drawRibbonLayer(ctx, pts, 20 * scale, "#bfa2ff", 0.24);
    drawRibbonLayer(ctx, pts, 11 * scale, "#ffd36e", 0.38);
    drawRibbonLayer(ctx, pts, 4.6 * scale, "#fffdf0", 0.72);
    // Soft comet head glow right behind the mascot.
    const head = pts[0];
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = "#ffe58f";
    ctx.beginPath();
    ctx.arc(head.x, head.y, 11 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = "#fffef5";
    ctx.beginPath();
    ctx.arc(head.x, head.y, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const u = ((phase * 0.65 + i / 9) % 1) * 0.9 + 0.06;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.8 + i * 2.5) * (6 + u * 14) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.7 + 0.3 * Math.sin(phase * 8 + i * 2);
      const r = (3.8 + (1 - u) * 6.5) * scale * twinkle;
      ctx.globalAlpha = (1 - u) * 0.85;
      ctx.fillStyle = i % 3 === 0 ? "#e6d8ff" : i % 3 === 1 ? "#fff9d2" : "#ffd06b";
      drawFourStar(ctx, sx, sy, r, -phase * 1.8 + i * 0.9);
    }
  } else {
    // trail-stars (Stardust): pastel periwinkle nebula mist + drifting cream-gold & lavender sparkles.
    drawRibbonLayer(ctx, pts, 12 * scale, "#c8d0ff", 0.24);
    drawRibbonLayer(ctx, pts, 4.4 * scale, "#fff8d6", 0.42);
    for (let i = 0; i < 8; i++) {
      const u = ((phase * 0.55 + i / 8) % 1) * 0.9 + 0.05;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.2 + i * 2.3) * (5 + u * 13) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.75 + 0.25 * Math.sin(phase * 6 + i * 1.8);
      const r = (3.6 + (1 - u) * 5.2) * scale * twinkle;
      ctx.globalAlpha = (1 - u) * 0.82;
      ctx.fillStyle = trail.colors[i % trail.colors.length];
      if (i % 3 === 2) {
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawFourStar(ctx, sx, sy, r, phase * 1.2 + i * 0.7);
      }
    }
  }

  ctx.restore();
}

export function drawArchedTrail(ctx: CanvasRenderingContext2D, trail: TrailCosmetic, world: Readonly<World>,
                                camera: number, alpha: number, hidePlayer: boolean) {
  if (trackedWorld !== world || trackedTrailId !== trail.id || world.tick < trackedTick) {
    trackedWorld = world;
    trackedTrailId = trail.id;
    trackedTick = world.tick;
    points = [];
  }
  const p = world.player;
  const dir = p.flip ? p.flip.direction : 1;
  const active = !hidePlayer && p.state !== "standing" && p.state !== "dead" && p.state !== "hurt";
  const curWx = p.px + (p.x - p.px) * alpha;
  const curWy = p.py + (p.y - p.py) * alpha - 2.6 * dir;

  if (world.tick !== trackedTick) {
    trackedTick = world.tick;
    for (const pt of points) pt.life -= LIFE_STEP;
    points = points.filter(pt => pt.life > 0.04);
    if (active) {
      const prev = points[0];
      if (prev && Math.hypot(curWx - prev.wx, curWy - prev.wy) > MAX_JUMP_DIST) {
        points = [];
      }
      if (!prev || Math.hypot(curWx - prev.wx, curWy - prev.wy) >= 0.45) {
        points.unshift({ wx: curWx, wy: curWy, life: 1 });
        if (points.length > MAX_POINTS) points.pop();
      }
    }
  }

  if (points.length < 2) return;
  const screenPts = points.map((pt, i) => ({
    x: (i === 0 && active ? curWx : pt.wx) * SX,
    y: ((i === 0 && active ? curWy : pt.wy) - camera) * SY,
  }));
  renderTrailCurve(ctx, trail, screenPts, (world.tick + alpha) * 0.16, 1);
}

export function drawShopTrail(ctx: CanvasRenderingContext2D, trail: TrailCosmetic,
                              cx: number, cy: number, width: number, height: number) {
  // Smooth animated upward jump-arc preview in shop card (live flowing motion).
  const phase = (Date.now() % 12000) / 700;
  const pts: { x: number; y: number }[] = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0 = head (top-right), 1 = tail (bottom-left)
    const x = cx + (0.44 - t * 0.88) * width;
    const arch = Math.sin(t * Math.PI) * height * 0.36;
    const slope = (t - 0.5) * height * 0.56;
    const wave = Math.sin(phase * 1.4 - t * 3.2) * 3.5;
    const y = cy + slope - arch + wave;
    pts.push({ x, y });
  }
  renderTrailCurve(ctx, trail, pts, phase, Math.max(0.85, width / 170));
}
