import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import data from "../data/endless_chunks.json" with { type: "json" };
import { OBJECT } from "../minigame/src/core/constants.ts";
import { ENDLESS_START_ROWS, EndlessLayout } from "../minigame/src/core/endless.ts";
import type { EndlessPiece } from "../minigame/src/core/endless.ts";

function generate(seed: number, height: number) {
  const layout = new EndlessLayout(seed);
  const pieces: EndlessPiece[] = [];
  do pieces.push(layout.append()); while (-pieces.at(-1)!.top < height);
  return pieces;
}

test("endless library has 30 original chunks per world with only climbing objects", () => {
  const worlds = Array<number>(8).fill(0);
  const allowedTypes = new Set([0, 1, 2, 3, 4, 5, 7, 10, 11, 12, 13, 14, 15, 16]);
  const enemyType = [10, 11, 12, 13, 14, 15, 16, 11];
  for (const { world, height, rows, path, entryX, exitX } of data.chunks) {
    worlds[world - 1]++;
    assert.ok(height >= 150 && height <= 260);
    assert.equal(path[0][0], entryX);
    assert.equal(path.at(-1)![0], exitX);
    for (const [, y, type, param] of rows) {
      assert.ok(0 <= y && y < height);
      assert.ok(allowedTypes.has(type) && param >= 0);
      if (type >= OBJECT.firstEnemy) assert.equal(type, enemyType[world - 1]);
    }
    for (const [x, y] of path) {
      assert.ok(rows.some(row => row[0] === x && row[1] === y && row[2] <= OBJECT.spring));
    }
  }
  assert.deepEqual(worlds, Array(8).fill(30));
});

const root = fileURLToPath(new URL("../", import.meta.url));
const referenceDir = join(root, "reference");
const referenceBin = existsSync(referenceDir)
  ? readdirSync(referenceDir, { recursive: true, encoding: "utf8" })
    .find(path => path.split("/").at(-1) === "enemy_0.bin")
  : undefined;

test("rebuilding levels24 preserves the 24 levels and the eight Boss approaches byte for byte", {
  skip: referenceBin ? false : "The local reference/ binaries are required",
}, () => {
  const tmp = mkdtempSync(join(tmpdir(), "yuntuan-levels-"));
  try {
    mkdirSync(join(tmp, "tools/levels"), { recursive: true });
    mkdirSync(join(tmp, "data/design"), { recursive: true });
    for (const file of ["build_levels.py", "design_boss_levels.py"]) {
      copyFileSync(join(root, "tools/levels", file), join(tmp, "tools/levels", file));
    }
    copyFileSync(join(root, "data/design/extra_stars.json"), join(tmp, "data/design/extra_stars.json"));
    execFileSync("python3", [join(tmp, "tools/levels/build_levels.py"), dirname(join(referenceDir, referenceBin!))]);
    for (const file of ["data/levels24.json", "data/design/boss_approach.json"]) {
      assert.ok(readFileSync(join(tmp, file)).equals(readFileSync(join(root, file))), file);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("same integer seed reproduces all pieces and objects for 20000 units", () => {
  const seed = 2 ** 40 + 346;
  assert.deepEqual(generate(seed, 20000), generate(seed, 20000));
  assert.notDeepEqual(generate(seed, 20000), generate(seed + 1, 20000));
});

test("all seams satisfy path and spike limits for 200 seeded layouts past the world loop", () => {
  let state = 20261118;
  let bridges = 0;
  const coveredSeams = new Set<string>();
  for (let i = 0; i < 200; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    let lowerPath = [{ x: ENDLESS_START_ROWS.find(row => row[3] === -1)![0], y: 0 }];
    let lastPiece: EndlessPiece | undefined;
    for (const piece of generate(state, 45000)) {
      assert.notEqual(piece.chunk, lastPiece?.chunk);
      if (lastPiece) coveredSeams.add(`${lastPiece.world}→${piece.world}`);
      const connection = [lowerPath.at(-1)!, ...(piece.bridge ? [piece.bridge] : []), piece.path[0]];
      if (piece.bridge) {
        bridges++;
        assert.deepEqual(piece.rows[0], [piece.bridge.x, piece.bridge.y, OBJECT.platform, 0]);
      }
      for (let j = 1; j < connection.length; j++) {
        const a = connection[j - 1];
        const b = connection[j];
        assert.ok(a.y > b.y && a.y - b.y <= 68 && Math.abs(a.x - b.x) <= 60,
          JSON.stringify({ seed: state, chunk: piece.chunk, a, b }));
      }
      const below = piece.bridge ? [...lowerPath, piece.bridge] : lowerPath;
      for (const [x, y, type] of piece.rows) {
        if (type !== OBJECT.spike) continue;
        assert.ok(!below.some(point => point.y > y && point.y - y <= 62 && Math.abs(point.x - x) < 28));
      }
      lowerPath = [...piece.path];
      lastPiece = piece;
    }
  }
  assert.ok(bridges > 0);
  for (let world = 1; world <= 8; world++) {
    assert.ok(coveredSeams.has(`${world}→${world}`));
    assert.ok(coveredSeams.has(`${world}→${world % 8 + 1}`));
  }
});

test("each chunk comes from its bottom height's 4500-unit world, looping after world eight", () => {
  for (const seed of [0, -17, 42, 1234, 15476]) {
    for (const { bottom, world, chunk } of generate(seed, 45000)) {
      assert.equal(world, Math.floor(-bottom / 4500) % 8 + 1, `seed ${seed}, bottom ${bottom}`);
      assert.equal(data.chunks[chunk].world, world);
    }
  }
});

test("one orb is placed 24 units above a route platform in each 1000-unit milestone piece", () => {
  for (const seed of [0, 42, -17, 500, 1623]) {
    let next = 1000;
    let previousHeight = 0;
    for (const { bottom, top, path, rows } of generate(seed, 20000)) {
      const orbs = rows.filter(row => row[2] === OBJECT.orb);
      if (-top < next) {
        assert.equal(orbs.length, 0);
        continue;
      }
      assert.equal(orbs.length, 1);
      const [x, y] = orbs[0];
      assert.ok(y >= top && y < bottom && path.some(p => p.x + 6 === x && p.y - 24 === y));
      assert.ok(Math.abs(-y - previousHeight - 1000) <= 260);
      previousHeight = -y;
      next += 1000;
    }
    assert.equal(next, 21000);
  }
});
