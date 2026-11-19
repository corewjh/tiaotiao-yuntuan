import assert from "node:assert/strict";
import test from "node:test";
import { advanceSettlement, fastForwardSettlement, isScoreRolling, scoreOnClear } from "../minigame/src/core/score.ts";
import { advanceResultFx, createResultFx, resultCrownsReady, RESULT_FX, skipResultFx } from "../minigame/src/scenes/resultFx.ts";

const played: string[] = [];
Object.defineProperty(globalThis, "wx", { configurable: true, value: {
  getStorageSync: () => false,
  createInnerAudioContext: () => ({ src: "", onEnded() {}, onError() {},
    play() { played.push(this.src); }, pause() {}, stop() {} }),
} });
const { createAudio } = await import("../minigame/src/platform/audio.ts");
const { crownScale, drawResultCrowns } = await import("../minigame/src/render/resultFx.ts");
const { actionAt, drawMenu, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("crowns start after score roll and emit one ascending pitch per crown at render-time intervals", () => {
  const score = scoreOnClear(100, 50, 300), fx = createResultFx();
  assert.deepEqual(advanceResultFx(fx, score, 500), []);
  while (isScoreRolling(score)) advanceSettlement(score);
  const snapshot = structuredClone(score);
  const audio = createAudio();
  for (const [elapsed, expected] of [[0, ["medal_1"]], [349, []], [1, ["medal_2"]], [350, ["medal_3"]]] as const) {
    const sounds = advanceResultFx(fx, score, elapsed);
    assert.deepEqual(sounds, expected);
    for (const sound of sounds) audio.play(sound);
  }
  assert.deepEqual(played, ["audio/sfx_medal_1.mp3", "audio/sfx_medal_2.mp3", "audio/sfx_medal_3.mp3"]);
  assert.equal(resultCrownsReady(fx, score), false);
  assert.deepEqual(advanceResultFx(fx, score, 350), []);
  assert.equal(resultCrownsReady(fx, score), true);
  assert.deepEqual(score, snapshot);
  assert.ok(crownScale(175) > 1);
  assert.equal(crownScale(RESULT_FX.crownInterval), 1);
});

test("fast-forward shows all final crowns without subsequent crown animation or sound", () => {
  const score = scoreOnClear(100, 50, 300), fx = createResultFx();
  const menu = { settlement: score, continuation: 2, fx };
  const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };
  const tap = () => actionAt("clear", 384, 730, bubbles, false, false, menu);
  assert.equal(tap(), "skipSettlement");
  fastForwardSettlement(score);
  skipResultFx(fx, score);
  assert.equal(tap(), 2);
  assert.deepEqual(advanceResultFx(fx, score, 10000), []);
  assert.equal(resultCrownsReady(fx, score), true);
});

test("new-friend copy waits for the render-time crowns, including after core reveal ticks have completed", () => {
  const score = scoreOnClear(100, 50, 300), fx = createResultFx();
  score.newFriend = 1;
  fastForwardSettlement(score);
  const sprites: string[] = [];
  const ctx = { fillText() {}, save() {}, restore() {} } as unknown as CanvasRenderingContext2D;
  const art = { panel() {}, sprite(_: unknown, key: string) { sprites.push(key); } } as never;
  const draw = () => {
    sprites.length = 0;
    drawMenu(ctx, art, "clear", 0, { settlement: score, continuation: 2, fx }, "drag", false);
  };
  draw();
  assert.ok(!sprites.includes("txt_new_friend_1"));
  advanceResultFx(fx, score, 0);
  advanceResultFx(fx, score, 1050);
  draw();
  assert.ok(sprites.includes("txt_new_friend_1"));
  const positions: string[] = [];
  const crownArt = { sprite(_: unknown, key: string) { positions.push(key); } } as never;
  drawResultCrowns(ctx, crownArt, fx, score, 384, 616);
  assert.equal(positions.filter(key => key === "ui_crown_on").length, 3);
});
