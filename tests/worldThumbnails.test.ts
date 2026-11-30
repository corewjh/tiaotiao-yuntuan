// M3.10 Block 78: Level-select world banner thumbnails (crop, locked grayscale + dim, sky fallback, LRU release).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { WORLD_THUMBNAIL } from "../minigame/src/worldTheme/constants.ts";
import { createWorldThumbs, worldBannerCropRect } from "../minigame/src/worldTheme/thumbnails.ts";
import { canvasMock } from "./helpers/canvas.ts";

interface FakeImage {
  src: string;
  width: number;
  height: number;
  history: string[];
  onload?: () => void;
  onerror?: () => void;
}

const env = {
  images: [] as FakeImage[],
  canvases: [] as { width: number; height: number; getImageDataCalls: number; putImageDataCalls: number }[],
  failPaths: new Set<string>(),
};

function makeHost() {
  return {
    createImage() {
      const img: FakeImage = { src: "", width: 750, height: 420, history: [] };
      Object.defineProperty(img, "src", {
        get: () => img.history[img.history.length - 1] ?? "",
        set: (value: string) => {
          img.history.push(value);
          if (!value) return;
          queueMicrotask(() => {
            if (env.failPaths.has(value)) img.onerror?.();
            else img.onload?.();
          });
        },
      });
      env.images.push(img);
      return img as unknown as HTMLImageElement;
    },
    createCanvas() {
      const rec = { width: 0, height: 0, getImageDataCalls: 0, putImageDataCalls: 0 };
      const ctx = canvasMock({
        getImageData: (_x: number, _y: number, w: number, h: number) => {
          rec.getImageDataCalls++;
          const data = new Uint8ClampedArray(Math.max(4, w * h * 4));
          data[0] = 200; data[1] = 100; data[2] = 50; data[3] = 255;
          return { data } as unknown as ImageData;
        },
        putImageData(imgData: ImageData) {
          rec.putImageDataCalls++;
          // Verify grayscale conversion made R=G=B
          assert.equal(imgData.data[0], imgData.data[1]);
          assert.equal(imgData.data[1], imgData.data[2]);
        },
      });
      env.canvases.push(rec);
      return Object.assign(rec, { getContext: () => ctx }) as unknown as HTMLCanvasElement;
    },
  };
}

