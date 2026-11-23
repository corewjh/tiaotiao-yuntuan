import assert from "node:assert/strict";
import test from "node:test";
import { showsDevTools } from "../minigame/src/platform/devTools.ts";

test("全部解锁 shows in develop and trial builds, never in release", () => {
  assert.equal(showsDevTools("develop", false), true);
  assert.equal(showsDevTools("trial", false), true);
  assert.equal(showsDevTools("release", false), false);
  assert.equal(showsDevTools(undefined, false), false);
  assert.equal(showsDevTools(undefined, true), true);
});
