import assert from "node:assert/strict";
import test from "node:test";
import { restoreCharacters, selectCharacter, unlockCharacter } from "../minigame/src/core/characterProgress.ts";
import { CHARACTER } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import { buyCharacter, buyCosmetic, buyShopItem, CHARACTER_UNLOCK_PRICE, COSMETICS, cosmeticPrice, equippedAppearance,
  findCosmetic, restoreShopEquip, restoreShopItems, SHOP_ITEMS, STARTING_PERKS, toggleCosmetic } from "../minigame/src/core/shop.ts";

const trailPrice = cosmeticPrice(findCosmetic("trail-rain")!)!;
const wallet = { balance: trailPrice + SHOP_ITEMS.starter.price + SHOP_ITEMS.reroll.price,
  day: "2026-11-21", bankedToday: 100, adBonusToday: 0 };

test("shop prices, inventory and crown exclusivity match the catalog", () => {
  const expectedPrice = { skin: 1500, trail: 1200, frame: 800 };
  const purchasable = COSMETICS.filter(entry => entry.crowns === undefined);
  assert.equal(purchasable.length, 21);
  for (const entry of purchasable) {
    const expected = entry.kind === "skin" && entry.price !== undefined ? entry.price : expectedPrice[entry.kind];
    assert.equal(cosmeticPrice(entry), expected);
  }
  assert.equal(purchasable.reduce((sum, entry) => sum + (cosmeticPrice(entry) ?? 0), 0), 28900);
  assert.deepEqual([SHOP_ITEMS.starter.price, SHOP_ITEMS.reroll.price, CHARACTER_UNLOCK_PRICE], [300, 100, 2500]);
  assert.equal(COSMETICS.filter(entry => entry.crowns !== undefined).length, 4);
  assert.equal(buyCosmetic({ ...wallet, balance: trailPrice - 1 }, [], "trail-rain"), null);
  assert.equal(buyCosmetic(wallet, [], "crown-frame"), null);
  const purchase = buyCosmetic(wallet, [], "trail-rain")!;
  assert.deepEqual(purchase, { wallet: { ...wallet, balance: wallet.balance - trailPrice }, owned: ["trail-rain"] });
  assert.equal(buyCosmetic(purchase.wallet, purchase.owned, "trail-rain"), null);
  const items = restoreShopItems({ starter: 1.5, reroll: -1 });
  const starter = buyShopItem(wallet, items, "starter")!;
  assert.deepEqual(starter, { wallet: { ...wallet, balance: wallet.balance - SHOP_ITEMS.starter.price }, items: { starter: 1, reroll: 0 } });
  assert.equal(buyShopItem(starter.wallet, starter.items, "reroll")?.wallet.balance, trailPrice);
  assert.equal(STARTING_PERKS.length, 12);
});

test("equipment switches only its own slot and ignores invalid or unowned saved cosmetics", () => {
  const owned = ["trail-stars", "trail-rain", "crown-frame"];
  const restored = restoreShopEquip({ palette: "palette-pink", trail: "trail-stars", cloud: "crown-frame", frame: "crown-frame" }, owned);
  assert.deepEqual(restored, { trail: "trail-stars", frame: "crown-frame" });
  const switched = toggleCosmetic(restored, owned, "trail-rain")!;
  assert.deepEqual(switched, { trail: "trail-rain", frame: "crown-frame" });
  assert.equal(equippedAppearance(switched).trail?.shape, "rain");
  assert.deepEqual(toggleCosmetic(switched, owned, "trail-rain"), { frame: "crown-frame" });
  assert.equal(toggleCosmetic(switched, owned, "trail-rainbow"), null);
});

test("a star-unlocked character restores and selects like a campaign-unlocked character", () => {
  const empty = restoreProgress();
  const natural = restoreCharacters(restoreProgress({ 12: { cleared: true } }));
  const funded = { ...wallet, balance: CHARACTER_UNLOCK_PRICE };
  const purchased = buyCharacter(funded, restoreCharacters(empty), CHARACTER.lazy)!;
  assert.equal(purchased.wallet.balance, 0);
  const loaded = restoreCharacters(empty, undefined, purchased.unlockedCharacters);
  assert.deepEqual(loaded, natural);
  assert.equal(selectCharacter(loaded, CHARACTER.lazy), true);
  assert.equal(selectCharacter(natural, CHARACTER.lazy), true);
  assert.deepEqual(loaded, natural);
  assert.equal(unlockCharacter(loaded, 12), undefined);
  assert.equal(buyCharacter(funded, loaded, CHARACTER.lazy), null);
});
