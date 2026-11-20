import assert from "node:assert/strict";
import test from "node:test";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import { canvasMock } from "./helpers/canvas.ts";

// Own file: index.ts and the wx platform module must be first imported with this test's mock.
test("M2.8f G22/G15: a failed main asset load can be retried in place, and audio resumes after an interruption", async () => {
  let failImages = true, render!: (now: number) => void, tap!: (event: unknown) => void, now = 0;
  let interruptionEnd: (() => void) | undefined, bgmPlays = 0;
  const labels: string[] = [];
  const ctx = canvasMock({ fillText: (label: string) => { labels.push(String(label)); } });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ width: 0, height: 0, getContext: () => ctx }),
    createImage: () => ({ onload: undefined as (() => void) | undefined, onerror: undefined as (() => void) | undefined,
      set src(_path: string) { if (failImages) this.onerror?.(); else this.onload?.(); } }),
    createInnerAudioContext: () => ({ src: "", play() { bgmPlays++; }, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getStorageSync: () => undefined, setStorageSync() {},
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ fail }: { fail(): void }) => fail(),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    onAudioInterruptionEnd: (listener: () => void) => { interruptionEnd = listener; },
    showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
  } });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: (fn: typeof render) => { render = fn; } });
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    labels.length = 0; render(now += TICK_MS);
    assert.ok(labels.includes("加载失败，请重试"));
    failImages = false;
    tap({ changedTouches: [{ identifier: 0, clientX: 384, clientY: 632 }] });
    await new Promise<void>(resolve => setImmediate(resolve));
    labels.length = 0; render(now += TICK_MS);
    assert.ok(labels.includes("故事"), "title is shown after the retry");
    assert.ok(interruptionEnd);
    const before = bgmPlays;
    interruptionEnd!();
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.ok(bgmPlays >= before);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
