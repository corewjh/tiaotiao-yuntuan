// M3.3b block D: side gameplay ships in subpkg_side1/2/3; the main bundle keeps none of it, and the built
// packages replay the pre-refactor snapshot frame by frame (including their own bundled copies of core helpers).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { REPLAY_FIELDS, REPLAY_FIXTURE, replayScenarios, runScenario, scenarioSeed } from "./helpers/replay.ts";
import type { ReplayRow, ReplaySideModule } from "./helpers/replay.ts";

const root = new URL("../minigame/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const bundle = (path: string) => {
  const module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", read(path))(module, module.exports);
  return module.exports as unknown as ReplaySideModule & Record<string, unknown>;
};

test("game.js no longer contains the Weather, ThunderCloud or FlipBeast implementations", () => {
  const game = read("game.js");
  for (const marker of ["var Weather = class", "PhaseWeather", "ThunderCloud = class", "FlipBeast = class",
    "springFlicker(", "get flipWarning", "drawWeatherCloud", "side_bolt_", "\\u91CD\\u529B\\u5373\\u5C06\\u7FFB\\u8F6C"]) {
    assert.ok(!game.includes(marker), `game.js still contains ${marker}`);
  }
  const side1 = read("subpkg_side1/side1.js"), side2 = read("subpkg_side2/side2.js");
  for (const marker of ["plat_thin", "springFlicker"]) assert.ok(side1.includes(marker), marker);
  assert.ok(side2.includes("flipWarning") && (side2.includes("重力即将翻转") || side2.includes("\\u91CD\\u529B\\u5373\\u5C06\\u7FFB\\u8F6C")));
});

const snapshot = JSON.parse(gunzipSync(readFileSync(REPLAY_FIXTURE)).toString("utf8")) as { scenarios: Record<string, ReplayRow[]> };
const modules = {
  side1: bundle("subpkg_side1/side1.js"), side2: bundle("subpkg_side2/side2.js"), side3: bundle("subpkg_side3/side3.js"),
};

for (const [index, scenario] of replayScenarios(modules).entries()) {
  if (!scenario.name.startsWith("side-")) continue;
  test(`built package replays ${scenario.name} exactly like the pre-refactor snapshot`, () => {
    const expected = snapshot.scenarios[scenario.name];
    const actual = runScenario(scenario, scenarioSeed(index));
    for (let frame = 0; frame < expected.length; frame++) {
      for (let field = 0; field < REPLAY_FIELDS.length; field++) {
        if (actual[frame][field] !== expected[frame][field]) {
          assert.fail(`${scenario.name} frame ${frame} ${REPLAY_FIELDS[field]}: expected ${expected[frame][field]}, got ${actual[frame][field]}`);
        }
      }
    }
  });
}
