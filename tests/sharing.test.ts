import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("both share callbacks read the latest validated endless meter record at trigger time", async () => {
  const storage = new Map<string, unknown>();
  type Card = { title: string; imageUrl: string; imagePreviewUrl?: string };
  let friend!: () => Card;
  let timeline!: () => Card;
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {
    getStorageSync: (key: string) => storage.get(key),
    onShareAppMessage: (callback: typeof friend) => { friend = callback; },
    onShareTimeline: (callback: typeof timeline) => { timeline = callback; },
    showShareMenu(options: unknown) {
      assert.deepEqual(options, { withShareTicket: false, menus: ["shareAppMessage", "shareTimeline"] });
    },
  } });
  try {
    const { configureSharing } = await import("../minigame/src/platform/wx.ts");
    configureSharing();
    assert.equal(friend().imageUrl, "assets/share.jpg");
    assert.equal(timeline().imageUrl, "assets/share_timeline.jpg");
    assert.equal(timeline().imagePreviewUrl, timeline().imageUrl);
    for (const invalid of [undefined, {}, { score: 10, height: "9" }, { score: 10, height: -1 }]) {
      storage.set("endlessBest", invalid);
      assert.equal(friend().title, "跳跳云团：你能跳多高？");
      assert.equal(timeline().title, friend().title);
    }
    for (const height of [0, 48, 1275]) {
      storage.set("endlessBest", { score: 10000, height });
      const expected = `我在跳跳云团跳了 ${height} 米，你能超过吗？`;
      assert.equal(friend().title, expected);
      assert.equal(timeline().title, expected);
    }
  } finally { Reflect.deleteProperty(globalThis, "wx"); }
});

test("share images are installed byte-for-byte and respect both package budgets", () => {
  for (const [source, target, limit] of [
    ["share_500x400.jpg", "share.jpg", 128 * 1024],
    ["share_timeline_400x400.jpg", "share_timeline.jpg", 96 * 1024],
  ] as const) {
    const bytes = readFileSync(new URL(`../minigame/assets/${target}`, import.meta.url));
    assert.deepEqual(bytes, readFileSync(new URL(`../art/${source}`, import.meta.url)));
    assert.ok(bytes.length <= limit);
  }
});
