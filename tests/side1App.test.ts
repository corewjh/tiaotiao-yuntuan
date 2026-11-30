import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { OBJECT, TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { buySide1, canEnterSide1, recordSideClear, restoreSideProgress, SIDE1_UNLOCK_PRICE } from "../minigame/src/core/sideProgress.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { SideLevel } from "../minigame/src/platform/side1.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: SIDE1_UNLOCK_PRICE, day: localWalletDay(), bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };

test("side progression opens at a real 2-3 clear or a 3500-star purchase, then unlocks in order", () => {
  const locked = restoreProgress({ 6: { unlocked: true } });
  assert.equal(canEnterSide1(locked, false), false);
  assert.equal(canEnterSide1(restoreProgress({ 6: { cleared: true } }), false), true);
  assert.equal(canEnterSide1(locked, true), true);
  assert.equal(buySide1({ ...wallet, balance: SIDE1_UNLOCK_PRICE - 1 }, false), null);
  assert.equal(buySide1(wallet, true), null);
  assert.deepEqual(buySide1(wallet, false), { wallet: { ...wallet, balance: 0 }, sideUnlocked: true });

  const side = restoreSideProgress({ 101: { bestScore: -10, bestCrowns: Infinity }, 104: { unlocked: true } });
  assert.deepEqual(Object.values(side).map(level => level.unlocked), [true, false, false, false]);
  assert.equal(side[101].bestScore, 0);
  recordSideClear(side, 101, { total: 42_000, crowns: 3 });
  recordSideClear(side, 101, { total: 5_000, crowns: 1 });
  assert.deepEqual(restoreSideProgress(side), side);
  assert.deepEqual(side[101], { cleared: true, unlocked: true, collected: true, bestScore: 42_000, bestCrowns: 3 });
  assert.deepEqual(Object.values(side).map(level => level.unlocked), [true, true, false, false]);
});

test("the app retries a weather download and image failure, then saves progress and banks the first side clear", async t => {
  const stages = JSON.parse(readFileSync(new URL("subpkg_side1/levels.json", root), "utf8")).levels as SideLevel[];
  const [starX, starY] = stages[0].rows.find(row => row[2] === OBJECT.medal)!;
  let collect = true;
  t.mock.method(Controller.prototype, "take", (player: Player) => {
    if (collect) {
      collect = false;
      Object.assign(player, { x: starX + 4, y: starY + 1, vy: 0, state: "fall" });
    } else Object.assign(player, { y: -1_000, vy: 0, state: "fall" });
    return NO_INPUT;
  });

  const side1Module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", readFileSync(new URL("subpkg_side1/side1.js", root), "utf8"))(side1Module, side1Module.exports);
  const originalRequire = (globalThis as Record<string, unknown>).require;
  Object.defineProperty(globalThis, "require", { configurable: true, value: (spec: string) => {
    if (spec === "./subpkg_side1/side1.js") return side1Module.exports;
    throw new Error(`unexpected require ${spec}`);
  } });
  const campaign = { 3: { cleared: true } };
  const storage = new Map<string, unknown>([["starWallet", wallet], ["campaignProgress.v1", campaign]]);
  const reads: string[] = [], playing: string[] = [], labels: string[] = [];
  let failSave = false, failSky = true, downloads = 0;
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  const ctx = canvasMock({
    fillText: line => labels.push(line),
    getImageData: () => ({ data: new Uint8ClampedArray(4) } as ImageData),
    putImageData() {},
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      onerror: undefined as (() => void) | undefined,
      set src(path: string) {
        if (path.endsWith("bg_weather_sky.jpg") && failSky) this.onerror?.();
        else this.onload?.();
      },
    }),
    createInnerAudioContext: () => ({
      src: "", paused: true, play() { playing.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
    }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => {
      if (failSave && key === "sideUnlocked") throw new Error("test storage failure");
      storage.set(key, structuredClone(value));
    },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ name, success, fail }: { name: string; success(): void; fail(): void }) => {
      if (name === "side1" && ++downloads > 1) success();
      else fail();
    },
    getFileSystemManager: () => ({ readFileSync: (path: string) => {
      reads.push(path);
      return readFileSync(new URL(path, root), "utf8");
    } }),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
  } });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true,
    value: (listener: typeof render) => { render = listener; } });
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  const frame = (count = 1) => {
    for (let i = 0; i < count; i++) { labels.length = 0; render(now += TICK_MS); }
  };
  try {
    await import("../minigame/src/index.ts");
    await flush();
    click(384, 640);
    click(140, 838);
    click(384, 333);
    frame();
    assert.ok(labels.includes("通关 2-3 解锁") && labels.includes("3500 星星立即解锁"));
    assert.equal(downloads, 0);
    failSave = true;
    click(384, 551);
    assert.equal(storage.get("sideUnlocked"), undefined);
    assert.deepEqual(storage.get("starWallet"), wallet);
    failSave = false;
    click(384, 551);
    assert.equal(storage.get("sideUnlocked"), true);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 0 });
    click(384, 451);
    assert.equal(downloads, 0); // the second level stays locked
    click(384, 330);
    await flush();
    frame();
    assert.ok(labels.includes("加载失败，点此重试"));
    assert.equal(reads.length, 0);
    click(384, 512);
    await flush();
    frame();
    assert.ok(labels.includes("加载失败，点此重试"));
    failSky = false;
    click(384, 512);
    await flush();
    assert.equal(downloads, 2); // assets retry after the package and JSON succeeded
    assert.deepEqual(reads, ["subpkg_side1/levels.json", "subpkg_side1/atlas_boss_thunder_cloud.json",
      "subpkg_side1/atlas_boss_thunder_cloud.json", "subpkg_side1/atlas_side1_skin.json"]);
    assert.ok(!playing.some(src => src.includes("bgm_")));
    frame(110);
    const progress = storage.get("sideProgress.v1") as ReturnType<typeof restoreSideProgress>;
    assert.equal(progress[101].cleared, true);
    assert.equal(progress[102].unlocked, true);
    assert.deepEqual(storage.get("campaignProgress.v1"), campaign);
    assert.equal(storage.get("shopOwned"), undefined);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 1 });
    click(684, 600); // fast-forward from outside the result buttons
    frame();
    assert.ok(labels.includes("+1 首通奖励"), labels.join(", "));
    click(538, 832);
    await flush();
    frame();
    assert.ok(labels.includes("外传 · 天气"));

    collect = true;
    click(384, 330);
    await flush();
    frame(110);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 1 });
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
    if (originalRequire === undefined) Reflect.deleteProperty(globalThis, "require");
    else Object.defineProperty(globalThis, "require", { configurable: true, value: originalRequire });
  }
});
