import assert from "node:assert/strict";
import test from "node:test";
import { PERKS } from "../minigame/src/core/constants.ts";
import { PerkRun } from "../minigame/src/core/perks.ts";
import { createEndlessWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import atlas from "../minigame/assets/atlas_perks.json" with { type: "json" };
import { alphaBounds, pngAlpha } from "../tools/png-alpha.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { drawPerkChoice, perkChoiceAt } = await import("../minigame/src/scenes/perkChoice.ts");
const { drawEndlessResult } = await import("../minigame/src/scenes/endlessResult.ts");
const { drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

function drawCalls() {
  const labels: { label: string; x: number; y: number; color: string }[] = [];
  const icons: { id: string; x: number; y: number }[] = [];
  const fills: string[] = [];
  const ctx = {
    fillStyle: "",
    fillText(label: string, x: number, y: number) { labels.push({ label, x, y, color: this.fillStyle }); },
    fillRect() { fills.push(this.fillStyle); },
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, arc() {}, fill() {},
  };
  const art = {
    panel() {},
    sprite(_ctx: unknown, id: string, x: number, y: number) { icons.push({ id, x, y }); },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, art: art as unknown as Artwork, labels, icons, fills };
}

function openNext(perks: PerkRun) {
  perks.observeHeight(perks.nextOfferHeight);
  assert.ok(perks.offers.length);
}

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

test("the HUD shows the two shield counts separately and the result shows both build layers", () => {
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
  assert.ok(hud.labels.some(({ label, x }) => label === "余 1" && x === shield.x));
  run.finish(world);
  const result = drawCalls();
  drawEndlessResult(result.ctx, result.art, run.result!, false, undefined, perks.build);
  assert.ok(result.labels.some(({ label }) => label === "本局构筑"));
  assert.equal(result.labels.filter(({ label }) => label === "1").length, 2);
  assert.deepEqual(result.icons.map(({ id }) => id), ["perk_allIn", "perk_shield"]);
});

test("the perk atlas supplies one nonoverlapping transparent icon for every card", () => {
  const path = new URL("../minigame/assets/atlas_perks.png", import.meta.url);
  const png = pngAlpha(path);
  assert.equal(atlas.image, "atlas_perks.png");
  assert.deepEqual(atlas.size, [png.width, png.height]);
  assert.equal(png.colorType, 3);
  const entries = Object.entries(atlas.frames);
  assert.deepEqual(entries.map(([name]) => name).sort(), Object.keys(PERKS.cards).map(id => `perk_${id}`).sort());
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
