// M3.3b block B: one chapter table drives ids, gates, unlock keys, package roots, titles, stage names, BGM and skies.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import {
  buySide, bySideChapter, canEnterSide, isSideLevel, restoreSideProgress, SIDE_CHAPTER_DEFS, SIDE_CHAPTER_LIST, SIDE_UNLOCK_KEYS,
  SIDE_UNLOCK_PRICE, sideChapter, sideChapterForLevel, sideSky, sideStageIds,
} from "../minigame/src/core/sideChapters.ts";
import { localWalletDay } from "../minigame/src/core/starWallet.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { createWorld, stepWorld } from "../minigame/src/core/world.ts";
import * as side1 from "../minigame/src/side1/index.ts";
import * as side2 from "../minigame/src/side2/index.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { loadSideModule } = await import("../minigame/src/platform/side.ts");
const { drawSideMenu } = await import("../minigame/src/scenes/side.ts");
Reflect.deleteProperty(globalThis, "wx");

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: SIDE_UNLOCK_PRICE, day: localWalletDay(), bankedToday: 0, adBonusToday: 0 };

test("every chapter row owns disjoint ids, its own unlock key, package and music", () => {
  const releaseChapters = SIDE_CHAPTER_DEFS.filter(def => !("devOnly" in def && def.devOnly));
  assert.deepEqual(releaseChapters.map(def => def.chapter), [1, 2, 3]);
  assert.deepEqual([...SIDE_CHAPTER_LIST], [1, 2, 3, 4]);
  assert.deepEqual(SIDE_CHAPTER_DEFS.filter(def => "devOnly" in def && def.devOnly).map(def => def.chapter), [4]);
  const ids = SIDE_CHAPTER_DEFS.flatMap(def => [...def.ids]);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...SIDE_UNLOCK_KEYS], ["sideUnlocked", "side2Unlocked", "side3Unlocked"]);
  const game = JSON.parse(readFileSync(new URL("game.json", root), "utf8")) as { subpackages: { name: string; root: string }[] };
  for (const def of SIDE_CHAPTER_DEFS) {
    const devOnly = "devOnly" in def && def.devOnly === true;
    assert.ok(game.subpackages.some(entry => entry.name === def.packageName && entry.root === def.root), def.root);
    assert.equal(def.stageNames.length, def.ids.length);
    assert.equal(sideChapterForLevel(def.ids[0]), def.chapter);
    assert.ok(isSideLevel(def.ids.at(-1)!));
    assert.deepEqual(sideStageIds(def.chapter), def.ids);
    if (!devOnly) {
      assert.ok("music" in def && typeof def.music === "string", `chapter ${def.chapter} must declare music`);
      assert.ok(readFileSync(new URL(`${def.root}/bgm_${def.music}.mp3`, root)).length > 0);
      assert.ok("atlas" in def.art && typeof def.art.atlas === "string", `chapter ${def.chapter} must declare atlas`);
      const atlas = JSON.parse(readFileSync(new URL(`${def.root}/${def.art.atlas}.json`, root), "utf8"));
      for (const frame of def.art.requiredFrames) assert.ok(atlas.frames[frame], `${def.root} ${frame}`);
    } else {
      const entry = sideChapter(def.chapter);
      if (entry.music) assert.ok(readFileSync(new URL(`${entry.root}/bgm_${entry.music}.mp3`, root)).length > 0);
      if (entry.art.atlas) {
        const atlas = JSON.parse(readFileSync(new URL(`${entry.root}/${entry.art.atlas}.json`, root), "utf8"));
        for (const frame of entry.art.requiredFrames ?? []) assert.ok(atlas.frames[frame], `${entry.root} ${frame}`);
      }
    }
    for (const [, file] of def.art.backgrounds) assert.ok(readFileSync(new URL(`${def.root}/${file}`, root)).length > 0);
  }
  assert.equal(sideChapterForLevel(24), null);
});

