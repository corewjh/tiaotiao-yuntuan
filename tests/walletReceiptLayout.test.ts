import assert from "node:assert/strict";
import test from "node:test";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { bankStars, WALLET_AD_BONUS, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { hudRectsOverlap } from "../minigame/src/scenes/endlessHud.ts";
import { CELEBRATION, resultLayout } from "../minigame/src/scenes/resultCelebration.ts";
import { advanceWalletCapsule, createWalletCapsule, drawWalletCapsule, skipWalletCapsule,
  WALLET_CAPSULE, walletCapsuleBox, walletCapsuleView } from "../minigame/src/scenes/walletCapsule.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawEndlessResult } = await import("../minigame/src/scenes/endlessResult.ts");
const { drawMenu } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

type Box = { x: number; y: number; w: number; h: number };
const day = "2026-11-21";
const bounds = ({ x, y, w, h }: Box) => ({ left: x, right: x + w, top: y, bottom: y + h });
const panel = { x: 68, y: 255, w: 632, h: 525 }, source = { x: 500, y: 536 };

function capsuleAfter(bankedToday: number, medals: number, firstClear = false, adBonusToday = 0) {
  const { wallet, receipt } = bankStars({ balance: bankedToday, bankedToday, day, adBonusToday }, medals, day, firstClear);
  return createWalletCapsule(wallet, receipt, firstClear);
}

function recordPaint() {
  const panels: Box[] = [], buttons: Box[] = [], arcs: number[][] = [];
  const sprites: { key: string; x: number; y: number }[] = [];
  const text = new Map<string, { x: number; y: number }>();
  const fills: { width: number; color: unknown }[] = [];
  const ctx = canvasMock({
    arc: (x, y, radius) => { arcs.push([x, y, radius]); },
    fillText: (label, x, y) => { text.set(label, { x, y }); },
    fillRect(_x, _y, width) { fills.push({ width, color: this.fillStyle }); },
  });
  const art = {
    panel(_ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame?: string) {
      (frame?.startsWith("ui_btn_") ? buttons : panels).push({ x, y, w, h });
    },
    sprite(_ctx: CanvasRenderingContext2D, key: string, x: number, y: number, w: number, h: number) {
      sprites.push({ key, x, y });
      if (key.startsWith("ui_btn_")) buttons.push({ x: x - w / 2, y: y - h / 2, w, h });
    },
  } as unknown as Artwork;
  return { ctx, art, panels, buttons, arcs, sprites, text, fills };
}

function assertCapsuleBelowPanel(paint: ReturnType<typeof recordPaint>) {
  const [panel] = paint.panels;
  assert.ok(panel);
  const capsule = walletCapsuleBox(panel);
  const { x, y, w, h } = capsule, r = h / 2;
  assert.deepEqual(paint.arcs, [[x + r, y + r, r], [x + w - r, y + r, r]]);
  assert.equal(x + w / 2, panel.x + panel.w / 2);
  assert.ok(y > panel.y + panel.h);
  assert.ok(y + h + 2 <= 1092); // Available design height with the largest panel at 2× scale.
  assert.ok(paint.buttons.length >= 2);
  for (const box of [panel, ...paint.buttons]) assert.ok(!hudRectsOverlap(bounds(capsule), bounds(box)));
}

test("the shared wallet capsule sits below both result panels, clear of their buttons", () => {
  const wallet = capsuleAfter(WALLET_DAILY_CAP, 42);
  const endless = recordPaint();
  drawEndlessResult(endless.ctx, endless.art, { seed: 1, score: 900, height: 35, medals: 42 }, false, null, [], wallet);
  assertCapsuleBelowPanel(endless);
  assert.equal(endless.text.get("42")?.x, endless.text.get("900")?.x);
  assert.equal(endless.text.get("42")?.x, endless.text.get("35 米")?.x);

  for (const continuation of [4, "select"] as const) {
    for (const extras of ["none", "friend", "caption"]) {
      const campaign = recordPaint();
      const settlement = scoreOnClear(900, 42, 120);
      if (extras !== "none") settlement.newFriend = 1;
      fastForwardSettlement(settlement);
      const clear = { settlement, continuation, wallet, friendLine: extras === "caption" ? "新伙伴来啦！" : undefined };
      drawMenu(campaign.ctx, campaign.art, "clear", 0, clear, "drag", true);
      assertCapsuleBelowPanel(campaign);
    }
  }

  const view = { x: 0, y: 0, width: 768, height: 1150 };
  const original = resultLayout(700, 616, view);
  const reserved = resultLayout(700, 616, view, WALLET_CAPSULE.gap + WALLET_CAPSULE.h + 10);
  const { y, scale } = reserved.character;
  const capsule = walletCapsuleBox(reserved.panel);
  assert.equal(reserved.valueX, original.valueX);
  assert.ok(y - (CELEBRATION.lift + CELEBRATION.characterWidth) * scale > capsule.y + capsule.h);
  assert.ok(y + 13 * scale < view.height);
});

test("a normal deposit waits for the star count, then flies seven stars and rolls both numbers", () => {
  const wallet = capsuleAfter(450, 60, false, WALLET_AD_BONUS);
  const cap = WALLET_DAILY_CAP + WALLET_AD_BONUS;
  advanceWalletCapsule(wallet, 300, false);
  assert.deepEqual(walletCapsuleView(wallet), {
    left: "+0", right: `今日 450/${cap}`, progress: 450 / cap, full: false, lift: 0, flying: false,
  });
  advanceWalletCapsule(wallet, 60, true);
  const beginning = recordPaint();
  drawWalletCapsule(beginning.ctx, beginning.art, wallet, panel, source);
  assert.deepEqual(beginning.sprites[0], { key: "fx_star_0", ...source });
  advanceWalletCapsule(wallet, WALLET_CAPSULE.transfer / 2, true);
  const middle = recordPaint();
  drawWalletCapsule(middle.ctx, middle.art, wallet, panel, source);
  assert.equal(middle.sprites.filter(sprite => sprite.key === "fx_star_0").length, WALLET_CAPSULE.stars);
  assert.ok(middle.text.has("+30") && middle.text.has(`今日 480/${cap}`));
  assert.equal(walletCapsuleView(wallet).progress, 480 / cap);
  skipWalletCapsule(wallet);
  assert.deepEqual(walletCapsuleView(wallet), {
    left: "+60", right: `今日 510/${cap}`, progress: 510 / cap, full: false, lift: 0, flying: false,
  });
});

test("reaching the daily cap turns the rail gold and bounces once; a zero deposit starts there", () => {
  const cap = WALLET_DAILY_CAP;
  const wallet = capsuleAfter(cap - 10, 40);
  advanceWalletCapsule(wallet, 0, true);
  advanceWalletCapsule(wallet, WALLET_CAPSULE.transfer - 1, true);
  assert.equal(walletCapsuleView(wallet).full, false);
  advanceWalletCapsule(wallet, 1 + WALLET_CAPSULE.bounce / 2, true);
  assert.ok(walletCapsuleView(wallet).lift > 0);
  advanceWalletCapsule(wallet, WALLET_CAPSULE.bounce, true);
  assert.equal(walletCapsuleView(wallet).lift, 0);
  assert.equal(walletCapsuleView(wallet).left, "+10");
  const denied = capsuleAfter(cap, 40);
  assert.deepEqual(walletCapsuleView(denied), {
    left: "+0", right: `今日已满 ${cap}/${cap}`, progress: 1, full: true, lift: 0, flying: false,
  });
  const paint = recordPaint();
  drawWalletCapsule(paint.ctx, paint.art, denied, panel, source);
  assert.ok(paint.text.has(`今日已满 ${cap}/${cap}`));
  assert.deepEqual(paint.sprites.map(sprite => sprite.key), ["ui_icon_medal"]);
  assert.deepEqual(paint.fills.at(-1), { width: paint.fills[0].width, color: "#ffca55" });
});

test("a first clear flies stars and rolls the bonus without changing the daily counter or rail", () => {
  const cap = WALLET_DAILY_CAP;
  const banked = cap * 0.75;
  const wallet = capsuleAfter(banked, 50, true);
  advanceWalletCapsule(wallet, 0, true);
  advanceWalletCapsule(wallet, WALLET_CAPSULE.transfer / 2, true);
  assert.deepEqual(walletCapsuleView(wallet), {
    left: "+50 首通×2", right: `今日 ${banked}/${cap}`, progress: banked / cap, full: false, lift: 0, flying: true,
  });
  advanceWalletCapsule(wallet, WALLET_CAPSULE.transfer / 2, true);
  assert.deepEqual(walletCapsuleView(wallet), {
    left: "+100 首通×2", right: `今日 ${banked}/${cap}`, progress: banked / cap, full: false, lift: 0, flying: false,
  });
});
