import assert from "node:assert/strict";
import test from "node:test";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("app routes select -> side hub -> chapter -> side hub -> select with tap/back sounds", async () => {
  const labels: string[] = [];
  const sounds: string[] = [];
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
    createInnerAudioContext: () => ({
      src: "", paused: true, play() { sounds.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
    }),
    getStorageSync: () => undefined,
    setStorageSync() {},
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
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
    assert.ok(labels.includes("外传") && !labels.includes("外传 2"));

    sounds.length = 0;
    click(144, 920); // old SIDE2 region does nothing
    frame();
    assert.equal(sounds.length, 0);
    assert.ok(!labels.includes("外传 2 · 重力翻转"));

    click(140, 838); // select -> side hub
    frame();
    assert.ok(labels.includes("外传 1 · 天气") && labels.includes("外传 2 · 重力翻转") && labels.includes("返回选关"));
    assert.ok(sounds.some(src => src.endsWith("ui_tap.mp3")));

    sounds.length = 0;
    click(384, 449); // side hub -> side 2 chapter
    frame();
    assert.ok(labels.includes("外传 2 · 重力翻转") && labels.includes("返回外传"));
    assert.ok(sounds.some(src => src.endsWith("ui_tap.mp3")));

    sounds.length = 0;
    click(384, 815); // side 2 chapter -> back to side hub
    frame();
    assert.ok(labels.includes("外传 1 · 天气") && labels.includes("外传 2 · 重力翻转") && labels.includes("返回选关"));
    assert.ok(sounds.some(src => src.endsWith("ui_back.mp3")));

    sounds.length = 0;
    click(384, 815); // side hub -> back to level select
    frame();
    assert.ok(labels.includes("回首页") && labels.includes("外传") && !labels.includes("外传 1 · 天气"));
    assert.ok(sounds.some(src => src.endsWith("ui_back.mp3")));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
