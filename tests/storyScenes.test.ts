import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, INITIAL_SECONDS, TICK_MS } from "../minigame/src/core/constants.ts";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { FRIEND_LINES, STORIES, beginStory } from "../minigame/src/core/story.ts";
import type { KeyEvent, TouchEvent } from "../minigame/src/platform/wx.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";

const mockWx = {};
Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
const { drawStory, storyImageBox } = await import("../minigame/src/scenes/story.ts");
const { drawMenu } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("story rendering fits both image shapes and puts the exact captions in the light strips", () => {
  const area = { x: 5, y: 30, width: 390, height: 700 };
  const captions: { line: string; x: number; y: number }[] = [];
  const covers: { top: number; height: number }[] = [];
  const ctx = {
    drawImage() {}, save() {}, restore() {}, translate() {}, scale() {},
    fillText: (line: string, x: number, y: number) => captions.push({ line, x, y }),
    fillRect: (_x: number, top: number, _width: number, height: number) => covers.push({ top, height }),
  } as unknown as CanvasRenderingContext2D;
  const art = { panel() {} } as unknown as Artwork;
  const skip = { x: 320, y: 75, width: 69, height: 32 };
  const image = {} as HTMLImageElement;
  const comic = storyImageBox(area, true);
  const banner = storyImageBox(area, false);
  assert.equal(comic.x, area.x);
  assert.equal(comic.y, area.y + (area.height - comic.height) / 2);
  assert.ok(comic.height <= area.height);
  assert.ok(banner.y + banner.height / 2 < area.y + area.height / 2);

  drawStory(ctx, art, area, skip, { ...beginStory("intro"), ticks: 12 }, image);
  assert.deepEqual(captions.map(({ line }) => line), [STORIES.intro.lines[0], "跳过"]);
  assert.ok(captions[0].y > 334 * 0.75 && captions[0].y < 334);
  assert.equal(covers.length, 3);
  assert.equal(covers[0].top, 334);
  assert.equal(covers.at(-1)!.top + covers.at(-1)!.height, 1334);

  captions.length = covers.length = 0;
  drawStory(ctx, art, area, skip, beginStory("w1"), image);
  assert.deepEqual(captions.map(({ line }) => line), [...STORIES.w1.lines, "跳过"]);
  assert.ok(captions.slice(0, 2).every(({ x, y }) => x === 375 && y > 315 && y < 420));
  assert.deepEqual(covers, []);
});

test("the friend caption appears below the portrait when the crowns finish", () => {
  const captions: { line: string; y: number }[] = [];
  const ctx = {
    fillText: (line: string, _x: number, y: number) => captions.push({ line, y }),
  } as unknown as CanvasRenderingContext2D;
  const art = { panel() {}, sprite() {} } as unknown as Artwork;
  const settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
  settlement.newFriend = CHARACTER.pink;
  const clear = { settlement, continuation: 4, friendLine: FRIEND_LINES[3] };
  drawMenu(ctx, art, "clear", 0, clear, "drag", true);
  assert.equal(captions.some(({ line }) => line === clear.friendLine), false);
  fastForwardSettlement(settlement);
  drawMenu(ctx, art, "clear", 0, clear, "drag", true);
  assert.ok(captions.some(({ line, y }) => line === clear.friendLine && y > 872));
});

test("entering a level queues the story, retry bypasses it, and skip saves only the current segment", async () => {
  type Load = { name: string; success(): void; fail(): void };
  let tap!: (event: TouchEvent) => void;
  let key!: (event: KeyEvent) => void;
  let renderFrame!: (time: number) => void;
  let now = 0;
  const storage = new Map<string, unknown>([["musicEnabled", false]]);
  const loads: Load[] = [];
  const images: string[] = [];
  const captions: string[] = [];
  const sounds: string[] = [];
  const ctx = {
    drawImage() {}, save() {}, restore() {}, translate() {}, scale() {}, setTransform() {}, fillRect() {},
    fillText: (line: string) => captions.push(line),
  };
  const nextFrame = () => renderFrame(now += TICK_MS);
  const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 0, clientX: x, clientY: y }] });
  const settled = () => new Promise<void>(resolve => setImmediate(resolve));
  Object.defineProperty(globalThis, "requestAnimationFrame", {
    configurable: true, value: (frame: typeof renderFrame) => { renderFrame = frame; },
  });
  Object.assign(mockWx, {
      createCanvas: () => ({ getContext: () => ctx }),
      createImage: () => ({
        onload: undefined as (() => void) | undefined,
        set src(path: string) { images.push(path); this.onload?.(); },
      }),
      createInnerAudioContext: () => ({
        src: "", play() { sounds.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
      }),
      getStorageSync: (name: string) => storage.get(name),
      setStorageSync: (name: string, value: unknown) => storage.set(name, value),
      getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "devtools" }),
      getMenuButtonBoundingClientRect: () => ({ left: 620, top: 12, right: 760, bottom: 62 }),
      loadSubpackage: (options: Load) => options.name === "story" ? loads.push(options) : options.fail(),
      onTouchStart: (listener: typeof tap) => { tap = listener; },
      onKeyDown: (listener: typeof key) => { key = listener; },
      showShareMenu() {}, onShareAppMessage() {}, onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {},
      onHide() {}, onShow() {}, onKeyUp() {},
  });
  try {
    await import("../minigame/src/index.ts");
    await settled();
    assert.equal(loads.length, 1);
    click(384, 640);
    click(384, 470);
    nextFrame();
    assert.deepEqual(captions, ["加载中…"]);
    loads[0].fail();
    await settled();
    assert.equal(storage.has("storySeen"), false);
    assert.equal(sounds.at(-1), "audio/sfx_jump.mp3");

    click(48, 45);
    click(384, 735);
    assert.equal(loads.length, 1);
    assert.equal(sounds.at(-1), "audio/sfx_jump.mp3");
    click(48, 45);
    click(384, 849);
    click(384, 640);
    click(384, 470);
    loads[1].success();
    await settled();
    const storyImages = () => images.filter(path => path.startsWith("subpkg_story/"));
    assert.deepEqual(storyImages(), ["subpkg_story/story_intro.jpg"]);
    assert.notEqual(sounds.at(-1), "audio/sfx_jump.mp3");
    click(700, 100);
    assert.equal(storage.has("storySeen"), false);
    for (let frame = 0; frame <= 12; frame++) nextFrame();
    click(700, 100);
    await settled();
    assert.deepEqual(storage.get("storySeen"), ["intro"]);
    assert.deepEqual(storyImages(), ["subpkg_story/story_intro.jpg", "subpkg_story/story_w1.jpg"]);
    for (let frame = 0; frame <= 12; frame++) nextFrame();
    key({ code: "Enter" });
    await settled();
    assert.deepEqual(storage.get("storySeen"), ["intro", "w1"]);
    assert.equal(sounds.at(-1), "audio/sfx_jump.mp3");
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});
