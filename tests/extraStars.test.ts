import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import data from "../data/levels24.json" with { type: "json" };
import edits from "../data/design/extra_stars.json" with { type: "json" };
import { COAST_INTERVAL, OBJECT, RUN, VIEW } from "../minigame/src/core/constants.ts";
import { objectBox } from "../minigame/src/core/objects.ts";
import { spawnPlayer, stepPlayer } from "../minigame/src/core/player.ts";
import { NO_INPUT } from "../minigame/src/core/types.ts";
import { auditLevel, FLIGHTS, horizontalStep, straightBoostHeights, TARGET_IDS } from "../tools/levels/star_reach.ts";
import { PAIR_BAND, PAIR_KEEP } from "../tools/levels/design_extra_stars.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const sha = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");
const overlay = edits as { baseline: { levels: Record<string, string>; nonStars: Record<string, string>; endless: string };
  levels: Record<string, { add: number[][]; move: { from: number[]; to: number[] }[]; columns: { ring: number[]; stars: number[][] }[] }> };
const reports = new Map(TARGET_IDS.map(id => [id, auditLevel(data.levels.find(level => level.id === id)!)]));

test("M2.8e: reach profiles reuse the source jump arcs and include an ordinary second jump without invincibility", () => {
  for (const [kind, height] of [["rise", 54], ["spring", 104], ["boost", 190]] as const) {
    const ordinary = FLIGHTS[kind].find(flight => flight.every(frame => !frame.doubled))!;
    assert.equal(-Math.min(...ordinary.map(frame => frame.y)), height);
  }
  assert.equal(-Math.min(...FLIGHTS.rise.flat().map(frame => frame.y)), 74);
});

test("M2.8e: bitset horizontal transitions match the actual core at both tick parities, all coast speeds and edges", () => {
  const actions = [{ ...NO_INPUT }, { ...NO_INPUT, heldL: true }, { ...NO_INPUT, heldR: true },
    { ...NO_INPUT, heldL: true, pressL: true }, { ...NO_INPUT, heldR: true, pressR: true }];
  for (let phase = 0; phase < COAST_INTERVAL; phase++) for (let coast = -RUN; coast <= RUN; coast++) {
    for (const x of [0, 1, 2, 63, 64, 65, 126, 127, 128]) {
      const states = Array<bigint>(RUN * 2 + 1).fill(0n); states[coast + RUN] = 1n << BigInt(x);
      const expected = Array<bigint>(RUN * 2 + 1).fill(0n);
      for (const input of actions) {
        const p = spawnPlayer(x, 0); Object.assign(p, { state: "fall", vy: 1, coast });
        stepPlayer(p, input, phase);
        expected[p.coast + RUN] |= 1n << BigInt(p.x);
      }
      assert.deepEqual(horizontalStep(states, phase), expected);
    }
  }
});

test("M2.8e: the checker recognizes boost-only reach and reports an isolated star above all jump envelopes", () => {
  const report = auditLevel({ id: 0, rows: [[52, 500, 0, -1], [52, 450, 4, 0], [56, 470, 7, 0],
    [56, 270, 7, 0], [56, 0, 7, 0], [0, -500, 0, -5]] });
  assert.ok(report.stars.find(star => star.y === 470)?.modes.includes("ordinary"));
  assert.deepEqual(report.stars.find(star => star.y === 270)?.modes, ["boost"]);
  assert.deepEqual(report.unreachable, [[56, 0]]);
});

test("M2.8e: all eight stage-1 levels have at least 100 reachable stars and the other sixteen levels retain their exact bytes", () => {
  const raw = readFileSync(join(root, "data/levels24.json"), "utf8");
  assert.deepEqual(Object.keys(overlay.levels).map(Number), [...TARGET_IDS]);
  for (const level of data.levels) {
    assert.equal(sha(JSON.stringify(level.rows.filter(row => row[2] !== OBJECT.medal))), overlay.baseline.nonStars[level.id]);
    if (!TARGET_IDS.includes(level.id as typeof TARGET_IDS[number])) {
      const encoded = JSON.stringify(level);
      assert.ok(raw.includes(encoded)); // Compare the actual canonical object substring, not a reformatted file.
      assert.equal(sha(encoded), overlay.baseline.levels[level.id], `unchanged level ${level.id}`);
    } else {
      const report = reports.get(level.id as typeof TARGET_IDS[number])!;
      assert.ok(report.reachable >= 100, `level ${level.id}: ${report.reachable}`);
      assert.deepEqual(report.unreachable, []);
    }
  }
  assert.equal(sha(readFileSync(join(root, "data/endless_chunks.json"))), overlay.baseline.endless);
});

