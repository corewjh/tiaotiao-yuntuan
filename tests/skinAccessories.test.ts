import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { resolveHeadAnchor, drawSkinAccessory, HEAD_ANCHORS } from "../minigame/src/skins/accessories.ts";
import { createSkinPack } from "../minigame/src/skins/index.ts";
import { COSMETICS, equippedAppearance } from "../minigame/src/core/shop.ts";

function makeMockCtx() {
  const ops: string[] = [];
  let depth = 0;
  const ctx: Record<string, unknown> = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineJoin: "miter",
    lineCap: "butt",
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    save() { depth++; ops.push("save"); },
    restore() { depth--; ops.push("restore"); },
    translate(x: number, y: number) { ops.push(`translate:${x.toFixed(1)},${y.toFixed(1)}`); },
    rotate(r: number) { ops.push(`rotate:${r.toFixed(2)}`); },
    beginPath() { ops.push("beginPath"); },
    closePath() { ops.push("closePath"); },
    moveTo() { ops.push("moveTo"); },
    lineTo() { ops.push("lineTo"); },
    quadraticCurveTo() { ops.push("quad"); },
    arc() { ops.push("arc"); },
    fill() { ops.push("fill"); },
    stroke() { ops.push("stroke"); },
    fillText(t: string) { ops.push(`text:${t}`); },
    drawImage() { ops.push("drawImage"); },
    getImageData(_x: number, _y: number, w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, ops, depth: () => depth };
}

test("head anchors cover every character action frame, portrait, and cheer frame", () => {
  const poses = ["rise_0", "rise_1", "rise_2", "fall_0", "fall_1", "land", "dbl_0", "dbl_1", "dbl_2", "hurt", "dead"];
  for (let c = 0; c < 4; c++) {
    const prefix = c === 0 ? "player" : `p${c}`;
    for (const pose of poses) {
      const hit = resolveHeadAnchor(`${prefix}_${pose}`);
      assert.ok(hit, `expected anchor for ${prefix}_${pose}`);
      assert.equal(hit.character, c);
      assert.equal(hit.pose, pose);
      assert.ok(hit.anchor.nx > 0 && hit.anchor.nx < 1);
      assert.ok(hit.anchor.ny > 0 && hit.anchor.ny < 1);
    }
    const portrait = resolveHeadAnchor(`ui_char_${c}`);
    assert.ok(portrait, `expected anchor for ui_char_${c}`);
    assert.equal(portrait.character, c);
    assert.equal(portrait.pose, "portrait");
    for (let f = 0; f < 4; f++) {
      const cheer = resolveHeadAnchor(`cheer_${c}_${f}`);
      assert.ok(cheer, `expected anchor for cheer_${c}_${f}`);
      assert.equal(cheer.character, c);
    }
  }
  assert.equal(resolveHeadAnchor("player_inv"), null);
  assert.equal(resolveHeadAnchor("ui_char_locked"), null);
  assert.equal(resolveHeadAnchor("plat_normal"), null);
  assert.equal(resolveHeadAnchor("medal_0"), null);

  // Somersault dbl_1 is upside down; land is squished lower than rise_0.
  assert.equal(HEAD_ANCHORS.dbl_1.rot, Math.PI);
  assert.ok(HEAD_ANCHORS.dbl_1.ny > 0.75);
  assert.ok(HEAD_ANCHORS.land.ny > HEAD_ANCHORS.rise_0.ny);
});

test("all five skins draw accessories with balanced save/restore and non-empty strokes", () => {
  const skinIds = ["palette-white", "palette-pink", "palette-lazy", "palette-egg", "crown-palette"];
  for (const id of skinIds) {
    const { ctx, ops, depth } = makeMockCtx();
    const ok = drawSkinAccessory(ctx, "player_rise_0", 10, 20, 96, 112, id);
    assert.equal(ok, true, `accessory should draw for ${id}`);
    assert.equal(depth(), 0, `save/restore balanced for ${id}`);
    assert.ok(ops.includes("fill"), `${id} fills shapes`);
    assert.ok(ops.includes("stroke"), `${id} strokes outlines`);
  }
  const { ctx } = makeMockCtx();
  assert.equal(drawSkinAccessory(ctx, "player_rise_0", 0, 0, 96, 112, "unknown-skin"), false);
  assert.equal(drawSkinAccessory(ctx, "plat_normal", 0, 0, 144, 48, "palette-white"), false);
});

