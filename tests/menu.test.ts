import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, INITIAL_SECONDS } from "../minigame/src/core/constants.ts";
import { FINAL_LEVEL_ID, recordClear, restoreProgress } from "../minigame/src/core/progress.ts";
import type { CampaignProgress } from "../minigame/src/core/progress.ts";
import { advanceSettlement, fastForwardSettlement, isScoreRolling, scoreOnClear, shownCrowns } from "../minigame/src/core/score.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import type { ClearMenu, Scene } from "../minigame/src/scenes/menu.ts";

// Menu tests inspect actions and drawing calls without a WeChat runtime or a canvas.
Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { actionAt, clearContinuation, drawControlPanel, drawMenu, MUSIC_BUBBLE, CONTROL_BUBBLE, PAUSE_BUBBLE } =
  await import("../minigame/src/scenes/menu.ts");
const { selectActionAt } = await import("../minigame/src/scenes/levelSelect.ts");
Reflect.deleteProperty(globalThis, "wx");
const bubbles = { music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, pause: PAUSE_BUBBLE };

test("title controls and pause render selectable sensitivity levels only for drag", () => {
  for (const scene of ["title", "paused"] as const) {
    const controlsOpen = scene === "title";
    const labels: { label: string; x: number; y: number }[] = [];
    const panels: { x: number; y: number; key: string }[] = [];
    const ctx = {
      fillText: (label: string, x: number, y: number) => labels.push({ label, x, y }),
    } as unknown as CanvasRenderingContext2D;
    const art = {
      panel(_ctx: unknown, left: number, top: number, w: number, h: number, key: string) {
        panels.push({ x: left + w / 2, y: top + h / 2, key });
      },
      sprite() {},
    } as unknown as Artwork;

    for (const scheme of ["drag", "wheel"] as const) {
      labels.length = panels.length = 0;
      if (controlsOpen) drawControlPanel(ctx, art, scheme, true, "high");
      else drawMenu(ctx, art, scene, 0, null, scheme, true, "normal", "high");

      assert.equal(labels.some(({ label }) => label === "灵敏度："), scheme === "drag");
      for (const [label, action] of [["低", "low"], ["中", "mid"], ["高", "high"]] as const) {
        const option = labels.find(rendered => rendered.label === label);
        if (scheme === "wheel") {
          assert.equal(option, undefined);
          continue;
        }
        assert.ok(option);
        const { x, y } = option;
        assert.equal(actionAt(scene, x, y, bubbles, controlsOpen, false, null, "drag"), action);
        assert.notEqual(actionAt(scene, x, y, bubbles, controlsOpen, false, null, "wheel"), action);
        assert.equal(panels.find(panel => panel.x === x && panel.y === y)?.key,
          action === "high" ? "ui_btn_primary" : "ui_btn_secondary");
      }
    }
  }
});

function finishedMenu(level: number, progress: CampaignProgress): ClearMenu {
  const settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
  fastForwardSettlement(settlement);
  return { settlement, continuation: clearContinuation(level, progress) };
}

function tapClear(menu: ClearMenu, x?: number, y?: number) {
  const three = typeof menu.continuation === "number";
  return actionAt("clear", x ?? (three ? 384 : 538), y ?? (three ? x === undefined ? 730 : 832 : 780),
    bubbles, false, false, menu);
}

function menuDraws(scene: Scene, clear: ClearMenu | null) {
  const sprites: { key: string; x: number; y: number; height?: number }[] = [];
  const panels: { x: number; y: number; width: number; height: number }[] = [];
  const labels: string[] = [];
  const ctx = { fillText: (label: string) => labels.push(label) } as unknown as CanvasRenderingContext2D;
  const art = {
    panel(_ctx: unknown, x: number, y: number, width: number, height: number) {
      panels.push({ x, y, width, height });
    },
    sprite(_ctx: unknown, key: string, x: number, y: number, _width?: number, height?: number) {
      sprites.push({ key, x, y, height });
    },
  } as unknown as Artwork;
  drawMenu(ctx, art, scene, 0, clear, "drag", true);
  return { sprites, panels, labels };
}