test("M2.8e: every boost has a reachable vertical column and all new stars avoid platforms and complete enemy patrol ranges", () => {
  const live = straightBoostHeights(220);
  for (const id of TARGET_IDS) {
    const level = data.levels.find(level => level.id === id)!, edit = overlay.levels[id], report = reports.get(id)!;
    const rings = level.rows.filter(row => row[2] === OBJECT.boost);
    assert.equal(edit.columns.length, rings.length);
    for (const ring of rings) {
      const column = edit.columns.find(column => column.ring[0] === ring[0] && column.ring[1] === ring[1])!;
      // M2.8f S4 (authorized rewrite): a side-by-side partner ring keeps only PAIR_KEEP stars; the ring with the
      // longest column in each pair keeps 5-8. Was: every column has 5-8 stars.
      const partners = edit.columns.filter(other => other !== column && Math.abs(other.ring[1] - ring[1]) <= PAIR_BAND);
      if (column.stars.length === PAIR_KEEP) assert.ok(partners.some(other => other.stars.length >= 5), `${id} ${ring}`);
      else assert.ok(column.stars.length >= 5 && column.stars.length <= 8);
      // M2.8f S1/S3: no column star sits in the straight-boost dead zone.
      for (const row of column.stars) assert.ok(live.has(ring[1] - row[1]), `${id}: dead-zone star ${row}`);
      assert.equal(new Set(column.stars.map(row => row[0])).size, 1);
      for (const row of column.stars) {
        assert.ok(row[1] < ring[1] && ring[1] - row[1] <= 190);
        const center = row[0] + objectBox(OBJECT.medal).width / 2;
        assert.ok(center >= ring[0] && center <= ring[0] + objectBox(OBJECT.boost).width);
        assert.ok(report.stars.find(star => star.x === row[0] && star.y === row[1])?.modes.includes("boost"));
      }
    }
    for (const row of edit.add) {
      assert.deepEqual(row.slice(2), [OBJECT.medal, 0]);
      assert.ok(level.rows.some(actual => JSON.stringify(actual) === JSON.stringify(row)));
      const star = objectBox(OBJECT.medal);
      assert.ok(row[0] >= 0 && row[0] + star.width <= VIEW);
      for (const [x, y, type, patrol] of level.rows) {
        if (!(type <= OBJECT.spring || type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy)) continue;
        const box = objectBox(type), left = patrol > 0 ? Math.min(x, patrol) : x;
        const right = (patrol > 0 ? Math.max(x, patrol) : x) + box.width;
        assert.ok(!(row[0] < right && row[0] + star.width > left && row[1] < y + box.height && row[1] + star.height > y),
          `overlap ${id}: star ${row}, object ${x},${y},${type}`);
      }
    }
  }
});

test("M2.8e: the Python builder reproduces the overlay with and without reference binaries", () => {
  const tmp = mkdtempSync(join(tmpdir(), "yuntuan-extra-stars-"));
  try {
    mkdirSync(join(tmp, "tools/levels"), { recursive: true }); mkdirSync(join(tmp, "data/design"), { recursive: true });
    for (const file of ["build_levels.py", "design_boss_levels.py"]) copyFileSync(join(root, "tools/levels", file), join(tmp, "tools/levels", file));
    copyFileSync(join(root, "data/design/extra_stars.json"), join(tmp, "data/design/extra_stars.json"));
    copyFileSync(join(root, "data/levels24.json"), join(tmp, "data/levels24.json"));
    const expected = readFileSync(join(root, "data/levels24.json"));
    for (let pass = 0; pass < 2; pass++) {
      execFileSync("python3", [join(tmp, "tools/levels/build_levels.py"), "--overlay-only"]);
      assert.ok(readFileSync(join(tmp, "data/levels24.json")).equals(expected));
    }
    const reference = join(root, "reference");
    const bin = existsSync(reference) ? readdirSync(reference, { recursive: true, encoding: "utf8" }).find(path => path.endsWith("/enemy_0.bin")) : undefined;
    if (bin) {
      execFileSync("python3", [join(tmp, "tools/levels/build_levels.py"), dirname(join(reference, bin))]);
      assert.ok(readFileSync(join(tmp, "data/levels24.json")).equals(expected));
      assert.ok(readFileSync(join(tmp, "data/design/boss_approach.json")).equals(readFileSync(join(root, "data/design/boss_approach.json"))));
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
