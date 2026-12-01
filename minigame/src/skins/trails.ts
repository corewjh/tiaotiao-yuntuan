// M3.14 / M3.15+ Physics-driven jump trails (11 themes): subtle airy cloud-phantom backing + prominent crisp theme elements (bundled in subpkg_skins, 0 B main cost).
import { GRAVITY, VIEW } from "../core/constants.ts";
import type { Appearance } from "../core/shop.ts";
import type { World } from "../core/types.ts";

export type TrailCosmetic = NonNullable<Appearance["trail"]>;

interface StrandNode {
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
}

interface CloudPhantom {
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  radius: number;
  stretchX: number;
  stretchY: number;
  tintIdx: number;
}

type MoteKind =
  | "spark" | "droplet" | "rain" | "ripple"
  | "star" | "diamond" | "sakura" | "bolt"
  | "note" | "snow" | "heart";

interface TrailMote {
  kind: MoteKind;
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  rot: number;
  vrot: number;
  colorIdx: number;
}

interface Pt {
  x: number;
  y: number;
  life: number;
  nx: number;
  ny: number;
}

const SX = 768 / VIEW;
const SY = 1024 / VIEW;
const INK = "#25234a";
const RAINBOW_7 = ["#ff4f6e", "#ff962e", "#ffe033", "#3ed47c", "#2ac9ec", "#4895ff", "#9e6eff"] as const;
const RAINBOW_PHANTOMS = ["#ffd0db", "#ffebb8", "#c5f6e8", "#cfe5ff", "#e2d4ff"] as const;
const AURORA_BANDS = ["#38f0b8", "#42d4ff", "#76a4ff", "#a874ff"] as const;
const NOTE_COLORS = ["#ff6e98", "#ffbe3b", "#45c4ff", "#a57cff", "#52d99a"] as const;

const MAX_JUMP_DIST = 26;
const MAX_ACTIVE_NODES = 22;
const MAX_DETACHED_STRANDS = 2;
const MAX_PHANTOMS = 4; // Subtle airy cloud breath — never steals focus from character or elements
const MAX_MOTES = 24;
const BODY_CENTER_OFFSET = 5.2;
const NODE_MAX_AGE = 9.0;

let trackedWorld: Readonly<World> | null = null;
let trackedTrailId = "";
let lastTime = -1;
let lastSampleWx = 0;
let lastSampleWy = 0;
let lastPhantomDist = 0;
let lastMoteDist = 0;
let prevVy = 0;
let spawnCounter = 0;
let activeStrand: StrandNode[] = [];
let detachedStrands: StrandNode[][] = [];
let phantoms: CloudPhantom[] = [];
let motes: TrailMote[] = [];

export function resetTrailHistory() {
  trackedWorld = null;
  trackedTrailId = "";
  lastTime = -1;
  lastSampleWx = 0;
  lastSampleWy = 0;
  lastPhantomDist = 0;
  lastMoteDist = 0;
  prevVy = 0;
  spawnCounter = 0;
  activeStrand = [];
  detachedStrands = [];
  phantoms = [];
  motes = [];
}

function clearAllVisuals() {
  activeStrand = [];
  detachedStrands = [];
  phantoms = [];
  motes = [];
  lastPhantomDist = 0;
  lastMoteDist = 0;
}

function pseudoRand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Smooth Catmull-Rom subdivision + unit normals for round, kink-free parabolic arcs. */
function buildSmoothCurve(raw: readonly { x: number; y: number; life: number }[], subdiv = 3): Pt[] {
  const n = raw.length;
  if (n < 2) return [];
  const pts: { x: number; y: number; life: number }[] = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = raw[Math.max(0, i - 1)];
    const p1 = raw[i];
    const p2 = raw[i + 1];
    const p3 = raw[Math.min(n - 1, i + 2)];
    for (let s = 0; s < subdiv; s++) {
      const t = s / subdiv;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const life = p1.life + (p2.life - p1.life) * t;
      pts.push({ x, y, life });
    }
  }
  pts.push(raw[n - 1]);

  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    out.push({ x: pts[i].x, y: pts[i].y, life: pts[i].life, nx: -dy / len, ny: dx / len });
  }
  return out;
}

function cloudSilhouettePath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, r * 0.54, 0, Math.PI * 2);
  ctx.arc(-r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(-r * 0.28, r * 0.28, r * 0.40, 0, Math.PI * 2);
  ctx.arc(r * 0.28, r * 0.28, r * 0.40, 0, Math.PI * 2);
  ctx.arc(0, r * 0.14, r * 0.48, 0, Math.PI * 2);
}