test("gates, purchase and per-chapter values come from the table", () => {
  for (const def of SIDE_CHAPTER_DEFS) {
    const devOnly = "devOnly" in def && def.devOnly === true;
    if (!devOnly) {
      assert.ok("mainlineGate" in def && typeof def.mainlineGate === "number", `chapter ${def.chapter} must declare mainlineGate`);
      assert.ok("unlockKey" in def && typeof def.unlockKey === "string", `chapter ${def.chapter} must declare unlockKey`);
      const locked = restoreProgress({ [def.mainlineGate]: { unlocked: true } });
      assert.equal(canEnterSide(def.chapter, locked, false), false);
      assert.equal(canEnterSide(def.chapter, restoreProgress({ [def.mainlineGate]: { cleared: true } }), false), true);
      assert.equal(canEnterSide(def.chapter, locked, true), true);
      assert.deepEqual(buySide(def.chapter, wallet, false), { wallet: { ...wallet, balance: 0 }, [def.unlockKey]: true });
      assert.equal(buySide(def.chapter, { ...wallet, balance: SIDE_UNLOCK_PRICE - 1 }, false), null);
      assert.equal(buySide(def.chapter, wallet, true), null);
    }
  }
  assert.equal(sideChapter(4).unlockKey, undefined);
  assert.equal(buySide(4, wallet, false), null);
  assert.deepEqual(bySideChapter(chapter => chapter * 10), { 1: 10, 2: 20, 3: 30, 4: 40 });
});

test("stage skies follow the background list and later stages reuse the last one", () => {
  assert.deepEqual([1, 2, 3, 4].map(stage => sideSky(1, stage)), ["weather", "weatherSun", "weatherStorm", "weatherStorm"]);
  assert.deepEqual([1, 4].map(stage => sideSky(2, stage)), ["flip", "flip"]);
  assert.deepEqual([1, 4].map(stage => sideSky(3, stage)), ["portal", "portal"]);
  assert.equal(sideSky(1), "weatherStorm"); // story banner image
});

test("every chapter ships the same module shape and loads it with require() from its package", () => {
  const load = (chapter: 1 | 2 | 3) => {
    const def = sideChapter(chapter);
    const module = { exports: {} as Record<string, unknown> };
    new Function("module", "exports", readFileSync(new URL(`${def.root}/${def.script}`, root), "utf8"))(module, module.exports);
    return module.exports;
  };
  const shape = (mod: object) => ["version", "bossClass", "attach"].map(key => typeof (mod as Record<string, unknown>)[key]);
  for (const chapter of [1, 2, 3] as const) assert.deepEqual(shape(load(chapter)), ["number", "function", "function"]);
  for (const chapter of [1, 2, 3] as const) assert.throws(() => loadSideModule(chapter), /模块加载失败/); // no require() here
});

test("side modules install weather and gravity flip exactly like the old createWorld/createFlipWorld calls", () => {
  const rows = [[52, 400, 0, -1], [52, 112, 0, -5]];
  const rain = createWorld(rows, () => 0, side1.bossClass({ kind: "climb" }));
  side1.attach(rain, { kind: "climb", weather: { mode: "rain" } });
  assert.equal(rain.weather?.options.mode, "rain");
  assert.equal(rain.arena, null);
  const boss = createWorld(rows, () => 0, side1.bossClass({ kind: "boss" }));
  assert.equal(boss.arena?.presentDuringClimb, false);
  const flip = createWorld(rows, () => 0, null);
  side2.attach(flip, { kind: "climb" });
  assert.equal(flip.player.flip?.direction, 1);
  stepWorld(flip, NO_INPUT);
});

test("the chapter page labels and titles come from the table", () => {
  for (const def of SIDE_CHAPTER_DEFS) {
    const labels: { text: string; x: number }[] = [];
    const ctx = canvasMock({ fillText: (line, x) => labels.push({ text: line, x }) });
    const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawSideMenu>[1];
    drawSideMenu(ctx, art, true, 0, restoreSideProgress({}, def.chapter), null, def.chapter);
    const meta = sideChapter(def.chapter);
    assert.ok(labels.some(label => label.text === (meta.menuTitle ?? meta.title)));
    const first = labels.find(label => label.text === `1 · ${def.stageNames[0]}`);
    assert.equal(first?.x, meta.stageLabel?.x ?? 243);
  }
});
