// M3.11 Block 84: Head anchor offsets & vector Canvas2D accessories (bundled in subpkg_skins).
// All numeric offsets, sizes, and colors are TODO(verify).
import type { SkinAccessoryId } from "./meta.ts";
import { SKIN_META } from "./meta.ts";

export interface HeadAnchor {
  readonly nx: number;
  readonly ny: number;
  readonly rot: number;
  readonly scale: number;
}

const OUTLINE = "#25234a";

/** Normalized head-top anchors by pose (TODO(verify)). */
export const HEAD_ANCHORS: Readonly<Record<string, HeadAnchor>> = {
  rise_0: { nx: 0.52, ny: 0.31, rot: -0.08, scale: 1 },
  rise_1: { nx: 0.50, ny: 0.30, rot: 0.08, scale: 1 },
  rise_2: { nx: 0.52, ny: 0.32, rot: 0, scale: 1 },
  fall_0: { nx: 0.52, ny: 0.25, rot: 0, scale: 1 },
  fall_1: { nx: 0.52, ny: 0.26, rot: 0.05, scale: 1 },
  land: { nx: 0.52, ny: 0.54, rot: 0, scale: 0.94 },
  dbl_0: { nx: 0.53, ny: 0.23, rot: -0.06, scale: 1 },
  dbl_1: { nx: 0.46, ny: 0.88, rot: Math.PI, scale: 1 },
  dbl_2: { nx: 0.50, ny: 0.23, rot: 0.06, scale: 1 },
  hurt: { nx: 0.56, ny: 0.19, rot: -0.14, scale: 1 },
  dead: { nx: 0.54, ny: 0.17, rot: 0.14, scale: 1 },
  portrait: { nx: 0.52, ny: 0.14, rot: 0, scale: 1.05 },
  cheer_0: { nx: 0.54, ny: 0.20, rot: 0, scale: 1.05 },
  cheer_1: { nx: 0.54, ny: 0.12, rot: -0.05, scale: 1.05 },
  cheer_2: { nx: 0.56, ny: 0.12, rot: 0.05, scale: 1.05 },
  cheer_3: { nx: 0.54, ny: 0.12, rot: 0, scale: 1.05 },
};

/** Small per-character anchor nudge in normalized frame units (TODO(verify)). */
const CHAR_NUDGE: readonly { readonly dx: number; readonly dy: number }[] = [
  { dx: 0, dy: 0.02 },
  { dx: 0.03, dy: -0.01 },
  { dx: 0.02, dy: -0.02 },
  { dx: 0, dy: -0.01 },
];

/** Base accessory scale relative to drawn sprite width (TODO(verify)). */
export const ACCESSORY_WIDTH_RATIO = 0.28;

export function resolveHeadAnchor(key: string): { character: number; pose: string; anchor: HeadAnchor } | null {
  if (key === "player_inv" || key === "ui_char_locked") return null;
  let character = -1;
  let pose = "";
  if (key.startsWith("player_")) {
    character = 0;
    pose = key.slice(7);
  } else {
    const m = /^(?:p([1-3])_(.+)|ui_char_([0-3])$|cheer_([0-3])_([0-3]))$/.exec(key);
    if (!m) return null;
    if (m[1]) {
      character = Number(m[1]);
      pose = m[2];
    } else if (m[3]) {
      character = Number(m[3]);
      pose = "portrait";
    } else {
      character = Number(m[4]);
      pose = `cheer_${m[5]}`;
    }
  }
  const base = HEAD_ANCHORS[pose];
  if (!base) return null;
  const n = CHAR_NUDGE[character] ?? CHAR_NUDGE[0];
  const sign = pose === "dbl_1" ? -1 : 1;
  return {
    character,
    pose,
    anchor: {
      nx: base.nx + n.dx * sign,
      ny: base.ny + n.dy * sign,
      rot: base.rot,
      scale: base.scale,
    },
  };
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, strokeWidth?: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeWidth) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
}

