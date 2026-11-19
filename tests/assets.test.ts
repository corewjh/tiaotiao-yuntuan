import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("logo replacement preserves every UI frame rectangle and anchor", () => {
  assert.deepEqual(JSON.parse(read("minigame/assets/atlas_ui.json")),
    JSON.parse(read("tests/fixtures/atlas_ui_m28.json")));
});

test("rounded logo retains the four exact OFL glyphs and license metadata", () => {
  const svg = read("art/ui_logo.svg");
  assert.ok(svg.includes("<title id=\"title\">跳跳云团</title>"));
  assert.ok(svg.includes("SIL Open Font License 1.1"));
  const paths = [...svg.matchAll(/<path id="glyph-[^"]+" d="([^"]+)"/g)].map(match => match[1]);
  assert.equal(createHash("sha256").update(paths.join("\n")).digest("hex"), "a9092709229c8223728e97510303b8105cc45139d7d64669cca93ec40ffea363");
  const letters = [...svg.matchAll(/<use href="#glyph-([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(letters, ["8df3", "8df3", "4e91", "56e2"]);
});
