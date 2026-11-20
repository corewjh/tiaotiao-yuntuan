import assert from "node:assert/strict";
import test from "node:test";
import { createEndlessWorld } from "../minigame/src/core/world.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { drawLevelUp } from "../minigame/src/render/levelUp.ts";
import { layoutEndlessHud, PAUSE_BUBBLE, PAUSE_TOUCH_SCALE, PERK_HUD_CELL } from "../minigame/src/scenes/endlessHud.ts";
import type { HudRect } from "../minigame/src/scenes/endlessHud.ts";
import { advanceLevelUp, createLevelUp, LEVEL_UP, levelUpPulse, levelUpTextTransform } from "../minigame/src/scenes/levelUp.ts";
import { advancePowerHint, POWER_HINT, refreshPowerHint } from "../minigame/src/scenes/powerHint.ts";

Object.defineProperty(globalThis, "wx", { value: {}, configurable: true });
const { actionAt } = await import("../minigame/src/scenes/menu.ts");
const { drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

function intersects(a: HudRect, b: HudRect) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

test("the left card row clears the capsule and the enlarged pause touch area", () => {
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
    assert.ok(Math.abs(cards.left + PERK_HUD_CELL.width * cards.scale / 2 - pause.x) < 1e-9);
    assert.ok(cards.bottom < pause.y - radius);
    assert.ok(!capsule || !intersects(cards, capsule));
    const pauseBounds = { left: pause.x - radius, right: pause.x + radius, top: pause.y - radius, bottom: pause.y + radius };
    assert.ok(!capsule || !intersects(pauseBounds, capsule));
    const bubbles = { pause, music: PAUSE_BUBBLE, control: PAUSE_BUBBLE };
    assert.equal(actionAt("playing", pause.x, pause.y, bubbles, false), "pause");
    assert.equal(actionAt("playing", cards.left + 12, cards.bottom, bubbles, false), undefined);
  }
  assert.deepEqual(layoutEndlessHud(0), { pause: PAUSE_BUBBLE, cards: null });
});

test("the card row uses an outlined icon and charge label with no background fill", () => {
  const world = createEndlessWorld(7, undefined, undefined, { runtimeLayout: true, startingPerk: "shield" });
  world.objects = [];
  const layout = layoutEndlessHud(1);
  const fills: HudRect[] = [];
  const text: { label: string; shadowColor: string }[] = [];
  const perkIcons: string[] = [];
  const canvas = {
    shadowColor: "", shadowBlur: 0,
    fillRect(x: number, y: number, w: number, h: number) { fills.push({ left: x, top: y, right: x + w, bottom: y + h }); },
    fillText(label: string) { text.push({ label, shadowColor: this.shadowColor }); },
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
  };
  const ctx = canvas as unknown as CanvasRenderingContext2D;
  const art = { sprite(context: CanvasRenderingContext2D, id: string) {
    if (id.startsWith("perk_")) perkIcons.push(context.shadowColor);
  } } as unknown as Artwork;
  drawWorld(ctx, art, world, 1, false, undefined, { hud: layout });
  assert.ok(!fills.some(rect => intersects(rect, layout.cards!)));
  assert.deepEqual(perkIcons, ["rgba(16, 19, 47, 0.96)"]);
  assert.deepEqual(text.find(entry => entry.label === "余 1"), { label: "余 1", shadowColor: perkIcons[0] });
});

function overlayCalls() {
  const clips: number[] = [];
  const filled: string[] = [];
  const outlined: string[] = [];
  let gradientStrips = 0;
  let arrows = 0;
  const ctx = {
    createLinearGradient() { return { addColorStop() {} }; },
    fillRect() { gradientStrips++; }, stroke() { arrows++; },
    rect(_x: number, y: number) { clips.push(y); },
    fillText(value: string) { filled.push(value); }, strokeText(value: string) { outlined.push(value); },
    save() {}, restore() {}, beginPath() {}, clip() {}, moveTo() {}, lineTo() {}, translate() {}, scale() {},
  } as unknown as CanvasRenderingContext2D;
  return { ctx, clips, filled, outlined, get gradientStrips() { return gradientStrips; }, get arrows() { return arrows; } };
}

const view = { x: 0, y: -30, width: 768, height: 1150 };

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
