import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MARKER, OBJECT, VIEW } from "../minigame/src/core/constants.ts";
import type { SideLevel } from "../minigame/src/platform/side1.ts";

const root = new URL("../minigame/", import.meta.url);
const raw = readFileSync(new URL("subpkg_side1/levels.json", root), "utf8");
const { levels } = JSON.parse(raw) as { levels: SideLevel[] };

test("side 1: the registered subpackage owns four independent stages and their opening buffer", () => {
  const { subpackages } = JSON.parse(readFileSync(new URL("game.json", root), "utf8"));
  assert.ok(subpackages.some((entry: { name: string; root: string }) =>
    entry.name === "side1" && entry.root === "subpkg_side1"));
  assert.deepEqual(levels.map(level => level.id), [101, 102, 103, 104]);
  assert.deepEqual(levels.map(level => level.kind), ["climb", "climb", "climb", "boss"]);
  assert.deepEqual(levels.map(level => level.weather?.mode), ["rain", "sun", "windLightning", undefined]);
  for (const level of levels) {
    const starts = level.rows.filter(row => row[3] === MARKER.start);
    assert.equal(starts.length, 1);
    assert.equal(starts[0][2], OBJECT.platform);
    assert.ok(level.rows.some(row => row[3] === MARKER.goal));
    const checkpoint = level.kind === "boss" ? MARKER.upperCheckpoint : MARKER.checkpoint;
    assert.ok(level.rows.some(row => row[2] === OBJECT.platform && row[3] === checkpoint));
    assert.ok(level.rows.filter(row => row[2] === OBJECT.medal).length >= 100);
    if (level.weather) {
      assert.equal(level.weather.aboveY, starts[0][1] - VIEW);
      assert.ok(!level.rows.some(row => row[2] === OBJECT.thinCloud && row[1] > level.weather!.aboveY!));
    }
  }
});

test("side 1: failed downloads, timeouts and invalid JSON can retry before success is cached", async () => {
  const requests: { name: string; success: () => void; fail: () => void }[] = [];
  let reads = 0;
  let source = "invalid";
  Object.assign(globalThis, { wx: {
    loadSubpackage(request: typeof requests[number]) { requests.push(request); },
    getFileSystemManager() {
      return { readFileSync(path: string, encoding: string) {
        assert.equal(path, "subpkg_side1/levels.json");
        assert.equal(encoding, "utf8");
        reads++;
        return source;
      } };
    },
  } });
  const { loadSideLevels } = await import("../minigame/src/platform/side1.ts");
  const failure = loadSideLevels();
  assert.equal(requests[0].name, "side1");
  requests[0].fail();
  assert.equal(await failure, null);
  assert.equal(reads, 0);
  assert.equal(await loadSideLevels(1), null);
  requests[1].success();
  assert.equal(reads, 0);
  const invalid = loadSideLevels();
  requests[2].success();
  assert.equal(await invalid, null);
  assert.equal(reads, 1);
  source = raw;
  const success = loadSideLevels();
  assert.equal(loadSideLevels(), success);
  requests[3].success();
  assert.deepEqual(await success, levels);
  assert.equal(loadSideLevels(), success);
  assert.equal(requests.length, 4);
  assert.equal(reads, 2);
});
