import assert from "node:assert/strict";
import test from "node:test";

test("optional story preload and timed load preserve unseen stories until playback ends", async context => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const storage = new Map<string, unknown>();
  const images: string[] = [];
  const loads: { name: string; success(): void; fail(): void }[] = [];
  Object.defineProperty(globalThis, "wx", {
    configurable: true,
    value: {
      getStorageSync: (key: string) => storage.get(key),
      setStorageSync: (key: string, value: unknown) => storage.set(key, value),
      loadSubpackage: (options: typeof loads[number]) => loads.push(options),
      createImage: () => ({
        onload: undefined as (() => void) | undefined,
        set src(path: string) { images.push(path); this.onload?.(); },
      }),
    },
  });
  try {
    const { loadStorySeen } = await import("../minigame/src/platform/storage.ts");
    const { playUnseenStories, preloadStoryPackage } = await import("../minigame/src/platform/story.ts");
    assert.equal(loadStorySeen().size, 0);
    storage.set("storySeen", { intro: true });
    assert.equal(loadStorySeen().size, 0);
    storage.clear();

    const failed = preloadStoryPackage();
    loads[0].fail();
    assert.equal(await failed, false);

    const warmup = preloadStoryPackage();
    const seen = loadStorySeen();
    let waiting = true;
    const timed = playUnseenStories(["intro", "w1"], seen, async () => assert.fail("timed out")).then(() => {
      waiting = false;
    });
    assert.deepEqual(loads.map(load => load.name), ["story", "story"]);
    context.mock.timers.tick(2999);
    await Promise.resolve();
    assert.equal(waiting, true);
    context.mock.timers.tick(1);
    await timed;
    assert.equal(storage.has("storySeen"), false);
    assert.equal(seen.size, 0);

    loads[1].success();
    assert.equal(await warmup, true);
    assert.deepEqual(images, []);
    const played: string[] = [];
    await playUnseenStories(["intro", "w1"], seen, async id => {
      assert.equal(seen.has(id), false);
      if (id === "w1") assert.deepEqual(storage.get("storySeen"), ["intro"]);
      played.push(id);
    });
    assert.deepEqual(played, ["intro", "w1"]);
    assert.deepEqual(images, ["subpkg_story/story_intro.jpg", "subpkg_story/story_w1.jpg"]);
    assert.deepEqual(storage.get("storySeen"), ["intro", "w1"]);
    assert.deepEqual(loadStorySeen(), seen);
    await playUnseenStories(["intro", "w1"], seen, async () => assert.fail("already seen"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
