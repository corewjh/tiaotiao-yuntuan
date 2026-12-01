// M3.14 / M3.15+ Physics-driven cloud-phantom jump trails & WYSIWYG scenic shop previews (bundled in subpkg_skins, 0 B main cost).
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

interface TrailMote {
  kind: "spark" | "rain" | "ripple" | "star" | "diamond";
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
const RAINBOW_7 = ["#ff627d", "#ff9f43", "#ffe04d", "#56d98d", "#44d4f0", "#55a6ff", "#ae7eff"] as const;
const RAINBOW_PHANTOM_TINTS = ["#ffc2d0", "#ffe4a8", "#b9f3e4", "#c5dfff", "#dbc8ff"] as const;

const MAX_JUMP_DIST = 26;
const MAX_ACTIVE_NODES = 22;
const MAX_DETACHED_STRANDS = 2;
const MAX_PHANTOMS = 6;
const MAX_MOTES = 18;
const BODY_CENTER_OFFSET = 5.2; // world units above feet (~42 px, centered on 96x112 cloud body)
const NODE_MAX_AGE = 9.5; // ~0.57 s visual persistence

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

/** Smooth Catmull-Rom subdivision + unit normals for round, kink-free curves. */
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

/** Fluffy 5-lobe cloud silhouette path (matches the chibi cloud mascot proportions). */
function cloudSilhouettePath(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, r * 0.54, 0, Math.PI * 2);
  ctx.arc(-r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(-r * 0.28, r * 0.28, r * 0.40, 0, Math.PI * 2);
  ctx.arc(r * 0.28, r * 0.28, r * 0.40, 0, Math.PI * 2);
  ctx.arc(0, r * 0.14, r * 0.48, 0, Math.PI * 2);
}

/** Soft feathered cloud phantom with zero dark outline (luminous halo + tinted puff + bright mist core). */
function drawCloudPhantom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
                          sx: number, sy: number, alpha: number, haloColor: string, bodyColor: string) {
  if (alpha <= 0.015 || r <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  if (typeof ctx.scale === "function") ctx.scale(sx, sy);

  // 1. Soft atmospheric outer halo puff
  ctx.globalAlpha = alpha * 0.26;
  ctx.fillStyle = haloColor;
  cloudSilhouettePath(ctx, r * 1.18);
  ctx.fill();

  // 2. Main dreamy translucent cloud silhouette
  ctx.globalAlpha = alpha * 0.48;
  ctx.fillStyle = bodyColor;
  cloudSilhouettePath(ctx, r);
  ctx.fill();

  // 3. Airy sunlit white vapor core (top-left biased)
  ctx.globalAlpha = alpha * 0.34;
  ctx.fillStyle = "#ffffff";
  ctx.save();
  ctx.translate(-r * 0.10, -r * 0.12);
  cloudSilhouettePath(ctx, r * 0.68);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function phantomPalette(trailId: string, tintIdx: number): [halo: string, body: string] {
  if (trailId === "trail-rainbow") {
    const i = tintIdx % RAINBOW_PHANTOM_TINTS.length;
    return [RAINBOW_7[(tintIdx * 2) % RAINBOW_7.length], RAINBOW_PHANTOM_TINTS[i]];
  }
  if (trailId === "trail-rain") {
    return ["#6cc9ff", tintIdx % 2 === 0 ? "#d9f5ff" : "#b8e8ff"];
  }
  if (trailId === "crown-trail") {
    return ["#ffbe42", tintIdx % 2 === 0 ? "#fff1b8" : "#ffe082"];
  }
  if (trailId === "crown-trail-comet") {
    return tintIdx % 2 === 0 ? ["#8e66ff", "#e8d6ff"] : ["#ffc845", "#fff3bd"];
  }
  return ["#8b9dff", tintIdx % 2 === 0 ? "#e2e6ff" : "#fff4cc"];
}

/** Wide diffusing mist band: swells softly toward the dissolving tail (zero pointy rat-tail). */
function drawAiryMistBand(ctx: CanvasRenderingContext2D, pts: readonly Pt[],
                          baseWidth: number, color: string, baseAlpha: number, normalOffset = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const u = (i + 0.5) / n; // 0 = head near cloud -> 1 = dissolving tail
    const t = 1 - u;
    const life = Math.min(p0.life, p1.life);
    // Feather gently at the head so it emerges organically from the cloud body, and dissolve smoothly at the tail.
    const headSoft = Math.min(1, u / 0.14);
    const tailFade = Math.pow(t, 1.38);
    const alpha = baseAlpha * life * tailFade * (0.35 + 0.65 * headSoft);
    if (alpha <= 0.01) continue;
    // Swells slightly as mist disperses rather than tapering to a skinny point.
    const width = Math.max(2.2, baseWidth * (0.88 + 0.34 * u));
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p0.x + p0.nx * normalOffset, p0.y + p0.ny * normalOffset);
    ctx.lineTo(p1.x + p1.nx * normalOffset, p1.y + p1.ny * normalOffset);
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
    const rad = i % 2 === 0 ? r : r * 0.38;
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
  ctx.arc(0, 0, Math.max(1.0, r * 0.22), 0, Math.PI * 2);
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

function drawSoftSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.02 || r <= 0.6) return;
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

function renderMistStrand(ctx: CanvasRenderingContext2D, trailId: string,
                          raw: readonly { x: number; y: number; life: number }[], scale = 1) {
  if (raw.length < 2) return;
  const pts = buildSmoothCurve(raw, 3);
  if (pts.length < 2) return;

  if (trailId === "trail-rainbow") {
    // Lush soft pastel 7-color rainbow vapor spread smoothly along the true curve normal.
    drawAiryMistBand(ctx, pts, 52 * scale, "#ffffff", 0.22);
    const spread = 4.6 * scale;
    for (let b = 0; b < RAINBOW_7.length; b++) {
      const off = (b - 3) * spread;
      drawAiryMistBand(ctx, pts, 8.2 * scale, RAINBOW_7[b], 0.56, off);
    }
    drawAiryMistBand(ctx, pts, 18 * scale, "#ffffff", 0.26);
  } else if (trailId === "trail-rain") {
    // Cool airy rain-cloud mist band (pairs with physical slanted rain streaks & soft ripples).
    drawAiryMistBand(ctx, pts, 46 * scale, "#6cc8ff", 0.24);
    drawAiryMistBand(ctx, pts, 28 * scale, "#d6f5ff", 0.42);
    drawAiryMistBand(ctx, pts, 12 * scale, "#ffffff", 0.40);
  } else if (trailId === "crown-trail") {
    // Royal warm champagne-gold mist band.
    drawAiryMistBand(ctx, pts, 50 * scale, "#ffbe3b", 0.26);
    drawAiryMistBand(ctx, pts, 30 * scale, "#ffe58a", 0.48);
    drawAiryMistBand(ctx, pts, 13 * scale, "#fffbe0", 0.55);
  } else if (trailId === "crown-trail-comet") {
    // Royal cosmic violet outer aura + luminous gold comet vapor core.
    drawAiryMistBand(ctx, pts, 58 * scale, "#875ef5", 0.30);
    drawAiryMistBand(ctx, pts, 36 * scale, "#c6a6ff", 0.44);
    drawAiryMistBand(ctx, pts, 20 * scale, "#ffd252", 0.58);
    drawAiryMistBand(ctx, pts, 9 * scale, "#fffef0", 0.62);
  } else {
    // trail-stars (Stardust): dreamy periwinkle & warm starlight vapor band.
    drawAiryMistBand(ctx, pts, 48 * scale, "#8294ff", 0.28);
    drawAiryMistBand(ctx, pts, 28 * scale, "#cdd6ff", 0.42);
    drawAiryMistBand(ctx, pts, 12 * scale, "#fff4bd", 0.52);
  }
}

function renderMote(ctx: CanvasRenderingContext2D, trailId: string, m: Readonly<TrailMote>,
                    sx: number, sy: number, scale: number, phase: number) {
  const u = Math.max(0, Math.min(1, m.age / m.maxAge));
  const fade = Math.min(1, u / 0.14) * Math.pow(1 - u, 1.15);
  if (fade <= 0.02) return;
  const lw = Math.max(1.2, 1.5 * scale);
  const twinkle = 0.8 + 0.2 * Math.sin(phase * 6.5 + m.rot * 2.3);

  if (m.kind === "spark") {
    drawSoftSpark(ctx, sx, sy, m.size * scale * twinkle * (1 - u * 0.25), fade * 0.88);
  } else if (m.kind === "rain") {
    const len = m.size * scale * (0.75 + 0.25 * (1 - u));
    const dx = -0.32 * len, dy = 0.95 * len;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = fade * (m.colorIdx % 2 === 0 ? 0.88 : 0.72);
    ctx.strokeStyle = m.colorIdx % 3 === 0 ? "#ffffff" : m.colorIdx % 3 === 1 ? "#c6f2ff" : "#5cc6ff";
    ctx.lineWidth = (m.colorIdx % 3 === 0 ? 2.0 : 1.6) * scale;
    ctx.beginPath();
    ctx.moveTo(sx - dx * 0.45, sy - dy * 0.45);
    ctx.lineTo(sx + dx * 0.55, sy + dy * 0.55);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "ripple") {
    const rx = (5.0 + u * 14.0) * scale;
    const ry = rx * 0.44;
    ctx.save();
    ctx.globalAlpha = fade * 0.76;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.2, (2.2 - u * 1.0) * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.48;
    ctx.strokeStyle = "#56beff";
    ctx.lineWidth = Math.max(1.0, 1.3 * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx + 2.2 * scale, ry + 1.0 * scale, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "diamond") {
    drawDiamond(ctx, sx, sy, m.size * scale * twinkle, m.rot, "#ffe888", "#7a4a14", lw, fade * 0.92);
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
      fill = m.colorIdx % 3 === 0 ? "#ffd94a" : m.colorIdx % 3 === 1 ? "#fff29c" : "#c5b0ff";
      stroke = "#363c78";
    }
    drawFourStar(ctx, sx, sy, m.size * scale * twinkle, m.rot, fill, stroke, lw, fade * 0.92);
  }
}

function spawnThemeMote(trailId: string, wx: number, wy: number, pvx: number, pvy: number, dir: -1 | 1) {
  spawnCounter++;
  const r1 = pseudoRand(spawnCounter * 3.1) - 0.5;
  const r2 = pseudoRand(spawnCounter * 7.7);

  if (trailId === "trail-rainbow") {
    motes.push({
      kind: "spark",
      wx: wx + r1 * 6.5,
      wy: wy + (r2 - 0.5) * 4.0,
      vx: pvx * 0.10 + r1 * 0.35,
      vy: pvy * 0.08 - 0.25 * dir,
      age: 0,
      maxAge: 7.5 + r2 * 3.0,
      size: 4.5 + r2 * 3.2,
      rot: r2 * Math.PI,
      vrot: 0.15,
      colorIdx: spawnCounter,
    });
  } else if (trailId === "trail-rain") {
    const isRipple = spawnCounter % 4 === 0;
    motes.push({
      kind: isRipple ? "ripple" : "rain",
      wx: wx + r1 * 8.0,
      wy: wy + (r2 - 0.3) * 4.5,
      vx: isRipple ? pvx * 0.06 : pvx * 0.08 - 0.45,
      vy: isRipple ? 0.04 * dir : 1.1 * dir,
      age: 0,
      maxAge: isRipple ? 8.5 : 6.5 + r2 * 2.5,
      size: isRipple ? 1 : 10.5 + r2 * 5.5,
      rot: 0,
      vrot: 0,
      colorIdx: spawnCounter,
    });
  } else if (trailId === "crown-trail") {
    motes.push({
      kind: spawnCounter % 3 === 0 ? "diamond" : "star",
      wx: wx + r1 * 7.5,
      wy: wy + (r2 - 0.5) * 4.2,
      vx: pvx * 0.12 + r1 * 0.45,
      vy: pvy * 0.10 - 0.18 * dir,
      age: 0,
      maxAge: 8.5 + r2 * 3.0,
      size: 6.2 + r2 * 4.2,
      rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.22,
      colorIdx: spawnCounter,
    });
  } else {
    motes.push({
      kind: "star",
      wx: wx + r1 * 7.8,
      wy: wy + (r2 - 0.5) * 4.4,
      vx: pvx * 0.14 + r1 * 0.5,
      vy: pvy * 0.10 - 0.16 * dir,
      age: 0,
      maxAge: 8.5 + r2 * 3.5,
      size: (trailId === "crown-trail-comet" ? 6.8 : 5.8) + r2 * 4.2,
      rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.26,
      colorIdx: spawnCounter,
    });
  }
  if (motes.length > MAX_MOTES) motes.shift();
}

function advanceStrand(strand: StrandNode[], dt: number, dir: -1 | 1, decayMul: number) {
  const drag = Math.exp(-0.28 * dt);
  for (const n of strand) {
    n.age += dt * decayMul;
    n.vx *= drag;
    n.vy = n.vy * drag - 0.032 * dir * dt;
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

  // Exact sub-tick parabolic position centered on the cloud body (zero 60ms chord kinks).
  const curWx = p.px + (p.x - p.px) * alpha;
  const airborne = active && !p.landed && p.state !== "autoRise";
  const gEff = dir * (p.flip ? p.flip.gravityScale : 1) * GRAVITY;
  const subArc = airborne ? 0.5 * gEff * alpha * (1 - alpha) : 0;
  const curWy = p.py + (p.y - p.py) * alpha - subArc - BODY_CENTER_OFFSET * dir;

  const dt = Math.max(0, Math.min(1.5, tNow - lastTime));
  lastTime = tNow;

  // Teleport / respawn guard: clear all trails so no stray line spans the screen.
  if (active && activeStrand.length > 0 && Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) > MAX_JUMP_DIST) {
    clearAllVisuals();
  }

  // Advance physical mist strands, cloud phantoms, and theme motes.
  if (dt > 0) {
    activeStrand = advanceStrand(activeStrand, dt, dir, active ? 1 : 1.9);
    detachedStrands = detachedStrands
      .map(s => advanceStrand(s, dt, dir, 1.75))
      .filter(s => s.length >= 2);

    const phantomDrag = Math.exp(-0.24 * dt);
    for (const ph of phantoms) {
      ph.age += dt;
      ph.vx *= phantomDrag;
      ph.vy = ph.vy * phantomDrag - 0.045 * dir * dt;
      ph.wx += ph.vx * dt;
      ph.wy += ph.vy * dt;
    }
    phantoms = phantoms.filter(ph => ph.age < ph.maxAge);

    const moteDrag = Math.exp(-0.20 * dt);
    for (const m of motes) {
      m.age += dt;
      m.rot += m.vrot * dt;
      if (m.kind === "rain") {
        m.vy += 0.24 * dir * dt;
      } else {
        m.vx *= moteDrag;
        m.vy = m.vy * moteDrag - 0.03 * dir * dt;
      }
      m.wx += m.vx * dt;
      m.wy += m.vy * dt;
    }
    motes = motes.filter(m => m.age < m.maxAge);
  }

  // Detach old strand cleanly on cloud bounce/landing so descending & ascending arcs never form a sharp V-kink.
  const bounced = p.landed || (prevVy * dir > 0.6 && p.vy * dir < -1.5);
  prevVy = p.vy;
  if (bounced && activeStrand.length >= 2) {
    detachedStrands.push(activeStrand);
    if (detachedStrands.length > MAX_DETACHED_STRANDS) detachedStrands.shift();
    activeStrand = [];
  }

  // Sample continuous parabolic nodes, cloud phantoms, and physical theme motes.
  if (active) {
    const pvx = p.x - p.px;
    const pvy = p.y - p.py;
    const stepDist = activeStrand.length > 0 ? Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) : 0;

    if (activeStrand.length === 0 || stepDist >= 1.15 || (dt > 0 && activeStrand[0].age >= 0.45)) {
      activeStrand.unshift({
        wx: curWx,
        wy: curWy,
        vx: pvx * 0.06,
        vy: pvy * 0.05,
        age: 0,
        maxAge: NODE_MAX_AGE,
      });
      if (activeStrand.length > MAX_ACTIVE_NODES) activeStrand.pop();
      lastSampleWx = curWx;
      lastSampleWy = curWy;
    }

    if (stepDist > 0 && stepDist < MAX_JUMP_DIST) {
      lastPhantomDist += stepDist;
      lastMoteDist += stepDist;

      if (lastPhantomDist >= 4.4) {
        lastPhantomDist = 0;
        spawnCounter++;
        const speed = Math.hypot(pvx, pvy);
        const fastVert = Math.abs(pvy) > Math.abs(pvx) * 1.4 && speed > 4;
        const lat = (pseudoRand(spawnCounter * 5.3) - 0.5) * 2.2;
        phantoms.push({
          wx: curWx - pvx * 0.22 + lat,
          wy: curWy - pvy * 0.22,
          vx: pvx * 0.16 + lat * 0.14,
          vy: pvy * 0.14 - 0.16 * dir,
          age: 0,
          maxAge: 9.2,
          radius: 31 + pseudoRand(spawnCounter * 9.1) * 5,
          stretchX: fastVert ? 0.90 : 1.06,
          stretchY: fastVert ? 1.12 : 0.94,
          tintIdx: spawnCounter,
        });
        if (phantoms.length > MAX_PHANTOMS) phantoms.shift();
      }

      const moteGap = trail.id === "trail-rain" ? 2.4 : 3.2;
      if (lastMoteDist >= moteGap) {
        lastMoteDist = 0;
        spawnThemeMote(trail.id, curWx, curWy, pvx, pvy, dir);
      }
    }
  }

  const phase = tNow * 0.16;

  // 1. Render detached dissolving mist strands first (back layer)
  for (const strand of detachedStrands) {
    const raw = strand.map(n => ({ x: n.wx * SX, y: (n.wy - camera) * SY, life: Math.max(0, 1 - n.age / n.maxAge) }));
    renderMistStrand(ctx, trail.id, raw, 1);
  }

  // 2. Render active smooth parabolic mist strand
  if (activeStrand.length >= 2) {
    const raw = activeStrand.map((n, i) => ({
      x: (i === 0 && active ? curWx : n.wx) * SX,
      y: ((i === 0 && active ? curWy : n.wy) - camera) * SY,
      life: Math.max(0, 1 - n.age / n.maxAge),
    }));
    renderMistStrand(ctx, trail.id, raw, 1);
  }

  // 3. Render dreamy translucent cloud phantoms (oldest -> newest)
  for (const ph of phantoms) {
    const u = Math.max(0, Math.min(1, ph.age / ph.maxAge));
    const bloom = Math.min(1, u / 0.14);
    const alphaPh = bloom * Math.pow(1 - u, 1.55);
    const swell = 0.86 + 0.44 * u;
    const [halo, body] = phantomPalette(trail.id, ph.tintIdx);
    drawCloudPhantom(ctx, ph.wx * SX, (ph.wy - camera) * SY, ph.radius * swell, ph.stretchX, ph.stretchY, alphaPh, halo, body);
  }

  // 4. Render physical theme motes on top
  for (const m of motes) {
    renderMote(ctx, trail.id, m, m.wx * SX, (m.wy - camera) * SY, 1, phase);
  }
}

