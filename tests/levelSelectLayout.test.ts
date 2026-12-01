import assert from "node:assert/strict";
import test from "node:test";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { createSkinPack } from "../minigame/src/skins/index.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", {
  configurable: true,
  writable: true,
  value: {
    getStorageSync: () => undefined,
    setStorageSync() {},
  },
});

const { DESIGN_HEIGHT } = await import("../minigame/src/render/artwork.ts");
const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
const { drawLevelSelect, selectActionAt, selectLayout } = await import("../minigame/src/scenes/levelSelect.ts");

test("level select compact layout expands skin bar cleanly within DESIGN_HEIGHT without overlap", () => {
  for (const viewBottom of [DESIGN_HEIGHT, 1160]) {
    const L = selectLayout(viewBottom);
    assert.ok(L.skinBar.h >= 78, `skinBar height ${L.skinBar.h} should clear 44px 9-slice border`);
    assert.ok(L.skinBar.y > L.charY + 106, "skinBar sits below character cards");
    assert.ok(L.thumb.y > L.skinBar.y + L.skinBar.h, "thumbnail sits below skinBar");
    assert.ok(L.cardY > L.thumb.y + L.thumb.h, "level cards sit below thumbnail");
    const lastCardBottom = L.cardY + L.cardStep * 2 + L.cardH;
    assert.ok(L.side.y > lastCardBottom, "bottom buttons sit below level cards");
    assert.ok(L.unlock.y > L.side.y + L.side.h, "dev unlock sits below bottom buttons");
    assert.ok(L.unlock.y + L.unlock.h <= DESIGN_HEIGHT, "entire compact layout fits inside DESIGN_HEIGHT");
  }
});

test("level select tall-screen layout expands skin bar, thumbnail, gaps and keeps hit-test parity", () => {
  const tallBottom = 1464;
  const compact = selectLayout(1160);
  const tall = selectLayout(tallBottom);
  assert.ok(tall.skinBar.h >= 82 && tall.skinBar.h > compact.skinBar.h);
  assert.ok(tall.thumb.h >= 190 && tall.thumb.h > compact.thumb.h);
  assert.ok(tall.skinBar.y - (tall.charY + 106) >= 20, "generous gap above skinBar on tall phone");
  assert.ok(tall.thumb.y - (tall.skinBar.y + tall.skinBar.h) >= 24, "generous gap below skinBar on tall phone");
  assert.ok(tall.unlock.y + tall.unlock.h <= tallBottom - 120, "keeps bottom sky margin for clouds and island");
  assert.ok(tall.side.y > compact.side.y + 150, "uses lower tall-screen space cleanly");

  const sel = { page: 1, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
  const mid = (box: { x: number; y: number; w: number; h: number }) => [box.x + box.w / 2, box.y + box.h / 2] as const;
  assert.deepEqual(selectActionAt(sel, true, tall.skinBar.x + 40, tall.skinBar.y + tall.skinBar.h / 2, false, false, tallBottom), { skin: -1 });
  assert.deepEqual(selectActionAt(sel, true, tall.skinBar.x + tall.skinBar.w - 40, tall.skinBar.y + tall.skinBar.h / 2, false, false, tallBottom), { skin: 1 });
  assert.equal(selectActionAt(sel, true, ...mid(tall.prev), false, false, tallBottom), "previous");
  assert.equal(selectActionAt(sel, true, ...mid(tall.next), false, false, tallBottom), "next");
  assert.equal(selectActionAt(sel, true, 384, tall.cardY + tall.cardH / 2, false, false, tallBottom), 4);
  assert.equal(selectActionAt(sel, true, ...mid(tall.side), false, false, tallBottom), "side");
  assert.equal(selectActionAt(sel, true, ...mid(tall.back), false, false, tallBottom), "title");
  assert.equal(selectActionAt(sel, true, ...mid(tall.ach), false, false, tallBottom), "achievements");
  assert.equal(selectActionAt(sel, true, ...mid(tall.shop), false, false, tallBottom), "shop");
  assert.equal(selectActionAt(sel, true, ...mid(tall.unlock), false, false, tallBottom), "unlockAll");
});

test("drawSkinBar centers legible two-line text inside roomy bar and drawLevelSelect tracks achBadge on tall screens", () => {
  const texts: Array<{ label: string; x: number; y: number; font: string }> = [];
  const arcs: Array<{ x: number; y: number }> = [];
  const ctx = canvasMock({
    fillText(label: string, x: number, y: number) {
      texts.push({ label, x, y, font: String((this as unknown as { font: string }).font) });
    },
    arc(x: number, y: number) { arcs.push({ x, y }); },
  });
  const art = {
    panel() {},
    sprite() {},
    background() {},
    hasSprite: () => false,
  };
  const pack = createSkinPack();
  setSkinPackForTest(pack);
  try {
    const tallBottom = 1464;
    const L = selectLayout(tallBottom);
    const sel = { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
    const progress = restoreProgress(undefined);
    drawLevelSelect(ctx, art as never, sel, progress, restoreCharacters(progress), true, {
      skin: { equip: { skins: { 0: "palette-white" } }, owned: ["palette-white"] },
      achBadge: true,
      viewBottom: tallBottom,
    });
    const title = texts.find(t => t.label.startsWith("皮肤："));
    const desc = texts.find(t => t.label.includes("无敌"));
    const leftArrow = texts.find(t => t.label === "‹" && Math.abs(t.y - (L.skinBar.y + L.skinBar.h / 2)) < 2);
    assert.ok(title && desc && leftArrow, "draws skin title, skill desc, and switch arrows");
    assert.ok(title.font.includes("24px") && desc.font.includes("20px"), "uses roomy legible font sizes");
    assert.ok(title.y - L.skinBar.y >= 24 && (L.skinBar.y + L.skinBar.h) - desc.y >= 22, "text stays well clear of 9-slice border");
    assert.ok(desc.y - title.y >= 24, "clean vertical separation between skin title and skill description");
    assert.ok(arcs.some(a => a.x === L.ach.x + L.ach.w - 10 && a.y === L.ach.y + 10), "achBadge follows dynamic achievements button");
  } finally {
    setSkinPackForTest(null);
  }
});