/** Light, whisper-soft cloud phantom (peak ~22% opacity, ~60% scale) — supports without overpowering. */
function drawSubtleCloudPhantom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
                                sx: number, sy: number, alpha: number, haloColor: string, bodyColor: string) {
  if (alpha <= 0.015 || r <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  if (typeof ctx.scale === "function") ctx.scale(sx, sy);

  ctx.globalAlpha = alpha * 0.11;
  ctx.fillStyle = haloColor;
  cloudSilhouettePath(ctx, r * 1.15);
  ctx.fill();

  ctx.globalAlpha = alpha * 0.22;
  ctx.fillStyle = bodyColor;
  cloudSilhouettePath(ctx, r);
  ctx.fill();

  ctx.globalAlpha = alpha * 0.14;
  ctx.fillStyle = "#ffffff";
  ctx.save();
  ctx.translate(-r * 0.08, -r * 0.10);
  cloudSilhouettePath(ctx, r * 0.62);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function phantomPalette(trailId: string, tintIdx: number): [halo: string, body: string] {
  switch (trailId) {
    case "trail-rainbow":
      return [RAINBOW_7[(tintIdx * 2) % RAINBOW_7.length], RAINBOW_PHANTOMS[tintIdx % RAINBOW_PHANTOMS.length]];
    case "trail-rain":
      return ["#5cc6ff", "#d4f4ff"];
    case "trail-sakura":
      return ["#ff95bc", "#ffe0ec"];
    case "trail-lightning":
      return ["#ffe34d", "#d8f5ff"];
    case "trail-notes":
      return [NOTE_COLORS[tintIdx % NOTE_COLORS.length], "#f0e8ff"];
    case "trail-aurora":
      return [AURORA_BANDS[tintIdx % AURORA_BANDS.length], "#d4fff2"];
    case "trail-snow":
      return ["#8ce0ff", "#effaff"];
    case "trail-heart":
      return ["#ff7ea8", "#ffe0eb"];
    case "crown-trail":
      return ["#ffbe42", "#fff2bd"];
    case "crown-trail-comet":
      return tintIdx % 2 === 0 ? ["#8e66ff", "#e8d6ff"] : ["#ffc845", "#fff3bd"];
    default:
      return ["#8b9dff", "#e4e8ff"];
  }
}

/** Smooth ribbon stroke: soft emergence from cloud body and gentle misty dissolve (no sharp rat-tail). */
function drawSmoothBand(ctx: CanvasRenderingContext2D, pts: readonly Pt[],
                        baseWidth: number, color: string, baseAlpha: number,
                        normalOffset = 0, swell = 0.16, waveAmp = 0, wavePhase = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const u0 = i / n, u1 = (i + 1) / n;
    const u = (u0 + u1) * 0.5;
    const t = 1 - u;
    const life = Math.min(p0.life, p1.life);
    const headSoft = Math.min(1, u / 0.10);
    const tailFade = Math.pow(t, 1.25);
    const alpha = baseAlpha * life * tailFade * (0.42 + 0.58 * headSoft);
    if (alpha <= 0.01) continue;
    const w0 = normalOffset + (waveAmp ? Math.sin(u0 * 7.5 - wavePhase) * waveAmp * (0.3 + 0.7 * u0) : 0);
    const w1 = normalOffset + (waveAmp ? Math.sin(u1 * 7.5 - wavePhase) * waveAmp * (0.3 + 0.7 * u1) : 0);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.8, baseWidth * (0.92 + swell * u));
    ctx.beginPath();
    ctx.moveTo(p0.x + p0.nx * w0, p0.y + p0.ny * w0);
    ctx.lineTo(p1.x + p1.nx * w1, p1.y + p1.ny * w1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFourStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                      fill: string, stroke: string, lw: number, alpha: number) {
  if (alpha <= 0.02 || r <= 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.1, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                     fill: string, stroke: string, lw: number, alpha: number) {
  if (alpha <= 0.02 || r <= 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.62, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.62, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

function drawSoftSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, color = "#ffffff") {
  if (alpha <= 0.02 || r <= 0.6) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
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

/** Sparkling jewel-like translucent water droplet with crisp highlight dot. */
function drawWaterDroplet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, alpha: number) {
  if (alpha <= 0.02 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.35);
  ctx.quadraticCurveTo(r * 0.92, -r * 0.15, r * 0.78, r * 0.45);
  ctx.arc(0, r * 0.42, r * 0.78, 0.04, Math.PI - 0.04);
  ctx.quadraticCurveTo(-r * 0.92, -r * 0.15, 0, -r * 1.35);
  ctx.closePath();
  ctx.fillStyle = "#8ce0ff";
  ctx.fill();
  ctx.strokeStyle = "#2b78b8";
  ctx.lineWidth = Math.max(1.1, r * 0.2);
  ctx.lineJoin = "round";
  ctx.stroke();
  // Inner luminous translucent aqua belly
  ctx.fillStyle = "#e6faff";
  ctx.beginPath();
  ctx.arc(0, r * 0.46, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  // Crisp glossy specular glint
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-r * 0.24, r * 0.02, r * 0.18, r * 0.30, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Full 5-petal sakura cherry blossom (🌸) with notched petals & golden stamen center, or slender drifting petal. */
function drawSakuraPetal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                         colorIdx: number, alpha: number) {
  if (alpha <= 0.02 || r <= 1.2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);

  if (colorIdx % 3 === 2) {
    // Slender fluttering sakura petal (elongated & asymmetric — never looks like a heart)
    ctx.beginPath();
    ctx.moveTo(0, r * 0.75);
    ctx.quadraticCurveTo(-r * 0.44, r * 0.10, -r * 0.26, -r * 0.62);
    ctx.lineTo(0, -r * 0.46);
    ctx.lineTo(r * 0.28, -r * 0.66);
    ctx.quadraticCurveTo(r * 0.48, r * 0.12, 0, r * 0.75);
    ctx.closePath();
    ctx.fillStyle = "#ffc4dc";
    ctx.fill();
    ctx.strokeStyle = "#d95c8c";
    ctx.lineWidth = Math.max(0.9, r * 0.11);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Full 5-petal cherry blossom (🌸)
  const fill = colorIdx % 2 === 0 ? "#ffd4e6" : "#ffbdd8";
  const stroke = "#d95c8c";
  const lw = Math.max(1.0, r * 0.10);
  const step = (Math.PI * 2) / 5;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate(i * step);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.12);
    ctx.quadraticCurveTo(-r * 0.40, -r * 0.48, -r * 0.24, -r * 0.96);
    ctx.quadraticCurveTo(-r * 0.10, -r * 1.06, 0, -r * 0.80);
    ctx.quadraticCurveTo(r * 0.10, -r * 1.06, r * 0.24, -r * 0.96);
    ctx.quadraticCurveTo(r * 0.40, -r * 0.48, 0, -r * 0.12);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  // Soft inner rose blush + golden stamens
  ctx.fillStyle = "#ff78a8";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe36e";
  for (let i = 0; i < 5; i++) {
    const a = i * step + step * 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.30, Math.sin(a) * r * 0.30, Math.max(0.9, r * 0.095), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff6c2";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.1, r * 0.13), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Crisp crackling zigzag mini lightning bolt. */
function drawMiniBolt(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rot: number,
                      colorIdx: number, alpha: number) {
  if (alpha <= 0.02 || len <= 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-len * 0.45, -len * 0.65);
  ctx.lineTo(len * 0.16, -len * 0.12);
  ctx.lineTo(-len * 0.18, len * 0.06);
  ctx.lineTo(len * 0.46, len * 0.68);
  // Electric outer glow
  ctx.strokeStyle = colorIdx % 2 === 0 ? "#48d8ff" : "#ffae24";
  ctx.lineWidth = Math.max(3.6, len * 0.26);
  ctx.stroke();
  // Vivid yellow-gold core
  ctx.strokeStyle = "#ffe94d";
  ctx.lineWidth = Math.max(2.2, len * 0.15);
  ctx.stroke();
  // Crisp white center
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.0, len * 0.07);
  ctx.stroke();
  ctx.restore();
}

/** Playful colorful eighth note (♪) or beamed double-eighth note (♫). */
function drawMusicNote(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                       colorIdx: number, alpha: number) {
  if (alpha <= 0.02 || r <= 1.5) return;
  const fill = NOTE_COLORS[colorIdx % NOTE_COLORS.length];
  const doubled = colorIdx % 2 === 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot * 0.3);
  ctx.fillStyle = fill;
  ctx.strokeStyle = "#28285c";
  ctx.lineWidth = Math.max(1.2, r * 0.17);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (doubled) {
    // Two noteheads + twin stems + slanted top beam
    const dx = r * 0.56;
    ctx.beginPath();
    ctx.moveTo(-dx + r * 0.34, r * 0.35);
    ctx.lineTo(-dx + r * 0.34, -r * 0.85);
    ctx.lineTo(dx + r * 0.34, -r * 1.05);
    ctx.lineTo(dx + r * 0.34, r * 0.18);
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = Math.max(2.2, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-dx + r * 0.34, -r * 0.82);
    ctx.lineTo(dx + r * 0.34, -r * 1.02);
    ctx.stroke();
    ctx.strokeStyle = "#28285c";
    ctx.lineWidth = Math.max(1.1, r * 0.15);
    for (const [nx, ny] of [[-dx, r * 0.42], [dx, r * 0.24]]) {
      ctx.beginPath();
      ctx.ellipse(nx, ny, r * 0.40, r * 0.29, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Single eighth note with curved flag
    ctx.beginPath();
    ctx.moveTo(r * 0.28, r * 0.38);
    ctx.lineTo(r * 0.28, -r * 0.96);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.62, r * 0.85, -r * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.44, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Crisp 6-point geometric ice crystal snowflake. */
function drawSnowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, alpha: number) {
  if (alpha <= 0.02 || r <= 1.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  // Soft ice-blue outline halo for bright-sky contrast
  const drawArms = () => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(0, 0);
      ctx.lineTo(ca * r, sa * r);
      const bx = ca * r * 0.58, by = sa * r * 0.58;
      const br = r * 0.30;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.72) * br, by + Math.sin(a + 0.72) * br);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.72) * br, by + Math.sin(a - 0.72) * br);
    }
    ctx.stroke();
  };
  ctx.strokeStyle = "#48a6e8";
  ctx.lineWidth = Math.max(2.4, r * 0.28);
  drawArms();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.3, r * 0.15);
  drawArms();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, r * 0.18), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Plump cute pastel heart with soft highlight glint. */
function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number,
                   colorIdx: number, alpha: number) {
  if (alpha <= 0.02 || r <= 1.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot * 0.35);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.92);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.12, -r * 0.92, -r * 0.44);
  ctx.quadraticCurveTo(-r * 0.65, -r * 0.98, 0, -r * 0.42);
  ctx.quadraticCurveTo(r * 0.65, -r * 0.98, r * 0.92, -r * 0.44);
  ctx.quadraticCurveTo(r * 1.15, r * 0.12, 0, r * 0.92);
  ctx.closePath();
  ctx.fillStyle = colorIdx % 3 === 0 ? "#ff6b9d" : colorIdx % 3 === 1 ? "#ff99b8" : "#ffb5a8";
  ctx.fill();
  ctx.strokeStyle = "#b83666";
  ctx.lineWidth = Math.max(1.2, r * 0.17);
  ctx.lineJoin = "round";
  ctx.stroke();
  // Cute top-left specular dot
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-r * 0.36, -r * 0.36, Math.max(1.0, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderRibbonStrand(ctx: CanvasRenderingContext2D, trailId: string,
                            raw: readonly { x: number; y: number; life: number }[], scale = 1, phase = 0) {
  if (raw.length < 2) return;
  const pts = buildSmoothCurve(raw, 3);
  if (pts.length < 2) return;

  if (trailId === "trail-rainbow") {
    // Hero element: vivid, clearly separated 7-color rainbow arc along the true curve normal!
    drawSmoothBand(ctx, pts, 30 * scale, "#ffffff", 0.24, 0, 0.08);
    const spread = 3.85 * scale;
    for (let b = 0; b < RAINBOW_7.length; b++) {
      const off = (b - 3) * spread;
      drawSmoothBand(ctx, pts, 4.1 * scale, RAINBOW_7[b], 0.90, off, 0.04);
    }
  } else if (trailId === "trail-rain") {
    // Whisper-light cool mist ribbon so sparkling water droplets & fine rain streaks pop clearly.
    drawSmoothBand(ctx, pts, 18 * scale, "#5cc4ff", 0.20, 0, 0.22);
    drawSmoothBand(ctx, pts, 7 * scale, "#e3f8ff", 0.36, 0, 0.12);
  } else if (trailId === "trail-sakura") {
    drawSmoothBand(ctx, pts, 20 * scale, "#ff9ec2", 0.22, 0, 0.22);
    drawSmoothBand(ctx, pts, 7 * scale, "#fff0f6", 0.36, 0, 0.10);
  } else if (trailId === "trail-lightning") {
    drawSmoothBand(ctx, pts, 18 * scale, "#48c8ff", 0.22, 0, 0.15);
    drawSmoothBand(ctx, pts, 6 * scale, "#ffe95c", 0.44, 0, 0.05);
  } else if (trailId === "trail-notes") {
    // Delicate twin staff-like pastel shimmer lines
    drawSmoothBand(ctx, pts, 16 * scale, "#b8a8ff", 0.18, 0, 0.18);
    drawSmoothBand(ctx, pts, 2.0 * scale, "#ffffff", 0.42, -5.5 * scale, 0);
    drawSmoothBand(ctx, pts, 2.0 * scale, "#ffe89e", 0.42, 5.5 * scale, 0);
  } else if (trailId === "trail-aurora") {
    // Hero element: silky undulating 4-band aurora borealis curtain!
    drawSmoothBand(ctx, pts, 32 * scale, "#38f0b8", 0.18, 0, 0.24, 5 * scale, phase * 1.4);
    for (let b = 0; b < AURORA_BANDS.length; b++) {
      const off = (b - 1.5) * 5.2 * scale;
      drawSmoothBand(ctx, pts, 6.2 * scale, AURORA_BANDS[b], 0.68, off, 0.16, 4.5 * scale, phase * 1.6 + b * 0.7);
    }
    drawSmoothBand(ctx, pts, 4.0 * scale, "#e8fff8", 0.56, 0, 0.08, 3.0 * scale, phase * 1.8);
  } else if (trailId === "trail-snow") {
    drawSmoothBand(ctx, pts, 18 * scale, "#7cd8ff", 0.18, 0, 0.24);
    drawSmoothBand(ctx, pts, 7 * scale, "#ffffff", 0.36, 0, 0.14);
  } else if (trailId === "trail-heart") {
    drawSmoothBand(ctx, pts, 20 * scale, "#ff87b2", 0.20, 0, 0.20);
    drawSmoothBand(ctx, pts, 7 * scale, "#ffe6ef", 0.36, 0, 0.10);
  } else if (trailId === "crown-trail") {
    drawSmoothBand(ctx, pts, 24 * scale, "#ffbe3b", 0.28, 0, 0.16);
    drawSmoothBand(ctx, pts, 10 * scale, "#fff3b8", 0.56, 0, 0.08);
  } else if (trailId === "crown-trail-comet") {
    drawSmoothBand(ctx, pts, 30 * scale, "#8258f2", 0.34, 0, 0.18);
    drawSmoothBand(ctx, pts, 15 * scale, "#ffc942", 0.66, 0, 0.08);
    drawSmoothBand(ctx, pts, 6 * scale, "#fffef0", 0.78, 0, 0.04);
  } else {
    // trail-stars: sleek cosmic shimmer stream so stars are the undisputed hero
    drawSmoothBand(ctx, pts, 22 * scale, "#7d8eff", 0.24, 0, 0.18);
    drawSmoothBand(ctx, pts, 8 * scale, "#fff2ad", 0.48, 0, 0.08);
  }
}

function renderMote(ctx: CanvasRenderingContext2D, trailId: string, m: Readonly<TrailMote>,
                    sx: number, sy: number, scale: number, phase: number) {
  const u = Math.max(0, Math.min(1, m.age / m.maxAge));
  const fade = Math.min(1, u / 0.12) * Math.pow(1 - u, 1.05);
  if (fade <= 0.02) return;
  const lw = Math.max(1.2, 1.55 * scale);
  const twinkle = 0.84 + 0.16 * Math.sin(phase * 6.5 + m.rot * 2.1);

  if (m.kind === "spark") {
    const col = trailId === "trail-aurora" ? (m.colorIdx % 2 === 0 ? "#c8fff2" : "#ffffff")
      : trailId === "trail-lightning" ? "#fff078" : "#ffffff";
    drawSoftSpark(ctx, sx, sy, m.size * scale * twinkle * (1 - u * 0.22), fade * 0.92, col);
  } else if (m.kind === "droplet") {
    drawWaterDroplet(ctx, sx, sy, m.size * scale * (0.9 + 0.12 * (1 - u)), m.rot * 0.15, fade * 0.96);
  } else if (m.kind === "rain") {
    const len = m.size * scale * (0.78 + 0.22 * (1 - u));
    const dx = -0.30 * len, dy = 0.95 * len;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = fade * (m.colorIdx % 2 === 0 ? 0.92 : 0.76);
    ctx.strokeStyle = m.colorIdx % 3 === 0 ? "#ffffff" : m.colorIdx % 3 === 1 ? "#c6f2ff" : "#56c2ff";
    ctx.lineWidth = (m.colorIdx % 3 === 0 ? 2.1 : 1.6) * scale;
    ctx.beginPath();
    ctx.moveTo(sx - dx * 0.45, sy - dy * 0.45);
    ctx.lineTo(sx + dx * 0.55, sy + dy * 0.55);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "ripple") {
    const rx = (5.0 + u * 13.0) * scale;
    const ry = rx * 0.42;
    ctx.save();
    ctx.globalAlpha = fade * 0.72;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.2, (2.1 - u * 0.9) * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.46;
    ctx.strokeStyle = "#4cb8ff";
    ctx.lineWidth = Math.max(1.0, 1.3 * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx + 2.2 * scale, ry + 1.0 * scale, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "sakura") {
    drawSakuraPetal(ctx, sx, sy, m.size * scale, m.rot, m.colorIdx, fade * 0.95);
  } else if (m.kind === "bolt") {
    drawMiniBolt(ctx, sx, sy, m.size * scale, m.rot, m.colorIdx, fade * 0.96);
  } else if (m.kind === "note") {
    drawMusicNote(ctx, sx, sy, m.size * scale, Math.sin(phase * 3 + m.colorIdx) * 0.4, m.colorIdx, fade * 0.96);
  } else if (m.kind === "snow") {
    drawSnowflake(ctx, sx, sy, m.size * scale, m.rot, fade * 0.95);
  } else if (m.kind === "heart") {
    const pulse = 0.92 + 0.12 * Math.sin(phase * 5 + m.colorIdx);
    drawHeart(ctx, sx, sy, m.size * scale * pulse, Math.sin(phase * 2.5 + m.colorIdx) * 0.35, m.colorIdx, fade * 0.96);
  } else if (m.kind === "diamond") {
    drawDiamond(ctx, sx, sy, m.size * scale * twinkle, m.rot, "#ffe888", "#7a4a14", lw, fade * 0.95);
  } else {
    let fill = "#ffd94a";
    let stroke = INK;
    if (trailId === "crown-trail") {
      fill = m.colorIdx % 2 === 0 ? "#ffd447" : "#fff5b8";
      stroke = "#724312";
    } else if (trailId === "crown-trail-comet") {
      fill = m.colorIdx % 3 === 0 ? "#c6a4ff" : m.colorIdx % 3 === 1 ? "#ffd447" : "#fff7c7";
      stroke = "#352468";
    } else {
      fill = m.colorIdx % 3 === 0 ? "#ffda42" : m.colorIdx % 3 === 1 ? "#fff49e" : "#c4abff";
      stroke = "#313775";
    }
    drawFourStar(ctx, sx, sy, m.size * scale * twinkle, m.rot, fill, stroke, lw, fade * 0.96);
  }
}

function spawnThemeMote(trailId: string, wx: number, wy: number, pvx: number, pvy: number, dir: -1 | 1) {
  spawnCounter++;
  const r1 = pseudoRand(spawnCounter * 3.1) - 0.5;
  const r2 = pseudoRand(spawnCounter * 7.7);

  if (trailId === "trail-rainbow") {
    motes.push({
      kind: "spark",
      wx: wx + r1 * 7.5, wy: wy + (r2 - 0.5) * 4.5,
      vx: pvx * 0.10 + r1 * 0.35, vy: pvy * 0.08 - 0.24 * dir,
      age: 0, maxAge: 7.5 + r2 * 2.5, size: 5.0 + r2 * 3.5, rot: r2 * Math.PI, vrot: 0.15, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-rain") {
    const mod = spawnCounter % 5;
    const kind: MoteKind = mod === 0 || mod === 2 ? "droplet" : mod === 4 ? "ripple" : "rain";
    motes.push({
      kind,
      wx: wx + r1 * 8.5, wy: wy + (r2 - 0.3) * 4.5,
      vx: kind === "ripple" ? pvx * 0.06 : pvx * 0.08 - (kind === "rain" ? 0.42 : 0.10),
      vy: kind === "ripple" ? 0.04 * dir : (kind === "droplet" ? 0.45 : 1.05) * dir,
      age: 0,
      maxAge: kind === "ripple" ? 8.0 : kind === "droplet" ? 8.2 + r2 * 2.0 : 6.4 + r2 * 2.2,
      size: kind === "droplet" ? 5.8 + r2 * 2.4 : kind === "rain" ? 11 + r2 * 5 : 1,
      rot: kind === "droplet" ? r1 * 0.4 : 0, vrot: 0, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-sakura") {
    motes.push({
      kind: "sakura",
      wx: wx + r1 * 8.5, wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.10 + r1 * 0.65 + 0.18, vy: pvy * 0.06 + 0.18 * dir,
      age: 0, maxAge: 10.5 + r2 * 3.0, size: 10.2 + r2 * 4.0, rot: r2 * Math.PI * 2,
      vrot: (r1 >= 0 ? 1 : -1) * (0.22 + r2 * 0.15), colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-lightning") {
    const isBolt = spawnCounter % 3 !== 2;
    motes.push({
      kind: isBolt ? "bolt" : "spark",
      wx: wx + r1 * 7.2, wy: wy + (r2 - 0.5) * 5.0,
      vx: pvx * 0.08 + r1 * 0.55, vy: pvy * 0.08 + (r2 - 0.5) * 0.4,
      age: 0, maxAge: isBolt ? 4.8 + r2 * 2.0 : 6.0 + r2 * 2.0,
      size: isBolt ? 15 + r2 * 7 : 5.5 + r2 * 3.0, rot: (r2 - 0.5) * 1.4, vrot: 0, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-notes") {
    motes.push({
      kind: "note",
      wx: wx + r1 * 8.2, wy: wy + (r2 - 0.5) * 4.4,
      vx: pvx * 0.09 + r1 * 0.45, vy: pvy * 0.06 - 0.36 * dir,
      age: 0, maxAge: 10.0 + r2 * 2.8, size: 9.0 + r2 * 3.2, rot: 0, vrot: 0, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-aurora") {
    motes.push({
      kind: "spark",
      wx: wx + r1 * 8.5, wy: wy + (r2 - 0.5) * 5.0,
      vx: pvx * 0.09 + r1 * 0.35, vy: pvy * 0.07 - 0.22 * dir,
      age: 0, maxAge: 8.5 + r2 * 2.8, size: 5.5 + r2 * 3.8, rot: r2 * Math.PI, vrot: 0.16, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-snow") {
    const isFlake = spawnCounter % 4 !== 3;
    motes.push({
      kind: isFlake ? "snow" : "spark",
      wx: wx + r1 * 9.0, wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.07 + r1 * 0.45, vy: pvy * 0.05 + 0.22 * dir,
      age: 0, maxAge: 11.0 + r2 * 3.0, size: isFlake ? 7.8 + r2 * 3.8 : 4.6 + r2 * 2.4,
      rot: r2 * Math.PI, vrot: (r1 >= 0 ? 1 : -1) * 0.20, colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-heart") {
    const isHeart = spawnCounter % 4 !== 3;
    motes.push({
      kind: isHeart ? "heart" : "spark",
      wx: wx + r1 * 8.2, wy: wy + (r2 - 0.5) * 4.4,
      vx: pvx * 0.08 + r1 * 0.42, vy: pvy * 0.06 - 0.38 * dir,
      age: 0, maxAge: 9.8 + r2 * 2.6, size: isHeart ? 7.8 + r2 * 3.4 : 4.8 + r2 * 2.2,
      rot: 0, vrot: 0, colorIdx: spawnCounter,
    });
  } else if (trailId === "crown-trail") {
    motes.push({
      kind: spawnCounter % 3 === 0 ? "diamond" : "star",
      wx: wx + r1 * 8.0, wy: wy + (r2 - 0.5) * 4.6,
      vx: pvx * 0.12 + r1 * 0.48, vy: pvy * 0.10 - 0.18 * dir,
      age: 0, maxAge: 9.0 + r2 * 3.0, size: 7.4 + r2 * 4.6, rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.24, colorIdx: spawnCounter,
    });
  } else {
    // trail-stars & crown-trail-comet: bold crisp varied stars!
    const big = spawnCounter % 3 === 0;
    motes.push({
      kind: "star",
      wx: wx + r1 * 8.2, wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.13 + r1 * 0.52, vy: pvy * 0.09 - 0.16 * dir,
      age: 0, maxAge: 9.0 + r2 * 3.5,
      size: (trailId === "crown-trail-comet" ? 8.2 : 7.4) + (big ? 3.8 : 0) + r2 * 3.0,
      rot: r2 * Math.PI, vrot: (r1 >= 0 ? 1 : -1) * 0.28, colorIdx: spawnCounter,
    });
  }
  if (motes.length > MAX_MOTES) motes.shift();
}

function advanceStrand(strand: StrandNode[], dt: number, dir: -1 | 1, decayMul: number) {
  const drag = Math.exp(-0.28 * dt);
  for (const n of strand) {
    n.age += dt * decayMul;
    n.vx *= drag;
    n.vy = n.vy * drag - 0.025 * dir * dt;
    n.wx += n.vx * dt;
    n.wy += n.vy * dt;
  }
  return strand.filter(n => n.age < n.maxAge);
}

export function drawArchedTrail(ctx: CanvasRenderingContext2D, trail: TrailCosmetic, world: Readonly<World>,
                                camera: number, alpha: number, hidePlayer: boolean) {
  const tNow = world.tick + alpha;
  if (trackedWorld !== world || trackedTrailId !== trail.id || tNow < lastTime - 0.001) {
    trackedWorld = world;
    trackedTrailId = trail.id;
    lastTime = tNow;
    clearAllVisuals();
  }

  const p = world.player;
  const dir = p.flip ? p.flip.direction : 1;
  const active = !hidePlayer && p.state !== "standing" && p.state !== "dead" && p.state !== "hurt";

  // Exact sub-tick Newtonian parabolic interpolation centered on the cloud body.
  const curWx = p.px + (p.x - p.px) * alpha;
  const airborne = active && !p.landed && p.state !== "autoRise";
  const gEff = dir * (p.flip ? p.flip.gravityScale : 1) * GRAVITY;
  const subArc = airborne ? 0.5 * gEff * alpha * (1 - alpha) : 0;
  const curWy = p.py + (p.y - p.py) * alpha - subArc - BODY_CENTER_OFFSET * dir;

  const dt = Math.max(0, Math.min(1.5, tNow - lastTime));
  lastTime = tNow;

  if (active && activeStrand.length > 0 && Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) > MAX_JUMP_DIST) {
    clearAllVisuals();
  }

  if (dt > 0) {
    activeStrand = advanceStrand(activeStrand, dt, dir, active ? 1 : 2.0);
    detachedStrands = detachedStrands
      .map(s => advanceStrand(s, dt, dir, 1.85))
      .filter(s => s.length >= 2);

    const phantomDrag = Math.exp(-0.28 * dt);
    for (const ph of phantoms) {
      ph.age += dt;
      ph.vx *= phantomDrag;
      ph.vy = ph.vy * phantomDrag - 0.036 * dir * dt;
      ph.wx += ph.vx * dt;
      ph.wy += ph.vy * dt;
    }
    phantoms = phantoms.filter(ph => ph.age < ph.maxAge);

    const moteDrag = Math.exp(-0.18 * dt);
    for (const m of motes) {
      m.age += dt;
      m.rot += m.vrot * dt;
      if (m.kind === "rain" || m.kind === "droplet") {
        m.vy += (m.kind === "droplet" ? 0.16 : 0.24) * dir * dt;
      } else if (m.kind === "sakura" || m.kind === "snow") {
        m.vx = m.vx * moteDrag + Math.sin(tNow * 0.45 + m.colorIdx * 1.7) * 0.06 * dt;
        m.vy = m.vy * moteDrag + 0.04 * dir * dt;
      } else if (m.kind === "heart" || m.kind === "note") {
        m.vx = m.vx * moteDrag + Math.sin(tNow * 0.5 + m.colorIdx * 2.1) * 0.05 * dt;
        m.vy = m.vy * moteDrag - 0.05 * dir * dt;
      } else {
        m.vx *= moteDrag;
        m.vy = m.vy * moteDrag - 0.025 * dir * dt;
      }
      m.wx += m.vx * dt;
      m.wy += m.vy * dt;
    }
    motes = motes.filter(m => m.age < m.maxAge);
  }

  const bounced = p.landed || (prevVy * dir > 0.6 && p.vy * dir < -1.5);
  prevVy = p.vy;
  if (bounced && activeStrand.length >= 2) {
    detachedStrands.push(activeStrand);
    if (detachedStrands.length > MAX_DETACHED_STRANDS) detachedStrands.shift();
    activeStrand = [];
  }

  if (active) {
    const pvx = p.x - p.px;
    const pvy = p.y - p.py;
    const stepDist = activeStrand.length > 0 ? Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) : 0;

    if (activeStrand.length === 0 || stepDist >= 1.15 || (dt > 0 && activeStrand[0].age >= 0.45)) {
      activeStrand.unshift({
        wx: curWx, wy: curWy,
        vx: pvx * 0.05, vy: pvy * 0.04,
        age: 0, maxAge: NODE_MAX_AGE,
      });
      if (activeStrand.length > MAX_ACTIVE_NODES) activeStrand.pop();
      lastSampleWx = curWx;
      lastSampleWy = curWy;
    }

    if (stepDist > 0 && stepDist < MAX_JUMP_DIST) {
      lastPhantomDist += stepDist;
      lastMoteDist += stepDist;

      // Subtle, compact cloud phantoms (60% scale, fast dissolve)
      if (lastPhantomDist >= 5.4) {
        lastPhantomDist = 0;
        spawnCounter++;
        const lat = (pseudoRand(spawnCounter * 5.3) - 0.5) * 1.8;
        phantoms.push({
          wx: curWx - pvx * 0.25 + lat,
          wy: curWy - pvy * 0.25,
          vx: pvx * 0.14 + lat * 0.10,
          vy: pvy * 0.12 - 0.12 * dir,
          age: 0,
          maxAge: 6.8,
          radius: 18.5 + pseudoRand(spawnCounter * 9.1) * 3.5,
          stretchX: 1.04,
          stretchY: 0.96,
          tintIdx: spawnCounter,
        });
        if (phantoms.length > MAX_PHANTOMS) phantoms.shift();
      }

      // Richer element spawn cadence so droplets, stars, petals, bolts, notes, snowflakes, hearts shine!
      const moteGap = trail.id === "trail-rainbow" || trail.id === "trail-aurora" ? 3.6
        : trail.id === "trail-rain" || trail.id === "trail-stars" ? 2.1
        : 2.4;
      if (lastMoteDist >= moteGap) {
        lastMoteDist = 0;
        spawnThemeMote(trail.id, curWx, curWy, pvx, pvy, dir);
      }
    }
  }

  const phase = tNow * 0.16;

  // 1. Subtle cloud phantoms furthest back (whisper-soft air cushion)
  for (const ph of phantoms) {
    const u = Math.max(0, Math.min(1, ph.age / ph.maxAge));
    const bloom = Math.min(1, u / 0.14);
    const alphaPh = bloom * Math.pow(1 - u, 1.7);
    const swell = 0.88 + 0.30 * u;
    const [halo, body] = phantomPalette(trail.id, ph.tintIdx);
    drawSubtleCloudPhantom(ctx, ph.wx * SX, (ph.wy - camera) * SY, ph.radius * swell, ph.stretchX, ph.stretchY, alphaPh, halo, body);
  }

  // 2. Smooth parabolic ribbon / rainbow / aurora stream
  for (const strand of detachedStrands) {
    const raw = strand.map(n => ({ x: n.wx * SX, y: (n.wy - camera) * SY, life: Math.max(0, 1 - n.age / n.maxAge) }));
    renderRibbonStrand(ctx, trail.id, raw, 1, phase);
  }
  if (activeStrand.length >= 2) {
    const raw = activeStrand.map((n, i) => ({
      x: (i === 0 && active ? curWx : n.wx) * SX,
      y: ((i === 0 && active ? curWy : n.wy) - camera) * SY,
      life: Math.max(0, 1 - n.age / n.maxAge),
    }));
    renderRibbonStrand(ctx, trail.id, raw, 1, phase);
  }

  // 3. Prominent crisp hero elements on top!
  for (const m of motes) {
    renderMote(ctx, trail.id, m, m.wx * SX, (m.wy - camera) * SY, 1, phase);
  }
}

function drawPreviewCloudHead(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.8, r * 0.13);
  ctx.lineJoin = "round";
  cloudSilhouettePath(ctx, r);
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = "#171c44";
  ctx.beginPath();
  ctx.arc(-r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.arc(r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-r * 0.27, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.arc(r * 0.21, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff9eb0";
  ctx.beginPath();
  ctx.ellipse(-r * 0.40, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.40, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, r * 0.07, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function scenicTheme(trailId: string): [top: string, bottom: string, night: boolean] {
  switch (trailId) {
    case "crown-trail-comet": return ["#241d4d", "#4c3b85", true];
    case "crown-trail": return ["#2a2d5c", "#544c8a", true];
    case "trail-stars": return ["#2b366e", "#5265ab", true];
    case "trail-aurora": return ["#182d52", "#28587a", true];
    case "trail-lightning": return ["#242a57", "#48528e", true];
    case "trail-notes": return ["#4b4c92", "#8e84cf", true];
    case "trail-snow": return ["#4b8fc9", "#9cd8fa", false];
    case "trail-rain": return ["#459ce0", "#9ad6ff", false];
    case "trail-sakura": return ["#77b6f2", "#ffd6e6", false];
    case "trail-heart": return ["#ff9dc0", "#ffe0cc", false];
    default: return ["#5ab9fc", "#b8e8ff", false];
  }
}

function drawScenicBackdrop(ctx: CanvasRenderingContext2D, trailId: string,
                            x: number, y: number, w: number, h: number, phase: number) {
  const [topCol, botCol, night] = scenicTheme(trailId);
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 18);
  const grad = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y + h) : null;
  if (grad) {
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = topCol;
  }
  ctx.fill();
  ctx.clip();

  if (night) {
    ctx.fillStyle = "#fff7c8";
    const stars = [[0.14, 0.24], [0.28, 0.72], [0.76, 0.22], [0.86, 0.68], [0.54, 0.82]];
    for (let i = 0; i < stars.length; i++) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(phase * 2.5 + i * 1.9);
      ctx.beginPath();
      ctx.arc(x + stars[i][0] * w, y + stars[i][1] * h, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    const puffs = [[0.18, 0.78, 18], [0.27, 0.81, 13], [0.82, 0.3, 16], [0.89, 0.33, 12]];
    for (const [rx, ry, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x + rx * w, y + ry * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function shopMoteKind(trailId: string, i: number): MoteKind {
  switch (trailId) {
    case "trail-rainbow":
    case "trail-aurora": return "spark";
    case "trail-rain": return i % 3 === 0 ? "droplet" : i % 3 === 1 ? "rain" : "ripple";
    case "trail-sakura": return "sakura";
    case "trail-lightning": return i % 3 === 2 ? "spark" : "bolt";
    case "trail-notes": return "note";
    case "trail-snow": return i % 4 === 3 ? "spark" : "snow";
    case "trail-heart": return i % 4 === 3 ? "spark" : "heart";
    case "crown-trail": return i % 3 === 2 ? "diamond" : "star";
    default: return "star";
  }
}

export function drawShopTrail(ctx: CanvasRenderingContext2D, trail: TrailCosmetic,
                              cx: number, cy: number, width: number, height: number) {
  const phase = (Date.now() % 12000) / 650;
  const winW = Math.max(160, Math.min(264, width + 36));
  const winH = Math.max(82, Math.min(138, height + 26));
  const wx = cx - winW / 2;
  const wy = cy - winH / 2;
  const sc = Math.max(0.66, winW / 290);

  drawScenicBackdrop(ctx, trail.id, wx, wy, winW, winH, phase);

  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.clip();

  const raw: { x: number; y: number; life: number }[] = [];
  const bob = Math.sin(phase * 2.1) * 3.0;
  const count = 11;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const x = cx + (0.31 - u * 0.68) * winW;
    const para = (u * u) * winH * 0.62 - u * winH * 0.20;
    const y = cy - winH * 0.14 + para + bob * (1 - u * 0.5);
    raw.push({ x, y, life: 1 - u * 0.12 });
  }
  const smooth = buildSmoothCurve(raw, 2);

  // 1. Subtle cloud phantoms behind the elements
  for (const [idx, u] of [0.28, 0.56, 0.80].entries()) {
    const pt = smooth[Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)))];
    const [halo, body] = phantomPalette(trail.id, idx + 1);
    drawSubtleCloudPhantom(ctx, pt.x, pt.y - u * 3 * sc, (11.5 + u * 4.5) * sc, 1.04, 0.96, (1 - u) * 0.95, halo, body);
  }

  // 2. Smooth parabolic theme ribbon / rainbow / aurora
  renderRibbonStrand(ctx, trail.id, raw, sc, phase);

  // 3. Prominent animated hero elements!
  const moteCount = trail.id === "trail-rainbow" || trail.id === "trail-aurora" ? 5 : 8;
  for (let i = 0; i < moteCount; i++) {
    const cycle = (phase * 0.42 + i / moteCount) % 1;
    const u = 0.14 + cycle * 0.78;
    const pt = smooth[Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)))];
    const lat = Math.sin(phase * 2.0 + i * 2.5) * (9 + u * 11) * sc;
    const kind = shopMoteKind(trail.id, i);
    const size = kind === "droplet" ? 6.8 : kind === "rain" ? 11.5 : kind === "bolt" ? 16 : kind === "note" ? 9.5
      : kind === "sakura" ? 12.2 : kind === "snow" || kind === "heart" ? 8.6 : kind === "spark" ? 5.6 : 8.5;
    renderMote(ctx, trail.id, {
      kind, wx: 0, wy: 0, vx: 0, vy: 0,
      age: cycle * 10, maxAge: 10, size,
      rot: phase * 1.2 + i * 0.9, vrot: 0, colorIdx: i,
    }, pt.x + pt.nx * lat, pt.y + pt.ny * lat, sc, phase);
  }

  // 4. Cute leading mini cloud head
  drawPreviewCloudHead(ctx, raw[0].x, raw[0].y, 17.5 * sc);

  ctx.restore();

  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.strokeStyle = "#8ca2dc";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
