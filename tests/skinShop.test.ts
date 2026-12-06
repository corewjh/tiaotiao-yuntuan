// M3.11 Block 83: Character skins catalog, per-character equip, legacy palette migration, level-select switcher, subpkg_skins, and 5 KB cap.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { CHARACTER } from "../minigame/src/core/constants.ts";
import { restoreCharacters } from "../minigame/src/core/characterProgress.ts";
import { CROWN_MILESTONES } from "../minigame/src/core/crownMilestones.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import {
  COSMETICS,
  cosmeticPrice,
  equippedAppearance,
  equippedSkinFor,
  findCosmetic,
  restoreShopEquip,
  toggleCosmetic,
} from "../minigame/src/core/shop.ts";
import { characterSkinOptions, createSkinPack, cycleCharacterSkin } from "../minigame/src/skins/index.ts";
import { SKIN_KIND_LABEL, SKIN_META } from "../minigame/src/skins/meta.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", {
  configurable: true,
  writable: true,
  value: {
    getStorageSync: () => undefined,
    setStorageSync() {},
  },
});

const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
const { drawLevelSelect, selectActionAt, SKIN_BAR } = await import("../minigame/src/scenes/levelSelect.ts");
const { drawShop, lockedSkinChar, shopActionAt } = await import("../minigame/src/scenes/shop.ts");

test("M3.11 / M3.14 / M3.15: 10 paid skins (5×1500 + 5×1800) + 72-crown 王冠皮肤 keeps original powers", () => {
  assert.equal(SKIN_KIND_LABEL, "人物皮肤");
  const skins = COSMETICS.filter(c => c.kind === "skin");
  assert.equal(skins.length, 11);

  const paid = skins.filter(s => s.crowns === undefined);
  assert.deepEqual(
    paid.map(s => [s.character, s.name, cosmeticPrice(s), SKIN_META[s.id]?.shortName]),
    [
      [CHARACTER.white, "小白团 · 晴空飞行员", 1500, "御风滑翔"],
      [CHARACTER.white, "小白团 · 星尘魔法师", 1800, "星尘四段跳"],
      [CHARACTER.pink, "粉粉团 · 葡萄舞者", 1500, "紫花冲击波"],
      [CHARACTER.pink, "粉粉团 · 樱花忍者", 1800, "樱影疾冲"],
      [CHARACTER.lazy, "懒懒团 · 薄荷睡衣", 1500, "薄荷泡泡盾"],
      [CHARACTER.lazy, "懒懒团 · 奶茶暖冬", 1800, "暖冬慢享"],
      [CHARACTER.egg, "蛋蛋团 · 蜜桃派对", 1500, "三向散花弹"],
      [CHARACTER.egg, "蛋蛋团 · 机甲小鸡", 1800, "双星轨道球"],
      [CHARACTER.amen, "阿闷 · 晴后彩虹", 1500, "彩虹光幕"],
      [CHARACTER.amen, "阿闷 · 雷雨小霸王", 1800, "落雷天罚"],
    ],
  );
  for (const s of skins) {
    const meta = SKIN_META[s.id];
    assert.ok(meta, `missing SKIN_META for ${s.id}`);
    assert.ok(meta.skillDesc.length > 0 && meta.skillDesc.length <= 16, `skillDesc too long: ${meta.skillDesc}`);
    assert.ok(meta.passiveDesc.length > 0 && meta.invDesc.length > 0);
  }

  const m72 = CROWN_MILESTONES.find(m => m.crowns === 72)!;
  assert.equal(m72.label, "王冠皮肤");
  const crown = findCosmetic(m72.id)!;
  assert.equal(crown.kind, "skin");
  assert.equal(crown.name, "王冠皮肤");
  assert.equal(crown.character, undefined, "crown skin works on all 4 characters");
  assert.equal(SKIN_META[crown.id].shortName, "", "crown skin keeps original character power");
});

