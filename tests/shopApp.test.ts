import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, FALL_CAP, PERKS, TICK_MS } from "../minigame/src/core/constants.ts";
import { EndlessRun } from "../minigame/src/core/endlessRun.ts";
import { CHARACTER_UNLOCK_PRICE, cosmeticPrice, findCosmetic, SHOP_ITEMS } from "../minigame/src/core/shop.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { World } from "../minigame/src/core/types.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("the app purchases and equips cosmetics, persists character and item purchases, and spends each endless item once", async t => {
  const palettePrice = cosmeticPrice(findCosmetic("palette-white")!)!;
  const remaining = 400;
  const budget = palettePrice + 2 * SHOP_ITEMS.starter.price + 2 * SHOP_ITEMS.reroll.price + CHARACTER_UNLOCK_PRICE;
  const wallet = { balance: budget + remaining, day: localWalletDay(), bankedToday: 0, adBonusToday: 0 };
  const storage = new Map<string, unknown>([["musicEnabled", false], ["starWallet", wallet],
    ["campaignProgress.v1", { 3: { cleared: true } }]]);
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  let running!: World;
  const labels: string[] = [];
  const ctx = canvasMock({ fillText: line => { labels.push(line); } });
  const offscreen = canvasMock({
    getImageData: () => ({ data: new Uint8ClampedArray([23, 28, 68, 255, 245, 241, 237, 128]) } as ImageData),
    putImageData(data) {
      assert.deepEqual([...data.data.slice(0, 4)], [23, 28, 68, 255]);
      assert.notDeepEqual([...data.data.slice(4, 7)], [245, 241, 237]);
      assert.equal(data.data[7], 128);
    },
  });
  let canvasCount = 0;
  let failOwnedWrite = false;
  let walletWrites = 0;
  const sync = EndlessRun.prototype.sync;
  t.mock.method(EndlessRun.prototype, "sync", function (this: EndlessRun, world: World) {
    sync.call(this, world);
    running = world;
    this.perks!.observeHeight(PERKS.firstOfferHeight);
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => canvasCount++ === 0 ? ctx : offscreen }),
    createImage: () => ({ onload: undefined as (() => void) | undefined, set src(_path: string) { this.onload?.(); } }),
    createInnerAudioContext: () => ({ src: "", play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => {
      if (key === "shopOwned" && failOwnedWrite) throw new Error("test storage failure");
      if (key === "starWallet") walletWrites++;
      storage.set(key, structuredClone(value));
    },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ fail }: { fail(): void }) => fail(),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
  } });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true,
    value: (listener: typeof render) => { render = listener; } });
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  const frame = () => { labels.length = 0; render(now += TICK_MS); };
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    click(384, 640);
    click(620, 840);
    frame();
    assert.ok(labels.includes("外观") && labels.includes("无尽道具") && labels.includes(String(wallet.balance)));
    failOwnedWrite = true;
    click(225, 410);
    assert.deepEqual(storage.get("starWallet"), wallet);
    assert.equal(storage.get("shopOwned"), undefined);
    failOwnedWrite = false;
    click(225, 410);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: wallet.balance - palettePrice });
    assert.deepEqual(storage.get("shopOwned"), ["palette-white"]);
    click(225, 410);
    assert.deepEqual(storage.get("shopEquip"), { skins: { 0: "palette-white" } });
    frame();
    assert.ok(labels.includes("装备中 · 卸下"));
    click(530, 225);
    click(225, 410); click(225, 410);
    click(530, 410); click(530, 410);
    assert.deepEqual(storage.get("shopItems"), { starter: 2, reroll: 2 });
    click(140, 150);

    click(470, 132);
    frame();
    assert.ok(labels.includes(`用星星解锁 · ${CHARACTER_UNLOCK_PRICE}`));
    click(384, 602);
    assert.deepEqual(storage.get("unlockedCharacters"), [true, true, true, false, false]);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: remaining });
    click(45, 100);
    click(470, 132);
    assert.equal(storage.get("character"), CHARACTER.lazy);
    click(45, 100);

    click(141, 46);
    click(384, 580);
    click(154, 317);
    assert.deepEqual(storage.get("shopItems"), { starter: 2, reroll: 2 });
    click(527, 696);
    assert.equal(running.character, CHARACTER.lazy);
    assert.deepEqual(running.endless!.perks!.build, [{ id: "shield", charges: 1 }]);
    assert.deepEqual(storage.get("shopItems"), { starter: 1, reroll: 2 });
    click(384, 680); click(384, 680);
    assert.deepEqual(storage.get("shopItems"), { starter: 1, reroll: 1 });
    assert.equal(running.endless!.perks!.rerollTickets, 0);
    click(172, 500);
    const beforeSettlement = walletWrites;
    running.medals = 42;
    running.player.state = "dead";
    running.player.y = 100000;
    running.player.vy = FALL_CAP;
    for (let i = 0; i < 9; i++) frame();
    assert.ok(labels.includes("无尽结算"));
    assert.ok(!labels.includes("+42"));
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: remaining + 42, bankedToday: 42 });
    assert.equal(walletWrites, beforeSettlement + 1);
    await t.test("tapping empty space finishes the capsule without leaving the result or writing again", () => {
      click(384, 603);
      frame();
      assert.ok(labels.includes("无尽结算") && labels.includes("+42") && labels.includes(`今日 42/${WALLET_DAILY_CAP}`));
      assert.equal(walletWrites, beforeSettlement + 1);
    });
    click(241, 694);
    frame();
    assert.ok(labels.includes("选择开局卡（持有 1）"));
    assert.deepEqual(storage.get("shopItems"), { starter: 1, reroll: 1 });

    await t.test("choosing All In clears run stars and leaves the saved wallet untouched through settlement", t => {
      // Both seeds offer All In first. Avoid repeating the previous run's seed.
      const seed = running.endless!.seed === 18 ? 20 : 18;
      t.mock.method(Math, "random", () => seed / 2 ** 32);
      const cardLabels = new Map<string, { x: number; y: number }>();
      t.mock.method(ctx, "fillText", (label: string, x: number, y: number) => { cardLabels.set(label, { x, y }); });
      const savedWallet = structuredClone(storage.get("starWallet"));
      const writesBeforeChoice = walletWrites;

      click(527, 696);
      running.medals = 35;
      frame();
      assert.ok(cardLabels.has("清空本局持有星星"));
      const note = cardLabels.get("不影响钱包");
      assert.ok(note);
      click(note.x, note.y);
      assert.equal(running.endless!.perks!.layer("allIn"), 1);
      assert.equal(running.medals, 0);
      assert.deepEqual(storage.get("starWallet"), savedWallet);
      assert.equal(walletWrites, writesBeforeChoice);

      running.player.state = "dead";
      running.player.y = 100000;
      running.player.vy = FALL_CAP;
      for (let i = 0; i < 9; i++) frame();
      assert.ok(cardLabels.has("无尽结算"));
      assert.deepEqual(storage.get("starWallet"), savedWallet);
      assert.equal(walletWrites, writesBeforeChoice);
    });
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
