import assert from "node:assert/strict";
import test from "node:test";
import { createEndlessWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { drawLevelUp } from "../minigame/src/render/levelUp.ts";
import { hudRectsOverlap, layoutEndlessHud, PAUSE_BUBBLE, PAUSE_TOUCH_SCALE, PERK_HUD_CELL } from "../minigame/src/scenes/endlessHud.ts";
import type { HudRect } from "../minigame/src/scenes/endlessHud.ts";
import { advanceLevelUp, createLevelUp, LEVEL_UP, levelUpPulse, levelUpTextTransform } from "../minigame/src/scenes/levelUp.ts";
import { advancePowerHint, POWER_HINT, refreshPowerHint } from "../minigame/src/scenes/powerHint.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { actionAt } = await import("../minigame/src/scenes/menu.ts");
const { drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

test("the left card column clears the capsule and leaves the pause bubble and touch area fixed", () => {
  const radius = PAUSE_BUBBLE.size * PAUSE_TOUCH_SCALE / 2;
  for (const capsule of [
    undefined,
    { left: 600, right: 744, top: 4, bottom: 51 },
    { left: 247, right: 350, top: 9, bottom: 49 },
    { left: 160, right: 300, top: 11, bottom: 58 },
    { left: 22, right: 126, top: 87, bottom: 137 },
  ]) {
    const { cards, pause } = layoutEndlessHud(5, PAUSE_BUBBLE, capsule);
    assert.ok(cards);
    assert.equal(pause, PAUSE_BUBBLE);
    assert.equal((cards.left + cards.right) / 2, pause.x);
    assert.equal(cards.bottom - cards.top, 5 * PERK_HUD_CELL.height);
    assert.ok(cards.top > pause.y + radius);
    assert.ok(!capsule || !hudRectsOverlap(cards, capsule));
    const pauseBounds = { left: pause.x - radius, right: pause.x + radius, top: pause.y - radius, bottom: pause.y + radius };
    assert.ok(!hudRectsOverlap(pauseBounds, cards));
    const bubbles = { pause, music: PAUSE_BUBBLE, control: PAUSE_BUBBLE };
    assert.equal(actionAt("playing", pause.x, pause.y, bubbles, false), "pause");
    assert.equal(actionAt("playing", pause.x, cards.top, bubbles, false), undefined);
  }
  assert.deepEqual(layoutEndlessHud(0), { pause: PAUSE_BUBBLE, cards: null });
});

function hudWorld() {
  const world = createEndlessWorld(18, undefined, undefined, { runtimeLayout: true, perks: true });
  const run = world.endless!;
  const perks = run.perks!;
  for (const id of ["allIn", "shield"] as const) {
    perks.observeHeight(perks.nextOfferHeight);
    assert.ok(run.choosePerk(world, id));
  }
  world.objects = [];
  return world;
}

function hudDrawCalls() {
  const fills: HudRect[] = [];
  const labels: { label: string; x: number; y: number; color: string; font: string; alpha: number }[] = [];
  const outlines: { label: string; color: string; width: number; shadow: string; alpha: number }[] = [];
  const icons: { key: string; x: number; y: number; size?: number; shadow: string; alpha: number }[] = [];
  const dots: { color: string; shadow: string; alpha: number }[] = [];
  const saved: { globalAlpha: number; shadowColor: string }[] = [];
  const canvas = {
    shadowColor: "", globalAlpha: 1, fillStyle: "", strokeStyle: "", lineWidth: 0, font: "",
    fillRect(x: number, y: number, w: number, h: number) { fills.push({ left: x, top: y, right: x + w, bottom: y + h }); },
    fillText(label: string, x: number, y: number) {
      labels.push({ label, x, y, color: this.fillStyle, font: this.font, alpha: this.globalAlpha });
    },
    strokeText(label: string) {
      outlines.push({ label, color: this.strokeStyle, width: this.lineWidth, shadow: this.shadowColor, alpha: this.globalAlpha });
    },
    save() { saved.push({ globalAlpha: this.globalAlpha, shadowColor: this.shadowColor }); },
    restore() { Object.assign(this, saved.pop()); },
    translate() {}, scale() {}, beginPath() {}, arc() {}, rect() {}, clip() {},
    fill() { dots.push({ color: this.fillStyle, shadow: this.shadowColor, alpha: this.globalAlpha }); },
    stroke() { dots.push({ color: this.strokeStyle, shadow: this.shadowColor, alpha: this.globalAlpha }); },
  };
  const ctx = canvas as unknown as CanvasRenderingContext2D;
  const art = { sprite(context: CanvasRenderingContext2D, key: string, x: number, y: number, size?: number) {
    icons.push({ key, x, y, size, shadow: context.shadowColor, alpha: context.globalAlpha });
  } } as unknown as Artwork;
  return { ctx, art, dots, fills, labels, outlines, icons };
}

test("endless metrics, charge counts and layer dots use navy with a white outline and no backing panel", () => {
  const world = hudWorld();
  const hud = hudDrawCalls();
  const layout = layoutEndlessHud(2);
  drawWorld(hud.ctx, hud.art, world, 1, false, 120, { hud: layout });
  assert.deepEqual(hud.fills, []);
  const perkIcons = hud.icons.filter(({ key }) => key.startsWith("perk_"));
  assert.deepEqual(perkIcons.map(({ x, y, size }) => [x, y, size]), [
    [PAUSE_BUBBLE.x, layout.cards!.top + PERK_HUD_CELL.iconY, 40],
    [PAUSE_BUBBLE.x, layout.cards!.top + PERK_HUD_CELL.height + PERK_HUD_CELL.iconY, 40],
  ]);
  const darkShadow = "rgba(16, 19, 47, 0.96)";
  assert.ok(perkIcons.every(icon => icon.shadow === darkShadow));
  assert.equal(hud.icons.find(({ key }) => key === "ui_icon_medal")?.shadow, darkShadow);
  assert.equal(hud.labels.find(({ label }) => label.endsWith("米"))?.y, 120);
  assert.equal(hud.labels.find(({ x }) => x === 410)?.font, "800 29px sans-serif");
  assert.equal(hud.labels.find(({ label }) => label === "分数")?.font, "600 27px sans-serif");
  const lightShadow = "rgba(16, 19, 47, 0.52)";
  for (const label of ["分数", "0 米", "余 2"]) {
    assert.equal(hud.labels.find(item => item.label === label)?.color, "#2B3566");
    assert.deepEqual(hud.outlines.find(item => item.label === label), { label, color: "#FFFFFF", width: 4, shadow: lightShadow, alpha: 1 });
  }
  assert.ok(!hud.labels.some(({ label }) => label === "余 1"));
  assert.ok(!hud.outlines.some(({ label }) => label === "余 1"));
  assert.deepEqual(hud.dots.map(({ color }) => color), ["#FFFFFF", "#2B3566", "#FFFFFF", "#2B3566",
    "#FFFFFF", "#2B3566", "#FFFFFF", "#2B3566"]);
  assert.ok(hud.dots.filter(dot => dot.color === "#FFFFFF").every(dot => dot.shadow === lightShadow));
});

test("the rendered player overlap dims the entire card column to 35% and clears on exit", () => {
  const world = hudWorld();
  world.camera = world.previousCamera = 0;
  world.player.px = 8;
  world.player.x = 24;
  world.player.y = world.player.py = 26;
  for (const [alpha, expected] of [[0.5, 0.35], [1, 1]]) {
    const hud = hudDrawCalls();
    drawWorld(hud.ctx, hud.art, world, alpha);
    assert.deepEqual(hud.icons.filter(({ key }) => key.startsWith("perk_")).map(icon => icon.alpha), [expected, expected]);
    assert.deepEqual(hud.labels.filter(({ label }) => label.startsWith("余 ")).map(label => label.alpha), [expected]);
    assert.deepEqual(hud.outlines.filter(({ label }) => label.startsWith("余 ")).map(label => label.alpha), [expected]);
    assert.equal(hud.dots.length, 8);
    assert.ok(hud.dots.every(dot => dot.alpha === expected));
    assert.equal(hud.labels.find(({ label }) => label === "分数")?.alpha, 1);
    assert.equal(hud.ctx.globalAlpha, 1);
  }
});

test("the HUD palette keeps the original invincibility and extra-life flash sprites and phases", () => {
  const world = hudWorld();
  for (const [invincible, extraLifeFlash, expectedInvAlpha, expectedLife] of [[30, 4, 0.32, true], [29, 3, 1, false]] as const) {
    world.player.invincible = invincible;
    world.extraLifeFlash = extraLifeFlash;
    const hud = hudDrawCalls();
    drawWorld(hud.ctx, hud.art, world, 1);
    const power = hud.icons.filter(({ key }) => key === "ui_inv_track" || key === "ui_inv_fill");
    assert.deepEqual(power.map(({ key, alpha, shadow }) => [key, alpha, shadow]), [
      ["ui_inv_track", expectedInvAlpha, ""], ["ui_inv_fill", expectedInvAlpha, ""],
    ]);
    const life = hud.icons.find(({ key }) => key === "txt_extra_life");
    assert.equal(!!life, expectedLife);
    if (life) assert.equal(life.shadow, "");
  }
});

function overlayCalls() {
  const clips: number[] = [];
  const clipRects: HudRect[] = [];
  const filled: string[] = [];
  const outlined: string[] = [];
  let gradientStrips = 0;
  let arrows = 0;
  const ctx = {
    createLinearGradient() { return { addColorStop() {} }; },
    fillRect() { gradientStrips++; }, stroke() { arrows++; },
    rect(x: number, y: number, w: number, h: number) {
      clips.push(y);
      clipRects.push({ left: x, right: x + w, top: y, bottom: y + h });
    },
    fillText(value: string) { filled.push(value); }, strokeText(value: string) { outlined.push(value); },
    save() {}, restore() {}, beginPath() {}, clip() {}, moveTo() {}, lineTo() {}, translate() {}, scale() {},
  } as unknown as CanvasRenderingContext2D;
  return { ctx, clips, clipRects, filled, outlined, get gradientStrips() { return gradientStrips; }, get arrows() { return arrows; } };
}

const view = { x: 0, y: -30, width: 768, height: 1150 };

test("level-up effects clip out the fixed HUD band and the vertical card column", () => {
  const fx = createLevelUp();
  advanceLevelUp(fx, 2, 0, false, false);
  advanceLevelUp(fx, 2, 100, false, false);
  const hud = layoutEndlessHud(5).cards!;
  const calls = overlayCalls();
  drawLevelUp(calls.ctx, fx, view, 90, hud);
  assert.ok(calls.clipRects.length > 1);
  assert.ok(calls.clipRects.every(rect => rect.top >= 98 && !hudRectsOverlap(rect, hud)));
  assert.equal(calls.arrows, 8);
});

test("a same-frame power pickup queues the tier title but plays the accent immediately", () => {
  const fx = createLevelUp();
  const power = refreshPowerHint(null, { type: "power", character: 0 });
  advanceLevelUp(fx, 2, 60, power.elapsed < POWER_HINT.duration, false);
  assert.equal(fx.accentElapsed, 0);
  assert.equal(fx.textElapsed, null);
  advancePowerHint(power, 120, false);
  advanceLevelUp(fx, 2, 120, power.elapsed < POWER_HINT.duration, false);
  assert.ok(levelUpPulse(fx) > 0);
  const queued = overlayCalls();
  drawLevelUp(queued.ctx, fx, view, 180);
  assert.deepEqual(queued.filled, []);
  assert.equal(queued.gradientStrips, 4);
  assert.equal(queued.arrows, 8);
  assert.deepEqual(queued.clips, [188]);

  advancePowerHint(power, POWER_HINT.duration, false);
  advanceLevelUp(fx, 2, POWER_HINT.duration, power.elapsed < POWER_HINT.duration, false);
  assert.equal(fx.textElapsed, 0);
  assert.equal(levelUpPulse(fx), 0);
  const titled = overlayCalls();
  drawLevelUp(titled.ctx, fx, view, 180);
  assert.deepEqual(titled.filled, ["LEVEL UP", "难度 Lv.2"]);
  assert.deepEqual(titled.outlined, titled.filled);
});

test("consecutive tier upgrades keep only the newest queued or active title", () => {
  const fx = createLevelUp();
  advanceLevelUp(fx, 2, 60, true, false);
  advanceLevelUp(fx, 3, 60, true, false);
  advanceLevelUp(fx, 5, 60, true, false);
  advanceLevelUp(fx, 5, 60, false, false);
  const latest = overlayCalls();
  drawLevelUp(latest.ctx, fx, view, 130);
  assert.deepEqual(latest.filled, ["LEVEL UP", "难度 Lv.5"]);
  advanceLevelUp(fx, 6, 60, false, false);
  const replaced = overlayCalls();
  drawLevelUp(replaced.ctx, fx, view, 130);
  assert.deepEqual(replaced.filled, ["LEVEL UP", "难度 Lv.6"]);
  advanceLevelUp(fx, 6, LEVEL_UP.duration, false, false);
  assert.equal(fx.textElapsed, LEVEL_UP.duration);
  advanceLevelUp(fx, 6, 100, false, false);
  const ended = overlayCalls();
  drawLevelUp(ended.ctx, fx, view, 130);
  assert.deepEqual(ended.filled, []);
});

test("the tier title enters from below, holds 1.2 seconds and fades above its resting point", () => {
  assert.equal(LEVEL_UP.enter + LEVEL_UP.hold + LEVEL_UP.exit, 1800);
  assert.equal(LEVEL_UP.hold, 1200);
  const motion = (elapsed: number) => levelUpTextTransform(elapsed, 350, 1090);
  assert.equal(motion(0).y, 1090);
  assert.ok(motion(LEVEL_UP.enter * .8).y < 350);
  assert.deepEqual(motion(LEVEL_UP.enter), { y: 350, scale: 1, alpha: 1 });
  assert.deepEqual(motion(LEVEL_UP.enter + LEVEL_UP.hold), motion(LEVEL_UP.enter));
  assert.ok(motion(LEVEL_UP.duration - 50).y < 350);
  assert.equal(motion(LEVEL_UP.duration).alpha, 0);
});
