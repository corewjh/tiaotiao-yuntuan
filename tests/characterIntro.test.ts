import assert from "node:assert/strict";
import test from "node:test";
import { canvasMock } from "./helpers/canvas.ts";
import { restoreCharacters, selectCharacter } from "../minigame/src/core/characterProgress.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
const storage = new Map<string, unknown>();
Object.defineProperty(globalThis, "wx", { configurable: true, value: {
  getStorageSync: (key: string) => storage.get(key),
  setStorageSync: (key: string, value: unknown) => storage.set(key, structuredClone(value)),
} });
const { CHARACTER_INTRO_KEY, characterIntroTap, closeCharacterIntroOutside, loadCharacterIntro, restoreCharIntroSeen } =
  await import("../minigame/src/scenes/characterIntro.ts");
const { drawCharacterIntro } = await import("../minigame/src/render/characterIntro.ts");
Reflect.deleteProperty(globalThis, "wx");

test("intro records migrate old/malformed saves to four booleans and survive storage round trips", () => {
  for (const saved of [undefined, null, "true", {}, [1, "true", null, undefined]]) {
    assert.deepEqual(restoreCharIntroSeen(saved), [false, false, false, false]);
  }
  storage.clear();
  const intro = loadCharacterIntro();
  assert.equal(characterIntroTap(intro, 1, 0, true), true);
  assert.equal(intro.open, 1);
  assert.deepEqual(storage.get(CHARACTER_INTRO_KEY), [false, true, false, false]);
  const restored = loadCharacterIntro();
  assert.deepEqual(restored.seen, intro.seen);
  assert.equal(characterIntroTap(restored, 1, 0, true), true);
  assert.equal(restored.open, null);
  assert.equal(characterIntroTap(restored, 1, 1, true), false);
  assert.equal(restored.open, 1);
});

test("locked portraits open the skill card without switching or changing unlocks", () => {
  const roster = restoreCharacters(restoreProgress());
  const before = structuredClone(roster);
  const intro = { seen: [false, false, false, false], open: null };
  if (characterIntroTap(intro, 3, roster.character, roster.unlockedCharacters[3])) selectCharacter(roster, 3);
  assert.equal(intro.open, 3);
  assert.deepEqual(roster, before);
  assert.equal(closeCharacterIntroOutside(intro, 384, 500), true);
  assert.equal(intro.open, 3);
  assert.equal(closeCharacterIntroOutside(intro, 20, 20), true);
  assert.equal(intro.open, null);
  assert.equal(closeCharacterIntroOutside(intro, 20, 20), false);
});

test("the card shows the portrait, exact skill copy, activation line and locked requirement", () => {
  const labels: string[] = [], sprites: string[] = [];
  const ctx = canvasMock({ fillText: line => { labels.push(String(line)); } });
  const art = { panel() {}, sprite(_: unknown, key: string) { sprites.push(key); } } as never;
  for (const id of [0, 1, 2, 3] as const) {
    labels.length = sprites.length = 0;
    drawCharacterIntro(ctx, art, { seen: [], open: id }, id === 0);
    assert.ok(sprites.includes(`ui_char_${id}`));
    assert.ok(sprites.includes(`txt_char_name_${id}`));
    assert.equal(sprites.includes(`txt_char_unlock_${id}`), id !== 0);
    assert.ok(labels.includes("吃到无敌光球后生效"));
  }
  assert.ok(labels.includes("无敌时自动放光弹，"));
  assert.ok(labels.includes("击飞屏幕里的敌人"));
});
