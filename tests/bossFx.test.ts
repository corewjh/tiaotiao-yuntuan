// M3.8 Boss intro & defeat presentation tests (Blocks 72-75).
import assert from "node:assert/strict";
import test from "node:test";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { drawArenaSky } from "../minigame/src/render/arenaSky.ts";
import type { Artwork } from "../minigame/src/render/artwork.ts";
import { getBossFx, setBossFx } from "../minigame/src/render/bossFx.ts";
import type { BossFx } from "../minigame/src/render/bossFx.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawBoss, drawBossHealth } = await import("../minigame/src/render/boss.ts");
const { drawSky, drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

function fakeArt(sprites: { key: string; x: number; y: number; effect?: unknown }[] = []): Artwork {
  return {
    appearance: {},
    hasSprite: () => true,
    spriteMetrics: () => ({ offsetX: 0, offsetY: -80, topY: -160, width: 200, height: 160 }),
    sprite(_ctx: CanvasRenderingContext2D, key: string, x: number, y: number, _w?: number, _h?: number, effect?: unknown) {
      sprites.push({ key, x, y, effect });
    },
    background() {},
    cover() {},
    panel() {},
  } as unknown as Artwork;
}

test("M3.8 Block 72: arenaSky strobe is removed and drawSky emits no strobe fillRect", () => {
  const fills: string[] = [];
  const ctx = canvasMock({
    fillRect() { fills.push(String(this.fillStyle)); },
  });
  const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0, "dandelion");
  world.arena!.phase = "fight";
  world.arena!.frames = 4;
  world.arena!.boss = new Dandelion();
  drawArenaSky();
  drawSky(ctx, fakeArt(), world, "morning", 0, 768, 1024, 0);
  world.arena!.boss.defeatAge = 5;
  drawSky(ctx, fakeArt(), world, "morning", 0, 768, 1024, 0);
  assert.deepEqual(fills, []);
});

test("M3.8 Block 72: drawBoss without hook matches legacy drawing behavior exactly", () => {
  setBossFx(null);
  assert.equal(getBossFx(), null);
  const boss = new Dandelion();
  boss.x = boss.px = 64;
  boss.y = boss.py = 34;
  const sprites: { key: string; x: number; y: number; effect?: unknown }[] = [];
  let transforms = 0;
  const ctx = canvasMock({
    translate() { transforms++; },
    scale() { transforms++; },
    rotate() { transforms++; },
  });
  drawBoss(ctx, fakeArt(sprites), boss, 0, 0);
  assert.equal(transforms, 0);
  assert.deepEqual(sprites, [{ key: "boss_dandelion_idle_0", x: 384, y: 272, effect: false }]);
});

test("M3.8 Block 72: drawWorld invokes bossFx hooks around Boss, hides on alpha=0, and shakes world without shaking HUD", () => {
  const order: string[] = [];
  const sprites: { key: string; x: number; y: number; effect?: unknown }[] = [];
  const translates: [number, number][] = [];
  let depth = 0;
  let hudDepth = -1;
  const ctx = canvasMock({
    save() { depth++; },
    restore() { depth--; },
    translate(tx: number, ty: number) { translates.push([tx, ty]); },
    fillRect() {
      if (String(this.fillStyle) === "rgba(255,255,255,0.78)") hudDepth = depth;
    },
  });
  const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0, "dandelion");
  world.arena!.phase = "fight";
  world.arena!.frames = 10;
  world.arena!.boss = new Dandelion();
  world.arena!.boss.x = world.arena!.boss.px = 64;
  world.arena!.boss.y = world.arena!.boss.py = 34;

  const fx: BossFx = {
    cameraShake: () => ({ dx: 5, dy: -3 }),
    drawBack: () => { order.push("back"); },
    spriteTransform: () => {
      order.push("transform");
      return { scale: 1.1, dx: 2, dy: -4, alpha: 1, whiten: true, angle: 0.1 };
    },
    drawFront: () => { order.push("front"); },
    healthRatio: () => 0.25,
  };
  try {
    setBossFx(fx);
    drawWorld(ctx, fakeArt(sprites), world, 0);
    assert.deepEqual(order, ["back", "transform", "front"]);
    assert.deepEqual(translates[0], [5, -3], "world layer applies camera shake offset");
    assert.equal(hudDepth, 0, "HUD draws after camera shake restore");
    const bossSprite = sprites.find(s => s.key.startsWith("boss_dandelion_"));
    assert.ok(bossSprite);
    assert.equal(bossSprite.effect, true, "whiten transform sets sprite highlight");

    // alpha = 0 hides boss body without touching boss.x/y or world.camera
    const prevX = world.arena!.boss.x, prevY = world.arena!.boss.y, prevCam = world.camera;
    sprites.length = 0;
    drawWorld(ctx, fakeArt(sprites), world, 0, false, undefined, {
      bossFx: { spriteTransform: () => ({ scale: 1, dx: 0, dy: 0, alpha: 0, whiten: false, angle: 0 }) },
    });
    assert.equal(sprites.some(s => s.key.startsWith("boss_dandelion_")), false);
    assert.equal(world.arena!.boss.x, prevX);
    assert.equal(world.arena!.boss.y, prevY);
    assert.equal(world.camera, prevCam);

    // drawBossHealth respects ratio override
    const clipWidths: number[] = [];
    const hpCtx = canvasMock({ rect(_x, _y, w) { clipWidths.push(w); } });
    drawBossHealth(hpCtx, fakeArt(), world.arena!.boss, 0.5);
    assert.ok(Math.abs(clipWidths[0] - 356 * 0.76 * 0.5) < 1e-6);
  } finally {
    setBossFx(null);
  }
});
