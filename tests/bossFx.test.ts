// M3.8 Boss intro & defeat presentation tests (Blocks 72-75).
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { BOSS_FX, computeBannerCenterX, computeDefeatTransform, computeEntryHealthRatio, computeEntryRayAlpha,
  computeEntryTransform, computeEntryVignetteAlpha, createBossFx, shouldTriggerBurst } from "../minigame/src/bossFx/index.ts";
import { Dandelion } from "../minigame/src/core/boss/dandelion.ts";
import { LotusBell } from "../minigame/src/core/boss/lotusBell.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import { ThunderCloud } from "../minigame/src/side1/thunderCloud.ts";
import { FlipBeast } from "../minigame/src/side2/flipBeast.ts";
import { RingBeast } from "../minigame/src/side3/ringBeast.ts";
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

test("M3.8 Block 74: defeat spriteTransform covers freeze, stun shake/flash, float sway/scale, and bursted hide", () => {
  // Freeze hit (0..2): 2-frame whiten (0, 1), frame 2 not white
  assert.equal(computeDefeatTransform(0, false).whiten, true);
  assert.equal(computeDefeatTransform(1, false).whiten, true);
  assert.equal(computeDefeatTransform(2, false).whiten, false);
  assert.equal(computeDefeatTransform(0, false).dx, 0);

  // Stun struggle (3..30): +-6px flipping every 2 frames, 1-frame whiten every 6 frames
  assert.equal(computeDefeatTransform(3, false).dx, 6);
  assert.equal(computeDefeatTransform(4, false).dx, 6);
  assert.equal(computeDefeatTransform(5, false).dx, -6);
  assert.equal(computeDefeatTransform(6, false).dx, -6);
  assert.equal(computeDefeatTransform(7, false).dx, 6);
  // Every flash streak during stun is strictly 1 frame (<= 2)
  let run = 0;
  for (let f = 3; f <= 30; f++) {
    const w = computeDefeatTransform(f, false).whiten;
    run = w ? run + 1 : 0;
    assert.ok(run <= BOSS_FX.maxSingleFlashFrames);
  }
  assert.equal(computeDefeatTransform(3, false).whiten, true);
  assert.equal(computeDefeatTransform(4, false).whiten, false);
  assert.equal(computeDefeatTransform(9, false).whiten, true);

  // Float up (31+): angle within +-10 deg, scale 1.0 -> 0.85
  const maxRad = (10 * Math.PI) / 180 + 1e-6;
  assert.equal(computeDefeatTransform(31, false).scale, 1);
  assert.equal(computeDefeatTransform(31, false).dx, 0);
  let sawPositive = false, sawNegative = false;
  for (let f = 31; f <= 71; f++) {
    const t = computeDefeatTransform(f, false);
    assert.ok(Math.abs(t.angle) <= maxRad);
    if (t.angle > 0.05) sawPositive = true;
    if (t.angle < -0.05) sawNegative = true;
  }
  assert.ok(sawPositive && sawNegative);
  assert.ok(Math.abs(computeDefeatTransform(71, false).scale - 0.85) < 1e-6);

  // Bursted hides Boss sprite completely
  const hidden = computeDefeatTransform(40, true);
  assert.equal(hidden.alpha, 0);
  assert.equal(hidden.whiten, false);
});

test("M3.8 Block 74: shouldTriggerBurst triggers on any of the three conditions (top 15%, exited, defeatAge >= 90)", () => {
  // None met
  assert.equal(shouldTriggerBurst({ screenY: 400, exited: false, defeatAge: 20 }), false);
  // Condition 1: top 15% edge (normal & inverted)
  assert.equal(shouldTriggerBurst({ screenY: 150, exited: false, defeatAge: 31 }), true);
  assert.equal(shouldTriggerBurst({ screenY: 150, exited: false, defeatAge: 30 }), false); // freeze hit + dizzy play first
  assert.equal(shouldTriggerBurst({ screenY: 150, exited: false, defeatAge: 31, inverted: true }), false);
  assert.equal(shouldTriggerBurst({ screenY: 900, exited: false, defeatAge: 31, inverted: true }), true);
  // Condition 2: exited (even if low on screen and early age)
  assert.equal(shouldTriggerBurst({ screenY: 700, exited: true, defeatAge: 32 }), true);
  // Condition 3: defeatAge >= 90 fallback
  assert.equal(shouldTriggerBurst({ screenY: 700, exited: false, defeatAge: 89 }), false);
  assert.equal(shouldTriggerBurst({ screenY: 700, exited: false, defeatAge: 90 }), true);
});

