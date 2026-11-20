// [本作] TODO(verify): all celebration timing, palette, particle sizes and intensity on device.
export const FX_COLORS = ["#FF7AA8", "#FFD45C", "#7FD9FF", "#B79CFF", "#8EE6A6", "#FFFFFF"] as const;
export const FX_LIMIT = 120;
export interface FxQuality { slow: number; reduced: boolean }
export interface FxViewport { x: number; y: number; width: number; height: number }
export const DEFAULT_FX_VIEW: FxViewport = { x: 0, y: 0, width: 768, height: 1024 };
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;
export const easeInQuad = (t: number) => clamp01(t) ** 2;
export const easeInOut = (t: number) => t < 0.5 ? 4 * clamp01(t) ** 3 : 1 - (-2 * clamp01(t) + 2) ** 3 / 2;
export function easeOutBack(t: number, overshoot = 1.70158) {
  const x = clamp01(t) - 1;
  return 1 + (overshoot + 1) * x ** 3 + overshoot * x ** 2;
}
export function updateFxQuality(quality: FxQuality, elapsed: number) {
  if (elapsed <= 0 || quality.reduced) return;
  quality.slow = elapsed > 25 ? quality.slow + elapsed : 0;
  if (quality.slow >= 1000) quality.reduced = true;
}
export const fxCount = (count: number, quality: Readonly<FxQuality>) => quality.reduced ? Math.ceil(count / 2) : count;
export const noise = (seed: number) => { const n = Math.sin(seed * 78.233 + 12.9898) * 43758.5453; return n - Math.floor(n); };

const gradients = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>();
export function cachedGradient(ctx: CanvasRenderingContext2D, key: string, build: () => CanvasGradient) {
  let cache = gradients.get(ctx);
  if (!cache) { cache = new Map(); gradients.set(ctx, cache); }
  let gradient = cache.get(key);
  if (!gradient) { gradient = build(); cache.set(key, gradient); }
  return gradient;
}
export function clearFxGradients(ctx: CanvasRenderingContext2D) { gradients.delete(ctx); }

export function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, time: number,
                        scale: number, alpha: number, orange = false, speed = 12) {
  if (scale <= 0) return;
  const color = orange ? "255,210,130" : "255,236,160";
  const glow = cachedGradient(ctx, `sun:${x}:${y}:${color}`, () => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 360);
    g.addColorStop(0, `rgba(${color},0.55)`); g.addColorStop(1, `rgba(${color},0)`);
    return g;
  });
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(x, y, 200 * scale, 150 * scale, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 + time / 1000 * speed) * Math.PI / 180;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (const offset of [-0.11, 0.11]) ctx.lineTo(x + Math.cos(a + offset) * 360 * scale, y + Math.sin(a + offset) * 360 * scale);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawVignette(ctx: CanvasRenderingContext2D, view: FxViewport, amount: number) {
  const { x, y, width: w, height: h } = view;
  const gradient = cachedGradient(ctx, `vignette:${x}:${y}:${w}:${h}`, () => {
    const r = Math.hypot(w, h) / 2;
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, r * 0.22, x + w / 2, y + h / 2, r);
    g.addColorStop(0, "rgba(23,28,68,0)"); g.addColorStop(1, "rgba(23,28,68,0.45)");
    return g;
  });
  ctx.save(); ctx.globalAlpha = clamp01(amount); ctx.fillStyle = gradient; ctx.fillRect(x, y, w, h); ctx.restore();
}

export function drawConfetti(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, time: number, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = FX_COLORS[i % FX_COLORS.length];
  ctx.translate(x, y); ctx.rotate(i * 1.31 + time * (1.5 + i % 4));
  ctx.scale(1, Math.cos(i + time * 6));
  if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill(); }
  else ctx.fillRect(-4, -7, 8, 14);
  ctx.restore();
}

// [本作] TODO(verify): M2.8f F1 cloud curtain. A band of puffs with scalloped leading AND trailing
// edges sweeps up through the viewport: progress 0 is fully below, 1 covers it exactly (only for
// ~1 frame of a 450/300 ms sweep), 2 is fully above. A paler, slightly larger back layer peeks out
// around every puff as a soft blue rim, so the cloud reads as volume instead of a flat sheet.
export const CLOUD = { radius: 95, spacing: 104, rim: 10, back: 8, front: "#fffbed", backColor: "#dcecf7" } as const;
// Furthest a puff (incl. rim) reaches beyond the band body; the body itself is one viewport tall.
const CLOUD_REACH = CLOUD.radius * 1.35 + CLOUD.rim + CLOUD.back;
const CLOUD_OVERLAP = 24;
export function cloudCurtainBody(view: FxViewport, progress: number) {
  const top = view.y + view.height + CLOUD_REACH - progress * (view.height + CLOUD_REACH);
  return { top, bottom: top + view.height, reach: CLOUD_REACH };
}

function puffRow(ctx: CanvasRenderingContext2D, view: FxViewport, edge: number, direction: -1 | 1,
                 seed: number, grow: number, lift: number, sway: number) {
  const count = Math.ceil(view.width / CLOUD.spacing) + 2;
  for (let i = 0; i < count; i++) {
    const r = CLOUD.radius * (0.75 + 0.35 * noise(i + seed)) + grow;
    const jitter = (noise(i + seed + 7) - 0.5) * CLOUD.radius * 0.5;
    const cx = view.x - CLOUD.spacing / 2 + i * CLOUD.spacing + (noise(i + seed + 3) - 0.5) * 30 + sway * (i % 2 ? 1 : -1);
    ctx.moveTo(cx + r, edge + direction * (jitter + lift));
    ctx.arc(cx, edge + direction * (jitter + lift), r, 0, Math.PI * 2);
  }
}

export function drawCloudCurtain(ctx: CanvasRenderingContext2D, view: FxViewport, progress: number) {
  if (progress <= 0 || progress >= 2) return;
  const { x, y, width: w, height: h } = view;
  const body = cloudCurtainBody(view, progress), sway = Math.sin(progress * 3) * 6;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (const back of [true, false]) {
    const grow = back ? CLOUD.back : 0, lift = back ? CLOUD.rim : 0, pad = CLOUD_OVERLAP + lift;
    ctx.fillStyle = back ? CLOUD.backColor : CLOUD.front;
    ctx.fillRect(x, body.top - pad, w, h + 2 * pad);
    ctx.beginPath();
    puffRow(ctx, view, body.top, -1, 11, grow, lift, sway);
    puffRow(ctx, view, body.bottom, 1, 37, grow, lift, -sway);
    ctx.fill();
  }
  ctx.restore();
}