function drawWindmill(ctx: CanvasRenderingContext2D, s: number) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Stick
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.45;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.25);
  ctx.lineTo(0, -s * 0.42);
  ctx.stroke();
  ctx.strokeStyle = "#f4cf7a";
  ctx.lineWidth = lw * 0.65;
  ctx.stroke();

  // Four rounded pinwheel blades
  const blades = ["#66c4ff", "#ffe875", "#ff9ec4", "#8ce8c4"];
  ctx.save();
  ctx.translate(0, -s * 0.48);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 2 + 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.36, -s * 0.14, s * 0.56, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.12, -s * 0.54, 0, -s * 0.16);
    ctx.closePath();
    ctx.fillStyle = blades[i];
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }
  circle(ctx, 0, 0, s * 0.15, "#fff29a", lw);
  ctx.restore();
}

function drawGrape(ctx: CanvasRenderingContext2D, s: number) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.save();
  ctx.translate(s * 0.18, -s * 0.08);
  ctx.rotate(0.18);
  // Hairclip bar
  ctx.beginPath();
  ctx.moveTo(-s * 0.52, -s * 0.05);
  ctx.lineTo(s * 0.44, -s * 0.05);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.6;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = "#ffd66b";
  ctx.lineWidth = lw * 0.7;
  ctx.stroke();

  // Tiny green leaf
  ctx.beginPath();
  ctx.moveTo(-s * 0.06, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.58, s * 0.44, -s * 0.18);
  ctx.quadraticCurveTo(s * 0.18, -s * 0.06, -s * 0.06, -s * 0.22);
  ctx.fillStyle = "#79db72";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Grape berries cluster
  const berries: readonly [number, number, string][] = [
    [-0.22, -0.22, "#9a5be6"],
    [0.06, -0.20, "#b47aff"],
    [-0.08, 0.02, "#8747d6"],
    [0.18, 0.04, "#a968f5"],
  ];
  for (const [bx, by, col] of berries) {
    circle(ctx, bx * s, by * s, s * 0.21, col, lw);
    circle(ctx, (bx - 0.06) * s, (by - 0.06) * s, s * 0.055, "#f5eaff");
  }
  ctx.restore();
}

function drawMintCap(ctx: CanvasRenderingContext2D, s: number) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  // Mint leaf sleeping cap curving right
  ctx.beginPath();
  ctx.moveTo(-s * 0.62, s * 0.08);
  ctx.quadraticCurveTo(-s * 0.30, -s * 0.68, s * 0.36, -s * 0.56);
  ctx.quadraticCurveTo(s * 0.72, -s * 0.46, s * 0.76, -s * 0.04);
  ctx.quadraticCurveTo(s * 0.28, -s * 0.18, -s * 0.62, s * 0.08);
  ctx.closePath();
  ctx.fillStyle = "#76e3b8";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Leaf vein accent
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.16);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.42, s * 0.48, -s * 0.30);
  ctx.strokeStyle = "#c8ffea";
  ctx.lineWidth = lw * 0.65;
  ctx.lineCap = "round";
  ctx.stroke();

  // Cream cuff band
  ctx.beginPath();
  ctx.moveTo(-s * 0.64, s * 0.08);
  ctx.quadraticCurveTo(0, -s * 0.12, s * 0.56, s * 0.04);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.9;
  ctx.stroke();
  ctx.strokeStyle = "#e6fff4";
  ctx.lineWidth = lw * 0.95;
  ctx.stroke();

  // Pom-pom tip
  circle(ctx, s * 0.78, -s * 0.02, s * 0.19, "#fff6cc", lw);
}

function drawPeachLeaf(ctx: CanvasRenderingContext2D, s: number) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Short stem
  ctx.beginPath();
  ctx.moveTo(0, s * 0.12);
  ctx.quadraticCurveTo(-s * 0.04, -s * 0.16, 0, -s * 0.30);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.3;
  ctx.stroke();

  // Left peach leaf
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.18);
  ctx.quadraticCurveTo(-s * 0.52, -s * 0.56, -s * 0.60, -s * 0.12);
  ctx.quadraticCurveTo(-s * 0.30, s * 0.04, 0, -s * 0.18);
  ctx.fillStyle = "#76d96a";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Right peach leaf
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.48, -s * 0.66, s * 0.62, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.32, -s * 0.02, 0, -s * 0.22);
  ctx.fillStyle = "#9cf089";
  ctx.fill();
  ctx.stroke();

  // Tiny rosy peach blossom bud
  circle(ctx, 0, -s * 0.28, s * 0.17, "#ff9eb8", lw);
  circle(ctx, -s * 0.05, -s * 0.33, s * 0.05, "#fff0f5");
}

