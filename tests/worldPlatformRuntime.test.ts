// M3.10 Block 81: World platform skin runtime integration, fallback, non-mainline exclusion, Boss arena cloud, and CJS bundle.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createWorld } from "../minigame/src/core/world.ts";
import { WORLD_PLATFORMS } from "../minigame/src/worldTheme/constants.ts";
import { createWorldSkins } from "../minigame/src/worldTheme/worldSkins.ts";
import { canvasMock } from "./helpers/canvas.ts";

interface FakeImage {
  src: string;
  history: string[];
  onload?: () => void;
  onerror?: () => void;
}

const root = new URL("../minigame/", import.meta.url);
const env = {
  images: [] as FakeImage[],
  failSubpackage: false,
  failPaths: new Set<string>(),
};

Object.defineProperty(globalThis, "wx", {
  configurable: true,
  writable: true,
  value: {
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
      return { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
    },
    loadSubpackage(opts: { name: string; success?: () => void; fail?: () => void }) {
      queueMicrotask(() => {
        if (env.failSubpackage) opts.fail?.();
        else opts.success?.();
      });
    },
    getFileSystemManager() {
      return {
        readFileSync(path: string, enc: BufferEncoding) {
          return readFileSync(new URL(path, root), enc);
        },
      };
    },
  },
});

const { Artwork } = await import("../minigame/src/render/artwork.ts");
const { activateWorldSkin, clearWorldSkin, resetWorldSkinForTest, setWorldSkinLoaderForTest } =
  await import("../minigame/src/render/worldSkin.ts");
const { drawWorld } = await import("../minigame/src/render/renderer.ts");

function makeSkinLoader() {
  return createWorldSkins({
    createImage: () => (globalThis as unknown as { wx: { createImage(): HTMLImageElement } }).wx.createImage(),
    readFileSync: (p, enc) => readFileSync(new URL(p, root), enc),
  });
}

test("M3.10 Block 81: mainline platforms and Boss arena cloud draw active world skin; non-platform frames stay on atlas_main", async () => {
  env.images.length = 0;
  env.failPaths.clear();
  env.failSubpackage = false;
  resetWorldSkinForTest();

  const art = new Artwork();
  await art.load();
  setWorldSkinLoaderForTest(makeSkinLoader());

  const ok = await activateWorldSkin(3, art);
  assert.equal(ok, true);
  assert.equal(art.hasPlatformSkin(), true);

  const drawnSources: string[] = [];
  const ctx = canvasMock({
    drawImage(img: unknown) { drawnSources.push((img as FakeImage | null)?.src ?? ""); },
  });

  // Draw a stage containing platforms + Boss arena cloud + medal
  const world = createWorld([[0, 600, 0, -1], [0, 560, 1, 0], [0, 520, 2, 0], [0, 480, 3, 0], [0, 92, 0, -5]], () => 0.5);
  world.arenaCloud = { x: 64, y: 600, ticks: 5, inverted: false };
  drawWorld(ctx, art, world, 1);

  assert.ok(drawnSources.includes("subpkg_worlds/atlas_world_3.png"), "platforms & arenaCloud must draw world 3 atlas");
  assert.ok(drawnSources.includes("assets/atlas_main.png"), "player/HUD frames still come from atlas_main");

  // Boss arenaCloud alone uses plat_normal from active world skin
  drawnSources.length = 0;
  art.sprite(ctx, "plat_normal", 100, 100);
  art.sprite(ctx, "plat_spring_1", 100, 100);
  art.sprite(ctx, "plat_goal", 100, 100);
  assert.deepEqual(drawnSources, [
    "subpkg_worlds/atlas_world_3.png",
    "subpkg_worlds/atlas_world_3.png",
    "subpkg_worlds/atlas_world_3.png",
  ]);

  // Switching to world 7 releases world 3 image.src
  const w3Img = env.images.find(img => img.history[0] === "subpkg_worlds/atlas_world_3.png")!;
  await activateWorldSkin(7, art);
  assert.equal(w3Img.src, "", "previous world atlas image.src must be cleared on world switch");

  drawnSources.length = 0;
  art.sprite(ctx, "plat_normal", 100, 100);
  assert.deepEqual(drawnSources, ["subpkg_worlds/atlas_world_7.png"]);

  // Clearing skin (endless / side / Cloud Song / title / shop) restores default atlas_main clouds
  clearWorldSkin(art);
  assert.equal(art.hasPlatformSkin(), false);
  drawnSources.length = 0;
  art.sprite(ctx, "plat_normal", 100, 100);
  assert.deepEqual(drawnSources, ["assets/atlas_main.png"]);

  resetWorldSkinForTest();
});

test("M3.10 Block 81: subpackage or image load failure falls back cleanly to default clouds without throwing", async () => {
  env.images.length = 0;
  env.failPaths.clear();
  resetWorldSkinForTest();

  const art = new Artwork();
  await art.load();

  // Subpackage failure
  env.failSubpackage = true;
  assert.equal(await activateWorldSkin(1, art), false);
  assert.equal(art.hasPlatformSkin(), false);

  const drawnSources: string[] = [];
  const ctx = canvasMock({ drawImage(img: unknown) { drawnSources.push((img as FakeImage | null)?.src ?? ""); } });
  art.sprite(ctx, "plat_normal", 100, 100);
  assert.deepEqual(drawnSources, ["assets/atlas_main.png"]);

  // Image failure inside loader
  env.failSubpackage = false;
  env.failPaths.add("subpkg_worlds/atlas_world_5.png");
  setWorldSkinLoaderForTest(makeSkinLoader());
  assert.equal(await activateWorldSkin(5, art), false);
  assert.equal(art.hasPlatformSkin(), false);

  // Late load cancelled by clearWorldSkin never applies
  env.failPaths.clear();
  const pending = activateWorldSkin(2, art);
  clearWorldSkin(art);
  assert.equal(await pending, false);
  assert.equal(art.hasPlatformSkin(), false);

  resetWorldSkinForTest();
});

test("M3.10 Block 81: bundled subpkg_worlds/game.js loads as CJS and exports createWorldSkins for all 8 worlds", async () => {
  const code = readFileSync(new URL("../minigame/subpkg_worlds/game.js", import.meta.url), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createWorldSkins, "function");

  const create = mod.exports.createWorldSkins as typeof createWorldSkins;
  const skins = create({
    createImage: () => (globalThis as unknown as { wx: { createImage(): HTMLImageElement } }).wx.createImage(),
    readFileSync: (p, enc) => readFileSync(new URL(p, root), enc),
  });
  for (let w = 1; w <= WORLD_PLATFORMS.worldCount; w++) {
    const map = await skins.loadWorld(w);
    assert.ok(map, `world ${w} must load`);
    assert.equal(map.size, 32); // M3.13: 11 platform frames + 21 themed enemy frames (enemy10..16 × 3)
  }
  skins.release();
  assert.equal(skins.activeWorld(), null);
});
