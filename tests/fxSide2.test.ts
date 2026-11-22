import assert from "node:assert/strict";
import test from "node:test";
import { FLIP, MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import { collide } from "../minigame/src/core/collide.ts";
import { createObject, objectBox } from "../minigame/src/core/objects.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import type { World } from "../minigame/src/core/types.ts";
import { stepWorld } from "../minigame/src/core/world.ts";
import { createFlipWorld } from "../tools/levels/side2World.ts";
import { FX2, FX2_MAX_DRAWS, FlipFxState, arrowScale, breath, cloudGlow, create, flashAlpha, flowSign, flowSpeed,
  rippleAlpha, rippleRadius, tintLevel, warnBlink } from "../minigame/src/fx/side2.ts";
import { BOTTOM_GLOW_HEIGHT, FLAG_GHOST_ALPHA, directionFlashColor, hoverFlashAlpha, topDangerAlpha } from "../minigame/src/side2/render.ts";
import { canvasMock } from "./helpers/canvas.ts";

const rows = [[52, 700, OBJECT.platform, MARKER.start], [52, 610, OBJECT.platform, MARKER.checkpoint]];
const images = Array.from({ length: 6 }, () => ({}) as HTMLImageElement);

function flipWorld() {
  const world = createFlipWorld(rows);
  world.camera = world.previousCamera = world.cameraTop = 590;
  return world;
}
function at(world: World, tick: number) {
  world.tick = tick;
  world.player.flip!.advance(tick);
}

test("M3.2b-2: the indigo overlay fades over 12 ticks in both directions and continues from a mid-fade level", () => {
  assert.equal(tintLevel(0, -1, 0), 0);
  assert.equal(tintLevel(0, -1, FX2.tintTicks), 1);
  assert.equal(tintLevel(1, 1, 0), 1);
  assert.equal(tintLevel(1, 1, FX2.tintTicks), 0);
  let last = 0;
  for (let age = 0; age <= 12; age++) {
    const level = tintLevel(0, -1, age);
    assert.ok(level >= last, "monotonic");
    last = level;
  }
  assert.ok(tintLevel(0, -1, 6) > 0.4 && tintLevel(0, -1, 6) < 0.6);
  assert.ok(Math.abs(tintLevel(0.5, 1, 0) - 0.5) < 1e-9, "a reversal starts from the current level");
  assert.ok(FX2.tintMax <= 0.16);
});

test("M3.2b-2: ripple spans 20 ticks, expands, fades to nothing; the flash never exceeds 0.15", () => {
  assert.ok(rippleAlpha(0) > 0.5 && rippleAlpha(19) > 0 && rippleAlpha(20) === 0 && rippleAlpha(-1) === 0);
  for (let age = 1; age < 20; age++) {
    assert.ok(rippleRadius(age) > rippleRadius(age - 1));
    assert.ok(rippleAlpha(age) < rippleAlpha(age - 1));
  }
  let peak = 0;
  for (let age = -2; age < 12; age++) peak = Math.max(peak, flashAlpha(age));
  assert.ok(peak > 0 && peak <= 0.15);
  assert.equal(flashAlpha(FX2.flashTicks), 0);
});

test("M3.2b-2: arrow flip swings from the old direction to the new one and clouds glow for 10 ticks", () => {
  assert.equal(arrowScale(0, -1), 1);          // before the switch the arrow still pointed down (+1)
  assert.equal(arrowScale(FX2.arrowTicks, -1), -1);
  assert.equal(arrowScale(100, 1), 1);
  assert.ok(Math.abs(arrowScale(FX2.arrowTicks / 2, -1)) < 1e-9, "edge-on halfway");
  assert.equal(cloudGlow(0), 1);
  assert.equal(cloudGlow(10), 0);
  assert.equal(cloudGlow(-1), 0);
  for (let i = 0; i < 20; i++) assert.ok(breath(i * 3, i) >= 0 && breath(i * 3, i) <= 1);
});

test("M3.2b-2: warning blinks exactly twice and airflow reverses; flow speeds up with vertical speed", () => {
  assert.equal(warnBlink(0), 0);
  assert.ok(Math.abs(warnBlink(10) - 1) < 1e-9 && Math.abs(warnBlink(30) - 1) < 1e-9);
  assert.ok(Math.abs(warnBlink(20)) < 1e-9 && Math.abs(warnBlink(40)) < 1e-9);
  assert.equal(flowSign(-1, false), -1);       // inverted: flows up
  assert.equal(flowSign(-1, true), 1);         // warning: reversed
  assert.equal(flowSign(1, true), -1);
  assert.ok(flowSpeed(7) > flowSpeed(0) && flowSpeed(-7) === flowSpeed(7));
});

test("M3.2b-2: a flip cloud trigger is dated to the exact tick and the flip to the exact switch tick, even when seen late", () => {
  const world = flipWorld();
  const cloud = createObject(52, 610, OBJECT.flipCloud, 0);
  world.objects.push(cloud);
  world.player.x = cloud.x + 23; world.player.y = cloud.y;
  const fx = new FlipFxState();
  at(world, 100); fx.update(world);
  assert.equal(fx.tint(100), 0);
  world.player.flip!.queue(100);
  at(world, 102); fx.update(world);
  assert.equal(fx.triggerTick, 100);
  assert.equal(fx.trigger, cloud);
  at(world, 108); fx.update(world);            // the observer was only called 2 ticks after the switch
  assert.equal(world.player.flip!.direction, -1);
  assert.equal(fx.flipTick, 100 + FLIP.switchTicks);
  assert.equal(fx.direction, -1);
  assert.ok(fx.tint(108) > 0 && fx.tint(108) < 1);
  assert.equal(fx.tint(100 + FLIP.switchTicks + 12), 1);
});

test("M3.2b-2: airflow only shows during inverted fall, drifts upward and reverses on the Boss warning", () => {
  const world = flipWorld();
  const boss = { flipWarning: false, phaseNumber: 1, exited: false };
  world.arena = { phase: "fight", boss } as unknown as World["arena"];
  const fx = new FlipFxState();
  at(world, 10); fx.update(world);
  assert.equal(fx.flowAlpha(10), 0, "normal gravity draws no airflow");
  world.player.flip!.toggle();
  at(world, 11); fx.update(world);
  for (let tick = 12; tick <= 40; tick++) { at(world, tick); fx.update(world); }
  assert.ok(fx.flowAlpha(40) > 0.9);
  assert.ok(fx.drift < 0, "inverted gravity drifts toward the top of the screen");
  const slow = fx.drift;
  world.player.vy = -7;
  at(world, 41); fx.update(world);
  assert.ok(slow - fx.drift > FX2.flowBase + 1, "faster when vertically fast");
  boss.flipWarning = true;
  at(world, 42); fx.update(world);
  assert.equal(fx.sign, 1, "reversed during the warning");
  const before = fx.drift;
  at(world, 43); fx.update(world);
  assert.ok(fx.drift > before);
});

test("M3.2b-2: the update is idempotent within one tick", () => {
  const world = flipWorld();
  const fx = new FlipFxState();
  world.player.flip!.toggle();
  at(world, 5); fx.update(world);
  at(world, 9); fx.update(world);
  const drift = fx.drift;
  fx.update(world); fx.update(world);
  assert.equal(fx.drift, drift);
});

test("M3.2b-2: a revive or gravity reset clears every effect at once", () => {
  const world = flipWorld();
  const fx = new FlipFxState();
  world.arena = { phase: "fight", boss: { flipWarning: true, phaseNumber: 1, exited: false } } as unknown as World["arena"];
  world.player.flip!.gravityScale = 2;
  world.player.flip!.toggle();
  for (let tick = 1; tick <= 30; tick++) { at(world, tick); fx.update(world); }
  assert.ok(fx.warnAmount > 0.9 && fx.pulseAmount > 0.9 && fx.tint(30) === 1);
  // A real death: the player and objects are rebuilt and gravity is reset.
  const oldPlayer = world.player;
  world.arena = null;
  world.player.y = world.camera + VIEW + FLIP.invertedDeathMargin + 5;
  world.player.vy = 0;
  world.player.state = "fall";
  for (let i = 0; i < 80 && world.player === oldPlayer; i++) { world.tick++; stepWorld(world, NO_INPUT); }
  assert.notEqual(world.player, oldPlayer);
  assert.equal(world.player.flip!.direction, 1);
  fx.update(world);
  assert.equal(fx.tint(world.tick), 0);
  assert.equal(fx.flowAlpha(world.tick), 0);
  assert.equal(fx.warnAmount, 0);
  assert.equal(fx.pulseAmount, 0);
  assert.equal(fx.trigger, null);
  assert.equal(fx.flipTick < -1e8, true, "no ripple or flash after the reset");
});

test("M3.2b-2: a Boss phase change resets gravity and drops the effects without a ripple", () => {
  const world = flipWorld();
  const fx = new FlipFxState();
  const boss = { flipWarning: true, phaseNumber: 1, exited: false };
  world.arena = { phase: "fight", boss } as unknown as World["arena"];
  world.player.flip!.toggle();
  for (let tick = 1; tick <= 20; tick++) { at(world, tick); fx.update(world); }
  boss.phaseNumber = 2;
  world.player.flip!.reset();
  at(world, 21); fx.update(world);
  assert.equal(fx.direction, 1);
  assert.equal(fx.flowAlpha(21), 0);
  assert.equal(fx.flipTick < -1e8, true);
});

function worstCase() {
  const world = flipWorld();
  for (let i = 0; i < 6; i++) world.objects.push(createObject(40 + i * 8, 600 + i * 6, OBJECT.flipCloud, 0));
  world.arena = { phase: "fight", boss: { flipWarning: true, phaseNumber: 3, exited: false } } as unknown as World["arena"];
  world.player.flip!.gravityScale = 2;
  const hooks = create(images);
  world.player.flip!.queue(0);
  for (let tick = 1; tick <= 8; tick++) { at(world, tick); hooks.state.update(world); }
  return { world, hooks };
}

test("M3.2b-2: one frame never draws more than 40 images, even with every effect active", () => {
  const { world, hooks } = worstCase();
  let draws = 0;
  const ctx = canvasMock({ drawImage() { draws++; } });
  hooks.sky(ctx, world, 400, 700);
  hooks.behind(ctx, world, 590, 0.5);
  hooks.front(ctx, world, 0.5, 300, 500);
  assert.ok(draws > 20, `exercised ${draws} draws`);
  assert.ok(draws <= FX2_MAX_DRAWS && FX2_MAX_DRAWS <= 40, `${draws} / ${FX2_MAX_DRAWS}`);
});

test("M3.2b-2: drawing is deterministic, never calls Math.random and leaves canvas state balanced", () => {
  const record = () => {
    const { world, hooks } = worstCase();
    const log: string[] = [];
    let depth = 0;
    const ctx = canvasMock({
      save() { depth++; }, restore() { depth--; },
      drawImage(...args: unknown[]) { log.push(args.slice(1).map(v => Number(v).toFixed(3)).join(",")); },
    } as Partial<CanvasRenderingContext2D>);
    const random = Math.random;
    Math.random = () => { throw new Error("Math.random used"); };
    try {
      hooks.behind(ctx, world, 590, 0.25);
      hooks.front(ctx, world, 0.25, 300, 500);
    } finally { Math.random = random; }
    assert.equal(depth, 0);
    return log;
  };
  assert.deepEqual(record(), record());
});

test("M3.2b-2: worlds without gravity flip draw nothing", () => {
  const { world, hooks } = worstCase();
  world.player.flip = undefined;
  let draws = 0;
  const ctx = canvasMock({ drawImage() { draws++; }, fillRect() { draws++; } });
  hooks.sky(ctx, world, 400, 700);
  hooks.behind(ctx, world, 590, 0);
  hooks.front(ctx, world, 0, 0, 0);
  assert.equal(draws, 0);
});

test("M3.3d-1: hover draws the direction arrow and blue/orange screen flash; inverted climb draws the 2-unit red band and off-bottom arrow", () => {
  assert.ok(hoverFlashAlpha(0) > 0 && hoverFlashAlpha(8) === 0);
  assert.ok(directionFlashColor(1, 0.2).startsWith("rgba(72, 168, 255,"));
  assert.ok(directionFlashColor(-1, 0.2).startsWith("rgba(255, 148, 48,"));

  const world = flipWorld();
  const cloud = createObject(52, 610, OBJECT.flipCloud, 0);
  const p = world.player;
  p.x = cloud.x + objectBox(cloud.type).width / 2;
  p.y = cloud.y + 2;
  p.vy = 4;
  p.py = p.y - p.vy;
  p.state = "fall";
  collide(world, [cloud]);

  const fills: { style: string; rect: number[] }[] = [];
  const stops: string[] = [];
  let polyFills = 0;
  const gradient = () => ({ addColorStop(_at: number, color: string) { stops.push(color); } });
  const ctx = canvasMock({
    fillRect(x: number, y: number, w: number, h: number) {
      fills.push({ style: String(ctx.fillStyle), rect: [x, y, w, h] });
    },
    fill() { polyFills++; },
    createLinearGradient: gradient,
    createRadialGradient: gradient,
  } as unknown as Partial<CanvasRenderingContext2D>);

  world.sideMod!.drawFront!(ctx, null, world, world.camera, 0, 384, 500);
  assert.ok(fills.some(entry => entry.rect[2] === 768 && entry.rect[3] === 1024));
  assert.ok(stops.some(color => color.startsWith("rgba(255, 148, 48,")));
  assert.equal(polyFills, 1);

  // Inverted climb draws the 6-unit warm bottom glow and off-bottom arrow when below the bottom edge.
  fills.length = 0;
  stops.length = 0;
  polyFills = 0;
  for (let i = 0; i < FLIP.hoverTicks + FLIP.switchTicks; i++) stepWorld(world, NO_INPUT);
  assert.equal(p.flip!.direction, -1);
  world.sideMod!.drawFront!(ctx, null, world, world.camera, 0, 384, 1040);
  assert.ok(fills.some(entry => entry.rect[1] === 1024 - BOTTOM_GLOW_HEIGHT && entry.rect[3] === BOTTOM_GLOW_HEIGHT));
  assert.ok(stops.some(color => color.startsWith("rgba(255, 92, 76,")));
  assert.equal(polyFills, 1);
});

test("M3.3e-2: inverted climb draws dashed goal outlines, gray finish flag, blinking top danger band, and 6-tick solid fade-in", () => {
  assert.equal(topDangerAlpha(0, false), topDangerAlpha(3, false));
  assert.notEqual(topDangerAlpha(0, true), topDangerAlpha(1.5, true));

  const goalRows = [
    [52, 400, OBJECT.platform, MARKER.start],
    [4, 128, OBJECT.platform, MARKER.goal],
    [28, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.platform, MARKER.goal],
    [76, 128, OBJECT.platform, MARKER.goal],
    [100, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.finishFlag, 0],
  ];
  const world = createFlipWorld(goalRows);
  world.camera = world.previousCamera = 64;
  world.player.flip!.toggle();
  world.player.x = 64;
  world.player.y = 200;
  world.player.vy = 0;
  stepWorld(world, NO_INPUT);

  const dashes: number[][] = [];
  const sprites: { key: string; effect: unknown; alpha: number }[] = [];
  const fills: { style: string; rect: number[] }[] = [];
  const stops: string[] = [];
  const gradient = () => ({ addColorStop(_at: number, color: string) { stops.push(color); } });
  const ctx = canvasMock({
    setLineDash(segs: number[]) { dashes.push([...segs]); },
    fillRect(x: number, y: number, w: number, h: number) { fills.push({ style: String(ctx.fillStyle), rect: [x, y, w, h] }); },
    createLinearGradient: gradient,
    createRadialGradient: gradient,
  } as unknown as Partial<CanvasRenderingContext2D>);
  const art = {
    sprite(_c: CanvasRenderingContext2D, key: string, _x: number, _y: number, _w?: number, _h?: number, effect?: unknown) {
      sprites.push({ key, effect, alpha: ctx.globalAlpha });
    },
  };

  // Inverted: dashed outlines for all 5 goal clouds, gray flag, top danger band down to goal line.
  world.sideMod!.drawBehind!(ctx, art, world, world.camera, 0);
  assert.equal(dashes.length, 5);
  ctx.globalAlpha = 1;
  const flag = world.objects.find(obj => obj.type === OBJECT.finishFlag)!;
  assert.equal(world.sideMod!.drawCloud!(ctx, art, flag, 312, 512), true);
  assert.deepEqual(sprites.at(-1), { key: "flag_goal", effect: "gray", alpha: FLAG_GHOST_ALPHA });
  ctx.globalAlpha = 1;
  world.sideMod!.drawFront!(ctx, art, world, world.camera, 0, 384, 600);
  assert.ok(fills.some(entry => entry.rect[1] === 0 && entry.rect[3] === 512));
  assert.ok(stops.some(color => color.startsWith("rgba(96, 14, 34,")));

  // Restore normal gravity away from the goal row: goal clouds fade from outline to solid over 6 ticks.
  world.player.flip!.toggle();
  const goalCloud = world.objects.find(obj => obj.param === MARKER.goal)!;
  stepWorld(world, NO_INPUT); // tick 1 of 6
  sprites.length = 0;
  ctx.globalAlpha = 1;
  assert.equal(world.sideMod!.drawCloud!(ctx, art, goalCloud, 312, 512), true);
  assert.equal(sprites.length, 1);
  assert.ok(sprites[0].alpha > 0 && sprites[0].alpha < 1);
  for (let i = 0; i < 5; i++) stepWorld(world, NO_INPUT); // ticks 2..6 -> solid
  assert.equal(world.sideMod!.drawCloud!(ctx, art, goalCloud, 312, 512), false);
});

test("M3.3f-1: edge flash peaks at most 0.25, the hover arrow pops with an overshoot, and the bottom glow breathes", async () => {
  const { arrowPop, bottomGlowAlpha } = await import("../minigame/src/side2/render.ts");
  for (let age = -1; age <= 10; age += 0.25) assert.ok(hoverFlashAlpha(age) >= 0 && hoverFlashAlpha(age) <= 0.25);
  assert.equal(arrowPop(0), 0.35);
  assert.equal(arrowPop(4), 1);
  assert.ok([1, 2, 3, 3.5].some(age => arrowPop(age) > 1), "springy overshoot");
  const glow = Array.from({ length: 40 }, (_, t) => bottomGlowAlpha(t));
  assert.ok(Math.max(...glow) - Math.min(...glow) > 0.2);
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../minigame/src/side2/render.ts", import.meta.url), "utf8");
  assert.ok(!source.includes("shadowBlur") && !source.includes("Math.random"));
});

test("M3.3f-2: goal ghosts float, embers stay within 16 sparkles, and solidifying draws a spreading ring plus a flag flash", () => {
  const goalRows = [
    [52, 400, OBJECT.platform, MARKER.start],
    [4, 128, OBJECT.platform, MARKER.goal],
    [28, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.platform, MARKER.goal],
    [76, 128, OBJECT.platform, MARKER.goal],
    [100, 128, OBJECT.platform, MARKER.goal],
    [52, 128, OBJECT.finishFlag, 0],
  ];
  const world = createFlipWorld(goalRows);
  world.camera = world.previousCamera = 64;
  world.player.flip!.toggle();
  Object.assign(world.player, { x: 64, y: 200, vy: 0 });
  stepWorld(world, NO_INPUT);

  const arcs: number[] = [];
  let rects = 0;
  let strokes = 0;
  const sprites: { effect: unknown; alpha: number }[] = [];
  const ctx = canvasMock({
    arc(_x: number, y: number) { arcs.push(y); },
    fillRect() { rects++; },
    stroke() { strokes++; },
  } as Partial<CanvasRenderingContext2D>);
  const art = { sprite(_c: CanvasRenderingContext2D, _k: string, _x: number, _y: number, _w?: number, _h?: number, effect?: unknown) {
    sprites.push({ effect, alpha: ctx.globalAlpha });
  } };

  world.sideMod!.drawBehind!(ctx, art, world, world.camera, 0);
  const first = [...arcs];
  arcs.length = 0;
  world.tick += 9;
  world.sideMod!.drawBehind!(ctx, art, world, world.camera, 0);
  assert.notDeepEqual(arcs, first, "outlines float over time");

  rects = 0;
  world.sideMod!.drawFront!(ctx, art, world, world.camera, 0, 384, 600);
  assert.ok(rects <= 2 + 2 * 16 + 1, `${rects} rects`); // wash + edge glow + 16 two-bar sparkles + bottom glow

  world.player.flip!.toggle();
  world.player.y = 200;
  stepWorld(world, NO_INPUT);
  const cloud = world.objects.find(obj => obj.param === MARKER.goal)!;
  const flag = world.objects.find(obj => obj.type === OBJECT.finishFlag)!;
  strokes = 0;
  ctx.globalAlpha = 1;
  assert.equal(world.sideMod!.drawCloud!(ctx, art, cloud, 312, 512), true);
  assert.ok(strokes >= 3, "outline plus a two-pass spreading ring");
  sprites.length = 0;
  ctx.globalAlpha = 1;
  assert.equal(world.sideMod!.drawCloud!(ctx, art, flag, 312, 512), true);
  assert.equal(sprites.length, 2);
  assert.equal(sprites[1].effect, true);
  assert.ok(sprites[1].alpha > 0 && sprites[1].alpha <= 1);
});
