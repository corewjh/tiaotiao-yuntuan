import assert from "node:assert/strict";
import test from "node:test";
import { CHARACTER, PERKS } from "../minigame/src/core/constants.ts";
import { PerkRun } from "../minigame/src/core/perks.ts";
import { createEndlessWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import atlas from "../minigame/assets/atlas_perks.json" with { type: "json" };
import { alphaBounds, pngAlpha } from "../tools/png-alpha.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawPerkChoice, perkChoiceAt } = await import("../minigame/src/scenes/perkChoice.ts");
const { drawEndlessEntry, endlessEntryActionAt } = await import("../minigame/src/scenes/endlessEntry.ts");
const { drawEndlessResult } = await import("../minigame/src/scenes/endlessResult.ts");
const { drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

function drawCalls() {
  const labels: { label: string; x: number; y: number; color: string }[] = [];
  const icons: { id: string; x: number; y: number; effect?: boolean | "gray" }[] = [];
  const fills: string[] = [];
  const dots: { x: number; y: number; filled: boolean }[] = [];
  let circle: { x: number; y: number } | undefined;
  const ctx = {
    fillStyle: "",
    fillText(label: string, x: number, y: number) { labels.push({ label, x, y, color: this.fillStyle }); },
    fillRect() { fills.push(this.fillStyle); },
    save() {}, restore() {}, translate() {}, scale() {},
    beginPath() { circle = undefined; },
    arc(x: number, y: number) { circle = { x, y }; },
    fill() { if (circle) dots.push({ ...circle, filled: true }); },
    stroke() { if (circle) dots.push({ ...circle, filled: false }); },
  };
  const art = {
    panel() {},
    sprite(_ctx: unknown, id: string, x: number, y: number, _w?: number, _h?: number, effect?: boolean | "gray") {
      icons.push({ id, x, y, effect });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, art: art as unknown as Artwork, labels, icons, fills, dots };
}

function openNext(perks: PerkRun) {
  perks.observeHeight(perks.nextOfferHeight);
  assert.ok(perks.offers.length);
}

test("the endless entry shows the selected character and saved high score and height", () => {
  const drawn = drawCalls();
  drawEndlessEntry(drawn.ctx, drawn.art, CHARACTER.pink, { score: 54321, height: 876 });
  assert.deepEqual(drawn.icons.map(({ id }) => id), ["ui_char_1", "txt_char_name_1"]);
  for (const expected of ["最高分", "54321", "最高高度", "876 米"]) {
    assert.ok(drawn.labels.some(({ label }) => label === expected));
  }
  for (const [label, action] of [["开始", "start"], ["返回", "back"]]) {
    const button = drawn.labels.find(entry => entry.label === label);
    assert.ok(button);
    assert.equal(endlessEntryActionAt(button.x, button.y), action);
  }
  assert.equal(endlessEntryActionAt(384, 506), undefined);
});

test("the endless entry shows no record when no best is saved", () => {
  const drawn = drawCalls();
  drawEndlessEntry(drawn.ctx, drawn.art, CHARACTER.white, null);
  assert.ok(drawn.labels.some(({ label }) => label === "暂无纪录"));
  assert.ok(!drawn.labels.some(({ label }) => label === "最高分" || label === "最高高度"));
});

test("perk cards show invincibility in seconds and spring height with rounded percentages", () => {
  const cases = [
    { seed: 72, id: "invTime", messages: ["无敌 9.6 秒 → 12 秒", "无敌 12 秒 → 15 秒", "无敌 15 秒 → 18 秒"] },
    { seed: 76, id: "spring", messages: ["弹跳高度 +0% → +16%", "弹跳高度 +16% → +33%", "弹跳高度 +33% → +51%"] },
    { seed: 127, id: "magnet", messages: ["吸星范围 原有 → 小", "吸星范围 小 → 中", "吸星范围 中 → 大"] },
    { seed: 3, id: "ringCore", messages: ["满分区 变宽一档"] },
  ] as const;
  for (const { seed, id, messages } of cases) {
    const perks = new PerkRun(seed);
    for (const message of messages) {
      openNext(perks);
      assert.ok(perks.offers.includes(id));
      const drawn = drawCalls();
      drawPerkChoice(drawn.ctx, drawn.art, perks);
      assert.ok(drawn.labels.some(({ label }) => label === message), message);
      assert.equal(perks.choose(id), true);
    }
  }
});

test("an exhausted reroll is gray and keeps the ticket for the next offer with an alternative", () => {
  const perks = new PerkRun(0, { rerollTickets: 1 });
  for (let i = 0; i < 11; i++) {
    openNext(perks);
    assert.equal(perks.choose(perks.offers[0]), true);
  }
  openNext(perks);
  const exhausted = perks.offers;
  assert.equal(exhausted.length, 3);
  assert.equal(perks.canReroll, false);
  const shown = drawCalls();
  drawPerkChoice(shown.ctx, shown.art, perks);
  const button = shown.labels.find(({ label }) => label === "换一批");
  assert.ok(button);
  assert.ok(shown.fills.includes("#e0e4eb"));
  assert.equal(perkChoiceAt(perks, button.x, button.y), undefined);
  assert.equal(perks.reroll(), false);
  assert.equal(perks.rerollTickets, 1);
  assert.equal(perks.offers, exhausted);

  assert.equal(perks.choose(exhausted[0]), true);
  openNext(perks);
  const before = perks.offers;
  assert.equal(perkChoiceAt(perks, button.x, button.y), "reroll");
  assert.equal(perks.reroll(), true);
  assert.equal(perks.offers.length, 3);
  assert.equal(new Set(perks.offers).size, 3);
  assert.ok(perks.offers.some(id => !before.includes(id)));
  assert.equal(perks.rerollTickets, 0);
  const spent = drawCalls();
  drawPerkChoice(spent.ctx, spent.art, perks);
  assert.ok(!spent.labels.some(({ label }) => label === "换一批"));
});

test("two-card fallback shows two tappable cards and no action between them", () => {
  const perks = new PerkRun(0, { rerollTickets: 1 });
  for (let i = 0; i < 15; i++) {
    openNext(perks);
    assert.equal(perks.choose(perks.offers[0]), true);
  }
  openNext(perks);
  const shown = drawCalls();
  drawPerkChoice(shown.ctx, shown.art, perks);
  assert.deepEqual(shown.icons.map(icon => icon.id).sort(), ["perk_fbScore", "perk_fbStars"]);
  assert.ok(shown.labels.some(({ label }) => label === "+10 颗星星"));
  assert.ok(shown.labels.some(({ label }) => label === "+1000 分"));
  for (const [index, { x, y }] of shown.icons.entries()) assert.equal(perkChoiceAt(perks, x, y), perks.offers[index]);
  assert.equal(perkChoiceAt(perks, 384, 465), undefined);
  const reroll = shown.labels.find(({ label }) => label === "换一批");
  assert.ok(reroll);
  assert.equal(perkChoiceAt(perks, reroll.x, reroll.y), undefined);
  assert.equal(perks.reroll(), false);
  assert.equal(perks.rerollTickets, 1);
});

test("startingPerk installs one upgrade layer and its effect before the first offer", () => {
  const world = createEndlessWorld(18, undefined, undefined, { startingPerk: "spring", rerollTickets: 2 });
  const perks = world.endless!.perks!;
  assert.deepEqual(perks.build, [{ id: "spring", layer: 1 }]);
  assert.deepEqual(perks.offers, []);
  assert.equal(perks.canReroll, false);
  assert.equal(perks.rerollTickets, 1);
  assert.equal(world.modifiers.springSpeed, -14);
  assert.equal(perks.nextOfferHeight, 1000);
});

test("the HUD keeps All In's count and shows Cloud Shield charges as dots in the HUD and result", () => {
  const world = createEndlessWorld(18, undefined, undefined, { perks: true });
  const run = world.endless!;
  const perks = run.perks!;
  for (const id of ["allIn", "shield"] as const) {
    openNext(perks);
    assert.equal(run.choosePerk(world, id), true);
  }
  world.objects = [];
  const hud = drawCalls();
  drawWorld(hud.ctx, hud.art, world, 1);
  const allIn = hud.icons.find(({ id }) => id === "perk_allIn");
  const shield = hud.icons.find(({ id }) => id === "perk_shield");
  assert.ok(allIn && shield);
  assert.notEqual(allIn.x, shield.x);
  assert.ok(hud.labels.some(({ label, x }) => label === "余 2" && x === allIn.x));
  assert.ok(!hud.labels.some(({ label, x }) => label.startsWith("余 ") && x === shield.x));
  assert.deepEqual(hud.dots.filter(dot => dot.x === allIn.x).map(dot => dot.filled), [true]);
  assert.deepEqual(hud.dots.filter(dot => Math.abs(dot.x - shield.x) <= 11).map(dot => dot.filled), [true, false, false]);
  assert.equal(perks.consumeShield(), true);
  assert.equal(perks.consumeShield(), true);
  const depleted = drawCalls();
  drawWorld(depleted.ctx, depleted.art, world, 1);
  assert.equal(depleted.icons.find(({ id }) => id === "perk_allIn")?.effect, "gray");
  assert.equal(depleted.icons.find(({ id }) => id === "perk_shield")?.effect, false);
  assert.ok(depleted.labels.some(({ label, x }) => label === "余 0" && x === allIn.x));
  run.finish(world);
  const result = drawCalls();
  drawEndlessResult(result.ctx, result.art, run.result!, false, undefined, perks.build);
  assert.ok(result.labels.some(({ label }) => label === "本局构筑"));
  assert.deepEqual(result.icons.map(({ id }) => id), ["perk_allIn", "perk_shield"]);
  assert.deepEqual(result.dots.map(({ filled }) => filled), [true, true, false, false]);
});

test("consumable offers show current stock and all three HUD icons update their dots and gray out at zero", () => {
  const cases = [
    { id: "shield", seed: 1, effect: "抵伤", spend: (run: PerkRun) => run.consumeShield() },
    { id: "catcher", seed: 0, effect: "托回", spend: (run: PerkRun) => run.consumeCatcher() },
    { id: "airJump", seed: 33, effect: "补跳", spend: (run: PerkRun) => run.consumeAirJump() },
  ] as const;
  for (const { id, seed, effect, spend } of cases) {
    const world = createEndlessWorld(seed, undefined, undefined, { startingPerk: id });
    const run = world.endless!;
    const perks = run.perks!;
    openNext(perks);
    assert.ok(perks.offers.includes(id));
    const offer = drawCalls();
    drawPerkChoice(offer.ctx, offer.art, perks);
    assert.ok(offer.labels.some(({ label }) => label === `+1 次${effect}（现有 1/3）`));
    assert.equal(run.choosePerk(world, id), true);
    world.objects = [];
    for (const charges of [2, 1, 0]) {
      const drawn = drawCalls();
      drawWorld(drawn.ctx, drawn.art, world, 1);
      const icon = drawn.icons.find(({ id: key }) => key === `perk_${id}`);
      assert.ok(icon);
      assert.equal(icon.effect, charges === 0 ? "gray" : false);
      const dots = drawn.dots.filter(({ x }) => Math.abs(x - icon.x) <= 11);
      assert.deepEqual(dots.map(({ filled }) => filled), [0, 1, 2].map(index => index < charges));
      assert.ok(!drawn.labels.some(({ label }) => label.startsWith("余 ")));
      spend(perks);
    }
  }
});

test("the perk atlas supplies one nonoverlapping transparent icon for every card", () => {
  const path = new URL("../minigame/assets/atlas_perks.png", import.meta.url);
  const png = pngAlpha(path);
  assert.equal(atlas.image, "atlas_perks.png");
  assert.deepEqual(atlas.size, [png.width, png.height]);
  assert.equal(png.colorType, 3);
  const entries = Object.entries(atlas.frames);
  assert.deepEqual(entries.map(([name]) => name).filter(name => name !== "perk_fbShield").sort(),
    Object.keys(PERKS.cards).map(id => `perk_${id}`).sort());
  for (const [index, [name, { rect, anchor }]] of entries.entries()) {
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= png.width && rect.y + rect.h <= png.height, name);
    assert.deepEqual(anchor, { x: rect.w / 2, y: rect.h / 2 });
    const bounds = alphaBounds(png, rect);
    assert.ok(bounds.left >= 2 && bounds.top >= 2 && bounds.right <= rect.w - 2 && bounds.bottom <= rect.h - 2, name);
    for (const [, other] of entries.slice(0, index)) {
      const b = other.rect;
      assert.ok(rect.x + rect.w <= b.x || b.x + b.w <= rect.x || rect.y + rect.h <= b.y || b.y + b.h <= rect.y, name);
    }
  }
});
