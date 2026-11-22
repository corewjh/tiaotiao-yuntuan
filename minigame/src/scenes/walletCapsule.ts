import { WALLET_DAILY_CAP } from "../core/starWallet.ts";
import type { StarWallet, WalletReceipt } from "../core/starWallet.ts";
import type { Artwork } from "../render/artwork.ts";
import { clamp01 } from "../render/celebration.ts";

// DEV_SPEC M2.11 §1, M3.2b §3 [本作] TODO(verify): render time in ms, dimensions in design pixels.
// Stars fly for `transfer`, then the capsule flashes gold for `glow`: 1100 + 300 ≤ 1600 ms in total.
export const WALLET_CAPSULE = { gap: 12, w: 480, h: 66, transfer: 1100, bounce: 150, glow: 300, stars: 7, maxStars: 12 } as const;
const FLIGHT = WALLET_CAPSULE.transfer * 0.55;
const INK = "#171c44";
const TRACK_COLOR = "#deedf8";
const FILL_COLOR = "#73c9f0";
const FULL_COLOR = "#ffca55";

export interface WalletCapsule {
  readonly credited: number;
  readonly bankedToday: number;
  readonly cap: number;
  readonly firstClear: boolean;
  readonly duration: number;
  readonly requested: number;
  age: number | null;
}

// `requested` is what the run earned (more than `credited` when the daily cap cut it); it sizes the star shower.
export function createWalletCapsule(wallet: StarWallet, receipt: WalletReceipt, firstClear = false,
                                    requested = receipt.credited): WalletCapsule {
  const cap = WALLET_DAILY_CAP + wallet.adBonusToday;
  const duration = receipt.credited === 0 ? 0 : WALLET_CAPSULE.transfer + WALLET_CAPSULE.glow;
  return { credited: receipt.credited, bankedToday: wallet.bankedToday, cap, firstClear, duration,
    requested: Math.max(requested, receipt.credited), age: duration ? null : 0 };
}

/** Up to 12 stars, growing with the deposit (7 for 60). */
export const starCount = (requested: number) =>
  requested > 0 ? Math.min(WALLET_CAPSULE.maxStars, Math.max(1, Math.round(WALLET_CAPSULE.stars * Math.sqrt(requested / 60)))) : 0;
/** Stars the capsule takes in; the rest bounce off a full capsule. */
export const keptStars = (c: Readonly<WalletCapsule>, n: number) =>
  c.credited >= c.requested ? n : Math.max(1, Math.ceil(n * c.credited / c.requested));
/** Launch time of star i: arrivals are spread over the transfer and the last one lands exactly at its end. */
export const starStart = (i: number, n: number) => n > 1 ? i * (WALLET_CAPSULE.transfer - FLIGHT) / (n - 1) : 0;
/** Capsule hop for 90 ms after each arriving star (kept stars only). */
export function arrivalLift(c: Readonly<WalletCapsule>, age: number) {
  const n = starCount(c.requested), kept = keptStars(c, n);
  let lift = 0;
  for (let i = 0; i < kept; i++) {
    const u = age - starStart(i, n) - FLIGHT;
    if (u > 0 && u < 90) lift = Math.max(lift, 3 * Math.sin(Math.PI * u / 90));
  }
  return lift;
}
/** Gold flash after the last star: 1 → 0 over `glow`. */
export const goldFlash = (age: number) =>
  age > WALLET_CAPSULE.transfer ? Math.max(0, 1 - (age - WALLET_CAPSULE.transfer) / WALLET_CAPSULE.glow) : 0;

export function advanceWalletCapsule(capsule: WalletCapsule, elapsed: number, starsReady: boolean) {
  if (!starsReady || capsule.age === capsule.duration) return;
  capsule.age = capsule.age === null ? 0 : Math.min(capsule.duration, capsule.age + elapsed);
}

export function skipWalletCapsule(capsule?: WalletCapsule) {
  if (capsule) capsule.age = capsule.duration;
}

