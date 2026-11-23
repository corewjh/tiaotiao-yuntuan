// M2.13 §4: Artwork lazy loading, release (Map deletion + image.src = ""), tint cache LRU cap, and memory report.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canvasMock } from "./helpers/canvas.ts";

interface FakeImage {
  src: string;
  history: string[];
  onload?: () => void;
  onerror?: () => void;
}

interface FakeEnv {
  images: FakeImage[];
  canvases: { width: number; height: number }[];
  subpackages: string[];
  failPaths: Set<string>;
}

const root = new URL("../minigame/", import.meta.url);

function installFakeWx(): FakeEnv {
  const env: FakeEnv = { images: [], canvases: [], subpackages: [], failPaths: new Set() };
  const wxMock = {
    createImage() {
      const img: FakeImage = { src: "", history: [] };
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
      const ctx = canvasMock({
        getImageData: (_x: number, _y: number, w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(4, w * h * 4)),
        }) as unknown as ImageData,
        putImageData() {},
      });
      const canvas = { width: 0, height: 0, getContext: () => ctx };
      env.canvases.push(canvas);
      return canvas as unknown as HTMLCanvasElement;
    },
    loadSubpackage(options: { name: string; success?: () => void; fail?: (err?: unknown) => void }) {
      env.subpackages.push(options.name);
      queueMicrotask(() => options.success?.());
    },
    getFileSystemManager() {
      return {
        readFileSync(path: string, encoding: BufferEncoding) {
          return readFileSync(new URL(path, root), encoding);
        },
      };
    },
  };
  Object.defineProperty(globalThis, "wx", { value: wxMock, configurable: true, writable: true });
  return env;
}

const env = installFakeWx();
const { Artwork, MAX_TONE_BACKGROUNDS, STARTUP_BACKGROUNDS, TINT_CACHE_LIMIT } = await import(
  "../minigame/src/render/artwork.ts"
);

function resetEnv() {
  env.images.length = 0;
  env.canvases.length = 0;
  env.subpackages.length = 0;
  env.failPaths.clear();
}

test("M2.13-C: startup loads only title and morning backgrounds; lazy tone loading caps at 2 and clears src on LRU eviction", async () => {
  resetEnv();
  assert.deepEqual([...STARTUP_BACKGROUNDS], ["title", "morning"]);
  assert.equal(MAX_TONE_BACKGROUNDS, 2);

  const art = new Artwork();
  await art.load();

  // Only title + morning JPGs should be created on startup (plus the 8 main atlases).
  const jpgs = env.images.filter(img => img.history[0]?.endsWith(".jpg")).map(img => img.history[0]);
  assert.deepEqual(jpgs.sort(), ["assets/bg_morning_sky.jpg", "assets/ui_title_bg.jpg"]);
  assert.deepEqual(art.loadedBackgrounds().sort(), ["morning", "title"]);

  // Loading a 2nd tone keeps both morning and day.
  await art.loadTone("day");
  assert.equal(art.hasBackground("morning"), true);
  assert.equal(art.hasBackground("day"), true);
  assert.equal(art.hasBackground("title"), true);

  // Touching morning makes day the oldest; loading dusk evicts day and clears its image.src.
  const dayImg = env.images.find(img => img.history[0] === "assets/bg_day_sky.jpg")!;
  await art.loadTone("morning");
  await art.loadTone("dusk");
  assert.equal(art.hasBackground("day"), false, "LRU tone must be evicted beyond 2");
  assert.equal(dayImg.src, "", "evicted background must have image.src cleared");
  assert.equal(art.hasBackground("morning"), true);
  assert.equal(art.hasBackground("dusk"), true);
  assert.equal(art.hasBackground("title"), true, "title background must stay resident");
});

test("M2.13-C: tint caches (highlights/grays/colors) cap at 64 entries each with LRU eviction and clear on scene switch", async () => {
  resetEnv();
  assert.equal(TINT_CACHE_LIMIT, 64);
  const art = new Artwork();
  await art.load();
  const ctx = canvasMock();

  // Populate colors cache beyond 64 distinct tints on the same sprite.
  for (let i = 0; i < 80; i++) {
    art.sprite(ctx, "plat_normal", 0, 0, undefined, undefined, [i, 128, 255]);
  }
  assert.equal(art.tintCacheSizes().colors, 64);

  // Re-touching an entry in highlights/grays keeps sizes bounded too.
  for (let i = 0; i < 70; i++) {
    art.sprite(ctx, "plat_normal", 0, 0, undefined, undefined, "gray");
    art.sprite(ctx, "plat_normal", 0, 0, undefined, undefined, true);
  }
  assert.ok(art.tintCacheSizes().grays <= 64);
  assert.ok(art.tintCacheSizes().highlights <= 64);

  // Clearing tint caches empties all three maps and resets canvas dimensions.
  art.clearTintCaches();
  assert.deepEqual(art.tintCacheSizes(), { highlights: 0, grays: 0, colors: 0 });
  assert.ok(env.canvases.every(c => c.width === 0 && c.height === 0));
});

test("M2.13-D: boss package preloads without decoding images; loadBoss(id) decodes only that Boss + shared and releases on exit", async () => {
  resetEnv();
  const art = new Artwork();
  await art.load();
  const startupCount = env.images.length;

  // Preloading the boss subpackage must not decode any images.
  await art.preloadBossPackage();
  assert.deepEqual(env.subpackages, ["boss"]);
  assert.equal(env.images.length, startupCount, "preloadBossPackage must decode zero images");

  // Entering dandelion boss decodes ONLY atlas_boss_shared.png + atlas_boss_dandelion.png.
  await art.loadBoss("dandelion");
  const bossImgs = env.images.slice(startupCount).map(img => img.history[0]).sort();
  assert.deepEqual(bossImgs, ["subpkg_boss/atlas_boss_dandelion.png", "subpkg_boss/atlas_boss_shared.png"]);
  assert.deepEqual(art.loadedBosses(), ["dandelion"]);
  assert.equal(art.hasSprite("ui_boss_icon_dandelion"), true);
  assert.equal(art.hasSprite("ui_boss_icon_conch"), false);

  // Leaving the Boss stage releases dandelion (frames removed + src cleared), while shared stays resident.
  const dandelionImg = env.images.find(img => img.history[0] === "subpkg_boss/atlas_boss_dandelion.png")!;
  const sharedImg = env.images.find(img => img.history[0] === "subpkg_boss/atlas_boss_shared.png")!;
  art.releaseAllBosses();
  assert.deepEqual(art.loadedBosses(), []);
  assert.equal(art.hasSprite("ui_boss_icon_dandelion"), false);
  assert.equal(dandelionImg.src, "", "released Boss atlas must clear image.src");
  assert.equal(sharedImg.src, "subpkg_boss/atlas_boss_shared.png", "shared Boss atlas stays resident");

  // Entering another Boss decodes only that Boss without re-decoding shared.
  const beforeConch = env.images.length;
  await art.loadBoss("conch");
  assert.deepEqual(env.images.slice(beforeConch).map(img => img.history[0]), ["subpkg_boss/atlas_boss_conch.png"]);
  assert.deepEqual(art.loadedBosses(), ["conch"]);
});