function drawCrown(ctx: CanvasRenderingContext2D, s: number) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  // 3-peak golden crown
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, s * 0.06);
  ctx.lineTo(-s * 0.64, -s * 0.44);
  ctx.lineTo(-s * 0.24, -s * 0.18);
  ctx.lineTo(0, -s * 0.62);
  ctx.lineTo(s * 0.24, -s * 0.18);
  ctx.lineTo(s * 0.64, -s * 0.44);
  ctx.lineTo(s * 0.56, s * 0.06);
  ctx.closePath();
  ctx.fillStyle = "#ffd34d";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();

  // Crown base band
  ctx.beginPath();
  ctx.moveTo(-s * 0.54, s * 0.04);
  ctx.lineTo(s * 0.54, s * 0.04);
  ctx.strokeStyle = "#e89c24";
  ctx.lineWidth = lw * 1.1;
  ctx.stroke();

  // Center & side jewels + peak pearls
  circle(ctx, 0, -s * 0.14, s * 0.10, "#ff6b8b");
  circle(ctx, -s * 0.32, -s * 0.10, s * 0.075, "#6dd5ff");
  circle(ctx, s * 0.32, -s * 0.10, s * 0.075, "#6dd5ff");
  circle(ctx, 0, -s * 0.64, s * 0.09, "#fff4ad", lw * 0.75);
}

const DRAWERS: Readonly<Record<SkinAccessoryId, (ctx: CanvasRenderingContext2D, s: number) => void>> = {
  windmill: drawWindmill,
  grape: drawGrape,
  mintCap: drawMintCap,
  peachLeaf: drawPeachLeaf,
  crown: drawCrown,
};

export function drawSkinAccessory(
  ctx: CanvasRenderingContext2D,
  key: string,
  left: number,
  top: number,
  w: number,
  h: number,
  skinId: string,
): boolean {
  const meta = SKIN_META[skinId];
  const resolved = meta ? resolveHeadAnchor(key) : null;
  if (!meta || !resolved) return false;
  const drawer = DRAWERS[meta.accessory];
  const { anchor } = resolved;
  const s = w * ACCESSORY_WIDTH_RATIO * anchor.scale;
  ctx.save();
  ctx.translate(left + w * anchor.nx, top + h * anchor.ny);
  if (anchor.rot) ctx.rotate(anchor.rot);
  drawer(ctx, s);
  ctx.restore();
  return true;
}

/** M3.11 Block 85: Distinct mint leaf-shield aura & HUD badge (separate from Endless cloud shield). TODO(verify) */
export function drawSleepShield(ctx: CanvasRenderingContext2D, x: number, y: number, dir: -1 | 1, tick: number) {
  const pulse = 1 + 0.05 * Math.sin(tick * 0.35);
  ctx.save();
  // Shimmering mint aura around player
  ctx.beginPath();
  ctx.arc(x, y - 46 * dir, 52 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(116,232,188,0.18)";
  ctx.fill();
  ctx.strokeStyle = "#56d6a6";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Distinct mint leaf-shield HUD badge at top-left (below pause button, clear of Endless perk column)
  const bx = 46, by = 118, r = 21;
  ctx.translate(bx, by);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r, -r * 0.8, r * 0.9, -r * 0.05);
  ctx.quadraticCurveTo(r * 0.72, r * 0.72, 0, r * 1.05);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.72, -r * 0.9, -r * 0.05);
  ctx.quadraticCurveTo(-r, -r * 0.8, 0, -r);
  ctx.closePath();
  ctx.fillStyle = "#76e8bd";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Mint leaf glyph inside shield
  ctx.beginPath();
  ctx.moveTo(-6, 7);
  ctx.quadraticCurveTo(-8, -6, 7, -8);
  ctx.quadraticCurveTo(8, 5, -6, 7);
  ctx.fillStyle = "#eafff5";
  ctx.fill();
  ctx.strokeStyle = "#2b8a68";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}
