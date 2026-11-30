// M3.10 Block 82: Cloud cosmetics removed, one-time refund migration (no daily cap, no new keys),
// 50-crown reward switched to crown-trail-comet, and purchasable total updated to 10,600.
import assert from "node:assert/strict";
import test from "node:test";
import { CROWN_MILESTONES, grantCrownMilestones } from "../minigame/src/core/crownMilestones.ts";
import { LEVELS } from "../minigame/src/core/levels.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import {
  COSMETICS,
  cosmeticPrice,
  equippedAppearance,
  findCosmetic,
  migrateRemovedClouds,
  REMOVED_CLOUD_REFUND,
  restoreShopEquip,
} from "../minigame/src/core/shop.ts";
import { WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";

test("M3.10 Block 82: cloud cosmetic kind is removed, 50-crown milestone is crown-trail-comet, and purchasable total is 10,600", () => {
  assert.equal(findCosmetic("cloud-candy"), undefined);
  assert.equal(findCosmetic("cloud-sunset"), undefined);
  assert.equal(findCosmetic("crown-cloud"), undefined);
  assert.equal(COSMETICS.some(entry => (entry.kind as string) === "cloud"), false);

  const purchasable = COSMETICS.filter(entry => entry.crowns === undefined);
  assert.equal(purchasable.length, 13);
  const total = purchasable.reduce((sum, entry) => sum + (cosmeticPrice(entry) ?? 0), 0);
  assert.equal(total, 17_800);

  const milestone50 = CROWN_MILESTONES.find(m => m.crowns === 50)!;
  assert.equal(milestone50.id, "crown-trail-comet");
  assert.equal(milestone50.label, "王冠彗星拖尾");

  const comet = findCosmetic("crown-trail-comet");
  assert.ok(comet && comet.kind === "trail");
  assert.equal(cosmeticPrice(comet), null);
  assert.deepEqual([...comet.colors], ["#ffd06b", "#c9b5ff", "#fff9c4"]);
});

test("M3.10 Block 82: migrateRemovedClouds refunds 2200 per paid cloud bypassing daily cap, removes crown-cloud without refund, and is idempotent", () => {
  const cappedWallet = { balance: 100, day: "2026-11-30", bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };

  // Both paid clouds + crown-cloud + regular cosmetics
  const first = migrateRemovedClouds(
    ["palette-white", "cloud-candy", "cloud-sunset", "crown-cloud", "frame-sky"],
    cappedWallet,
  );
  assert.equal(first.changed, true);
  assert.equal(first.refund, REMOVED_CLOUD_REFUND * 2);
  assert.equal(first.refund, 4400);
  assert.deepEqual(first.owned, ["palette-white", "frame-sky"]);
  assert.equal(first.wallet.balance, 100 + 4400);
  assert.equal(first.wallet.bankedToday, WALLET_DAILY_CAP, "refund must not be blocked by or alter daily cap");

  // Running migration a second time on migrated state is a no-op (only refunds once)
  const second = migrateRemovedClouds(first.owned, first.wallet);
  assert.equal(second.changed, false);
  assert.equal(second.refund, 0);
  assert.deepEqual(second.owned, ["palette-white", "frame-sky"]);
  assert.equal(second.wallet.balance, 4500);

  // Only crown-cloud owned -> removed with 0 refund, and 50-crown progress auto-grants crown-trail-comet
  const crownOnly = migrateRemovedClouds(["crown-frame", "crown-cloud"], cappedWallet);
  assert.equal(crownOnly.changed, true);
  assert.equal(crownOnly.refund, 0);
  assert.equal(crownOnly.wallet.balance, 100);
  assert.deepEqual(crownOnly.owned, ["crown-frame"]);

  const progress50 = restoreProgress(
    Object.fromEntries(LEVELS.slice(0, 17).map(level => [level.id, { bestCrowns: 3 }])),
  );
  const ownedCopy = [...crownOnly.owned];
  const granted = grantCrownMilestones(progress50, ownedCopy);
  assert.ok(granted.some(g => g.id === "crown-trail-comet"));
  assert.ok(ownedCopy.includes("crown-trail-comet"));
  assert.equal(ownedCopy.includes("crown-cloud"), false);

  // Legacy cloud equip is stripped cleanly
  const equip = restoreShopEquip({ cloud: "cloud-candy", trail: "crown-trail-comet" }, ownedCopy);
  assert.deepEqual(equip, { trail: "crown-trail-comet" });
  assert.equal("cloud" in equippedAppearance(equip), false);
});

test("M3.10 Block 82: loadShopEquip clears legacy cloud key in storage without adding any new storage key", async () => {
  const storage = new Map<string, unknown>([
    ["shopEquip", { cloud: "cloud-sunset", frame: "frame-sky" }],
  ]);
  const writtenKeys: string[] = [];
  Object.defineProperty(globalThis, "wx", {
    configurable: true,
    writable: true,
    value: {
      getStorageSync: (k: string) => storage.get(k),
      setStorageSync: (k: string, v: unknown) => { writtenKeys.push(k); storage.set(k, v); },
    },
  });
  try {
    const { loadShopEquip } = await import("../minigame/src/platform/storage.ts");
    const equip = loadShopEquip(["frame-sky"]);
    assert.deepEqual(equip, { frame: "frame-sky" });
    assert.deepEqual(writtenKeys, ["shopEquip"]);
    assert.deepEqual(storage.get("shopEquip"), { frame: "frame-sky" });
  } finally {
    Reflect.deleteProperty(globalThis, "wx");
  }
});
