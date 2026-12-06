// M3.3c §0: node tools/replace-replay-scenes.ts <key> [<key> ...]
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { REPLAY_FIELDS, REPLAY_FIXTURE, REPLAY_FRAMES, runScenario, SCENARIOS, scenarioSeed } from "../tests/helpers/replay.ts";
import type { ReplayRow } from "../tests/helpers/replay.ts";

const allowed = new Set([
  "main-3-boss", "main-15-boss",
  "side-104-boss", "side-104-boss-late", "side-201", "side-204-boss", "side-204-boss-late",
  "side-301", "side-303", "side-304-boss", "side-304-boss-late",
]);
const keys = process.argv.slice(2);
if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !allowed.has(key))) {
  throw new Error("Specify distinct authorized replay keys: " + [...allowed].join(", "));
}

const snapshot = JSON.parse(gunzipSync(readFileSync(REPLAY_FIXTURE)).toString("utf8")) as {
  version: number; frames: number; fields: string[]; scenarios: Record<string, ReplayRow[]>;
};
if (snapshot.version !== 1 || snapshot.frames !== REPLAY_FRAMES || !isDeepStrictEqual(snapshot.fields, [...REPLAY_FIELDS])
  || !isDeepStrictEqual(Object.keys(snapshot.scenarios), SCENARIOS.map(scenario => scenario.name))) {
  throw new Error("Replay fixture schema or scenario list differs from the replay harness");
}

for (const key of keys) {
  const index = SCENARIOS.findIndex(scenario => scenario.name === key);
  snapshot.scenarios[key] = runScenario(SCENARIOS[index], scenarioSeed(index));
}

const temporary = new URL(`replay-${process.pid}.tmp`, REPLAY_FIXTURE);
try {
  writeFileSync(temporary, gzipSync(JSON.stringify(snapshot), { level: 9 }));
  renameSync(temporary, REPLAY_FIXTURE);
} finally {
  rmSync(temporary, { force: true });
}
console.log("Replaced replay keys: " + keys.join(", "));