Object.defineProperty(globalThis, "wx", { configurable: true, writable: true, value: makeHost() });
const { setWorldThumbs } = await import("../minigame/src/platform/story.ts");
const { drawLevelSelect, isWorldUnlocked, selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");

test("M3.10 Block 78: worldBannerCropRect stays above caption strip and matches 480x146 aspect for all 8 worlds", () => {
  assert.equal(WORLD_THUMBNAIL.bannerOffsets.length, 8);
  const artBottom = WORLD_THUMBNAIL.sourceHeight * WORLD_THUMBNAIL.artHeightRatio;
  for (let worldIndex = 0; worldIndex < 8; worldIndex++) {
    const crop = worldBannerCropRect(750, 420, 480, 146, worldIndex);
    assert.equal(crop.sx, 0);
    assert.equal(crop.sw, 750);
    assert.ok(Math.abs(crop.sw / crop.sh - 480 / 146) < 1e-6);
    assert.ok(crop.sy >= 0, `world ${worldIndex + 1} sy >= 0`);
    assert.ok(crop.sy + crop.sh <= artBottom + 1e-6, `world ${worldIndex + 1} crop must stay above caption band`);
  }
});

test("M3.10 Block 78: unlocked world draws color banner; locked world draws grayscale + 45% dim overlay and keeps title/page", async () => {
  env.images.length = 0;
  env.canvases.length = 0;
  env.failPaths.clear();

  const thumbs = createWorldThumbs(makeHost());
  await thumbs.load(1);
  await thumbs.load(3);
  setWorldThumbs(thumbs);

  try {
    const progress = restoreProgress({});
    const chars = restoreCharacters(progress);
    assert.equal(isWorldUnlocked(0, progress, false), true);
    assert.equal(isWorldUnlocked(2, progress, false), false);
    assert.equal(isWorldUnlocked(2, progress, true), true);

    // Unlocked world (world 1)
    let bgCalled = false;
    const unlockedFills: string[] = [];
    const unlockedLabels: string[] = [];
    let curFill = "";
    const unlockedCtx = canvasMock({
      fillRect() { unlockedFills.push(curFill); },
      fillText(label: string) { unlockedLabels.push(String(label)); },
    });
    Object.defineProperty(unlockedCtx, "fillStyle", { get: () => curFill, set: (v: string) => { curFill = v; } });
    const mockArt = {
      panel() {}, sprite() {}, hasSprite: () => false,
      background() { bgCalled = true; },
    } as never;

    drawLevelSelect(unlockedCtx, mockArt, {
      page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null,
    }, progress, chars, false);
    assert.equal(bgCalled, false, "unlocked banner must not fall back to sky");
    assert.equal(env.canvases.length, 0, "unlocked world must not create grayscale canvas");
    assert.equal(unlockedFills.includes(WORLD_THUMBNAIL.lockedDimColor), false);
    assert.ok(unlockedLabels.includes("1 / 8"));

    // Locked world (world 3)
    const lockedFills: string[] = [];
    const lockedLabels: string[] = [];
    let lockedFill = "";
    const lockedCtx = canvasMock({
      fillRect() { lockedFills.push(lockedFill); },
      fillText(label: string) { lockedLabels.push(String(label)); },
    });
    Object.defineProperty(lockedCtx, "fillStyle", { get: () => lockedFill, set: (v: string) => { lockedFill = v; } });

    drawLevelSelect(lockedCtx, mockArt, {
      page: 2, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null,
    }, progress, chars, false);
    assert.equal(bgCalled, false);
    assert.equal(env.canvases.length, 1, "locked world must generate grayscale canvas");
    assert.equal(env.canvases[0].putImageDataCalls, 1);
    assert.equal(lockedFills.includes(WORLD_THUMBNAIL.lockedDimColor), true, "locked world must draw 45% dim overlay");
    assert.ok(lockedLabels.includes("3 / 8"));
    assert.ok(lockedLabels.includes("荷塘"));
  } finally {
    thumbs.release();
    setWorldThumbs(null);
  }
});

test("M3.10 Block 78: missing banner falls back to original sky + clouds, and arrows remain untouched", () => {
  setWorldThumbs(null);
  const progress = restoreProgress({});
  const chars = restoreCharacters(progress);
  let bgCalled = false;
  let cloudsCalled = false;
  const fallbackArt = {
    panel() {},
    sprite(_c: unknown, key: string) { if (key.startsWith("bg_") && key.endsWith("_clouds")) cloudsCalled = true; },
    hasSprite: () => false,
    background() { bgCalled = true; },
  } as never;
  drawLevelSelect(canvasMock(), fallbackArt, {
    page: 1, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null,
  }, progress, chars, false);
  assert.equal(bgCalled, true);
  assert.equal(cloudsCalled, true);

  // Left/right arrow hit boxes unchanged
  const sel = { page: 1, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
  assert.equal(selectActionAt(sel, false, 88, 325), "previous");
  assert.equal(selectActionAt(sel, false, 680, 325), "next");
});

test("M3.10 Block 78: LRU eviction clears src, failure degrades silently, release frees caches, and CJS subpkg_story/game.js loads", async () => {
  env.images.length = 0;
  env.canvases.length = 0;
  env.failPaths.clear();
  env.failPaths.add("subpkg_story/story_w5.jpg");

  const thumbs = createWorldThumbs(makeHost());
  await thumbs.load(5); // fails silently
  assert.equal(thumbs.draw(canvasMock(), 5, 0, 0, 480, 146, true), false);

  await thumbs.load(1);
  await thumbs.load(2);
  await thumbs.load(3);
  const w1Img = env.images.find(img => img.history[0] === "subpkg_story/story_w1.jpg")!;
  await thumbs.load(4);
  assert.equal(w1Img.src, "", "LRU evicted banner must clear image.src");
  assert.equal(thumbs.draw(canvasMock(), 1, 0, 0, 480, 146, true), false);
  assert.equal(thumbs.draw(canvasMock(), 4, 0, 0, 480, 146, true), true);

  thumbs.release();
  assert.equal(thumbs.draw(canvasMock(), 4, 0, 0, 480, 146, true), false);

  const code = readFileSync(new URL("../minigame/subpkg_story/game.js", import.meta.url), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createWorldThumbs, "function");
});
