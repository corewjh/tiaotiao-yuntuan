import assert from "node:assert/strict";
import test from "node:test";
import { bankStars, localWalletDay, restoreStarWallet, WALLET_AD_BONUS, WALLET_DAILY_AD_LIMIT,
  WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";

const day = "2026-11-21";
const tomorrow = "2026-11-22";
const empty = restoreStarWallet(undefined, day);
const reservedAdBonus = WALLET_AD_BONUS;

test("the wallet uses local calendar dates and resets both daily counters at midnight", () => {
  assert.equal(localWalletDay(new Date(2026, 0, 2, 23, 59)), "2026-01-02");
  const before = { balance: WALLET_DAILY_CAP + reservedAdBonus, day, bankedToday: WALLET_DAILY_CAP, adBonusToday: reservedAdBonus };
  const medals = 40;
  const { wallet, receipt } = bankStars(before, medals, tomorrow);
  assert.deepEqual(wallet, { balance: before.balance + medals, day: tomorrow, bankedToday: medals, adBonusToday: 0 });
  assert.deepEqual(receipt, { credited: medals, full: false });
  assert.deepEqual(restoreStarWallet(before, tomorrow), { ...empty, balance: before.balance, day: tomorrow });
});

test("campaign replays and endless settlements share the daily cap, including a partial deposit", () => {
  const first = bankStars(empty, WALLET_DAILY_CAP - 15, day);
  const partial = bankStars(first.wallet, 40, day);
  assert.equal(partial.wallet.balance, WALLET_DAILY_CAP);
  assert.equal(partial.wallet.bankedToday, WALLET_DAILY_CAP);
  assert.deepEqual(partial.receipt, { credited: 15, full: true });
  const denied = bankStars(partial.wallet, 90, day);
  assert.equal(denied.wallet, partial.wallet);
  assert.deepEqual(denied.receipt, { credited: 0, full: true });
});

test("the base daily cap is 400 and the reserved two ads raise it to 700", () => {
  const base = bankStars(empty, 500, day);
  assert.deepEqual(base.wallet, { ...empty, balance: 400, bankedToday: 400 });
  assert.deepEqual(base.receipt, { credited: 400, full: true });

  assert.equal(WALLET_AD_BONUS, 150);
  assert.equal(WALLET_DAILY_AD_LIMIT, 2);
  const withBonus = { ...base.wallet, adBonusToday: WALLET_AD_BONUS * WALLET_DAILY_AD_LIMIT };
  const boosted = bankStars(withBonus, 500, day);
  assert.deepEqual(boosted.wallet, { ...withBonus, balance: 700, bankedToday: 700 });
  assert.deepEqual(boosted.receipt, { credited: 300, full: true });

  const previouslyFull = { ...empty, balance: 650, bankedToday: 600 };
  const legacy = bankStars(restoreStarWallet(previouslyFull, day), 50, day);
  assert.deepEqual(legacy.wallet, previouslyFull);
  assert.deepEqual(legacy.receipt, { credited: 0, full: true });
});

test("first clears still bank every star after the daily cap and consume no allowance", () => {
  const full = bankStars(empty, WALLET_DAILY_CAP, day).wallet;
  const deposit = bankStars(full, 67, day, true);
  assert.deepEqual(deposit.wallet, { ...full, balance: WALLET_DAILY_CAP + 67 });
  assert.deepEqual(deposit.receipt, { credited: 67, full: false });
});

test("missing and malformed wallet records restore to an empty wallet", () => {
  for (const bad of [undefined, "", null, [], {}, { ...empty, balance: "10" },
    { ...empty, balance: -1 }, { ...empty, bankedToday: 3.5 }, { ...empty, adBonusToday: Infinity },
    { ...empty, day: "2026-02-30" }, { ...empty, day: "2026-9-2" }]) {
    assert.deepEqual(restoreStarWallet(bad, day), empty);
  }
  assert.deepEqual(restoreStarWallet({ ...empty, balance: 21, bankedToday: 17 }, day),
    { ...empty, balance: 21, bankedToday: 17 });
  assert.deepEqual(restoreStarWallet({ ...empty, adBonusToday: reservedAdBonus }, day), empty);
});
