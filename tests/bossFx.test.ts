// M3.8 Boss intro & defeat presentation tests (Blocks 72-75).
import assert from "node:assert/strict";
import test from "node:test";
import { BOSS_FX, computeBannerCenterX, computeEntryHealthRatio, computeEntryRayAlpha, computeEntryTransform,
  computeEntryVignetteAlpha, createBossFx } from "../minigame/src/bossFx/index.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { LotusBell } from "../minigame/src/core/boss/lotusBell.ts";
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

test("M3.8 Block 73: entry pop scale, whiten <= 2 frames, Lotus Bell skip-pop, rays/vignette/banner/health fill", () => {
  // Normal boss pop curve: 0 -> 1.18 (frame 8) -> 0.92 (frame 12) -> 1.0 (frame 16)
  assert.equal(computeEntryTransform(0, false).scale, 0);
  assert.ok(Math.abs(computeEntryTransform(8, false).scale - 1.18) < 1e-6);
  assert.ok(Math.abs(computeEntryTransform(12, false).scale - 0.92) < 1e-6);
  assert.equal(computeEntryTransform(16, false).scale, 1);
  assert.equal(computeEntryTransform(30, false).scale, 1);

  // Single whiten flash is strictly <= 2 frames for both popping and presentDuringClimb bosses
  for (const present of [false, true]) {
    let whitenCount = 0;
    for (let f = 0; f < 40; f++) {
      if (computeEntryTransform(f, present).whiten) whitenCount++;
    }
    assert.ok(whitenCount > 0 && whitenCount <= BOSS_FX.maxSingleFlashFrames,
      `present=${present} whitenCount=${whitenCount}`);
  }

  // Lotus Bell (presentDuringClimb) does not scale from 0
  assert.equal(computeEntryTransform(0, true).scale, 1);
  assert.equal(computeEntryTransform(4, true).scale, 1);
  assert.equal(computeEntryTransform(8, true).scale, 1);

  // Vignette & rays envelope
  assert.ok(Math.abs(computeEntryVignetteAlpha(0) - 0.45) < 1e-6);
  assert.ok(Math.abs(computeEntryVignetteAlpha(30) - 0.45) < 1e-6);
  assert.ok(computeEntryVignetteAlpha(35) > 0 && computeEntryVignetteAlpha(35) < 0.45);
  assert.equal(computeEntryVignetteAlpha(40), 0);

  assert.equal(computeEntryRayAlpha(0), 0);
  assert.ok(Math.abs(computeEntryRayAlpha(8) - 0.35) < 1e-6);
  assert.ok(Math.abs(computeEntryRayAlpha(28) - 0.35) < 1e-6);
  assert.equal(computeEntryRayAlpha(40), 0);

  // Banner timing: starts frame 6, centered during hold (14..44), gone at 52
  assert.equal(computeBannerCenterX(5), null);
  assert.ok(computeBannerCenterX(6)!.x > BOSS_FX.designWidth);
  assert.equal(computeBannerCenterX(14)!.x, BOSS_FX.designWidth / 2);
  assert.equal(computeBannerCenterX(43)!.x, BOSS_FX.designWidth / 2);
  assert.ok(computeBannerCenterX(48)!.x < BOSS_FX.designWidth / 2);
  assert.equal(computeBannerCenterX(52), null);

  // Health bar fills 0 -> current hp/maxHp over 24 frames (respects checkpoint partial HP)
  assert.equal(computeEntryHealthRatio(0, 60, 60), 0);
  assert.ok(computeEntryHealthRatio(12, 30, 60)! > 0 && computeEntryHealthRatio(12, 30, 60)! < 0.5);
  assert.ok(Math.abs(computeEntryHealthRatio(23.999, 30, 60)! - 0.5) < 1e-3);
  assert.equal(computeEntryHealthRatio(24, 30, 60), undefined);
});

test("M3.8 Block 73: frame 8 triggers shockwave, 12 cloud particles, camera shake, enemy_hit, and replays on checkpoint", () => {
  const fx = createBossFx();
  const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0, "lotus_bell");
  world.arena!.phase = "fight";
  world.arena!.boss = new LotusBell();

  let hitSounds = 0;
  for (let f = 1; f <= 10; f++) {
    world.arena!.frames = f;
    const sounds = fx.onTick(world);
    if (f === 8) {
      assert.deepEqual(sounds, ["enemy_hit"]);
      assert.equal(fx.shockwaves.length, 1);
      assert.equal(fx.particles.length, BOSS_FX.entry.cloudParticleCount);
      assert.ok(fx.cameraShake(0) !== null);
      hitSounds++;
    } else {
      assert.deepEqual(sounds, []);
    }
  }
  assert.equal(hitSounds, 1);

  // Draw entry back & front (verifies nameplate draws Boss Chinese name and skips missing icon gracefully)
  const labels: string[] = [];
  const sprites: { key: string; x: number; y: number }[] = [];
  const ctx = canvasMock({ fillText: text => labels.push(text) });
  world.arena!.frames = 18;
  fx.drawBack(ctx, fakeArt(sprites), world, 0, 0);
  fx.drawFront(ctx, fakeArt(sprites), world, 0, 0);
  assert.ok(labels.includes("莲蓬钟"));
  assert.ok(sprites.some(s => s.key === "ui_boss_icon_lotus_bell"));

  // Missing icon (e.g. side boss) omits icon sprite without throwing
  const noIconArt = { ...fakeArt(), hasSprite: () => false } as unknown as Artwork;
  const noIconLabels: string[] = [];
  fx.drawFront(canvasMock({ fillText: text => noIconLabels.push(text) }), noIconArt, world, 0, 0);
  assert.ok(noIconLabels.includes("莲蓬钟"));

  // Checkpoint retry: returning to climb then fight replays shockwave at frame 8
  world.arena!.phase = "climb";
  world.arena!.frames = 0;
  fx.onTick(world);
  world.arena!.phase = "fight";
  world.arena!.frames = 8;
  const retrySounds = fx.onTick(world);
  assert.deepEqual(retrySounds, ["enemy_hit"]);
});
