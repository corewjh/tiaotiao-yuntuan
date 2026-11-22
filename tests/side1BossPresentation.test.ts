import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BossAnimation } from "../minigame/src/core/boss/animation.ts";
import { ThunderCloud } from "../minigame/src/core/boss/thunderCloud.ts";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { Player } from "../minigame/src/core/types.ts";
import { Controller } from "../minigame/src/input/controller.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

test("weather Boss has independent action frames, projectile sprites and the shared HUD anchors", () => {
  const father = BossAnimation.body("thunder_cloud", "idle");
  const frames = read("subpkg_side1/atlas_boss_thunder_cloud.json").frames;
  for (const [index, pose] of ["idle", "attack", "hurt"].entries()) {
    father.play(pose);
    assert.equal(father.frame, index);
    assert.ok(frames[`boss_thunder_cloud_${pose}`]);
  }
  father.tick();
  father.tick();
  assert.equal(father.frame, 2); // The original Gloom Cloud alternates between two frame IDs.
  assert.ok(frames.boss_shot_raindrop_0 && frames.boss_shot_whirlwind_0);
  const shared = read("subpkg_boss/atlas_boss_shared.json").frames;
  for (const key of ["ui_boss_hp_track", "ui_boss_hp_icon", "ui_boss_hp_fill"]) {
    const stored = frames[key], original = shared[key];
    assert.deepEqual(stored.anchor, original.anchor);
    assert.equal(stored.rect.w, original.rect.w);
    assert.equal(stored.rect.h, original.rect.h);
  }
});

test("weather Boss uses the skippable story banner before the fight and between victory and results", async t => {
  const side1Module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", readFileSync(new URL("subpkg_side1/side1.js", root), "utf8"))(side1Module, side1Module.exports);
  const originalRequire = (globalThis as Record<string, unknown>).require;
  Object.defineProperty(globalThis, "require", { configurable: true, value: (spec: string) => {
    if (spec === "./subpkg_side1/side1.js") return side1Module.exports;
    throw new Error(`unexpected require ${spec}`);
  } });
  const BundledThunderCloud = side1Module.exports.ThunderCloud as typeof ThunderCloud;
  const originalStep = BundledThunderCloud.prototype.step;
  t.mock.method(BundledThunderCloud.prototype, "step", function (this: ThunderCloud, ...args: Parameters<typeof originalStep>) {
    this.hp = 0;
    originalStep.apply(this, args);
  });
  t.mock.method(Controller.prototype, "take", (player: Player) => {
    Object.assign(player, { y: 90, vy: 0, state: "fall" });
    return NO_INPUT;
  });
  const storage = new Map<string, unknown>([
    ["campaignProgress.v1", { 6: { cleared: true } }],
    ["sideProgress.v1", { 101: { cleared: true }, 102: { cleared: true }, 103: { cleared: true } }],
  ]);
  const labels: string[] = [];
  const ctx = canvasMock({ fillText: line => labels.push(line) });
  let tap!: (event: TouchEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({ onload: undefined as (() => void) | undefined, set src(_path: string) { this.onload?.(); } }),
    createInnerAudioContext: () => ({ src: "", play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getStorageSync: (key: string) => storage.get(key),
    setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ name, success, fail }: { name: string; success(): void; fail(): void }) =>
      name === "side1" ? success() : fail(),
    getFileSystemManager: () => ({ readFileSync: (path: string) => readFileSync(new URL(path, root), "utf8") }),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
  } });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true,
    value: (listener: typeof render) => { render = listener; } });
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
  const frames = (count: number) => {
    for (let i = 0; i < count; i++) { labels.length = 0; render(now += TICK_MS); }
  };
  const flush = () => new Promise<void>(resolve => setImmediate(resolve));
  try {
    await import("../minigame/src/index.ts");
    await flush();
    click(384, 640);
    click(140, 838);
    click(384, 333);
    click(384, 681);
    await flush();
    frames(40);
    assert.ok(labels.includes("雷雨云：听说有人欺负我家阿闷？"), labels.join(", "));
    assert.equal((storage.get("sideProgress.v1") as { [id: number]: unknown })[104], undefined);
    click(700, 48); // mainline-style Skip button
    await flush();
    frames(110);
    assert.ok(labels.includes("雷雨云：原来是阿闷先捣乱……雨停了。"), labels.join(", "));
    assert.equal((storage.get("sideProgress.v1") as { [id: number]: { cleared: boolean } })[104].cleared, true);
    click(700, 48);
    await flush();
    frames(1);
    assert.ok(!labels.some(line => line.startsWith("雷雨云：")));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
    if (originalRequire === undefined) Reflect.deleteProperty(globalThis, "require");
    else Object.defineProperty(globalThis, "require", { configurable: true, value: originalRequire });
  }
});
