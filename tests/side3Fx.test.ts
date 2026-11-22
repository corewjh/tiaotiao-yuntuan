// M3.3b-E: Side 3 portal effects — offline textures, timing curves, deterministic drawing, budgets.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { inflateSync } from "node:zlib";
import { MARKER, OBJECT } from "../minigame/src/core/constants.ts";
import { sideChapter } from "../minigame/src/core/sideChapters.ts";
import { createWorld } from "../minigame/src/core/world.ts";
import type { World } from "../minigame/src/core/types.ts";
import {
  FX3, FX3_FILES, burstAlpha, burstRadius, collapseRing, collapseScale, create, phaseFlashAlpha, phaseRingAlpha,
  suctionAlpha, suctionPhase, telegraphGrowth, trailAlpha,
} from "../minigame/src/side3/fx.ts";
import { PORTAL, PortalController } from "../minigame/src/side3/portal.ts";
import { drawPortalBehind, drawPortalFront, teleportAge } from "../minigame/src/side3/render.ts";
import { RingBeast } from "../minigame/src/side3/ringBeast.ts";
import { pixelRows, SIDE3_TEXTURES } from "../tools/gen_side3_fx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const file = (name: string) => new URL(`../minigame/subpkg_side3/${name}`, import.meta.url);

function rows(png: Buffer) {
  const parts: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at), type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") parts.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  return inflateSync(Buffer.concat(parts));
}

