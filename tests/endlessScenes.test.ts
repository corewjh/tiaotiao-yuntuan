import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { canPlayEndless, newEndlessBest, nextEndlessSeed } from "../minigame/src/core/endlessProgress.ts";
import { EndlessRun } from "../minigame/src/core/endlessRun.ts";
import { recordClear, restoreProgress } from "../minigame/src/core/progress.ts";
import type { World } from "../minigame/src/core/types.ts";
import type { KeyEvent, TouchEvent } from "../minigame/src/platform/wx.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";

const storage = new Map<string, unknown>();
const mockWx = {
  getStorageSync: (key: string) => storage.get(key),
  setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
};
Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
const { drawLevelSelect, selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");
const { loadEndlessBest, loadProgress, saveEndlessBest, saveProgress } =
  await import("../minigame/src/platform/storage.ts");
Reflect.deleteProperty(globalThis, "wx");

test("the endless entry is drawn and tappable only after a real 1-3 clear", () => {
  const labels: string[] = [];
  const ctx = {
    fillText: (label: string) => labels.push(label), save() {}, restore() {}, beginPath() {}, rect() {},
    clip() {}, fillRect() {}, strokeRect() {},
  } as unknown as CanvasRenderingContext2D;
  const art = { panel() {}, sprite() {}, background() {}, hasSprite: () => false } as unknown as Artwork;
  const selection = { page: 0, unlockAll: true, showFinalRequirements: false,
    devCharacter: null, lockedCharacterHint: null };
  const progress = restoreProgress({ 3: { unlocked: true } });
  const selected = () => selectActionAt(selection, true, 141, 46, canPlayEndless(progress));
  recordClear(progress, 2, { crowns: 3, total: 1234 });

  drawLevelSelect(ctx, art, selection, progress, restoreCharacters(progress), true);
  assert.ok(!labels.includes("无尽"));
  assert.equal(selected(), undefined);
  recordClear(progress, 3, { crowns: 1, total: 4321 });
  drawLevelSelect(ctx, art, selection, progress, restoreCharacters(progress), true);
  assert.ok(labels.includes("无尽"));
  assert.equal(selected(), "endless");
});

test("endless records advance independently and use their own validated storage key", () => {
  storage.clear();
  const progress = restoreProgress({ 3: { cleared: true, bestScore: 1234 } });
  saveProgress(progress);
  for (const bad of [undefined, "", [], { score: -1, height: 3 }, { score: 5, height: "4" },
    { score: 5 }, { score: 5, height: 1.1 }, { score: Infinity, height: 10 }]) {
    storage.set("endlessBest", bad);
    assert.equal(loadEndlessBest(), null);
  }
  const first = newEndlessBest(loadEndlessBest(), { score: 1500, height: 17 })!;
  saveEndlessBest(first);
  assert.deepEqual(loadEndlessBest(), { score: 1500, height: 17 });
  assert.equal(newEndlessBest(first, { score: 1500, height: 17 }), null);
  assert.equal(newEndlessBest(first, { score: 1250, height: 8 }), null);
  assert.deepEqual(newEndlessBest(first, { score: 1600, height: 15 }), { score: 1600, height: 17 });
  assert.deepEqual(newEndlessBest(first, { score: 1200, height: 21 }), { score: 1500, height: 21 });
  assert.deepEqual(loadProgress(), progress);
});

test("an identical random draw still gives the next run a different seed", () => {
  const previous = nextEndlessSeed(undefined, () => 0.5);
  assert.equal(previous, 2 ** 31);
  assert.equal(nextEndlessSeed(previous, () => 0.5), previous + 1);
  assert.equal(nextEndlessSeed(0xffffffff, () => 0xffffffff / 2 ** 32), 0);
});

test("the app starts an unlocked run with the selected character and retries its result with a new seed", async t => {
  t.mock.method(Math, "random", () => 0.5);
  const settleRun = EndlessRun.prototype.finish;
  const depositedMedals = 42;
  const seeds: number[] = [];
  t.mock.method(EndlessRun.prototype, "finish", function (this: EndlessRun, world: Readonly<World>) {
    // Keep the wallet animation running through the cooldown on both results.
    settleRun.call(this, { ...world, medals: depositedMedals });
    seeds.push(this.seed);
  });
  storage.clear();
  storage.set("musicEnabled", false);
  storage.set("campaignProgress.v1", { 3: { cleared: true, bestScore: 500 } });
  storage.set("character", CHARACTER.pink);
  const savedCampaign = structuredClone(storage.get("campaignProgress.v1"));
  const labels: string[] = [];
  const rendered: string[] = [];
  let tap!: (event: TouchEvent) => void;
  let key!: (event: KeyEvent) => void;
  let render!: (now: number) => void;
  let now = 0;
  const ctx = {
    drawImage: (image: { src: string }) => rendered.push(image.src),
    fillText: (label: string) => labels.push(label), fillRect() {}, strokeRect() {},
    setTransform() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, rect() {}, clip() {},
  };
  Object.assign(mockWx, {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      path: "",
      get src() { return this.path; },
      set src(path: string) { this.path = path; this.onload?.(); },
    }),
    createInnerAudioContext: () => ({ play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
    getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
    loadSubpackage: ({ fail }: { fail(): void }) => fail(),
    onTouchStart: (listener: typeof tap) => { tap = listener; },
    onKeyDown: (listener: typeof key) => { key = listener; },
    onKeyUp() {}, onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
    showShareMenu() {}, onShareAppMessage() {},
  });
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 0, clientX: x, clientY: y }] });
  const frame = () => {
    labels.length = rendered.length = 0;
    render(now += TICK_MS);
  };
  const finish = () => {
    key({ code: "KeyA" });
    for (let i = 0; i < 300 && !labels.includes("无尽结算"); i++) frame();
    assert.ok(labels.includes("无尽结算"));
    assert.ok(labels.includes("再来一局") && labels.includes("回选关"));
    assert.equal(labels.some(label => label.includes("种子")), false);
  };

  Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    value: (fn: typeof render) => { render = fn; }, configurable: true,
  });
  try {
    await import("../minigame/src/index.ts");
    await new Promise<void>(resolve => setImmediate(resolve));
    click(384, 640);
    click(141, 46);
    click(527, 696);
    frame();
    assert.ok(rendered.includes("assets/atlas_chars.png"));
    finish();
    assert.ok(labels.includes("新纪录"));
    assert.ok(loadEndlessBest());
    assert.deepEqual(storage.get("campaignProgress.v1"), savedCampaign);

    await t.test("retry is ignored during the 400 ms endless result cooldown", () => {
      assert.ok(labels.includes("+0"));
      click(241, 694);
      frame();
      assert.ok(labels.includes("无尽结算") && labels.includes("再来一局"));
      assert.ok(!labels.includes(`+${depositedMedals}`));
    });

    // M2.8f G4: result pages ignore taps for 400 ms, so wait 7 frames (420 ms) before each result tap.
    const settle = () => { for (let i = 0; i < 7; i++) frame(); };
    const assertWalletRolling = () => {
      const amount = labels.find(label => /^\+\d+$/.test(label));
      assert.ok(amount);
      const shownMedals = Number(amount.slice(1));
      assert.ok(shownMedals > 0 && shownMedals < depositedMedals);
    };
    settle();
    await t.test("one retry tap starts a new run after the cooldown while the wallet is still animating", () => {
      assertWalletRolling();
      click(241, 694);
      frame();
      assert.ok(rendered.includes("assets/atlas_chars.png"));
      assert.ok(!labels.includes("无尽结算"));
    });
    finish();
    assert.equal(seeds.length, 2);
    assert.notEqual(seeds[1], seeds[0]);
    settle();
    await t.test("one back tap exits while the wallet animation is playing", () => {
      assertWalletRolling();
      click(527, 694);
      frame();
      assert.ok(labels.includes("无尽"));
      assert.ok(!labels.includes("无尽结算"));
    });
    assert.deepEqual(storage.get("campaignProgress.v1"), savedCampaign);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
