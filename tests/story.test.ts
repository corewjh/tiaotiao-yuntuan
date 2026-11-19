import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { FRIEND_LINES, STORIES, STORY_IDS, advanceStory, beginStory, captionOpacity, restoreStorySeen,
  storiesBeforeLevel, storyAfterClear } from "../minigame/src/core/story.ts";

test("story captions and joining lines match STORY.md verbatim", () => {
  const source = readFileSync(new URL("../docs/STORY.md", import.meta.url), "utf8");
  const sections = source.split(/^## /m);
  const section = (name: string) => sections.find(part => part.startsWith(name))!;
  const captions = (name: string) => [...section(name).matchAll(/^\s*「([^」]+)」\s*$/gm)].map(match => match[1]);
  assert.deepEqual(STORY_IDS.flatMap(id => STORIES[id].lines),
    [...captions("开场"), ...captions("世界横幅"), ...captions("结局")]);
  assert.deepEqual(Object.values(FRIEND_LINES),
    [...section("角色加入").matchAll(/^- 过 \d-3：「([^」]+)」$/gm)].map(match => match[1]));
  for (const line of [...STORY_IDS.flatMap(id => STORIES[id].lines), ...Object.values(FRIEND_LINES)]) {
    assert.ok(line && [...line.replace(/\p{P}/gu, "")].length <= 16, line);
  }
});

test("each story has one unchanged JPG in the story subpackage", () => {
  const directory = new URL("../minigame/subpkg_story/", import.meta.url);
  const images = STORY_IDS.map(id => STORIES[id].image).sort();
  assert.equal(new Set(images).size, 10);
  assert.deepEqual(readdirSync(directory).sort(), ["game.js", ...images]);
  for (const id of STORY_IDS) {
    const { image, type, lines } = STORIES[id];
    assert.equal(image, `story_${id}.jpg`);
    assert.equal(type, id === "intro" || id === "end" ? "comic" : "banner");
    assert.equal(lines.length, type === "comic" ? 4 : 2);
    assert.deepEqual(readFileSync(new URL(image, directory)), readFileSync(new URL(`../art/story/${image}`, import.meta.url)));
  }
});

test("first world loads the unseen intro and banner in order", () => {
  const seen = restoreStorySeen();
  assert.deepEqual(storiesBeforeLevel(1, seen), ["intro", "w1"]);
  seen.add("intro");
  assert.deepEqual(storiesBeforeLevel(1, seen), ["w1"]);
  seen.add("w1");
  assert.deepEqual(storiesBeforeLevel(1, seen), []);
});

test("world banners trigger only when entering the world's first stage", () => {
  const seen = restoreStorySeen();
  assert.deepEqual(storiesBeforeLevel(7, seen), ["w3"]);
  assert.deepEqual(storiesBeforeLevel(8, seen), []);
  assert.deepEqual(storiesBeforeLevel(9, seen), []);
  seen.add("w3");
  assert.deepEqual(storiesBeforeLevel(7, seen), []);
});

test("the ending triggers on the final clear until it is seen", () => {
  const seen = restoreStorySeen();
  assert.equal(storyAfterClear(23, seen), undefined);
  assert.equal(storyAfterClear(24, seen), "end");
  seen.add("end");
  assert.equal(storyAfterClear(24, seen), undefined);
});

test("storySeen restores unique ids and uses an empty set for malformed storage", () => {
  assert.deepEqual([...restoreStorySeen(["intro", "w3", "intro"])], ["intro", "w3"]);
  for (const saved of [undefined, "intro", null, {}, ["intro", "invalid"], [4]]) {
    assert.equal(restoreStorySeen(saved).size, 0);
  }
});

test("four comic panels take four accepted taps with the initial and per-panel locks", () => {
  for (const id of ["intro", "end"] as const) {
    const story = beginStory(id);
    assert.equal(captionOpacity(story), 0);
    story.ticks = 11;
    assert.equal(advanceStory(story, false), "ignored");
    story.ticks++;
    for (let panel = 1; panel < 4; panel++) {
      assert.equal(advanceStory(story, false), "advanced");
      assert.equal(story.panel, panel);
      assert.equal(captionOpacity(story), 0);
      story.ticks += 5;
      assert.equal(advanceStory(story, false), "ignored");
      assert.equal(advanceStory(story, true), "finished");
      story.ticks++;
      assert.equal(captionOpacity(story), 0.75);
    }
    story.ticks += 2;
    assert.equal(captionOpacity(story), 1);
    assert.equal(advanceStory(story, false), "finished");
  }
});

test("a banner finishes on the first accepted tap and skipping finishes a whole comic", () => {
  for (const [id, skip] of [["w1", false]] as const) {
    const story = beginStory(id);
    story.ticks = 11;
    assert.equal(advanceStory(story, skip), "ignored");
    story.ticks++;
    assert.equal(advanceStory(story, skip), "finished");
    assert.equal(story.panel, 0);
  }
});

 test("Skip ignores frame locks but rejects a press from before this segment", () => {
  for (const id of ["intro", "w1"] as const) {
    const story = beginStory(id, 100);
    assert.equal(advanceStory(story, true, 99), "ignored");
    assert.equal(advanceStory(story, true, 100), "finished");
    assert.equal(advanceStory(story, false, 100), "ignored");
    story.ticks = 12;
    assert.notEqual(advanceStory(story, false, 99), "finished");
  }
});