test("a normal clear routes Next Level to the next unlocked id and makes Retry secondary", () => {
  const progress = restoreProgress();
  recordClear(progress, 1, scoreOnClear(0, 0, INITIAL_SECONDS));
  assert.equal(progress[2].unlocked, true);
  const menu = finishedMenu(1, progress);
  assert.equal(tapClear(menu), 2);
  assert.equal(tapClear(menu, 230), "retry");
  assert.equal(tapClear(menu, 538), "select");
  assert.deepEqual(menuDraws("clear", menu).sprites.filter(({ key }) => key.startsWith("ui_btn_")).map(({ key }) => key),
    ["ui_btn_primary", "ui_btn_secondary", "ui_btn_secondary"]);
});

test("stage 23 routes to stage 24 only when all previous stages have two crowns", () => {
  const progress = restoreProgress();
  for (let id = 1; id < FINAL_LEVEL_ID; id++) {
    recordClear(progress, id, scoreOnClear(0, id === 11 ? 49 : 50, INITIAL_SECONDS));
  }
  const locked = finishedMenu(23, progress);
  assert.equal(tapClear(locked), "selectFinalRequirements");
  assert.equal(menuDraws("clear", locked).sprites.filter(({ key }) => key.startsWith("ui_btn_")).length, 2);
  assert.ok(menuDraws("clear", locked).sprites.some(({ key }) => key === "txt_back_select"));
  recordClear(progress, 11, scoreOnClear(0, 50, INITIAL_SECONDS));
  const unlocked = finishedMenu(23, progress);
  assert.equal(tapClear(unlocked), 24);
  assert.ok(menuDraws("clear", unlocked).sprites.some(({ key }) => key === "txt_next_level"));
});

test("the last stage shows Back to Select with no requirements prompt", () => {
  const menu = finishedMenu(24, restoreProgress());
  assert.equal(tapClear(menu), "select");
  assert.equal(menuDraws("clear", menu).sprites.filter(({ key }) => key.startsWith("ui_btn_")).length, 2);
  assert.ok(menuDraws("clear", menu).sprites.some(({ key }) => key === "txt_back_select"));
});

test("tapping a clear button during either animation only fast-forwards the result", () => {
  for (const finishRolling of [false, true]) {
    const settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
    if (finishRolling) while (isScoreRolling(settlement)) advanceSettlement(settlement);
    const menu = { settlement, continuation: 2 };
    assert.equal(shownCrowns(settlement), 0);
    assert.equal(tapClear(menu), "skipSettlement");
    assert.equal(tapClear(menu, 230), "skipSettlement");
    assert.equal(tapClear(menu, 538), "skipSettlement");
    assert.equal(fastForwardSettlement(settlement), finishRolling ? null : "score_roll");
    assert.equal(tapClear(menu), 2);
    assert.equal(tapClear(menu, 230), "retry");
    assert.equal(tapClear(menu, 538), "select");
    assert.equal(tapClear(menu, 20, 20), undefined);
  }
});

test("the third-crown hint shows the settlement's time limit", () => {
  for (const [kind, time] of [["climb", 120], ["boss", 180]] as const) {
    const settlement = scoreOnClear(0, 50, INITIAL_SECONDS - time - 1, kind);
    fastForwardSettlement(settlement);
    assert.ok(menuDraws("clear", { settlement, continuation: 2 }).labels.includes(`再快一点，${time} 秒内过关`));
  }
});

test("game over draws the new prompt above Retry and Back to Select", () => {
  const { sprites } = menuDraws("gameover", null);
  const prompt = sprites.find(({ key }) => key === "txt_try_again");
  assert.ok(prompt);
  const buttons = sprites.filter(({ key }) => key.startsWith("ui_btn_"));
  assert.equal(buttons.length, 2);
  for (const button of buttons) assert.ok(button.y - button.height! / 2 > prompt.y + 42 / 2);
  assert.deepEqual(buttons.map(({ x, y }) => actionAt("gameover", x, y, bubbles, false)), ["retry", "select"]);
});

test("the four character slots route separately from stage taps", () => {
  const selection = {
    page: 0, unlockAll: false, showFinalRequirements: false, lockedCharacterHint: null, devCharacter: null,
  };
  for (const [index, id] of Object.values(CHARACTER).entries()) {
    assert.deepEqual(selectActionAt(selection, false, 138 + 164 * index, 134), { character: id });
  }
  assert.equal(selectActionAt(selection, false, 300, 470), 1);
  assert.equal(selectActionAt({ ...selection, showFinalRequirements: true }, false, 302, 134), undefined);
});

