import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { createWorld } from "../minigame/src/core/world.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("the three weather backgrounds load from the subpackage, with one shared by wind and Boss", async () => {
  const root = new URL("../minigame/", import.meta.url);
  const sources: string[] = [];
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    createImage: () => ({
      onload: undefined as (() => void) | undefined,
      get src() { return sourcesByImage.get(this)!; },
      set src(path: string) {
        assert.ok(statSync(new URL(path, root)).size > 0);
        sourcesByImage.set(this, path);
        this.onload?.();
      },
    }),
    getFileSystemManager: () => ({ readFileSync: (path: string) => readFileSync(new URL(path, root), "utf8") }),
  } });
  const sourcesByImage = new WeakMap<object, string>();
  try {
    const { Artwork } = await import("../minigame/src/render/artwork.ts");
    const { drawSky } = await import("../minigame/src/render/renderer.ts");
    const art = new Artwork();
    await art.loadSide1(1_000);
    const context = canvasMock({ drawImage: image => sources.push((image as HTMLImageElement).src) });
    const world = createWorld([[52, 228, 0, -1]]);
    for (let stage = 1; stage <= 4; stage++) drawSky(context, art, world, "day", 1, 768, 1024, 0, stage);
    const folder = "subpkg_side1/";
    assert.deepEqual(sources, ["bg_weather_sky.jpg", "bg_weather_sun.jpg", "bg_weather_storm.jpg", "bg_weather_storm.jpg"]
      .map(name => folder + name));
    assert.equal(art.sideStoryImage().src, folder + "bg_weather_storm.jpg");
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
