import assert from "node:assert/strict";
import test from "node:test";
import { restoreCharacters, selectCharacter, unlockCharacter } from "../minigame/src/core/characterProgress.ts";
import { CHARACTER } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";

const values = new Map<string, unknown>();
Object.defineProperty(globalThis, "wx", {
  value: {
    getStorageSync: (key: string) => values.get(key),
    setStorageSync: (key: string, value: unknown) => values.set(key, structuredClone(value)),
  },
  configurable: true,
});
const { loadCharacters, saveCharacters } = await import("../minigame/src/platform/storage.ts");
Reflect.deleteProperty(globalThis, "wx");

test("the three Boss clears unlock their own character exactly once", () => {
  const roster = restoreCharacters(restoreProgress());
  assert.deepEqual(roster, { character: CHARACTER.white, unlockedCharacters: [true, false, false, false, false] });
  assert.equal(unlockCharacter(roster, 2), undefined);
  for (const [level, id] of [[3, CHARACTER.pink], [12, CHARACTER.lazy], [21, CHARACTER.egg]] as const) {
    assert.equal(unlockCharacter(roster, level), id);
    assert.equal(unlockCharacter(roster, level), undefined);
  }
  assert.deepEqual(roster.unlockedCharacters, [true, true, true, true, false]);
  assert.equal(roster.character, CHARACTER.white);
});

test("older campaign saves restore the unlocks for the stages actually cleared", () => {
  const old = restoreProgress({ 3: { cleared: true }, 12: { unlocked: true }, 21: { collected: true } });
  assert.deepEqual(restoreCharacters(old), { character: CHARACTER.white, unlockedCharacters: [true, true, false, true, false] });
  assert.deepEqual(restoreCharacters(old, CHARACTER.lazy, [false, false, false, false]),
    { character: CHARACTER.white, unlockedCharacters: [true, true, false, true, false] });
  assert.deepEqual(restoreCharacters(old, CHARACTER.egg, [false, false, false, false]),
    { character: CHARACTER.egg, unlockedCharacters: [true, true, false, true, false] });
});

test("the selected unlocked character and permanent unlocks round-trip through WeChat storage", () => {
  const progress = restoreProgress();
  const roster = loadCharacters(progress);
  assert.equal(selectCharacter(roster, CHARACTER.lazy), false);
  assert.equal(roster.character, CHARACTER.white);
  assert.equal(unlockCharacter(roster, 12), CHARACTER.lazy);
  assert.equal(selectCharacter(roster, CHARACTER.lazy), true);
  saveCharacters(roster);
  assert.equal(values.get("character"), CHARACTER.lazy);
  assert.deepEqual(values.get("unlockedCharacters"), [true, false, true, false, false]);
  assert.deepEqual(loadCharacters(progress), roster);
});
