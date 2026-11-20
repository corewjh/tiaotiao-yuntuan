import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("logo replacement preserves every UI frame rectangle and anchor", () => {
  assert.deepEqual(JSON.parse(read("minigame/assets/atlas_ui.json")),
    JSON.parse(read("tests/fixtures/atlas_ui_m28.json")));
});

test("M2.8f: the wordmark is typeset by script from the real OFL ZCOOL KuaiLe font, kept out of the game package", () => {
  // Rewritten (authorized, L1): the old test hashed the polygon glyph paths of art/ui_logo.svg, which is now deleted.
  const script = read("tools/fonts/render_logo.py");
  assert.ok(script.includes('TEXT = "跳跳云团"'));
  const font = readFileSync(new URL("../tools/fonts/ZCOOLKuaiLe-Regular.ttf", import.meta.url));
  const digest = createHash("sha256").update(font).digest("hex");
  assert.ok(script.includes(`FONT_SHA256 = "${digest}"`));
  assert.ok(read("tools/fonts/OFL.txt").includes("SIL Open Font License, Version 1.1"));
  assert.ok(!existsSync(new URL("../art/ui_logo.svg", import.meta.url)));
  const fonts = readdirSync(new URL("../minigame/", import.meta.url), { recursive: true })
    .map(String).filter(name => /\.(ttf|otf|woff2?)$/i.test(name));
  assert.deepEqual(fonts, []);
});
