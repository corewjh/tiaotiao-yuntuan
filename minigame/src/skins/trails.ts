// M3.14 crisp cartoon-outlined arched jump trails & scenic shop previews (bundled in subpkg_skins, 0 B main cost).
import { VIEW } from "../core/constants.ts";
import type { Appearance } from "../core/shop.ts";
import type { World } from "../core/types.ts";

export type TrailCosmetic = NonNullable<Appearance["trail"]>;

interface TrailPoint {
  wx: number;
  wy: number;
  life: number;
}

interface Pt {
  x: number;
  y: number;
}

const SX = 768 / VIEW;
const SY = 1024 / VIEW;
const INK = "#25234a";
const MAX_POINTS = 14;
const MAX_JUMP_DIST = 28;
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

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Subdivides coarse 60ms logic points into a smooth quadratic midpoint curve. */
function smoothCurve(raw: readonly Pt[]): Pt[] {
  if (raw.length <= 2) return [...raw];
  const out: Pt[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = raw[i - 1], cur = raw[i], next = raw[i + 1];
    const m0x = (prev.x + cur.x) * 0.5, m0y = (prev.y + cur.y) * 0.5;
    const m1x = (cur.x + next.x) * 0.5, m1y = (cur.y + next.y) * 0.5;
    for (let s = 1; s <= 2; s++) {
      const t = s / 2;
      const mt = 1 - t;
      out.push({
        x: mt * mt * m0x + 2 * mt * t * cur.x + t * t * m1x,
        y: mt * mt * m0y + 2 * mt * t * cur.y + t * t * m1y,
      });
    }
  }
  out.push(raw[raw.length - 1]);
  return out;
}

function drawFourStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                      fill: string, stroke: string, lw: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  // Crisp inner glint
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, r * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                     fill: string, stroke: string, lw: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.65, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.65, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function drawTaperedRibbon(ctx: CanvasRenderingContext2D, pts: readonly Pt[],
                           width: number, color: string, baseAlpha: number, offsetX = 0, offsetY = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n; // 1 at head -> 0 at tail
    const fade = Math.pow(t, 0.72);
    const p0 = pts[i], p1 = pts[i + 1];
    ctx.globalAlpha = baseAlpha * fade;
    ctx.lineWidth = Math.max(1.6, width * (0.24 + 0.76 * t));
    ctx.beginPath();
    ctx.moveTo(p0.x + offsetX, p0.y + offsetY);
    ctx.lineTo(p1.x + offsetX, p1.y + offsetY);
    ctx.stroke();
  }
  ctx.restore();
}

function sampleAlong(pts: readonly Pt[], u: number) {
  const maxIdx = pts.length - 1;
  const pos = Math.max(0, Math.min(maxIdx, u * maxIdx));
  const i = Math.min(maxIdx - 1, Math.floor(pos));
  const f = pos - i;
  const a = pts[i], b = pts[i + 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + dx * f, y: a.y + dy * f, nx: -dy / len, ny: dx / len };
}

function drawMiniCloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#4b6296";
  ctx.lineWidth = Math.max(1.4, r * 0.22);
  ctx.beginPath();
  ctx.arc(x - r * 0.65, y + r * 0.14, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x, y - r * 0.14, r * 0.82, 0, Math.PI * 2);
  ctx.arc(x + r * 0.68, y + r * 0.12, r * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function drawSoftSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.24;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderTrailCurve(ctx: CanvasRenderingContext2D, trail: TrailCosmetic,
                          rawPts: readonly Pt[], phase: number, scale = 1) {
  if (rawPts.length < 2) return;
  const pts = smoothCurve(rawPts);
  const lw = Math.max(1.6, 2.0 * scale);
  ctx.save();

  if (trail.id === "trail-rainbow") {
    // Pure 7-color full rainbow ribbon + fluffy mini white clouds at the tail + delicate white sparkles.
    const cols = ["#ff5c7a", "#ff9b42", "#ffe047", "#52d68a", "#3ed4e8", "#4da6ff", "#a67bff"];
    const spread = 2.85 * scale;
    drawTaperedRibbon(ctx, pts, 26 * scale, "#3d4c7a", 0.22);
    for (let b = 0; b < cols.length; b++) {
      const off = (b - (cols.length - 1) / 2) * spread;
      drawTaperedRibbon(ctx, pts, 4.1 * scale, cols[b], 0.92, off * 0.52, off * 0.85);
    }
    drawTaperedRibbon(ctx, pts, 2.2 * scale, "#ffffff", 0.42);
    // Fluffy mini white clouds clustered softly around the tail end of the rainbow.
    const cloudSpecs: readonly [number, number, number][] = [
      [0.64, -7, 7.6],
      [0.80, 6, 9.2],
      [0.93, -3, 7.0],
    ];
    for (let i = 0; i < cloudSpecs.length; i++) {
      const [u, lat, baseR] = cloudSpecs[i];
      const s = sampleAlong(pts, u);
      const drift = Math.sin(phase * 1.8 + i * 2.1) * 3.2 * scale;
      drawMiniCloud(ctx, s.x + s.nx * (lat * scale + drift), s.y + s.ny * (lat * scale + drift), baseR * scale, 0.92 - i * 0.14);
    }
    // Delicate airy white micro-sparkles along the rainbow arc.
    for (let i = 0; i < 4; i++) {
      const u = ((phase * 0.45 + i * 0.25) % 1) * 0.68 + 0.08;
      const s = sampleAlong(pts, u);
      const lat = Math.sin(phase * 2.4 + i * 2.6) * 10 * scale;
      const twinkle = 0.65 + 0.35 * Math.sin(phase * 6.5 + i * 1.7);
      drawSoftSpark(ctx, s.x + s.nx * lat, s.y + s.ny * lat, (4.2 + (1 - u) * 3.2) * scale * twinkle, (1 - u) * 0.9);
    }
  } else if (trail.id === "trail-rain") {
    // Crisp slanted rain streaks + soft expanding water ripple rings + delicate mist ribbon (zero bulky teardrops).
    drawTaperedRibbon(ctx, pts, 11 * scale, "#62c4ff", 0.34);
    drawTaperedRibbon(ctx, pts, 4.2 * scale, "#dcf7ff", 0.62);
    // Fine shimmering slanted rain streaks trailing along the path.
    ctx.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const u = ((phase * 0.72 + i / 11) % 1) * 0.92 + 0.04;
      const s = sampleAlong(pts, u);
      const lat = Math.sin(i * 2.9 + phase * 1.4) * (10 + u * 16) * scale;
      const rx = s.x + s.nx * lat;
      const ry = s.y + s.ny * lat;
      const len = (11 + (i % 3) * 5.5) * scale * (0.65 + 0.35 * (1 - u));
      const dx = -0.34 * len, dy = 0.94 * len;
      ctx.globalAlpha = Math.pow(1 - u, 0.6) * (i % 2 === 0 ? 0.9 : 0.74);
      ctx.strokeStyle = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#c6f2ff" : "#5ac4ff";
      ctx.lineWidth = (i % 3 === 0 ? 2.1 : 1.7) * scale;
      ctx.beginPath();
      ctx.moveTo(rx - dx * 0.45, ry - dy * 0.45);
      ctx.lineTo(rx + dx * 0.55, ry + dy * 0.55);
      ctx.stroke();
    }
    // Gentle expanding concentric water ripples along the mid-to-tail arc.
    for (let i = 0; i < 3; i++) {
      const cycle = (phase * 0.48 + i / 3) % 1;
      const u = 0.24 + cycle * 0.66;
      const s = sampleAlong(pts, u);
      const lat = (i - 1) * 7 * scale;
      const rx = (5.5 + cycle * 11.5) * scale;
      const ry = rx * 0.46;
      const alpha = (1 - cycle) * 0.78;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.4, (2.3 - cycle * 1.0) * scale);
      ctx.beginPath();
      ctx.ellipse(s.x + s.nx * lat, s.y + s.ny * lat, rx, ry, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = "#48b6ff";
      ctx.lineWidth = Math.max(1.1, 1.4 * scale);
      ctx.beginPath();
      ctx.ellipse(s.x + s.nx * lat, s.y + s.ny * lat, rx + 2.2 * scale, ry + 1.0 * scale, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (trail.id === "crown-trail") {
    // 36-crown Royal Starlight: rich champagne-gold ribbon + outlined golden royal stars & diamond foils.
    drawTaperedRibbon(ctx, pts, 21 * scale, "#8a5314", 0.32);
    drawTaperedRibbon(ctx, pts, 15 * scale, "#ffbe3b", 0.78);
    drawTaperedRibbon(ctx, pts, 6.2 * scale, "#fff6c2", 0.9);
    for (let i = 0; i < 8; i++) {
      const u = ((phase * 0.5 + i / 8) % 1) * 0.9 + 0.04;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.3 + i * 2.1) * (7 + u * 14) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.82 + 0.18 * Math.sin(phase * 6 + i * 1.7);
      const r = (6.5 + (1 - u) * 7.2) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.96;
      if (i % 3 === 2) {
        drawDiamond(ctx, sx, sy, r * 0.78, phase * 1.5 + i, "#ffe785", "#7a4712", lw);
      } else {
        drawFourStar(ctx, sx, sy, r, phase * 1.2 + i, i % 2 === 0 ? "#ffd447" : "#fff5b8", "#6e4010", lw);
      }
    }
  } else if (trail.id === "crown-trail-comet") {
    // 50-crown Royal Comet: royal star-violet outer wing + radiant gold comet core + large violet/gold outlined stars.
    drawTaperedRibbon(ctx, pts, 26 * scale, "#3a2570", 0.36);
    drawTaperedRibbon(ctx, pts, 20 * scale, "#8d63f5", 0.74);
    drawTaperedRibbon(ctx, pts, 11.5 * scale, "#ffc842", 0.88);
    drawTaperedRibbon(ctx, pts, 4.8 * scale, "#fffdf2", 0.94);
    const head = pts[0];
    ctx.globalAlpha = 0.95;
    drawFourStar(ctx, head.x, head.y, 13.5 * scale, phase * 2.2, "#fff4a8", "#3a2570", lw);
    for (let i = 0; i < 9; i++) {
      const u = ((phase * 0.6 + i / 9) % 1) * 0.88 + 0.08;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.7 + i * 2.4) * (7 + u * 16) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.8 + 0.2 * Math.sin(phase * 7 + i * 2);
      const r = (6.0 + (1 - u) * 7.5) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.95;
      const fill = i % 3 === 0 ? "#c3a1ff" : i % 3 === 1 ? "#ffd447" : "#fff7c7";
      drawFourStar(ctx, sx, sy, r, -phase * 1.6 + i * 0.9, fill, "#332263", lw);
    }
  } else {
    // trail-stars (Stardust): periwinkle cosmic ribbon + crisp navy-outlined golden & lavender cartoon stars.
    drawTaperedRibbon(ctx, pts, 18 * scale, "#3f4a8a", 0.3);
    drawTaperedRibbon(ctx, pts, 13 * scale, "#8998ff", 0.68);
    drawTaperedRibbon(ctx, pts, 5.2 * scale, "#fff2a8", 0.86);
    const starCols = ["#ffd94a", "#fff29c", "#bfa8ff"];
    for (let i = 0; i < 8; i++) {
      const u = ((phase * 0.54 + i / 8) % 1) * 0.9 + 0.05;
      const s = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.2 + i * 2.2) * (6 + u * 14) * scale;
      const sx = s.x + s.nx * sway;
      const sy = s.y + s.ny * sway;
      const twinkle = 0.82 + 0.18 * Math.sin(phase * 6 + i * 1.7);
      const r = (6.0 + (1 - u) * 6.8) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.95;
      if (i % 4 === 3) {
        ctx.fillStyle = "#fff4a8";
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.4, 1.6 * scale);
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        drawFourStar(ctx, sx, sy, r, phase * 1.1 + i * 0.7, starCols[i % starCols.length], INK, lw);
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
  const curWy = p.py + (p.y - p.py) * alpha - 2.8 * dir;

  if (world.tick !== trackedTick) {
    trackedTick = world.tick;
    const decay = p.landed || !active ? LIFE_STEP * 2.2 : LIFE_STEP;
    for (const pt of points) pt.life -= decay;
    points = points.filter(pt => pt.life > 0.05);
    if (active) {
      const prev = points[0];
      if (prev && Math.hypot(curWx - prev.wx, curWy - prev.wy) > MAX_JUMP_DIST) {
        points = [];
      }
      if (!prev || Math.hypot(curWx - prev.wx, curWy - prev.wy) >= 0.35) {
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

function drawScenicBackdrop(ctx: CanvasRenderingContext2D, trailId: string,
                            x: number, y: number, w: number, h: number, phase: number) {
  const night = trailId === "trail-stars" || trailId === "crown-trail" || trailId === "crown-trail-comet";
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 18);
  const grad = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y + h) : null;
  if (grad) {
    if (trailId === "crown-trail-comet") {
      grad.addColorStop(0, "#241d4d");
      grad.addColorStop(1, "#4c3b85");
    } else if (trailId === "crown-trail") {
      grad.addColorStop(0, "#2a2d5c");
      grad.addColorStop(1, "#544c8a");
    } else if (night) {
      grad.addColorStop(0, "#2b366e");
      grad.addColorStop(1, "#5265ab");
    } else if (trailId === "trail-rain") {
      grad.addColorStop(0, "#4ca6e8");
      grad.addColorStop(1, "#9edaff");
    } else {
      grad.addColorStop(0, "#62c0ff");
      grad.addColorStop(1, "#bceaff");
    }
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = night ? "#353f7a" : "#7fd2ff";
  }
  ctx.fill();
  ctx.clip();

  if (night) {
    // Soft twinkling distant star dots
    ctx.fillStyle = "#fff7c8";
    const stars = [[0.14, 0.24], [0.28, 0.72], [0.76, 0.22], [0.86, 0.68], [0.54, 0.82]];
    for (let i = 0; i < stars.length; i++) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(phase * 2.5 + i * 1.9);
      ctx.beginPath();
      ctx.arc(x + stars[i][0] * w, y + stars[i][1] * h, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft distant mini cloud puffs on sky backdrop
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    const puffs = [[0.18, 0.78, 20], [0.27, 0.81, 14], [0.82, 0.3, 18], [0.89, 0.33, 13]];
    for (const [rx, ry, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x + rx * w, y + ry * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawShopTrail(ctx: CanvasRenderingContext2D, trail: TrailCosmetic,
                              cx: number, cy: number, width: number, height: number) {
  const phase = (Date.now() % 12000) / 650;
  const winW = Math.max(160, Math.min(264, width + 36));
  const winH = Math.max(82, Math.min(138, height + 26));
  const wx = cx - winW / 2;
  const wy = cy - winH / 2;

  drawScenicBackdrop(ctx, trail.id, wx, wy, winW, winH, phase);

  // Smooth lively upward jump-arc preview clipped cleanly inside the scenic sky window.
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.clip();
  const pts: Pt[] = [];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0 = head (right-top), 1 = tail (left-bottom)
    const x = cx + (0.38 - t * 0.76) * winW;
    const arch = Math.sin(t * Math.PI) * winH * 0.26;
    const slope = (t - 0.45) * winH * 0.5;
    const wave = Math.sin(phase * 1.5 - t * 3.0) * 3.0;
    const y = cy + slope - arch + wave;
    pts.push({ x, y });
  }
  renderTrailCurve(ctx, trail, pts, phase, Math.max(0.76, winW / 250));
  ctx.restore();

  // Crisp frame outline around the scenic preview window.
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.strokeStyle = "#8ca2dc";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
