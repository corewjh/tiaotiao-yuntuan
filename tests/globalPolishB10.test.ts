import assert from "node:assert/strict";
import test from "node:test";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { canvasMock } from "./helpers/canvas.ts";

test("M2.8f G14/G23: a 1.4x pause touch radius, and plain best-score digits on level select", async () => {
  Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
  try {
    const { actionAt, CONTROL_BUBBLE, MUSIC_BUBBLE, PAUSE_BUBBLE, PAUSE_TOUCH_SCALE } = await import("../minigame/src/scenes/menu.ts");
    const { drawLevelSelect } = await import("../minigame/src/scenes/levelSelect.ts");
    const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
    const reach = PAUSE_BUBBLE.size / 2 * PAUSE_TOUCH_SCALE;
    assert.equal(actionAt("playing", PAUSE_BUBBLE.x + reach - 1, PAUSE_BUBBLE.y, bubbles, false), "pause");
    assert.equal(actionAt("playing", PAUSE_BUBBLE.x + reach + 1, PAUSE_BUBBLE.y, bubbles, false), undefined);
    const labels: string[] = [];
    const progress = restoreProgress({ 1: { cleared: true, bestScore: 123456 } });
    drawLevelSelect(canvasMock({ fillText: (label: string) => { labels.push(String(label)); } }),
      { panel() {}, sprite() {}, background() {}, hasSprite: () => false } as never,
      { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null },
      progress, restoreCharacters(progress), false);
    assert.ok(labels.includes("123456"));
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
