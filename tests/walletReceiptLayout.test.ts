import assert from "node:assert/strict";
import test from "node:test";
import { PERKS } from "../minigame/src/core/constants.ts";
import { STARTING_PERKS } from "../minigame/src/core/shop.ts";
import { WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { hudRectsOverlap } from "../minigame/src/scenes/endlessHud.ts";
import { walletReceiptText } from "../minigame/src/scenes/walletReceipt.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawEndlessResult, ENDLESS_RESULT_LAYOUT } = await import("../minigame/src/scenes/endlessResult.ts");
Reflect.deleteProperty(globalThis, "wx");

test("the endless wallet receipt stays clear of every build icon and the result buttons", () => {
  const { wallet, build } = ENDLESS_RESULT_LAYOUT;
  const bounds = { left: wallet.x, top: wallet.y, right: wallet.x + wallet.w, bottom: wallet.y + wallet.h };
  const clips: number[][] = [];
  const labels = new Map<string, { x: number; y: number }>();
  const icons: number[][] = [];
  const ctx = canvasMock({
    rect: (...box) => { clips.push(box); },
    fillText: (label, x, y) => { labels.set(label, { x, y }); },
  });
  const art = {
    panel(_ctx: CanvasRenderingContext2D, _x: number, y: number, _w: number, _h: number, frame?: string) {
      if (frame?.startsWith("ui_btn_")) assert.ok(y > bounds.bottom);
    },
    sprite(_ctx: CanvasRenderingContext2D, key: string, x: number, y: number, size: number) {
      if (key.startsWith("perk_")) icons.push([x, y, size]);
    },
  } as unknown as Artwork;
  const cards = STARTING_PERKS.slice(0, PERKS.maxOwned).map(id => ({ id, layer: 1 }));
  const receipt = { credited: WALLET_DAILY_CAP, full: true };
  const medals = WALLET_DAILY_CAP + 1;
  drawEndlessResult(ctx, art, { seed: 1, score: 900, height: 35, medals }, false, null, cards, receipt);

  assert.deepEqual(clips, [[wallet.x, wallet.y, wallet.w, wallet.h]]);
  const receiptLabel = labels.get(walletReceiptText(receipt));
  assert.deepEqual(receiptLabel, { x: wallet.x + wallet.w / 2, y: wallet.y + wallet.h / 2 });
  assert.equal(receiptLabel?.y, labels.get(String(medals))?.y);
  assert.equal(icons.length, PERKS.maxOwned);
  for (const [index, icon] of icons.entries()) {
    const x = build.x + index * build.gap;
    const half = build.iconSize / 2;
    assert.deepEqual(icon, [x, build.y, build.iconSize]);
    assert.ok(!hudRectsOverlap(bounds, { left: x - half, right: x + half, top: build.y - half, bottom: build.y + half }));
  }
});