export function walletCapsuleView(capsule: Readonly<WalletCapsule>) {
  const age = capsule.age ?? 0;
  const credited = Math.floor(capsule.credited * clamp01(age / WALLET_CAPSULE.transfer));
  const banked = capsule.bankedToday - (capsule.firstClear ? 0 : capsule.credited - credited);
  const full = banked >= capsule.cap;
  const capped = !capsule.firstClear && capsule.bankedToday >= capsule.cap;
  const bouncing = capped && age > WALLET_CAPSULE.transfer && age < WALLET_CAPSULE.transfer + WALLET_CAPSULE.bounce;
  const lift = bouncing ? 5 * Math.sin(Math.PI * (age - WALLET_CAPSULE.transfer) / WALLET_CAPSULE.bounce) : 0;
  return {
    left: `+${credited}${capsule.firstClear ? " 首通奖励" : ""}`,
    right: `${full ? "今日已满" : "今日"} ${banked}/${capsule.cap}`,
    progress: clamp01(banked / capsule.cap), full, lift,
    flying: capsule.credited > 0 && capsule.age !== null && age < WALLET_CAPSULE.transfer,
  };
}

type Box = { x: number; y: number; w: number; h: number };
type Point = { x: number; y: number };

export function walletCapsuleBox(panel: Box): Box {
  const { w, h, gap } = WALLET_CAPSULE;
  return { x: panel.x + (panel.w - w) / 2, y: panel.y + panel.h + gap, w, h };
}

function drawFlyingStars(ctx: CanvasRenderingContext2D, art: Artwork, c: Readonly<WalletCapsule>, start: Point, end: Point) {
  const age = c.age ?? 0, n = starCount(c.requested), kept = keptStars(c, n);
  for (let i = 0; i < n; i++) {
    const phase = (age - starStart(i, n)) / FLIGHT;
    const bounce = i >= kept && phase >= 1 ? (phase - 1) * FLIGHT / 150 : -1; // a full capsule throws extra stars back
    if (phase < 0 || (phase >= 1 && (bounce < 0 || bounce >= 1))) continue;
    for (let k = 0; k < 3; k++) { // head, then two fading trail dots behind it
      const p = Math.min(1, phase) - k * 0.05;
      if (p < 0) break;
      const spread = Math.sin(Math.PI * p);
      let x = start.x + (end.x - start.x) * p + (i - n / 2) * 13 * spread;
      let y = start.y + (end.y - start.y) * p ** 1.45 - 33 * spread;
      if (bounce >= 0) { x += (i % 2 ? 1 : -1) * 70 * bounce; y -= 60 * Math.sin(Math.PI * bounce * 0.8); }
      ctx.globalAlpha = (k ? 0.5 / k : 1) * (bounce >= 0 ? 1 - bounce : 1);
      art.sprite(ctx, k ? `fx_star_${k}` : "fx_star_0", x, y, (17 + i % 3 * 4) * (1 - 0.46 * p) * (k ? 0.7 : 1));
    }
  }
  ctx.globalAlpha = 1;
}

export function drawWalletCapsule(ctx: CanvasRenderingContext2D, art: Artwork, capsule: Readonly<WalletCapsule>,
                                  panel: Box, starNumber: Point) {
  const { left, right, progress, full, lift } = walletCapsuleView(capsule);
  const { x, y: top, w, h } = walletCapsuleBox(panel);
  const age = capsule.age ?? 0;
  const y = top - lift - arrivalLift(capsule, age);
  const icon = { x: x + 31, y: y + 27 };
  if (age < capsule.duration && capsule.age !== null && age < WALLET_CAPSULE.transfer + 150) {
    drawFlyingStars(ctx, art, capsule, starNumber, icon);
  }

  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  const r = h / 2;
  const pill = () => {
    ctx.beginPath();
    ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
  };
  if (typeof ctx.arc === "function") {
    pill();
    ctx.fill();
    ctx.stroke();
    const flash = goldFlash(age);
    if (flash > 0) { // one gold flash once every star has landed
      pill();
      ctx.strokeStyle = FULL_COLOR;
      ctx.globalAlpha = flash;
      ctx.lineWidth = 6 + 10 * flash;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }
  art.sprite(ctx, "ui_icon_medal", icon.x, icon.y, 31);
  ctx.fillStyle = INK;
  ctx.font = "bold 24px sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(left, x + 54, icon.y, 201);
  ctx.textAlign = "right";
  ctx.fillText(right, x + w - 25, icon.y, 201);
  ctx.fillStyle = TRACK_COLOR;
  ctx.fillRect(x + 30, y + 48, w - 60, 6);
  ctx.fillStyle = full ? FULL_COLOR : FILL_COLOR;
  ctx.fillRect(x + 30, y + 48, (w - 60) * progress, 6);
  if (capsule.firstClear) { // first clears ignore the daily cap
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = FULL_COLOR;
    ctx.fillRect(x + w - 150, y - 11, 120, 22);
    ctx.fillStyle = INK;
    ctx.fillText("首通不计上限", x + w - 90, y);
  }
  ctx.restore();
}
