// M3.3b block A: one-off recorder for the replay baseline. Run ONCE on the pre-refactor tree:
//   node tools/record-replay.ts
// It refuses to overwrite an existing snapshot; the refactor must match it, never regenerate it.
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { REPLAY_FIELDS, REPLAY_FIXTURE, REPLAY_FRAMES, runScenario, SCENARIOS, scenarioSeed } from "../tests/helpers/replay.ts";

if (existsSync(REPLAY_FIXTURE)) throw new Error("replay snapshot already exists; it must not be regenerated");
const scenarios: Record<string, unknown> = {};
for (const [index, scenario] of SCENARIOS.entries()) scenarios[scenario.name] = runScenario(scenario, scenarioSeed(index));
const json = JSON.stringify({ version: 1, frames: REPLAY_FRAMES, fields: REPLAY_FIELDS, scenarios });
writeFileSync(REPLAY_FIXTURE, gzipSync(json, { level: 9 }));
console.log(`wrote ${REPLAY_FIXTURE.pathname} (${json.length} B raw)`);
