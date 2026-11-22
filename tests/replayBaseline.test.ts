// M3.3b block A: frame-by-frame replay of campaign, endless, and all three side chapters and their Bosses.
// The snapshot was recorded before the side refactor and must never be regenerated.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { REPLAY_FIELDS, REPLAY_FIXTURE, REPLAY_FRAMES, runScenario, SCENARIOS, scenarioSeed } from "./helpers/replay.ts";
import type { ReplayRow } from "./helpers/replay.ts";

const snapshot = JSON.parse(gunzipSync(readFileSync(REPLAY_FIXTURE)).toString("utf8")) as {
  version: number; frames: number; fields: string[]; scenarios: Record<string, ReplayRow[]>;
};

test("replay snapshot covers every scenario with the recorded fields", () => {
  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.frames, REPLAY_FRAMES);
  assert.deepEqual(snapshot.fields, [...REPLAY_FIELDS]);
  assert.deepEqual(Object.keys(snapshot.scenarios), SCENARIOS.map(scenario => scenario.name));
});

for (const [index, scenario] of SCENARIOS.entries()) {
  test(`replay ${scenario.name} matches the pre-refactor snapshot frame by frame`, () => {
    const expected = snapshot.scenarios[scenario.name];
    const actual = runScenario(scenario, scenarioSeed(index));
    assert.equal(actual.length, expected.length);
    for (let frame = 0; frame < expected.length; frame++) {
      for (let field = 0; field < REPLAY_FIELDS.length; field++) {
        // JSON stores -0 as 0, so compare with === (positions and speeds are otherwise exact doubles).
        if (actual[frame][field] !== expected[frame][field]) {
          assert.fail(`${scenario.name} frame ${frame} ${REPLAY_FIELDS[field]}: expected ${expected[frame][field]}, got ${actual[frame][field]}`);
        }
      }
    }
  });
}