test("M3.9 Block 76: clear panel omits in-panel new friend block and keeps height 700 / 668 while buttons remain unchanged", () => {
  const settlement = scoreOnClear(0, 50, INITIAL_SECONDS);
  settlement.newFriend = CHARACTER.egg;
  const clear = { settlement, continuation: 22 };
  const spriteKeys = () => menuDraws("clear", clear).sprites.map(sprite => sprite.key);
  assert.equal(spriteKeys().includes("txt_new_friend_3"), false);
  while (isScoreRolling(settlement)) advanceSettlement(settlement);
  assert.equal(spriteKeys().includes("txt_new_friend_3"), false);
  fastForwardSettlement(settlement);
  const { sprites, panels } = menuDraws("clear", clear);
  assert.equal(sprites.some(({ key }) => key === "ui_char_3" || key === "txt_new_friend_3"), false);
  assert.equal(panels[0].height, 700);
  const twoBtn = menuDraws("clear", { settlement, continuation: "select" });
  assert.equal(twoBtn.panels[0].height, 668);
  assert.equal(tapClear(clear), 22);
  assert.equal(tapClear(clear, 230), "retry");
});

test("wheel arrows follow the held auto direction or the manual entry direction", async () => {
  const { Joystick } = await import("../minigame/src/input/joystick.ts");
  const { drawJoystick } = await import("../minigame/src/render/renderer.ts");
  const { spawnPlayer } = await import("../minigame/src/core/player.ts");
  const stick = new Joystick();
  stick.start(1, 100, 100);
  stick.move(1, 55, 45);
  stick.move(1, 145, 45);
  const ctx = { globalAlpha: 1, save() {}, beginPath() {}, rect() {}, clip() {}, restore() {} };
  const bright: string[] = [];
  const art = { sprite(_: unknown, name: string) {
    if (name.startsWith("ui_joy_dir_") && ctx.globalAlpha === 1) bright.push(name);
  } } as unknown as Artwork;
  for (const auto of [true, false]) {
    bright.length = 0;
    drawJoystick(ctx as unknown as CanvasRenderingContext2D, art, stick, 0, 0, 300, spawnPlayer(64, 300), auto);
    assert.deepEqual(bright, [auto ? "ui_joy_dir_right" : "ui_joy_dir_left"]);
  }
});

test("three clear buttons fit both safe areas without overlapping score or crowns (M3.9 fixed panel height 700)", () => {
  const settlement = scoreOnClear(123, 50, INITIAL_SECONDS);
  settlement.newFriend = CHARACTER.pink;
  fastForwardSettlement(settlement);
  const clear = { settlement, continuation: 4, friendLine: "粉粉团：我也来帮忙啦！" };
  const { sprites, panels } = menuDraws("clear", clear);
  assert.equal(panels[0].height, 700);
  assert.equal(sprites.some(s => s.key === "ui_char_1" || s.key === "txt_new_friend_1"), false);
  const buttons = sprites.filter(s => s.key.startsWith("ui_btn_"));
  assert.equal(buttons.length, 3);
  assert.deepEqual(buttons.map(b => actionAt("clear", b.x, b.y, bubbles, false, false, clear)), [4, "retry", "select"]);
  const buttonBoxes = buttons.map(b => ({ left: b.x - (b.x === 384 ? 334 : 254) / 2,
    top: b.y - b.height! / 2, right: b.x + (b.x === 384 ? 334 : 254) / 2, bottom: b.y + b.height! / 2 }));
  for (const [i, a] of buttonBoxes.entries()) for (const b of buttonBoxes.slice(i + 1)) {
    assert.ok(a.bottom < b.top || a.right < b.left || a.left > b.right);
  }
  const other = sprites.filter(s => !s.key.startsWith("ui_btn_") && !["txt_next_level", "txt_retry", "txt_back_select"].includes(s.key));
  for (const b of buttonBoxes) for (const s of other) {
    const halfHeight = s.key.startsWith("ui_crown") ? 24 : 24;
    assert.ok(s.y + halfHeight < b.top || s.y - halfHeight > b.bottom, s.key);
  }
  assert.ok(662 + 14 < buttonBoxes[0].top); // collection/time hint
  for (const height of [1334, 1624]) {
    const scale = Math.min(750 / 768, (height - 136) / 1024);
    const offsetY = Math.max(0, (height - 1024 * scale - 136) / 2);
    for (const b of [...buttonBoxes, { left: 61, right: 707, top: 207, bottom: 907 }]) {
      assert.ok(b.left * scale >= 0 && b.right * scale <= 750);
      assert.ok(offsetY + b.top * scale >= 0 && offsetY + b.bottom * scale <= height);
    }
  }
});
