import assert from "node:assert/strict";
import test from "node:test";
import { fastForwardSettlement, scoreOnClear } from "../minigame/src/core/score.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {
  getStorageSync: () => { throw new Error("storage unavailable"); },
  setStorageSync: () => { throw new Error("storage unavailable"); },
  createInnerAudioContext: () => ({ src: "", play() {}, pause() {}, stop() {}, onEnded() {}, onError() {} }),
} });
const { actionAt, CONTROL_BUBBLE, drawControlPanel, drawLoading, drawMenu, MUSIC_BUBBLE, PAUSE_BUBBLE } =
  await import("../minigame/src/scenes/menu.ts");
const { drawLevelSelect } = await import("../minigame/src/scenes/levelSelect.ts");
const { drawEndlessResult } = await import("../minigame/src/scenes/endlessResult.ts");
const { drawWorld, HUD_RIGHT } = await import("../minigame/src/render/renderer.ts");
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { drawCharacterIntro } = await import("../minigame/src/render/characterIntro.ts");

const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
const recorder = () => {
  const labels: { label: string; x: number; y: number }[] = [], rects: number[][] = [];
  const ctx = canvasMock({ fillText: (label: string, x: number, y: number) => { labels.push({ label: String(label), x, y }); },
    fillRect: (...r: number[]) => { rects.push(r); } });
  return { ctx, labels, rects, has: (label: string) => labels.some(item => item.label === label) };
};
const art = { panel() {}, sprite() {}, background() {}, hasSprite: () => false } as never;

test("M2.8f G1/G9: failed or stalled Boss loads offer Back to Select; atlases-not-ready shows text", () => {
  assert.equal(actionAt("error", 384, 632, bubbles, false, true), "retry");
  assert.equal(actionAt("error", 384, 740, bubbles, false, true, null, "drag", false, false, true), "select");
  assert.equal(actionAt("error", 384, 740, bubbles, false, true), undefined); // B10 G22: main-asset failure has no Back
  assert.equal(actionAt("loading", 384, 740, bubbles, false), undefined);
  assert.equal(actionAt("loading", 384, 740, bubbles, false, false, null, "drag", false, false, true), "select");
  const sprites: string[] = [];
  drawLoading(canvasMock(), { sprite: (_: unknown, key: string) => sprites.push(key), hasSprite: () => true } as never, "loading", false, true);
  assert.ok(sprites.includes("txt_back_select"));
  const r = recorder();
  drawLoading(r.ctx, art, "loading");
  assert.ok(r.has("加载中…"));
});

test("M2.8f G2: the HUD time drops onto its own pill when the capsule covers it", () => {
  const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]], () => 0.5);
  for (const rightY of [HUD_RIGHT.y, 110]) {
    const r = recorder(), timeLabel = `${Math.floor(world.seconds / 60)}:${String(world.seconds % 60).padStart(2, "0")}`;
    drawWorld(r.ctx, art, world, 1, false, rightY);
    assert.equal(r.labels.find(item => item.label === timeLabel)?.y, rightY);
    assert.equal(r.rects.some(([x, y]) => x === HUD_RIGHT.x && y === rightY - HUD_RIGHT.half), rightY !== HUD_RIGHT.y);
  }
});

test("M2.8f G6/G13/G20/G25: copy, selected marks, endless pause layout and the control panel hint", () => {
  const score = scoreOnClear(0, 10, 100); fastForwardSettlement(score);
  const r = recorder();
  drawMenu(r.ctx, art, "clear", 0, { settlement: score, continuation: 2 }, "drag", false);
  assert.ok(r.labels.some(item => item.label.endsWith("可获 2 顶王冠")));
  const pause = recorder();
  drawMenu(pause.ctx, art, "paused", 0, null, "drag", false, "easy");
  const marks = pause.labels.filter(item => item.label === "●");
  assert.equal(marks.length, 2); // operation scheme + difficulty
  assert.ok(marks.some(mark => mark.x === pause.labels.find(item => item.label === "简单")!.x));
  for (const endless of [false, true]) {
    const shift = endless ? 95 : 0;
    assert.equal(actionAt("paused", 384, 735 - shift, bubbles, false, false, null, "drag", endless), "retry");
    assert.equal(actionAt("paused", 384, 849 - shift, bubbles, false, false, null, "drag", endless), "title");
  }
  const panel = recorder();
  drawControlPanel(panel.ctx, art, "drag", false, "mid");
  assert.ok(panel.has("点面板外关闭"));
});

test("M2.8f G12: blank taps inside the control panel are swallowed; outside taps close it", () => {
  assert.equal(actionAt("title", 384, 345, bubbles, true), undefined); // panel title
  assert.equal(actionAt("title", 160, 724, bubbles, true, false, null, "drag"), undefined); // 「灵敏度」 label
  assert.equal(actionAt("title", 384, 900, bubbles, true), "closeControls");
  assert.equal(actionAt("title", 60, 400, bubbles, true), "closeControls");
});

test("M2.8f G8/G11: locked levels name their unlock stage, and dim layers cover the whole tall view", () => {
  const progress = restoreProgress({});
  const selection = { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null,
    lockedCharacterHint: null, lockedLevelHint: 3 };
  const r = recorder();
  drawLevelSelect(r.ctx, art, selection, progress, restoreCharacters(progress), false);
  assert.ok(r.has("通过 1-2 解锁"));
  // Boss never blocks mainline: locked 2-1 (id=4) points to 1-2, not 1-3 Boss
  const r2 = recorder();
  drawLevelSelect(r2.ctx, art, { ...selection, page: 1, lockedLevelHint: 4 }, progress, restoreCharacters(progress), false);
  assert.ok(r2.has("通过 1-2 解锁"));
  const dim = recorder();
  drawLevelSelect(dim.ctx, art, { ...selection, showFinalRequirements: true }, progress, restoreCharacters(progress), false);
  assert.ok(dim.rects.some(([x, y, w, h]) => x <= -300 && y <= -300 && x + w >= 1068 && y + h >= 1324));
  const intro = recorder();
  drawCharacterIntro(intro.ctx, art, { seen: [true, true, true, true], open: 1 }, true);
  assert.ok(intro.rects.some(([x, y, w, h]) => x <= -300 && y <= -300 && x + w >= 1068 && y + h >= 1324));
});

test("M2.8f G18/G26: endless results show the standing best; broken storage never breaks audio settings", () => {
  const r = recorder();
  drawEndlessResult(r.ctx, art, { score: 900, height: 40, medals: 3, seed: 1 } as never, false, { score: 1200, height: 55 });
  assert.ok(r.has("本局未刷新纪录 · 最佳 1200 分 / 55 米"));
  const audio = createAudio();
  assert.equal(audio.bgmEnabled, false);
  assert.equal(audio.sfxEnabled, true);
  assert.doesNotThrow(() => { audio.toggleBgm(); audio.toggleSfx(); });
});
