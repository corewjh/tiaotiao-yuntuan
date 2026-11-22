import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { OBJECT, TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreSideProgress } from "../minigame/src/core/sideProgress.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { SideLevel } from "../minigame/src/platform/side1.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: 3500, day: localWalletDay(), bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };

test("Side 3 has its own generated atlas, purple-teal starry sky, and subpackage BGM", () => {
  const path = "subpkg_side3/atlas_boss_ring_beast";
  const frameData = JSON.parse(readFileSync(new URL(`${path}.json`, root), "utf8"));
  const [width, height] = frameData.size;
  const png = readFileSync(new URL(`${path}.png`, root));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height]);
  assert.deepEqual(Object.keys(frameData.frames), [
    "boss_ring_beast_idle", "boss_ring_beast_attack", "boss_ring_beast_hurt", "boss_ring_beast_defeat",
    "boss_shot_ring_0", "ui_side3_boss_hp_track", "ui_side3_boss_hp_fill", "ui_side3_boss_hp_icon",
  ]);
  const rects = Object.values(frameData.frames) as { rect: { x: number; y: number; w: number; h: number } }[];
  for (const [{ rect: a }, i] of rects.map((rect, i) => [rect, i] as const)) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= width && a.y + a.h <= height);
    for (const { rect: b } of rects.slice(i + 1)) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
  assert.equal(readFileSync(new URL("subpkg_side3/bg_portal_sky.jpg", root)).readUInt16BE(0), 0xffd8);
  const bgm = readFileSync(new URL("subpkg_side3/bgm_portal.mp3", root));
  assert.ok(bgm.length > 0 && bgm.length <= 1.5 * 1024 * 1024);
});

test("the app loads Side 3 independently via subpkg_side3/side3.js and preserves Side 1, Side 2, and campaign", async t => {
  const levels = JSON.parse(readFileSync(new URL("subpkg_side3/levels.json", root), "utf8")).levels as SideLevel[];
  const [starX, starY] = levels[0].rows.find(row => row[2] === OBJECT.medal)!;
  let collect = true;
  t.mock.method(Controller.prototype, "take", (p: Player) => {
    if (collect) {
      collect = false;
      Object.assign(p, { x: starX + 4, y: starY + 1, vy: 0, state: "fall" });
    } else Object.assign(p, { y: -1000, vy: 0, state: "fall" });
    return NO_INPUT;
  });

  const side3Module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", readFileSync(new URL("subpkg_side3/side3.js", root), "utf8"))(
    side3Module, side3Module.exports,
  );
  const originalRequire = (globalThis as Record<string, unknown>).require;
  let failRequire = true;
  Object.defineProperty(globalThis, "require", {
    configurable: true,
    value: (spec: string) => {
      if (spec === "./subpkg_side3/side3.js") {
        if (failRequire) throw new Error("test side3.js load failure");
        return side3Module.exports;
      }
      throw new Error(`unexpected require ${spec}`);
    },
  });

  const campaign = { 6: { cleared: true }, 12: { cleared: true }, 17: { cleared: true } };
  const side2 = { cleared: true, bestCrowns: 2, bestScore: 6543 };
  const storage = new Map<string, unknown>([
    ["starWallet", wallet],
    ["campaignProgress.v1", campaign],
    ["side3Unlocked", true],
    ["sideProgress.v1", { 201: side2 }],
  ]);
  const reads: string[] = [], playing: string[] = [], labels: string[] = [], packages: string[] = [];
  let failSky = true, downloads = 0;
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
        if (path.endsWith("bg_portal_sky.jpg") && failSky) this.onerror?.();
        else this.onload?.();
      },
    }),
    createInnerAudioContext: () => ({
      src: "", paused: true, play() { playing.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
    }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => { storage.set(key, structuredClone(value)); },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ name, success, fail }: { name: string; success(): void; fail(): void }) => {
      packages.push(name);
      if (name === "bgm" || name === "side3" && ++downloads > 1) success();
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
    click(384, 640); // title -> select
    click(140, 838); // select -> side hub
    click(384, 565); // side hub -> side 3 chapter
    frame();
    assert.ok(labels.includes("外传 3 · 传送门") && labels.includes("1 · 传送门"));

    // 1st click: subpkg_side3 download fails -> retry prompt
    click(384, 330);
    await flush();
    frame();
    assert.ok(labels.includes("加载失败，点此重试"));

    // 2nd click: subpkg_side3 succeeds, but side3.js require fails -> retry prompt
    click(384, 512);
    await flush();
    frame();
    assert.ok(labels.includes("加载失败，点此重试"));

    // 3rd click: side3.js succeeds, but bg_portal_sky.jpg fails -> retry prompt
    failRequire = false;
    click(384, 512);
    await flush();
    frame();
    assert.ok(labels.includes("加载失败，点此重试"));

    // 4th click: everything succeeds and enters stage 301
    failSky = false;
    click(384, 512);
    await flush();
    assert.ok(playing.includes("subpkg_side3/bgm_portal.mp3"));
    assert.ok(reads.includes("subpkg_side3/levels.json"));
    assert.ok(reads.includes("subpkg_side3/atlas_boss_ring_beast.json"));

    frame(110);
    const progress = storage.get("sideProgress.v1") as ReturnType<typeof restoreSideProgress>;
    assert.equal(progress[301].cleared, true);
    assert.equal(progress[302].unlocked, true);
    assert.deepEqual(progress[201], side2);
    assert.deepEqual(storage.get("campaignProgress.v1"), campaign);
    assert.deepEqual(storage.get("starWallet"), { ...wallet, balance: 3501 });

    click(684, 600); // fast-forward settlement
    frame();
    assert.ok(labels.includes("+1 首通奖励"));
    click(538, 832); // return to side 3 chapter
    await flush();
    frame();
    assert.ok(labels.includes("外传 3 · 传送门"));
    assert.ok(!packages.some(name => name === "boss" || name === "side1" || name === "side2"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
    if (originalRequire === undefined) Reflect.deleteProperty(globalThis, "require");
    else Object.defineProperty(globalThis, "require", { configurable: true, value: originalRequire });
  }
});