test("M3.11 Block 83: per-character equip, legacy palette save migration, level-select switcher, and CJS subpkg_skins", () => {
  const owned = ["palette-white", "palette-pink", "crown-palette"];

  // Legacy single-slot palette-pink migrates to character 1 (pink) only
  const migPink = restoreShopEquip({ palette: "palette-pink" }, owned);
  assert.deepEqual(migPink, { skins: { 1: "palette-pink" } });

  // Legacy crown-palette migrates to all 5 characters
  const migCrown = restoreShopEquip({ palette: "crown-palette" }, owned);
  assert.deepEqual(migCrown, { skins: { 0: "crown-palette", 1: "crown-palette", 2: "crown-palette", 3: "crown-palette", 4: "crown-palette" } });

  // Each character equips independently without clobbering others
  let equip = toggleCosmetic({}, owned, "palette-white", CHARACTER.white)!;
  equip = toggleCosmetic(equip, owned, "palette-pink", CHARACTER.white)!;
  equip = toggleCosmetic(equip, owned, "crown-palette", CHARACTER.egg)!;
  assert.equal(equippedSkinFor(equip, CHARACTER.white)?.id, "palette-white");
  assert.equal(equippedSkinFor(equip, CHARACTER.pink)?.id, "palette-pink");
  assert.equal(equippedSkinFor(equip, CHARACTER.lazy), undefined);
  assert.equal(equippedSkinFor(equip, CHARACTER.egg)?.id, "crown-palette");
  assert.equal(equippedAppearance(equip).skins?.[CHARACTER.pink]?.id, "palette-pink");

  // Default skin is always first option and cycling wraps cleanly: default -> palette-white -> crown-palette -> default
  assert.deepEqual(characterSkinOptions(CHARACTER.white, owned).map(o => o?.id ?? null), [null, "palette-white", "crown-palette"]);
  let cycled = cycleCharacterSkin({}, owned, CHARACTER.white, 1)!;
  assert.equal(equippedSkinFor(cycled, CHARACTER.white)?.id, "palette-white");
  cycled = cycleCharacterSkin(cycled, owned, CHARACTER.white, 1)!;
  assert.equal(equippedSkinFor(cycled, CHARACTER.white)?.id, "crown-palette");
  cycled = cycleCharacterSkin(cycled, owned, CHARACTER.white, 1)!;
  assert.equal(equippedSkinFor(cycled, CHARACTER.white), undefined);

  // Level-select skin bar hit test & labels + shop skin labels via subpkg_skins pack
  setSkinPackForTest(createSkinPack());
  try {
    const sel = { page: 0, unlockAll: false, showFinalRequirements: false, devCharacter: null, lockedCharacterHint: null };
    assert.deepEqual(selectActionAt(sel, false, SKIN_BAR.x + 40, SKIN_BAR.y + 20), { skin: -1 });
    assert.deepEqual(selectActionAt(sel, false, SKIN_BAR.x + SKIN_BAR.w - 40, SKIN_BAR.y + 20), { skin: 1 });

    const labels: string[] = [];
    const ctx = canvasMock({ fillText: t => { labels.push(String(t)); } });
    const art = { panel() {}, sprite() {}, background() {}, hasSprite: () => false } as never;
    const progress = restoreProgress();
    drawLevelSelect(ctx, art, sel, progress, restoreCharacters(progress), false, { skin: { equip, owned } });
    assert.ok(labels.includes("皮肤：小白团 · 晴空飞行员"));
    assert.ok(labels.includes("轻降缓冲 · 无敌御风冲刺"));

    const shopLabels: string[] = [];
    drawShop(canvasMock({ fillText: t => { shopLabels.push(String(t)); } }), art, { tab: "cosmetics", page: 0 }, {
      balance: 5000, owned, equip, items: { starter: 0, reroll: 0 }, character: CHARACTER.white,
    });
    assert.ok(shopLabels.includes("小白团 · 晴空飞行员"));
    assert.ok(shopLabels.includes("轻降缓冲 · 无敌御风冲刺"));
    assert.ok(!shopLabels.includes("人物皮肤"), "shop skin card omits top-left category label");
    assert.ok(!shopLabels.includes("+10000 币"), "dev coin button hidden in release mode");
    assert.equal(shopActionAt({ tab: "cosmetics", page: 0 }, 620, 860, false), undefined);

    // Dev/trial mode exposes +10000 币 test button in shop bottom bar
    const devLabels: string[] = [];
    drawShop(canvasMock({ fillText: t => { devLabels.push(String(t)); } }), art, { tab: "cosmetics", page: 0 }, {
      balance: 100, owned: [], equip: {}, items: { starter: 0, reroll: 0 }, character: CHARACTER.white, dev: true,
    });
    assert.ok(devLabels.includes("+10000 币"), "dev coin button visible in dev/trial mode");
    assert.deepEqual(shopActionAt({ tab: "cosmetics", page: 0 }, 620, 860, true), { type: "devCoins" });

    // Locked characters' skins can be previewed in shop but show locked label instead of price
    const lockedLabels: string[] = [];
    const onlyWhite = [true, false, false, false, false];
    drawShop(canvasMock({ fillText: t => { lockedLabels.push(String(t)); } }), art, { tab: "cosmetics", page: 0 }, {
      balance: 9999, owned: [], equip: {}, items: { starter: 0, reroll: 0 }, character: CHARACTER.white,
      unlockedCharacters: onlyWhite,
    });
    assert.ok(lockedLabels.includes("粉粉团 · 葡萄舞者"), "locked character skin still previews");
    assert.ok(lockedLabels.includes("先解锁 粉粉团"), "locked character skin shows unlock requirement instead of buy button");
    assert.ok(lockedLabels.includes("先解锁 懒懒团"), "locked lazy skin shows unlock requirement");
    assert.equal(lockedSkinChar(findCosmetic("palette-pink")!, onlyWhite), CHARACTER.pink);
    assert.equal(lockedSkinChar(findCosmetic("palette-white")!, onlyWhite), null);
    assert.equal(lockedSkinChar(findCosmetic("trail-sakura")!, onlyWhite), null);
  } finally {
    setSkinPackForTest(null);
  }

  // Compiled CJS bundle minigame/subpkg_skins/game.js loads cleanly
  const code = readFileSync(new URL("../minigame/subpkg_skins/game.js", import.meta.url), "utf8");
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createSkinPack, "function");
});

test("M3.11+ main-package budget: minigame/game.js delta vs post-PR#57 baseline (700,791 B) stays <= 5,120 B", () => {
  // Rolling check tracks launch-prep changes against main 3c31577 (700,791 B) with standard 5 KB (5,120 B) cap.
  const BASELINE_GAME_JS = 700791;
  const current = statSync(new URL("../minigame/game.js", import.meta.url)).size;
  const delta = current - BASELINE_GAME_JS;
  assert.ok(delta <= 5 * 1024, `main game.js delta ${delta} B exceeds 5,120 B budget (baseline ${BASELINE_GAME_JS}, now ${current})`);
});
