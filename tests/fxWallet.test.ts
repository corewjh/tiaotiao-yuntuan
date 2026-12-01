import assert from "node:assert/strict";
import test from "node:test";
import { bankStars, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { advanceWalletCapsule, arrivalLift, createWalletCapsule, drawWalletCapsule, goldFlash, keptStars,
  skipWalletCapsule, starCount, starStart, WALLET_CAPSULE, walletCapsuleView } from "../minigame/src/scenes/walletCapsule.ts";
import { canvasMock } from "./helpers/canvas.ts";

const day = "2026-11-22";
const panel = { x: 68, y: 255, w: 632, h: 525 }, source = { x: 500, y: 536 };
const { transfer, glow, bounce } = WALLET_CAPSULE;

function deposit(before: number, medals: number, firstClear = false) {
  const { wallet, receipt } = bankStars({ balance: before, bankedToday: before, day, adBonusToday: 0 }, medals, day, firstClear);
  return createWalletCapsule(wallet, receipt, firstClear, medals);
}
function paint(capsule: Parameters<typeof drawWalletCapsule>[2]) {
  const stars: { key: string; x: number; y: number; alpha: number }[] = [];
  const text: string[] = [];
  const strokes: { color: unknown; alpha: number }[] = [];
  let all = 0;
  const ctx = canvasMock({
    fillText: (label: string) => { text.push(label); },
    stroke() { strokes.push({ color: this.strokeStyle, alpha: this.globalAlpha ?? 1 }); },
  } as Partial<CanvasRenderingContext2D>);
  const art = {
    sprite(_ctx: CanvasRenderingContext2D, key: string, x: number, y: number) {
      all++;
      if (key.startsWith("fx_star")) stars.push({ key, x, y, alpha: ctx.globalAlpha });
    },
  } as unknown as Artwork;
  drawWalletCapsule(ctx, art, capsule, panel, source);
  return { stars, text, strokes, all };
}
const at = (capsule: ReturnType<typeof deposit>, age: number) => { capsule.age = age; return capsule; };

test("M3.2b-4: the star shower grows with the deposit, up to 12, and is empty for nothing", () => {
  assert.equal(starCount(0), 0);
  assert.equal(starCount(60), WALLET_CAPSULE.stars);
  assert.ok(starCount(1) >= 1);
  let last = 0;
  for (let medals = 0; medals <= 1000; medals += 5) {
    assert.ok(starCount(medals) >= last && starCount(medals) <= 12);
    last = starCount(medals);
  }
  assert.equal(starCount(600), 12);
});

test("M3.2b-4: the whole effect lasts at most 1.6 s, stars are staggered and the last one lands exactly when the transfer ends", () => {
  assert.ok(transfer + glow <= 1600);
  assert.equal(deposit(0, 60).duration, transfer + glow);
  const n = starCount(60);
  assert.equal(starStart(0, n), 0);
  for (let i = 1; i < n; i++) assert.ok(starStart(i, n) > starStart(i - 1, n));
  assert.ok(Math.abs(starStart(n - 1, n) + transfer * 0.55 - transfer) < 1e-9);
  assert.equal(starStart(0, 1), 0);
});

test("M3.2b-4: each arriving star hops the capsule for 90 ms, and nothing hops before the first or after the last", () => {
  const capsule = deposit(0, 60), n = starCount(60), flight = transfer * 0.55;
  assert.equal(arrivalLift(capsule, 0), 0);
  assert.equal(arrivalLift(capsule, starStart(0, n) + flight), 0);
  const first = starStart(0, n) + flight + 45;
  assert.ok(arrivalLift(capsule, first) > 2.9 && arrivalLift(capsule, first) <= 3);
  assert.equal(arrivalLift(capsule, transfer + 91), 0);
  assert.equal(arrivalLift(capsule, transfer + glow), 0);
  assert.ok(arrivalLift(capsule, transfer - 45) > 0, "the last star also hops it");
});

test("M3.2b-4: the gold flash fires once, only after the last star, and fades over 300 ms", () => {
  assert.equal(goldFlash(0), 0);
  assert.equal(goldFlash(transfer), 0);
  assert.ok(goldFlash(transfer + 1) > 0.99);
  assert.ok(goldFlash(transfer + glow / 2) < goldFlash(transfer + 10));
  assert.equal(goldFlash(transfer + glow), 0);
  const capsule = deposit(0, 60);
  assert.equal(paint(at(capsule, transfer - 1)).strokes.some(s => s.color === "#ffca55"), false);
  const flashing = paint(at(capsule, transfer + 60));
  assert.equal(flashing.strokes.filter(s => s.color === "#ffca55").length, 1);
  assert.equal(paint(at(capsule, transfer + glow)).strokes.some(s => s.color === "#ffca55"), false);
});

test("M3.2b-4: skipping jumps to the final state with no stars and no flash; a zero deposit never plays", () => {
  const capsule = deposit(100, 60);
  advanceWalletCapsule(capsule, 0, true);
  advanceWalletCapsule(capsule, 400, true);
  assert.ok(paint(capsule).stars.length > 0);
  skipWalletCapsule(capsule);
  assert.equal(capsule.age, capsule.duration);
  assert.deepEqual(walletCapsuleView(capsule), {
    left: "+60", right: `今日 160/${WALLET_DAILY_CAP}`, progress: 160 / WALLET_DAILY_CAP, full: false, lift: 0, flying: false,
  });
  const final = paint(capsule);
  assert.equal(final.stars.length, 0);
  assert.equal(final.strokes.some(s => s.color === "#ffca55"), false);
  const none = deposit(WALLET_DAILY_CAP, 40);
  assert.equal(none.duration, 0);
  assert.equal(none.age, 0);
  assert.equal(paint(none).stars.length, 0);
});

test("M3.2b-4: when the cap cuts a deposit, the extra stars hit the capsule, bounce away and fade; the rail turns gold", () => {
  const capsule = deposit(WALLET_DAILY_CAP - 10, 60);          // credited 10 of 60
  assert.equal(capsule.credited, 10);
  assert.equal(capsule.requested, 60);
  const n = starCount(60), kept = keptStars(capsule, n);
  assert.ok(kept >= 1 && kept < n);
  assert.equal(keptStars(deposit(0, 60), n), n, "no cap, no extras");
  // After the transfer only the extras are still in the air, thrown back and fading.
  const lateAge = transfer + 60;
  const late = paint(at(capsule, lateAge)).stars.filter(star => star.key === "fx_star_0");
  const flight = transfer * 0.55;
  let expected = 0;
  for (let i = kept; i < n; i++) {
    const u = lateAge - starStart(i, n) - flight;
    if (u >= 0 && u < 150) expected++;
  }
  assert.ok(expected >= 1);
  assert.equal(late.length, expected, "only extras that hit within the last 150 ms are still bouncing");
  assert.ok(late.every(star => star.alpha < 1 && star.alpha > 0));
  const earlier = paint(at(capsule, transfer + 20)).stars.filter(star => star.key === "fx_star_0");
  assert.ok(earlier[0].alpha > late[0].alpha, "fades");
  assert.equal(paint(at(capsule, transfer + 151)).stars.length, 0);
  // The extras never reach the left icon again: they move away from where they landed.
  const icon = { x: 68 + (632 - WALLET_CAPSULE.w) / 2 + 31 };
  assert.ok(late.every(star => Math.abs(star.x - icon.x) > 5));
  // The capsule hops once at the end and shows the full state.
  assert.ok(walletCapsuleView(at(capsule, transfer + bounce / 2)).lift > 0);
  assert.equal(walletCapsuleView(at(capsule, transfer + bounce)).lift, 0);
  const final = walletCapsuleView(at(capsule, capsule.duration));
  assert.equal(final.full, true);
  assert.match(final.right, /^今日已满/);
});

test("M3.2b-4: a first clear shows the small 'ignores the cap' marker and never throws stars back", () => {
  const first = deposit(WALLET_DAILY_CAP, 60, true);
  assert.equal(first.credited, 120);
  assert.equal(keptStars(first, starCount(120)), starCount(120));
  assert.ok(paint(at(first, 0)).text.includes("首通不计上限"));
  assert.ok(paint(at(first, first.duration)).text.includes("首通不计上限"));
  assert.equal(paint(at(deposit(0, 60), 0)).text.includes("首通不计上限"), false);
  assert.equal(walletCapsuleView(at(first, transfer + 20)).lift, 0);
});

test("M3.2b-4: a frame draws at most 40 star sprites and is deterministic without Math.random", () => {
  const capsule = deposit(0, 900);
  assert.equal(starCount(900), 12);
  let most = 0;
  const random = Math.random;
  Math.random = () => { throw new Error("Math.random used"); };
  try {
    for (let age = 0; age <= capsule.duration; age += 25) {
      const first = paint(at(capsule, age)), second = paint(at(capsule, age));
      assert.deepEqual(first.stars, second.stars);
      most = Math.max(most, first.stars.length);
      assert.ok(first.stars.length <= 40, `${first.stars.length} at ${age}`);
    }
  } finally { Math.random = random; }
  assert.ok(most > 12, "head plus trail dots");
});