/** Cute leaping mini cloud silhouette at the head of the shop preview arc (WYSIWYG cloud + phantom feel). */
function drawPreviewCloudHead(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle navy-outlined fluffy cloud puff
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.8, r * 0.13);
  ctx.lineJoin = "round";
  cloudSilhouettePath(ctx, r);
  ctx.stroke();
  ctx.fill();
  // Cute glossy eyes
  ctx.fillStyle = "#171c44";
  ctx.beginPath();
  ctx.arc(-r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.arc(r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  // Tiny eye glints
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-r * 0.27, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.arc(r * 0.21, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
  // Rosy cheeks
  ctx.fillStyle = "#ff9eb0";
  ctx.beginPath();
  ctx.ellipse(-r * 0.40, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.40, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  // Happy little smile
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, r * 0.07, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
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
    ctx.fillStyle = "#fff7c8";
    const stars = [[0.14, 0.24], [0.28, 0.72], [0.76, 0.22], [0.86, 0.68], [0.54, 0.82]];
    for (let i = 0; i < stars.length; i++) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(phase * 2.5 + i * 1.9);
      ctx.beginPath();
      ctx.arc(x + stars[i][0] * w, y + stars[i][1] * h, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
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
  const sc = Math.max(0.62, winW / 320);

  drawScenicBackdrop(ctx, trail.id, wx, wy, winW, winH, phase);

  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.clip();

  // True physical parabolic jump arc: head at right-upper crest, trailing smoothly down-left.
  const raw: { x: number; y: number; life: number }[] = [];
  const bob = Math.sin(phase * 2.1) * 3.5;
  const count = 11;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1); // 0 = head (cloud), 1 = tail
    const x = cx + (0.31 - u * 0.68) * winW;
    // Pure parabola: y(u) = y0 + vy*u + 0.5*g*u^2 (smooth rounded arch with zero sharp bends)
    const para = (u * u) * winH * 0.64 - u * winH * 0.22;
    const y = cy - winH * 0.14 + para + bob * (1 - u * 0.5);
    raw.push({ x, y, life: 1 - u * 0.15 });
  }

  // 1. Wide diffusing cloud-mist band
  renderMistStrand(ctx, trail.id, raw, sc);

  // 2. 4 softly drifting translucent cloud phantoms along the parabolic wake
  const smooth = buildSmoothCurve(raw, 2);
  const phantomStops = [0.22, 0.44, 0.66, 0.86];
  for (let i = phantomStops.length - 1; i >= 0; i--) {
    const u = phantomStops[i];
    const idx = Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)));
    const pt = smooth[idx];
    const drift = Math.sin(phase * 2.0 - i * 1.4) * 2.5 * sc;
    const [halo, body] = phantomPalette(trail.id, i + 1);
    const alphaPh = Math.pow(1 - u, 1.15) * 0.92;
    const rad = (17.5 + u * 8.5) * sc;
    drawCloudPhantom(ctx, pt.x + pt.nx * drift, pt.y + pt.ny * drift - u * 4 * sc, rad, 1.04, 0.96, alphaPh, halo, body);
  }

  // 3. Animated theme motes along the wake
  const moteCount = trail.id === "trail-rain" ? 8 : 6;
  for (let i = 0; i < moteCount; i++) {
    const cycle = (phase * 0.45 + i / moteCount) % 1;
    const u = 0.14 + cycle * 0.78;
    const idx = Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)));
    const pt = smooth[idx];
    const lat = Math.sin(phase * 2.1 + i * 2.5) * (9 + u * 10) * sc;
    const kind: TrailMote["kind"] = trail.id === "trail-rainbow" ? "spark"
      : trail.id === "trail-rain" ? (i % 3 === 0 ? "ripple" : "rain")
      : trail.id === "crown-trail" && i % 3 === 2 ? "diamond"
      : "star";
    renderMote(ctx, trail.id, {
      kind, wx: 0, wy: 0, vx: 0, vy: 0,
      age: cycle * 10, maxAge: 10,
      size: kind === "rain" ? 11 : kind === "spark" ? 5.5 : 7.5,
      rot: phase * 1.3 + i, vrot: 0, colorIdx: i,
    }, pt.x + pt.nx * lat, pt.y + pt.ny * lat, sc, phase);
  }

  // 4. Leading leaping mini cloud mascot at the head of the arc
  drawPreviewCloudHead(ctx, raw[0].x, raw[0].y, 18.5 * sc);

  ctx.restore();

  // Crisp frame outline around the scenic preview window.
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.strokeStyle = "#8ca2dc";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
