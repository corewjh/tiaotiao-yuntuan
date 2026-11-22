import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import {
  buySide,
  buySide3,
  canEnterSide,
  canEnterSide3,
  isSideLevel,
  nextSideLevel,
  recordSideClear,
  restoreSideProgress,
  SIDE1_UNLOCK_PRICE,
  SIDE3_IDS,
  SIDE3_MAINLINE_GATE,
  sideChapterForLevel,
  sideStageIds,
} from "../minigame/src/core/sideProgress.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: SIDE1_UNLOCK_PRICE, day: localWalletDay(), bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };

test("Side 3 requires mainline level 18 (6-3) or a 3500-star side3Unlocked purchase and isolates ids 301-304", () => {
  assert.equal(SIDE3_MAINLINE_GATE, 18);
  assert.deepEqual([...SIDE3_IDS], [301, 302, 303, 304]);
  assert.deepEqual([...sideStageIds(3)], [301, 302, 303, 304]);
  assert.equal(sideChapterForLevel(301), 3);
  assert.equal(sideChapterForLevel(304), 3);
  assert.equal(isSideLevel(301), true);

  const locked = restoreProgress({ 12: { cleared: true }, 18: { unlocked: true } });
  assert.equal(canEnterSide3(locked, false), false);
  assert.equal(canEnterSide(3, locked, false), false);
  assert.equal(canEnterSide3(locked, true), true);
  assert.equal(canEnterSide3(restoreProgress({ 18: { cleared: true } }), false), true);
  assert.equal(buySide3({ ...wallet, balance: SIDE1_UNLOCK_PRICE - 1 }, false), null);
  assert.equal(buySide3(wallet, true), null);
  assert.deepEqual(buySide(3, wallet, false), { wallet: { ...wallet, balance: 0 }, side3Unlocked: true });

  const progress = restoreSideProgress({ 204: { cleared: true }, 302: { unlocked: true } }, 3);
  assert.deepEqual(Object.keys(progress), ["301", "302", "303", "304"]);
  assert.deepEqual(Object.values(progress).map(entry => entry.unlocked), [true, false, false, false]);
  recordSideClear(progress, 301, { total: 5_000, crowns: 2 });
  assert.equal(progress[302].unlocked, true);
  assert.equal(progress[303].unlocked, false);
  assert.deepEqual(restoreSideProgress(progress, 3), progress);
  assert.equal(nextSideLevel(progress, 304), null);
});

test("game.json declares subpkg_side3 and side3.js builds as a CommonJS module", () => {
  const game = JSON.parse(readFileSync(new URL("game.json", root), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(game.subpackages.some(entry => entry.name === "side3" && entry.root === "subpkg_side3"));
  const module = { exports: {} as { version?: number } };
  new Function("module", "exports", readFileSync(new URL("subpkg_side3/side3.js", root), "utf8"))(module, module.exports);
  assert.equal(module.exports.version, 1);
});

test("app handles Side 3 purchase, dev unlock-all, and subpackage/module load failure gracefully", async () => {
  const storage = new Map<string, unknown>([["starWallet", wallet]]);
  const labels: string[] = [];
  const packages: string[] = [];
  let failSave = true;
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  const ctx = canvasMock({ fillText: line => labels.push(line) });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      set src(_path: string) { this.onload?.(); },
    }),
    createInnerAudioContext: () => ({ src: "", paused: true, play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => {
      if (failSave && key === "side3Unlocked") throw new Error("test storage failure");
      storage.set(key, structuredClone(value));
    },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "develop" } }),
    loadSubpackage: ({ name, fail }: { name: string; success(): void; fail(): void }) => {
      packages.push(name);
      fail();
    },
    getFileSystemManager: () => ({ readFileSync: () => "" }),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
  } });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true,
    value: (listener: typeof render) => { render = listener; } });
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  const frame = () => { labels.length = 0; render(now += TICK_MS); };
  try {
    await import("../minigame/src/index.ts");
    await flush();
    click(384, 640); // title -> select
    click(140, 838); // select -> side hub
    frame();
    assert.ok(labels.includes("外传 3 · 传送门") && labels.includes("通关 6-3 解锁"));

    click(384, 565); // side hub -> side 3 chapter
    frame();
    assert.ok(labels.includes("外传 3 · 传送门") && labels.includes("通关 6-3 解锁") && labels.includes("3500 星星立即解锁"));

    click(384, 551); // save fails -> rolled back
    assert.equal(storage.get("side3Unlocked"), undefined);
    assert.deepEqual(storage.get("starWallet"), wallet);

    failSave = false;
    click(384, 551); // purchase succeeds
    assert.equal(storage.get("side3Unlocked"), true);
    assert.equal(storage.get("sideUnlocked"), undefined);
    assert.equal(storage.get("side2Unlocked"), undefined);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 0 });

    frame();
    assert.ok(labels.includes("1 · 传送门") && labels.includes("4 · 门环兽"));
    click(384, 330); // click stage 301 -> subpkg_side3 fails -> retry screen
    await flush();
    frame();
    assert.ok(packages.includes("side3"));
    assert.ok(labels.includes("加载失败，点此重试"));

    // Return to select, toggle dev unlock-all, verify stage 304 is open without saving
    click(384, 700); // leave error -> select (returns to side 3 chapter)
    await flush();
    click(384, 815); // chapter -> hub
    click(384, 815); // hub -> select
    click(384, 920); // dev 全部解锁 on
    click(140, 838); // select -> hub
    click(384, 565); // hub -> side 3 chapter
    frame();
    assert.ok(labels.includes("4 · 门环兽"));
    packages.length = 0;
    click(384, 681); // stage 304 is unlocked by dev toggle and attempts to load side3
    await flush();
    assert.ok(packages.includes("side3"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
