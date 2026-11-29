import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CHARACTER, INITIAL_SECONDS, TICK_MS } from "../minigame/src/core/constants.ts";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { FRIEND_LINES, STORIES, STORY_IDS, beginStory, restoreStorySeen } from "../minigame/src/core/story.ts";
import { sideChapter } from "../minigame/src/core/sideChapters.ts";
import type { KeyEvent, TouchEvent } from "../minigame/src/platform/wx.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { canvasMock } from "./helpers/canvas.ts";

const mockWx = {};
Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
const { drawStory, storyImageBox, storyBannerLayout } = await import("../minigame/src/scenes/story.ts");
const { drawStoryList, storyListActionAt } = await import("../minigame/src/scenes/storyList.ts");
const { actionAt, drawMenu, CONTROL_BUBBLE, DIFFICULTY_BUBBLE, MUSIC_BUBBLE, PAUSE_BUBBLE, STORY_BUBBLE } =
  await import("../minigame/src/scenes/menu.ts");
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
  assert.ok(captions.slice(0, 2).every(({ x, y }) => x === 375 && y > 315 + 16 + 40 && y < 315 + 16 + 183 - 40));
  assert.deepEqual(covers, []);
});

for (const [chapter, portrait] of [[1, "boss_thunder_cloud_idle"], [2, "boss_flip_beast_idle"],
  [3, "boss_ring_beast_idle"]] as const) {
  test(`side ${chapter} draws both Boss banners, even when the portrait is missing`, t => {
    const { root, art: { atlas, bossPortrait } } = sideChapter(chapter);
    const read = (file: string) => JSON.parse(readFileSync(new URL(`../minigame/${root}/${file}`, import.meta.url), "utf8"));
    const { frames } = read(`${atlas}.json`);
    const { bossLines } = read("levels.json").levels.at(-1);
    assert.equal(bossLines.length, 2);
    assert.ok(frames[portrait]);

    const drawPortrait = t.mock.fn();
    const drawPanel = t.mock.fn();
    const writeText = t.mock.fn((line: string, x: number, y: number) => ({ line, x, y, font: ctx.font }));
    const ctx: CanvasRenderingContext2D = canvasMock({ fillText: writeText });
    const area = { x: 0, y: 0, width: 750, height: 1024 };
    const skip = { x: 596, y: 16, width: 138, height: 64 };
    const image = {} as HTMLImageElement;
    for (const hasPortrait of [true, false]) {
      const art = {
        hasSprite: (key: string) => hasPortrait && Object.prototype.hasOwnProperty.call(frames, key),
        sprite: drawPortrait,
        panel: drawPanel,
      } as unknown as Artwork;
      for (const line of bossLines) {
        drawPortrait.mock.resetCalls();
        drawPanel.mock.resetCalls();
        writeText.mock.resetCalls();
        drawStory(ctx, art, area, skip, beginStory(null, 0, line), image, bossPortrait);
        assert.deepEqual(drawPortrait.mock.calls.map(call => call.arguments),
          hasPortrait ? [[ctx, portrait, 375, 251, 315]] : []);
        assert.deepEqual(drawPanel.mock.calls[0]?.arguments, [ctx, 0, 331, 750, 183, "ui_panel"]);
        assert.deepEqual(writeText.mock.calls.map(call => call.result), [
          { line, x: 375, y: 400, font: "bold 30px sans-serif" },
          { line: "跳过", x: 69, y: 32, font: "bold 28px sans-serif" },
        ]);
      }
    }
  });
}

test("M3.9 Block 76: the friend caption is no longer drawn inside the clear panel", () => {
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
  assert.equal(captions.some(({ line }) => line === clear.friendLine), false);
});

test("the story list fits ten ordered entries and only lets seen stories play again", () => {
  const labels: { label: string; x: number; y: number }[] = [];
  const ctx = {
    fillText: (label: string, x: number, y: number) => labels.push({ label, x, y }),
  } as unknown as CanvasRenderingContext2D;
  const art = { panel() {} } as unknown as Artwork;
  const seen = restoreStorySeen(["intro", "w3", "end"]);
  drawStoryList(ctx, art, seen, false);
  const entries = labels.slice(1, -1);
  assert.deepEqual(entries.map(({ label }) => label),
    ["开场", "？？？", "？？？", "3 荷塘", "？？？", "？？？", "？？？", "？？？", "？？？", "结局"]);
  assert.deepEqual(entries.map(({ x, y }) => storyListActionAt(seen, x, y)),
    STORY_IDS.map(id => seen.has(id) ? id : undefined));
  const back = labels.at(-1)!;
  assert.equal(back.label, "返回");
  assert.equal(storyListActionAt(seen, back.x, back.y), "back");
  assert.ok(back.y < 1024);
  labels.length = 0;
  drawStoryList(ctx, art, restoreStorySeen(STORY_IDS), false);
  assert.deepEqual(labels.slice(1, -1).map(({ label }) => label),
    ["开场", "1 花海", "2 夜林", "3 荷塘", "4 海滩", "5 云端", "6 天空海", "7 沙漠", "8 雷峰", "结局"]);
});

