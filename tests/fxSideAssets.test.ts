import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import test from "node:test";
import { inflateSync } from "node:zlib";
import { FX1_FILES, FX2_FILES } from "../minigame/src/fx/files.ts";
import { TEXTURES, encode } from "../tools/gen_fx_textures.ts";

// zlib output differs between Node builds, so compare the PNG header and the inflated pixel rows, not the deflate bytes.
function pixels(png: Buffer) {
  const parts: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at), type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") parts.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  return Buffer.concat([png.subarray(0, 33), inflateSync(Buffer.concat(parts))]);
}
const file = (side: number, name: string) => new URL(`../minigame/subpkg_side${side}/${name}`, import.meta.url);
// The package's own package.json says "type": "module", but WeChat evaluates fx.js as CommonJS.
function loadModule(side: number) {
  const module = { exports: {} as { create(images: unknown[]): { textures: number } } };
  new Function("module", "exports", readFileSync(file(side, `side${side}.js`), "utf8"))(module, module.exports);
  return module.exports;
}

test("M3.2b: generator table matches the loader file lists and the committed PNGs pixel for pixel", () => {
  assert.deepEqual(TEXTURES.side1.map(t => t.file.replace(".png", "")), [...FX1_FILES]);
  assert.deepEqual(TEXTURES.side2.map(t => t.file.replace(".png", "")), [...FX2_FILES]);
  for (const side of [1, 2] as const) {
    for (const texture of TEXTURES[`side${side}`]) {
      const bytes = readFileSync(file(side, texture.file));
      assert.ok(pixels(bytes).equals(pixels(encode(texture))), `${texture.file} is reproducible`);
      assert.equal(bytes.readUInt32BE(16), texture.w);
      assert.equal(bytes.readUInt32BE(20), texture.h);
    }
  }
});

test("M3.2b: each side package grows by at most 150 KB (textures plus fx.js)", () => {
  for (const side of [1, 2] as const) {
    const names = [...TEXTURES[`side${side}`].map(t => t.file), `side${side}.js`];
    const total = names.reduce((sum, name) => sum + statSync(file(side, name)).size, 0);
    assert.ok(total <= 150 * 1024, `side${side} adds ${total} B`);
  }
});

test("M3.2b: built fx.js modules are CommonJS and create from the loaded images", () => {
  for (const side of [1, 2] as const) {
    assert.equal(loadModule(side).create([{}, {}]).textures, 2);
  }
});