test("fx3 textures match the generator pixel for pixel, follow the table order, and have no visible edge", () => {
  assert.deepEqual(SIDE3_TEXTURES.map(t => t.file.replace(".png", "")), [...FX3_FILES]);
  assert.deepEqual(sideChapter(3).art.fxFiles, [...FX3_FILES]);
  for (const texture of SIDE3_TEXTURES) {
    const png = readFileSync(file(texture.file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [texture.w, texture.h]);
    const raw = rows(png);
    assert.ok(raw.equals(pixelRows(texture)), `${texture.file} is reproducible`);
    const alpha = (x: number, y: number) => raw[y * (texture.w * 4 + 1) + 1 + x * 4 + 3];
    let edge = 0;
    for (let x = 0; x < texture.w; x++) edge = Math.max(edge, alpha(x, 0), alpha(x, texture.h - 1));
    for (let y = 0; y < texture.h; y++) edge = Math.max(edge, alpha(0, y), alpha(texture.w - 1, y));
    assert.ok(edge <= 8, `${texture.file} edge alpha ${edge}`);
  }
});

test("subpkg_side3 grows by at most 150 KB (textures plus side3.js growth over M3.3)", () => {
  const textures = SIDE3_TEXTURES.reduce((sum, t) => sum + statSync(file(t.file)).size, 0);
  const script = statSync(file("side3.js")).size - 79_097; // side3.js at main 672ed7e
  assert.ok(textures + script <= 150 * 1024, `${textures} + ${script}`);
});

test("timing curves: suction, collapse, burst, trail, phase ring and flash", () => {
  for (let i = 0; i < FX3.suctionMotes; i++) {
    assert.equal(suctionPhase(0, i), i / FX3.suctionMotes);
    assert.ok(Math.abs(suctionPhase(FX3.suctionPeriod, i) - suctionPhase(0, i)) < 1e-9); // loops
  }
  assert.equal(suctionAlpha(0), 0);
  assert.ok(suctionAlpha(0.5) > 0.89);
  assert.equal(collapseScale(-1), 1);
  assert.equal(collapseScale(0), 0.35);
  assert.equal(collapseScale(FX3.collapseTicks), 1);
  assert.equal(collapseRing(0), 1);
  assert.equal(collapseRing(FX3.collapseTicks), 0);
  assert.ok(burstRadius(FX3.burstTicks) > burstRadius(1) && burstAlpha(0) === 1 && burstAlpha(FX3.burstTicks) === 0);
  assert.ok(trailAlpha(0) === 1 && trailAlpha(FX3.trailTicks) === 0);
  assert.ok(phaseRingAlpha(0) === 1 && phaseRingAlpha(FX3.phaseTicks) === 0);
  for (let age = -1; age < 10; age += 0.5) assert.ok(phaseFlashAlpha(age) <= 0.2 && phaseFlashAlpha(age) >= 0);
  assert.equal(telegraphGrowth(16, 16), 0);
  assert.equal(telegraphGrowth(0, 16), 1);
});

test("effect code uses no Math.random", () => {
  for (const path of ["side3/fx.ts", "side3/render.ts"]) {
    assert.ok(!readFileSync(new URL(`../minigame/src/${path}`, import.meta.url), "utf8").includes("Math.random"), path);
  }
});

const images = FX3_FILES.map(() => ({ width: 32, height: 32 }) as HTMLImageElement);
function counting() {
  const stats = { draws: 0, maxAlpha: 0, fills: [] as number[] };
  let alpha = 1;
  const ctx = canvasMock({
    drawImage: () => { stats.draws++; },
    fillRect: () => { stats.fills.push(alpha); },
  });
  Object.defineProperty(ctx, "globalAlpha", {
    get: () => alpha, set: (value: number) => { alpha = value; stats.maxAlpha = Math.max(stats.maxAlpha, value); },
  });
  return { ctx, stats };
}

function portalWorld() {
  const rowsData = [[52, 400, OBJECT.platform, MARKER.start], [20, 330, OBJECT.platform, 0], [70, 250, OBJECT.platform, 0],
    [30, 60, OBJECT.platform, 0], [52, 0, OBJECT.platform, MARKER.goal]];
  const world = createWorld(rowsData, () => 0);
  world.camera = 230;
  const portals = new PortalController([
    { id: 1, color: 0, entryRow: 1, exitRow: 2 },
    { id: 2, color: 1, entryRow: 2, exitRow: 3, moveRange: 46 },
  ], world);
  world.sideMod = portals;
  return { world, portals };
}

test("textured vortex, link, afterimages, exit and arrow draw deterministically within budget", () => {
  const fx = create(images);
  assert.equal(fx.textures, FX3_FILES.length);
  const { world, portals } = portalWorld();
  world.tick = 100;
  const a = counting(), b = counting();
  drawPortalBehind(a.ctx, null, portals, world, world.camera, 0.5, undefined, fx);
  drawPortalBehind(b.ctx, null, portals, world, world.camera, 0.5, undefined, fx);
  assert.equal(a.stats.draws, b.stats.draws);
  assert.ok(a.stats.draws > 10 && a.stats.draws <= 40, `${a.stats.draws}`);
  const front = counting();
  drawPortalFront(front.ctx, portals, world, world.camera, 0.5, fx);
  assert.ok(front.stats.draws >= 2, "off-screen exit arrow"); // pair 2 exits above the camera
});

test("teleport age drives the entrance collapse, exit burst and trail; flash stays at most 0.2", () => {
  const fx = create(images);
  const { world, portals } = portalWorld();
  const pair = portals.pairs[0];
  world.tick = 200;
  pair.cooldownUntil = 200 + PORTAL.cooldownTicks; // teleported this tick
  portals.flash = { color: 0, remaining: PORTAL.flashTicks };
  assert.equal(teleportAge(pair, world.tick, 0.5), 0.5);
  const fresh = counting();
  drawPortalBehind(fresh.ctx, null, portals, world, world.camera, 0, undefined, fx);
  const front = counting();
  drawPortalFront(front.ctx, portals, world, world.camera, 0, fx);
  assert.ok(front.stats.fills.every(alpha => alpha <= 0.2) && front.stats.fills.length === 1);
  world.tick = 240;
  portals.flash = null;
  const later = counting();
  drawPortalBehind(later.ctx, null, portals, world, world.camera, 0, undefined, fx);
  assert.ok(fresh.stats.draws > later.stats.draws, `${fresh.stats.draws} > ${later.stats.draws}`);
});

test("Boss door shadow, shockwave warning and phase-change burst read only Boss state", () => {
  const fx = create(images);
  const { world, portals } = portalWorld();
  const boss = new RingBeast();
  world.arena = { phase: "fight", frames: 10, exitFrames: 0, boss, create: RingBeast, presentDuringClimb: false };
  const entry = world.objects[1];
  boss.portalTelegraph = { entry, exitX: 40, exitY: 38, moveRange: 0, moveOriginX: entry.x, color: 0, remaining: 8, total: 16 };
  boss.shockwaveTelegraph = { gapAngle: Math.PI / 2, gapHalfAngle: 0.3, remaining: 8, total: 16 };
  const idle = counting();
  drawPortalFront(idle.ctx, portals, world as World, world.camera, 0, fx);
  assert.ok(idle.stats.draws >= 6, `${idle.stats.draws}`);
  assert.equal(idle.stats.fills.length, 0);
  boss.hp = 30; // drops into phase 2: the boss starts its 30-tick grace on the next sync
  (boss as unknown as { syncPhase(w: World): void }).syncPhase(world);
  assert.equal(boss.phaseGrace, 30);
  const burst = counting();
  drawPortalFront(burst.ctx, portals, world as World, world.camera, 0, fx);
  assert.ok(burst.stats.draws > idle.stats.draws);
  assert.ok(burst.stats.fills.length === 1 && burst.stats.fills[0] <= 0.2);
});

test("the aimed charge shrinks deterministically with or without effect textures", () => {
  const { world, portals } = portalWorld();
  const boss = new RingBeast();
  world.arena = { phase: "fight", frames: 10, exitFrames: 0, boss, create: RingBeast, presentDuringClimb: false };
  const fx = create(images);
  const radius = (textures?: typeof fx) => {
    const radii: number[] = [];
    const ctx = canvasMock({ ellipse: (_x, _y, radiusX) => radii.push(radiusX) });
    drawPortalFront(ctx, portals, world, world.camera, 0, textures);
    return radii;
  };
  const until = (tick: number) => {
    while (world.tick < tick) {
      world.tick++;
      boss.step(world, false);
    }
  };
  until(80);
  assert.deepEqual(radius(fx), radius());
  assert.equal(radius().length, 1);
  const initial = radius()[0];
  until(97);
  assert.equal(radius().length, 1);
  assert.ok(radius()[0] < initial);
  until(98);
  assert.deepEqual(radius(), []);
  assert.equal(boss.animation.action, "attack");
});

test("M3.3f-3: role rings draw a rotating inner pattern with outlined icons, soften (not darken) on cooldown, breathe the up-exit target and burst on appear/vanish", async () => {
  const { softenColor, exitBreath, RING_FX } = await import("../minigame/src/side3/fx.ts");
  const rowsData = [[52, 400, OBJECT.platform, MARKER.start], [8, 112, OBJECT.platform, 0], [52, 106, OBJECT.platform, 0],
    [96, 112, OBJECT.platform, 0], [31, 80, OBJECT.platform, 0], [52, 120, OBJECT.platform, 0], [52, 0, OBJECT.platform, MARKER.goal]];
  const world = createWorld(rowsData, () => 0);
  world.camera = 0;
  const portals = new PortalController([], world);
  world.sideMod = portals;
  const o = world.objects;
  o[4].consumed = true; // upward exit cloud absent until teleport
  const base = { cooldownUntil: 0, moveRange: 0, moveOriginX: 0, movePeriod: 0, dynamic: true } as const;
  portals.setDynamicPairs([
    { ...base, id: 1, color: 2, entry: o[1], exit: o[3], role: "lateral" },
    { ...base, id: 2, color: 0, entry: o[2], exit: o[4], role: "up", ephemeralExit: true },
    { ...base, id: 3, color: 1, entry: o[3], exit: o[5], role: "down" },
  ]);
  const record = () => {
    const strokes: string[] = [];
    const dashes: number[][] = [];
    let arcs = 0;
    let dots = 0;
    const ctx = canvasMock({
      arc() { arcs++; },
      stroke() { strokes.push(String(ctx.strokeStyle)); },
      fill() { if (ctx.fillStyle === "#ffffff" || PORTAL.colors.includes(String(ctx.fillStyle) as never)) dots++; },
      setLineDash(segs: number[]) { dashes.push([...segs]); },
    } as Partial<CanvasRenderingContext2D>);
    return { ctx, strokes, dashes, get arcs() { return arcs; }, get dots() { return dots; } };
  };
  for (const fx of [undefined, create(images)]) {
    world.tick = 50;
    const idle = record();
    drawPortalBehind(idle.ctx, null, portals, world, 0, 0, undefined, fx);
    for (const color of PORTAL.colors) assert.ok(idle.strokes.includes(color), `ring band ${color}`);
    assert.ok(idle.strokes.filter(s => s === "#ffffff").length >= 3, "white rims and icon outlines");
    assert.ok(idle.dashes.length >= 1, "dashed up-exit target");

    // Shared cooldown: bands switch to softened colours that stay light.
    portals.dynamicCooldownUntil = world.tick + 10;
    const cool = record();
    drawPortalBehind(cool.ctx, null, portals, world, 0, 0, undefined, fx);
    for (const color of PORTAL.colors) {
      const soft = softenColor(color);
      assert.ok(cool.strokes.includes(soft));
      const [r, g, b] = soft.match(/\d+/g)!.map(Number);
      assert.ok(0.2126 * r + 0.7152 * g + 0.0722 * b > 150, `${soft} stays bright`);
    }
    portals.dynamicCooldownUntil = 0;

    // Exit cloud appears: light-dot burst for RING_FX.burstTicks, then again when it vanishes.
    o[4].consumed = false;
    world.tick = 60;
    const appear = record();
    drawPortalBehind(appear.ctx, null, portals, world, 0, 0, undefined, fx);
    assert.ok(appear.dots >= RING_FX.burstDots && appear.dots <= 40);
    world.tick = 60 + RING_FX.burstTicks;
    const settled = record();
    drawPortalBehind(settled.ctx, null, portals, world, 0, 0, undefined, fx);
    assert.ok(settled.dots < appear.dots);
    o[4].consumed = true;
    world.tick = 80;
    const vanish = record();
    drawPortalBehind(vanish.ctx, null, portals, world, 0, 0, undefined, fx);
    assert.ok(vanish.dots >= RING_FX.burstDots);
    world.tick = 200;
  }
  assert.notEqual(exitBreath(0), exitBreath(7));
  for (const path of ["side3/fx.ts", "side3/render.ts"]) {
    const source = readFileSync(new URL(`../minigame/src/${path}`, import.meta.url), "utf8");
    assert.ok(!source.includes("shadowBlur") && !source.includes("Math.random"), path);
  }
});
