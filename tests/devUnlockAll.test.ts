import assert from "node:assert/strict";
import test from "node:test";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("dev 全部解锁 opens endless, both side chapters and every side stage without saving them", async () => {
  const labels: string[] = [];
  const saved: string[] = [];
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
    getStorageSync: () => undefined,
    setStorageSync: (key: string) => { saved.push(key); },
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "develop" } }),
    loadSubpackage: ({ fail }: { fail(): void }) => { fail(); },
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
    click(384, 640); // title -> level select
    frame();
    assert.ok(labels.includes("全部解锁 关") && !labels.includes("无尽"));
    click(384, 920); // dev toggle
    frame();
    assert.ok(labels.includes("全部解锁 开") && labels.includes("无尽"));
    saved.length = 0;
    click(140, 838); // side hub
    frame();
    assert.ok(labels.includes("已通 0/4") && !labels.includes("通关 4-3 解锁"));
    click(384, 449); // side 2 chapter, stage rows instead of the buy button
    frame();
    assert.ok(labels.includes("1 · 翻转云") && labels.includes("4 · 翻云兽") && !labels.includes("3500 星星立即解锁"));
    assert.deepEqual(saved, []);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