test("Artwork.sprite draws accessories for equipped character sprites and portraits only", async () => {
  (globalThis as Record<string, unknown>).wx = {
    createCanvas: () => {
      const { ctx } = makeMockCtx();
      return { width: 0, height: 0, getContext: () => ctx };
    },
    getFileSystemManager: () => ({ readFileSync: () => "" }),
  };
  const { Artwork } = await import("../minigame/src/render/artwork.ts");
  const { setSkinPackForTest } = await import("../minigame/src/render/skinPack.ts");
  const drawn: { key: string; skinId: string; w: number; h: number }[] = [];
  const basePack = createSkinPack();
  setSkinPackForTest({
    ...basePack,
    drawAccessory(ctx, key, left, top, w, h, skinId) {
      drawn.push({ key, skinId, w, h });
      basePack.drawAccessory?.(ctx, key, left, top, w, h, skinId);
    },
  });
  try {
    const art = new Artwork();
    const img = {} as HTMLImageElement;
    const frames = (art as unknown as { frames: Map<string, { image: HTMLImageElement; frame: { rect: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } } }> }).frames;
    frames.set("player_rise_0", { image: img, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("player_inv", { image: img, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("p1_land", { image: img, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("p2_dbl_1", { image: img, frame: { rect: { x: 0, y: 0, w: 96, h: 112 }, anchor: { x: 48, y: 112 } } });
    frames.set("ui_char_2", { image: img, frame: { rect: { x: 0, y: 0, w: 96, h: 96 }, anchor: { x: 48, y: 48 } } });
    frames.set("plat_normal", { image: img, frame: { rect: { x: 0, y: 0, w: 144, h: 48 }, anchor: { x: 72, y: 0 } } });

    art.appearance = equippedAppearance({ skins: { 0: "palette-white", 2: "crown-palette" } });
    const { ctx } = makeMockCtx();

    art.sprite(ctx, "player_rise_0", 100, 200);
    art.sprite(ctx, "player_inv", 100, 200);
    art.sprite(ctx, "p1_land", 100, 200); // char 1 has default skin -> no accessory
    art.sprite(ctx, "p2_dbl_1", 100, 200);
    art.sprite(ctx, "ui_char_2", 100, 200, 64);
    art.sprite(ctx, "plat_normal", 100, 200);

    assert.deepEqual(
      drawn.map(d => [d.key, d.skinId]),
      [
        ["player_rise_0", "palette-white"],
        ["p2_dbl_1", "crown-palette"],
        ["ui_char_2", "crown-palette"],
      ],
    );

    // Graceful fallback when subpkg_skins is absent.
    setSkinPackForTest(null);
    assert.doesNotThrow(() => art.sprite(ctx, "player_rise_0", 100, 200));
  } finally {
    setSkinPackForTest(null);
  }
});

test("shop skin card draws preview accessory and subpkg_skins bundle exports drawAccessory", () => {
  const code = readFileSync("minigame/subpkg_skins/game.js", "utf8");
  const mod: { exports: { createSkinPack?: () => ReturnType<typeof createSkinPack> } } = { exports: {} };
  new Function("module", "exports", code)(mod, mod.exports);
  assert.equal(typeof mod.exports.createSkinPack, "function");
  const pack = mod.exports.createSkinPack!();
  assert.equal(typeof pack.drawAccessory, "function");

  const skin = COSMETICS.find(c => c.id === "palette-pink");
  assert.ok(skin && skin.kind === "skin");
  const { ctx, ops, depth } = makeMockCtx();
  pack.drawShopSkin(ctx, skin, { x: 84, y: 273, w: 290, h: 170 });
  assert.equal(depth(), 0);
  assert.ok(ops.includes("arc"), "shop skin preview draws grape accessory");
  assert.ok(ops.some(op => op.startsWith("text:")), "shop skin draws title and skill desc");
});
