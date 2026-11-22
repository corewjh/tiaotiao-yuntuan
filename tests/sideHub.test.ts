import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PERKS } from "../minigame/src/core/constants.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { recordSideClear, restoreSideProgress } from "../minigame/src/core/sideProgress.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import type { Selection } from "../minigame/src/scenes/levelSelect.ts";
import atlasPerks from "../minigame/assets/atlas_perks.json" with { type: "json" };
import { pngAlpha } from "../tools/png-alpha.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawLevelSelect, selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");
const {
  drawSideHub,
  drawSideMenu,
  SIDE_CHAPTERS,
  sideActionAt,
  sideHubActionAt,
} = await import("../minigame/src/scenes/side1.ts");
Reflect.deleteProperty(globalThis, "wx");

function uiStub() {
  const labels: string[] = [];
  const sprites: string[] = [];
  const ctx = canvasMock({ fillText: line => labels.push(line) });
  const art = {
    background() {},
    panel() {},
    hasSprite: () => false,
    sprite(_ctx: unknown, id: string) { sprites.push(id); },
  } as unknown as Artwork;
  return { ctx, art, labels, sprites };
}

test("atlas_perks removes the deleted fallback shield frame and clears its 96x96 region to transparent", () => {
  const frameNames = Object.keys(atlasPerks.frames).sort();
  assert.deepEqual(frameNames, Object.keys(PERKS.cards).map(id => `perk_${id}`).sort());
  const prompts = JSON.parse(readFileSync(new URL("../art/prompts.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(prompts.m210Perks.assets).sort(), frameNames);

  const png = pngAlpha(new URL("../minigame/assets/atlas_perks.png", import.meta.url));
  assert.deepEqual([png.width, png.height], [492, 296]);
  assert.equal(png.colorType, 3);
  for (let y = 198; y < 198 + 96; y++) {
    for (let x = 394; x < 394 + 96; x++) {
      assert.equal(png.at(x, y), 0, `expected transparent pixel at (${x}, ${y})`);
    }
  }
});

test("level select keeps a single side entry button and removes the old Side 2 hit box", () => {
  const selection: Selection = {
    page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null,
  };
  assert.equal(selectActionAt(selection, false, 140, 838), "side");
  assert.equal(selectActionAt(selection, true, 144, 920), undefined);
  assert.equal(selectActionAt(selection, true, 384, 920), "unlockAll");

  const { ctx, art, labels } = uiStub();
  drawLevelSelect(ctx, art, selection, restoreProgress(), restoreCharacters(restoreProgress()), true);
  assert.ok(labels.includes("外传"));
  assert.ok(!labels.includes("外传 2"));
});

test("side hub lists chapters from SIDE_CHAPTERS, routes clicks, and renders locked vs unlocked status", () => {
  assert.deepEqual(SIDE_CHAPTERS.map(entry => entry.chapter), [1, 2, 3]);
  assert.equal(sideHubActionAt(384, 333), 1);
  assert.equal(sideHubActionAt(384, 449), 2);
  assert.equal(sideHubActionAt(384, 565), 3);
  assert.equal(sideHubActionAt(384, 681), undefined);
  assert.equal(sideHubActionAt(384, 815), "back");

  const side1 = restoreSideProgress({}, 1);
  recordSideClear(side1, 101, { total: 10_000, crowns: 2 });
  recordSideClear(side1, 102, { total: 12_000, crowns: 3 });
  const side2 = restoreSideProgress({}, 2);
  const side3 = restoreSideProgress({}, 3);

  const lockedHub = uiStub();
  drawSideHub(lockedHub.ctx, lockedHub.art, chapter => ({
    unlocked: false,
    progress: chapter === 1 ? side1 : chapter === 2 ? side2 : side3,
  }));
  assert.ok(lockedHub.labels.includes("外传"));
  assert.ok(lockedHub.labels.includes("外传 1 · 天气"));
  assert.ok(lockedHub.labels.includes("外传 2 · 重力翻转"));
  assert.ok(lockedHub.labels.includes("通关 2-3 解锁"));
  assert.ok(lockedHub.labels.includes("通关 4-3 解锁"));
  assert.ok(lockedHub.labels.includes("返回选关"));
  assert.equal(lockedHub.sprites.filter(id => id === "ui_lock").length, 3);

  const mixedHub = uiStub();
  drawSideHub(mixedHub.ctx, mixedHub.art, chapter => ({
    unlocked: chapter === 1,
    progress: chapter === 1 ? side1 : chapter === 2 ? side2 : side3,
  }));
  assert.ok(mixedHub.labels.includes("已通 2/4"));
  assert.ok(mixedHub.labels.includes("5"));
  assert.ok(mixedHub.sprites.includes("ui_crown_on"));
  assert.ok(mixedHub.labels.includes("通关 4-3 解锁"));
  assert.equal(mixedHub.sprites.filter(id => id === "ui_lock").length, 2);

  const side3UnlockedHub = uiStub();
  drawSideHub(side3UnlockedHub.ctx, side3UnlockedHub.art, chapter => ({
    unlocked: chapter === 3,
    progress: chapter === 1 ? side1 : chapter === 2 ? side2 : side3,
  }));
  assert.ok(side3UnlockedHub.labels.includes("外传 3 · 传送门"));
  assert.ok(side3UnlockedHub.labels.includes("已通 0/4"));
  assert.ok(!side3UnlockedHub.labels.includes("通关 6-3 解锁"));
  assert.equal(side3UnlockedHub.sprites.filter(id => id === "ui_lock").length, 2);

  const chapterView = uiStub();
  drawSideMenu(chapterView.ctx, chapterView.art, false, 0, side1, null, 1);
  assert.ok(chapterView.labels.includes("返回外传"));
  assert.ok(!chapterView.labels.includes("返回选关"));
  assert.equal(sideActionAt(384, 815, false, 1), "back");
});