test("M3.8 Block 74: defeat burst spawns 36 particles, 1-frame white flash, medal_scatter, hides Boss, and caps particles <= 80", () => {
  const fx = createBossFx();
  const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0, "lotus_bell");
  world.camera = world.previousCamera = 0;
  world.arena!.phase = "fight";
  world.arena!.frames = 50;
  const boss = new LotusBell();
  world.arena!.boss = boss;
  fx.onTick(world);
  // Clear entry shockwave particles spawned on frame 50 so we isolate defeat burst particle count.
  fx.particles.length = 0;

  // Final hit -> defeatAge = 0
  boss.hp = 0;
  boss.defeatAge = 0;
  const hitSounds = fx.onTick(world);
  assert.deepEqual(hitSounds, ["enemy_hit"]);
  assert.ok(fx.impactRays !== null);
  assert.equal(fx.impactRays!.count, 10);
  assert.ok(fx.cameraShake(0) !== null);
  assert.equal(fx.bursted, false);

  // Draw during stun phase (dizzy stars + impact rays)
  const ctx = canvasMock();
  boss.defeatAge = 6;
  fx.onTick(world);
  fx.drawFront(ctx, fakeArt(), world, 0, 0);

  // Trigger burst via exited
  boss.defeatAge = 33;
  boss.exited = true;
  const burstSounds = fx.onTick(world);
  assert.deepEqual(burstSounds, ["medal_scatter"]);
  assert.equal(fx.bursted, true);
  assert.equal(fx.particles.length, BOSS_FX.defeat.burstParticleCount);
  assert.equal(fx.whiteFlashRemaining, 1);
  assert.ok(BOSS_FX.defeat.burstWhiteFlashAlpha <= 0.5);
  assert.equal(fx.spriteTransform(boss, world, 0).alpha, 0);

  // White flash lasts strictly 1 frame
  fx.onTick(world);
  assert.equal(fx.whiteFlashRemaining, 0);

  // Hard particle cap <= 80 even if flooded
  for (let i = 0; i < 150; i++) {
    fx.spawnParticle({
      x: 100, y: 100, vx: 1, vy: 1, gravity: 0, size: 8, age: 0, life: 30,
      kind: "star", color: "#ffd76a", rotation: 0, vRot: 0,
    });
  }
  assert.ok(fx.particles.length <= BOSS_FX.maxParticles);
});

test("M3.8 Block 75: all three side Bosses declare displayName, render banner without icon, and bundle createBossFx", () => {
  const sideBosses = [
    [new ThunderCloud(), "雷雨云", "subpkg_side1/side1.js"],
    [new FlipBeast(), "翻云兽", "subpkg_side2/side2.js"],
    [new RingBeast(), "门环兽", "subpkg_side3/side3.js"],
  ] as const;

  for (const [boss, expectedName, bundlePath] of sideBosses) {
    assert.equal(boss.displayName, expectedName);
    const mod = { exports: {} as { createBossFx?: () => BossFx } };
    const code = readFileSync(new URL(`../minigame/${bundlePath}`, import.meta.url), "utf8");
    new Function("module", "exports", code)(mod, mod.exports);
    assert.equal(typeof mod.exports.createBossFx, "function", `${bundlePath} must export createBossFx`);
    const fx = mod.exports.createBossFx!();

    const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0, null);
    world.camera = world.previousCamera = 0;
    world.arena = { phase: "fight", frames: 18, exitFrames: 0, boss, create: boss.constructor as never, presentDuringClimb: false };
    const labels: string[] = [];
    const noIconArt = { ...fakeArt(), hasSprite: () => false } as unknown as Artwork;
    fx.onTick?.(world);
    fx.drawBack?.(canvasMock(), noIconArt, world, 0, 0);
    fx.drawFront?.(canvasMock({ fillText: t => labels.push(t) }), noIconArt, world, 0, 0);
    assert.ok(labels.includes(expectedName), `${bundlePath} banner should display ${expectedName}`);
  }

  // Mainline subpkg_boss/game.js also exports createBossFx
  const mainBossMod = { exports: {} as { createBossFx?: () => BossFx } };
  const mainBossCode = readFileSync(new URL("../minigame/subpkg_boss/game.js", import.meta.url), "utf8");
  new Function("module", "exports", mainBossCode)(mainBossMod, mainBossMod.exports);
  assert.equal(typeof mainBossMod.exports.createBossFx, "function");
});

test("M3.8 Block 75: built main package delta stays within budget and bossFx contains no side Boss ID strings", () => {
  // Original pre-M3.8 baseline was 665645 (main abf300a; M3.8 already merged).
  // Rebaselined to 670651 (post-M3.10 / pre-M3.11) per user approval; M3.11-only cap relaxed to 8,192 B
  // because core skin skills & save migration live in src/core/ (general 5 KB rule unchanged for later milestones).
  const BASELINE_GAME_JS = 670651;
  const gameJsBytes = statSync(new URL("../minigame/game.js", import.meta.url)).size;
  const delta = gameJsBytes - BASELINE_GAME_JS;
  assert.ok(delta <= 8 * 1024, `main game.js delta ${delta} B exceeds M3.11 8 KB limit`);

  for (const rel of ["render/bossFx.ts", "bossFx/constants.ts", "bossFx/math.ts", "bossFx/controller.ts", "bossFx/index.ts"]) {
    const text = readFileSync(new URL(`../minigame/src/${rel}`, import.meta.url), "utf8");
    for (const id of ["thunder_cloud", "flip_beast", "ring_beast"]) {
      assert.ok(!text.includes(`"${id}"`), `${rel} must not contain side Boss id "${id}"`);
    }
  }
});

test("M3.8b: every Boss stays put after defeat and leaves at DEFEAT_HOLD_FRAMES", async () => {
  const { DEFEAT_HOLD_FRAMES } = await import("../minigame/src/core/boss/boss.ts");
  const { createArena } = await import("../minigame/src/core/boss/arena.ts");
  const ids = ["dandelion", "lantern_owl", "lotus_bell", "conch", "gloom_cloud", "bubble_whale", "hourglass_camel", "storm_king"] as const;
  const classes = [...ids.map(id => createArena(id)!.create), ThunderCloud, FlipBeast, RingBeast];
  for (const Create of classes) {
    const world = createWorld([[52, 600, 0, -1], [52, 112, 0, -5]], () => 0);
    const boss = new Create();
    boss.step(world, true);
    boss.hp = 0;
    const [x, y] = [boss.x, boss.y];
    let frames = 0;
    while (!boss.exited && frames < 200) { boss.step(world, true); frames++; }
    assert.equal(frames, DEFEAT_HOLD_FRAMES + 1, boss.id);
    assert.deepEqual([boss.x, boss.y], [x, y], boss.id);
    assert.equal(boss.projectiles.length, 0, boss.id);
  }
});