test("the story bubble has the same size as the other bubbles and a distinct hit area", () => {
  const bubbles = { story: STORY_BUBBLE, music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE,
    difficulty: DIFFICULTY_BUBBLE };
  for (const other of [CONTROL_BUBBLE, MUSIC_BUBBLE]) {
    assert.equal(STORY_BUBBLE.size, other.size);
    assert.ok(STORY_BUBBLE.x + STORY_BUBBLE.size / 2 < other.x - other.size / 2);
  }
  assert.ok(STORY_BUBBLE.y + STORY_BUBBLE.size / 2 < DIFFICULTY_BUBBLE.y - DIFFICULTY_BUBBLE.height / 2);
  for (const [box, action] of [[STORY_BUBBLE, "storyList"], [CONTROL_BUBBLE, "controls"],
    [MUSIC_BUBBLE, "music"], [DIFFICULTY_BUBBLE, "toggleDifficulty"]] as const) {
    assert.equal(actionAt("title", box.x, box.y, bubbles, false), action);
  }
  assert.equal(actionAt("title", STORY_BUBBLE.x, STORY_BUBBLE.y, bubbles, true), "closeControls");
});

test("the app routes first viewing, retry, skip, replay and failed replay without unintended saves", async context => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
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
  let storyWrites = 0;
  let stalledImage: string | undefined;
  const ctx = {
    drawImage() {}, save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, setTransform() {}, fillRect() {},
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
      set src(path: string) {
        images.push(path);
        if (path !== stalledImage) this.onload?.();
      },
    }),
    createInnerAudioContext: () => ({
      src: "", play() { sounds.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
    }),
    getStorageSync: (name: string) => storage.get(name),
    setStorageSync: (name: string, value: unknown) => {
      if (name === "storySeen") storyWrites++;
      storage.set(name, value);
    },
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
    await settled();
    assert.deepEqual(storage.get("storySeen"), ["intro"]);
    assert.deepEqual(storyImages(), ["subpkg_story/story_intro.jpg", "subpkg_story/story_w1.jpg"]);
    // A fresh press immediately skips the second segment, without also skipping it with the first press.
    click(700, 100);
    await settled();
    assert.deepEqual(storage.get("storySeen"), ["intro", "w1"]);
    assert.equal(sounds.at(-1), "audio/sfx_jump.mp3");

    click(48, 45);
    click(384, 849);
    click(STORY_BUBBLE.x, STORY_BUBBLE.y);
    captions.length = 0;
    nextFrame();
    assert.deepEqual(captions.slice(0, 4), ["故事", "开场", "1 花海", "？？？"]);
    click(384, 348);
    await settled();
    assert.equal(storyImages().length, 2);

    click(384, 224);
    await settled();
    assert.equal(storyImages().at(-1), "subpkg_story/story_intro.jpg");
    for (let frame = 0; frame <= 12; frame++) nextFrame();
    key({ code: "Escape" });
    await settled();
    captions.length = 0;
    nextFrame();
    assert.equal(captions[0], "故事");
    assert.equal(storyWrites, 2);

    stalledImage = "subpkg_story/story_w1.jpg";
    click(384, 286);
    await settled();
    captions.length = 0;
    nextFrame();
    assert.deepEqual(captions, ["加载中…"]);
    context.mock.timers.tick(3000);
    await settled();
    captions.length = 0;
    nextFrame();
    assert.equal(captions[0], "故事");
    assert.ok(captions.includes("加载失败"));
    assert.equal(storyWrites, 2);
    assert.deepEqual(storage.get("storySeen"), ["intro", "w1"]);
    click(384, 933);
    captions.length = 0;
    nextFrame();
    assert.ok(captions.includes("故事"));
    assert.equal(captions.includes("加载失败"), false);
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
    Reflect.deleteProperty(globalThis, "requestAnimationFrame");
  }
});

test("banner image and separate caption panel fit short and tall safe areas below Skip", () => {
  for (const height of [1334, 1624]) {
    const area = { x: 0, y: 0, width: 750, height };
    const skip = { x: 596, y: 96, width: 138, height: 64 };
    const box = storyBannerLayout(area, skip);
    assert.ok(box.x >= area.x && box.x + box.width <= area.width);
    assert.ok(box.y > skip.y + skip.height);
    assert.ok(box.y + box.height <= height);
    assert.ok(box.panel.y >= box.y + 315 * box.scale);
    assert.ok(box.panel.y + box.panel.height <= height);
    assert.ok(box.fontSize * box.scale >= 28);
    assert.ok(box.lineHeight >= box.fontSize * 1.5);
    assert.ok(box.padding >= box.fontSize * 0.6);
  }
});
