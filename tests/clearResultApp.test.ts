import assert from "node:assert/strict";
import test from "node:test";
import { Controller } from "../minigame/src/input/controller.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { STORY_IDS } from "../minigame/src/core/story.ts";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { VICTORY } from "../minigame/src/scenes/victory.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("Back to Select first skips rolling, then keeps the saved clear/unlock on the current world page", async t => {
  // Inject a completed climb into the test player; no gameplay parameters or production hooks change.
  t.mock.method(Controller.prototype, "take", (player: Player) => {
    player.y = -100000; player.vy = 0; player.state = "fall";
    return NO_INPUT;
  });
  const storage = new Map<string, unknown>([["musicEnabled", false], ["storySeen", [...STORY_IDS]],
    ["campaignProgress.v1", { 7: { unlocked: true } }]]);
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  const labels: string[] = [];
  const ctx = canvasMock({
    fillText: (line: string) => labels.push(line),
  });
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({ onload: undefined as (() => void) | undefined, set src(_path: string) { this.onload?.(); } }),
    createInnerAudioContext: () => ({ src: "", play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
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
  const saved = () => storage.get("campaignProgress.v1") as Record<number, { cleared?: boolean; unlocked?: boolean; bestScore?: number }>;
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    click(384, 640);
    click(680, 325); click(680, 325); // world 3
    click(384, 470); // 3-1, level 7
    await new Promise<void>(resolve => setImmediate(resolve));
    for (let i = 0; i < 80 && !saved()[7].cleared; i++) frame();
    assert.equal(saved()[7].cleared, true);
    assert.equal(saved()[8].unlocked, true);
    assert.ok(saved()[7].bestScore! > 0);
    // M2.8c: persistence can finish before the natural cloud curtain hands off to results.
    for (let i = 0; i < Math.ceil(VICTORY.cloudDuration / TICK_MS); i++) frame();
    const persisted = structuredClone(saved());
    click(538, 832); // still rolling: skip only
    frame();
    assert.equal(labels.some(line => line.startsWith("3-1")), false);
    click(538, 832);
    await new Promise<void>(resolve => setImmediate(resolve));
    frame();
    assert.ok(labels.some(line => line.startsWith("3-1")), labels.join(","));
    assert.ok(labels.some(line => line.startsWith("3-2")));
    assert.equal(labels.some(line => line.startsWith("1-1")), false);
    assert.deepEqual(saved(), persisted);
    assert.deepEqual(storage.get("storySeen"), [...STORY_IDS]);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
