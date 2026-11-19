import assert from "node:assert/strict";
import test from "node:test";
import { VIEW } from "../minigame/src/core/constants.ts";
import { createEndlessWorld, createWorld } from "../minigame/src/core/world.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const { drawWorld } = await import("../minigame/src/render/renderer.ts");
Reflect.deleteProperty(globalThis, "wx");

test("M2.8d: campaign progress draws all four active portraits at the original marker positions", () => {
  for (const character of [0, 1, 2, 3] as const) {
    const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]], () => 0.5, null, character);
    world.objects = []; world.cameraTop = 0; world.mapHeight = VIEW + 600;
    const sprites: { key: string; x: number; y: number; width?: number }[] = [];
    const art = { sprite(_: unknown, key: string, x: number, y: number, width?: number) { sprites.push({ key, x, y, width }); } } as never;
    for (const [camera, expectedY] of [[600, 768], [300, 512], [0, 256]]) {
      world.camera = world.previousCamera = camera;
      const before = JSON.stringify(world);
      sprites.length = 0;
      drawWorld(canvasMock(), art, world, 1, true);
      assert.deepEqual(sprites.find(sprite => sprite.key === `ui_char_${character}`),
        { key: `ui_char_${character}`, x: 721, y: expectedY, width: 44 });
      assert.ok(!sprites.some(sprite => sprite.key === "ui_progress_marker"));
      assert.equal(JSON.stringify(world), before);
    }
  }
});

test("M2.8d: portrait keeps camera interpolation and has a white backing with a 2 px indigo outline", () => {
  const world = createWorld([[0, 600, 0, -1], [0, 92, 0, -5]]);
  world.objects = []; world.cameraTop = 0; world.mapHeight = VIEW + 600;
  world.previousCamera = 600; world.camera = 0;
  const circles: number[][] = [], paints: string[] = [];
  const ctx = canvasMock({ arc(x, y, radius) { circles.push([x, y, radius]); },
    fill() { paints.push(String(this.fillStyle)); }, stroke() { paints.push(`${String(this.strokeStyle)}:${this.lineWidth}`); } });
  const sprites: { key: string; y: number }[] = [];
  const art = { sprite(_: unknown, key: string, _x: number, y: number) { sprites.push({ key, y }); } } as never;
  drawWorld(ctx, art, world, 0.25, true);
  assert.deepEqual(circles, [[721, 640, 24]]);
  assert.deepEqual(paints, ["#FFFFFF", "#171c44:2"]);
  assert.equal(sprites.find(sprite => sprite.key === "ui_char_0")?.y, 640);
});

test("M2.8d: endless HUD stays unchanged and does not add a finite progress bar or portrait marker", () => {
  for (const character of [0, 1, 2, 3] as const) {
    const world = createEndlessWorld(42, character);
    world.objects = [];
    const sprites: string[] = [];
    const art = { sprite(_: unknown, key: string) { sprites.push(key); } } as never;
    drawWorld(canvasMock(), art, world, 1, true);
    assert.ok(!sprites.some(key => key.startsWith("ui_progress_") || key.startsWith("ui_char_")));
    assert.ok(sprites.includes("ui_icon_medal"));
    assert.ok(sprites.includes("txt_score"));
  }
});
