import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { OBJECT, TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { buySide2, canEnterSide2, nextSideLevel, recordSideClear, restoreSideProgress } from "../minigame/src/core/sideProgress.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { SideLevel } from "../minigame/src/platform/side1.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: 3500, day: localWalletDay(), bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };

test("Side 2 requires a real mainline level 12 clear or its own 3500-star purchase", () => {
  const locked = restoreProgress({ 6: { cleared: true }, 12: { unlocked: true } });
  assert.equal(canEnterSide2(locked, false), false);
  assert.equal(canEnterSide2(locked, true), true);
  assert.equal(canEnterSide2(restoreProgress({ 12: { cleared: true } }), false), true);
  assert.equal(buySide2({ ...wallet, balance: 3499 }, false), null);
  assert.equal(buySide2(wallet, true), null);
  assert.deepEqual(buySide2(wallet, false), { wallet: { ...wallet, balance: 0 }, side2Unlocked: true });

  const progress = restoreSideProgress({ 104: { cleared: true }, 202: { unlocked: true } }, 2);
  assert.deepEqual(Object.keys(progress), ["201", "202", "203", "204"]);
  assert.deepEqual(Object.values(progress).map(entry => entry.unlocked), [true, false, false, false]);
  recordSideClear(progress, 201, { total: 2000, crowns: 2 });
  assert.equal(progress[202].unlocked, true);
  assert.equal(progress[203].unlocked, false);
  assert.deepEqual(restoreSideProgress(progress, 2), progress);
  assert.equal(nextSideLevel(progress, 204), null);
});

test("Side 2 has its own generated atlas, sky, and matching music copy", () => {
  const path = "subpkg_side2/atlas_boss_flip_beast";
  const frameData = JSON.parse(readFileSync(new URL(`${path}.json`, root), "utf8"));
  const [width, height] = frameData.size;
  const png = readFileSync(new URL(`${path}.png`, root));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
  assert.deepEqual(Object.keys(frameData.frames), ["boss_flip_beast_idle", "boss_flip_beast_attack",
    "boss_flip_beast_hurt", "boss_shot_flip_cloud_0", "plat_flip", "ui_side2_boss_hp_track",
    "ui_side2_boss_hp_fill", "ui_side2_boss_hp_icon"]);
  const rects = Object.values(frameData.frames) as { rect: { x: number; y: number; w: number; h: number } }[];
  for (const [{ rect: a }, i] of rects.map((rect, i) => [rect, i] as const)) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= width && a.y + a.h <= height);
    for (const { rect: b } of rects.slice(i + 1)) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
  assert.equal(readFileSync(new URL("subpkg_side2/bg_flip_sky.jpg", root)).readUInt16BE(0), 0xffd8);
  // 2026-11-21: bgm_flip is its own track now, no longer a copy of bgm_night.
  const flipBgm = readFileSync(new URL("subpkg_side2/bgm_flip.mp3", root));
  assert.ok(flipBgm.length > 0 && flipBgm.length <= 1.5 * 1024 * 1024);
  assert.ok(!flipBgm.equals(readFileSync(new URL("subpkg_bgm/bgm_night.mp3", root))));
});

test("the app retries Side 2 independently and preserves Side 1, campaign, and crown inventory on a first clear", async t => {
  const levels = JSON.parse(readFileSync(new URL("subpkg_side2/levels.json", root), "utf8")).levels as SideLevel[];
  const [starX, starY] = levels[0].rows.find(row => row[2] === OBJECT.medal)!;
  let collect = true;
  t.mock.method(Controller.prototype, "take", (p: Player) => {
    assert.ok(p.flip);
    if (collect) {
      collect = false;
      Object.assign(p, { x: starX + 4, y: starY + 1, vy: 0, state: "fall" });
    } else Object.assign(p, { y: -1000, vy: 0, state: "fall" });
    return NO_INPUT;
  });

  const side2Module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", readFileSync(new URL("subpkg_side2/side2.js", root), "utf8"))(side2Module, side2Module.exports);
  const originalRequire = (globalThis as Record<string, unknown>).require;
  Object.defineProperty(globalThis, "require", { configurable: true, value: (spec: string) => {
    if (spec === "./subpkg_side2/side2.js") return side2Module.exports;
    throw new Error(`unexpected require ${spec}`);
  } });
  const campaign = { 6: { cleared: true }, 11: { cleared: true } };
  const side1 = { cleared: true, bestCrowns: 3, bestScore: 9876 };
  const storage = new Map<string, unknown>([["starWallet", wallet], ["campaignProgress.v1", campaign],
    ["sideUnlocked", true], ["sideProgress.v1", { 101: side1 }]]);
  const reads: string[] = [], playing: string[] = [], labels: string[] = [], packages: string[] = [];
  let failSave = true, failSky = true, downloads = 0;
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  const ctx = canvasMock({ fillText: line => labels.push(line) });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      onerror: undefined as (() => void) | undefined,
      set src(path: string) {
        if (path.endsWith("bg_flip_sky.jpg") && failSky) this.onerror?.();
        else this.onload?.();
      },
    }),
    createInnerAudioContext: () => ({
      src: "", paused: true, play() { playing.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
    }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => {
      if (failSave && key === "side2Unlocked") throw new Error("test storage failure");
      storage.set(key, structuredClone(value));
    },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ name, success, fail }: { name: string; success(): void; fail(): void }) => {
      packages.push(name);
      if (name === "bgm" || name === "side2" && ++downloads > 1) success();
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
    click(384, 449);
    frame();
    assert.ok(labels.includes("通关 4-3 解锁") && labels.includes("3500 星星立即解锁"));
    click(384, 551);
    assert.equal(storage.get("side2Unlocked"), undefined);
    assert.deepEqual(storage.get("starWallet"), wallet);
    failSave = false;
    click(384, 551);
    assert.equal(storage.get("side2Unlocked"), true);
    assert.equal(storage.get("sideUnlocked"), true);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 0 });
    click(384, 451);
    assert.equal(downloads, 0);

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
    assert.equal(downloads, 2);
    assert.deepEqual(reads, ["subpkg_side2/levels.json", "subpkg_side2/atlas_boss_flip_beast.json",
      "subpkg_side2/atlas_boss_flip_beast.json"]);
    assert.ok(playing.includes("subpkg_side2/bgm_flip.mp3"));

    frame(110);
    const progress = storage.get("sideProgress.v1") as ReturnType<typeof restoreSideProgress>;
    assert.equal(progress[201].cleared, true);
    assert.equal(progress[202].unlocked, true);
    assert.deepEqual(progress[101], side1);
    assert.deepEqual(storage.get("campaignProgress.v1"), campaign);
    assert.equal(storage.get("shopOwned"), undefined);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 1 });
    click(684, 600);
    frame();
    assert.ok(labels.includes("+1 首通奖励"));
    click(538, 832);
    await flush();
    frame();
    assert.ok(labels.includes("外传 2 · 重力翻转"));
    assert.ok(!packages.some(name => name === "boss" || name === "side1"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
    if (originalRequire === undefined) Reflect.deleteProperty(globalThis, "require");
    else Object.defineProperty(globalThis, "require", { configurable: true, value: originalRequire });
  }
});
