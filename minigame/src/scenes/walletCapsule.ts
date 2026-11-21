import { WALLET_DAILY_CAP } from "../core/starWallet.ts";
import type { StarWallet, WalletReceipt } from "../core/starWallet.ts";
import type { Artwork } from "../render/artwork.ts";
import { clamp01 } from "../render/celebration.ts";

// DEV_SPEC M2.11 §1 [本作] TODO(verify): render time in ms, dimensions in design pixels.
export const WALLET_CAPSULE = { gap: 12, w: 480, h: 66, transfer: 800, bounce: 150, stars: 7 } as const;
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
  age: number | null;
}

export function createWalletCapsule(wallet: StarWallet, receipt: WalletReceipt, firstClear = false): WalletCapsule {
  const cap = WALLET_DAILY_CAP + wallet.adBonusToday;
  const duration = receipt.credited === 0 ? 0 : WALLET_CAPSULE.transfer +
    (!firstClear && wallet.bankedToday >= cap ? WALLET_CAPSULE.bounce : 0);
  return { credited: receipt.credited, bankedToday: wallet.bankedToday, cap, firstClear, duration,
    age: duration ? null : 0 };
}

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
  const bouncing = capsule.duration > WALLET_CAPSULE.transfer && age > WALLET_CAPSULE.transfer && age < capsule.duration;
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

function drawFlyingStars(ctx: CanvasRenderingContext2D, art: Artwork, age: number, start: Point, end: Point) {
  const stagger = 36;
  const flight = WALLET_CAPSULE.transfer - (WALLET_CAPSULE.stars - 1) * stagger;
  for (let i = 0; i < WALLET_CAPSULE.stars; i++) {
    const phase = (age - i * stagger) / flight;
    if (phase < 0 || phase >= 1) continue;
    const spread = Math.sin(Math.PI * phase);
    const x = start.x + (end.x - start.x) * phase + (i - 3) * 13 * spread;
    const y = start.y + (end.y - start.y) * phase ** 1.45 - 33 * spread;
    art.sprite(ctx, "fx_star_0", x, y, (17 + i % 3 * 4) * (1 - 0.46 * phase));
  }
}

export function drawWalletCapsule(ctx: CanvasRenderingContext2D, art: Artwork, capsule: Readonly<WalletCapsule>,
                                  panel: Box, starNumber: Point) {
  const { left, right, progress, full, lift, flying } = walletCapsuleView(capsule);
  const { x, y: top, w, h } = walletCapsuleBox(panel);
  const y = top - lift;
  const icon = { x: x + 31, y: y + 27 };
  if (flying) drawFlyingStars(ctx, art, capsule.age ?? 0, starNumber, icon);

  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  const r = h / 2;
  if (typeof ctx.arc === "function") {
    ctx.beginPath();
    ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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
  ctx.restore();
}
