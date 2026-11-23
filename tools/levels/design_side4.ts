#!/usr/bin/env node
/** M3.4: Offline designer for Side 4 levels and song_moli.json.
 * - 401: verbatim copy of mainline 1-1.
 * - 402: generated from 《茉莉花》 (1=F, 4/4, 14 bars, 69 notes), verified with a no-double-jump
 *   fixed-step physics check (never falling below camera bottom, never colliding with enemies),
 *   and populated with stars via tools/levels/design_extra_stars.ts (>= 100 reachable stars).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  CHARACTER, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET, VIEW,
} from "../../minigame/src/core/constants.ts";
import { objectBox } from "../../minigame/src/core/objects.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import type { CharacterId, InputSnapshot } from "../../minigame/src/core/types.ts";
import { NO_INPUT } from "../../minigame/src/core/types.ts";
import { midiToName, mulberry32 } from "../../minigame/src/music/index.ts";
import type { SolfegeName, SongBarSpec, SongNoteSpec, SongScoreData } from "../../minigame/src/music/index.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { auditLevel } from "./star_reach.ts";

const LEVELS24 = new URL("../../data/levels24.json", import.meta.url);
const OUT_LEVELS = new URL("../../minigame/subpkg_side4/levels.json", import.meta.url);
const OUT_SONG = new URL("../../minigame/subpkg_side4/song_moli.json", import.meta.url);

const CLOUD_BOX = objectBox(OBJECT.platform); // 24x9
const SPRING_BOX = objectBox(OBJECT.spring);  // 24x9
const STAR_BOX = objectBox(OBJECT.medal);
const ENEMY_BOX = objectBox(OBJECT.firstEnemy);

// 1 = F (F4 = MIDI 65). Actual range of 《茉莉花》: 5, (C4=60) through 1' (F5=77).
const DEGREE_MAP: Record<string, { readonly midi: number; readonly solfege: SolfegeName }> = {
  "5,": { midi: 60, solfege: "sol" }, // C4
  "6,": { midi: 62, solfege: "la" },  // D4
  "1":  { midi: 65, solfege: "do" },  // F4
  "2":  { midi: 67, solfege: "re" },  // G4
  "3":  { midi: 69, solfege: "mi" },  // A4
  "5":  { midi: 72, solfege: "sol" }, // C5
  "6":  { midi: 74, solfege: "la" },  // D5
  "1'": { midi: 77, solfege: "do" },  // F5
};

interface RawBar {
  readonly bar: number;
  readonly chords: readonly [string] | readonly [string, string];
  readonly thickened: boolean;
  readonly notes: readonly (readonly [string, number])[]; // [degree, beats]
}

// Verbatim from DEV_SPEC M3.4 §3:
// 1 F|Dm  2* Bbadd9|C  3 F|Dm  4 Bbadd9|F  5 Bbadd9|F  6 Dm7|C  7 Fadd9|Am7
// 8 C7sus4|F  9 Fadd9|Gm7  10* Dm7|Bbadd9  11 Gm7|Dm7  12 Bbadd9|Dm7  13* Gm7|C7sus4  14* F
const MOLI_BARS: readonly RawBar[] = [
  {
    bar: 1, chords: ["F", "Dm"], thickened: false,
    notes: [["3", 1], ["3", 0.5], ["5", 0.5], ["6", 0.5], ["1'", 0.5], ["1'", 0.5], ["6", 0.5]],
  },
  {
    bar: 2, chords: ["Bbadd9", "C"], thickened: true,
    notes: [["5", 1], ["5", 0.5], ["6", 0.5], ["5", 2]],
  },
  {
    bar: 3, chords: ["F", "Dm"], thickened: false,
    notes: [["3", 1], ["3", 0.5], ["5", 0.5], ["6", 0.5], ["1'", 0.5], ["1'", 0.5], ["6", 0.5]],
  },
  {
    bar: 4, chords: ["Bbadd9", "F"], thickened: false,
    notes: [["5", 1], ["5", 0.5], ["6", 0.5], ["5", 2]],
  },
  {
    bar: 5, chords: ["Bbadd9", "F"], thickened: false,
    notes: [["5", 1], ["5", 1], ["5", 1], ["3", 0.5], ["5", 0.5]],
  },
  {
    bar: 6, chords: ["Dm7", "C"], thickened: false,
    notes: [["6", 1], ["6", 0.5], ["5", 0.5], ["5", 2]],
  },
  {
    bar: 7, chords: ["Fadd9", "Am7"], thickened: false,
    notes: [["3", 1], ["2", 0.5], ["3", 0.5], ["5", 1], ["3", 0.5], ["2", 0.5]],
  },
  {
    bar: 8, chords: ["C7sus4", "F"], thickened: false,
    notes: [["1", 1], ["1", 0.5], ["2", 0.5], ["1", 2]],
  },
  {
    bar: 9, chords: ["Fadd9", "Gm7"], thickened: false,
    notes: [["3", 0.5], ["2", 0.5], ["1", 0.5], ["3", 0.5], ["2", 1.5], ["3", 0.5]],
  },
  {
    bar: 10, chords: ["Dm7", "Bbadd9"], thickened: true,
    notes: [["5", 1], ["6", 0.5], ["1'", 0.5], ["5", 2]],
  },
  {
    bar: 11, chords: ["Gm7", "Dm7"], thickened: false,
    notes: [["2", 1], ["3", 0.5], ["5", 0.5], ["2", 0.5], ["3", 0.5], ["1", 0.5], ["6,", 0.5]],
  },
  {
    bar: 12, chords: ["Bbadd9", "Dm7"], thickened: false,
    notes: [["5,", 2], ["6,", 1], ["6,", 0.5], ["1", 0.5]],
  },
  {
    bar: 13, chords: ["Gm7", "C7sus4"], thickened: true,
    notes: [["2", 1.5], ["3", 0.5], ["1", 0.5], ["2", 0.5], ["1", 0.5], ["6,", 0.5]],
  },
  {
    bar: 14, chords: ["F"], thickened: true,
    notes: [["5,", 4]],
  },
];

export function buildSongMoli(): SongScoreData {
  const bars: SongBarSpec[] = [];
  const notes: SongNoteSpec[] = [];
  let beatOffset = 0;
  let index = 0;

  for (const raw of MOLI_BARS) {
    bars.push({ bar: raw.bar, chords: [...raw.chords], thickened: raw.thickened });
    let beatInBar = 0;
    for (const [degree, beats] of raw.notes) {
      const mapped = DEGREE_MAP[degree];
      if (!mapped) throw new Error(`Unknown degree ${degree}`);
      const chord = raw.chords.length === 1 ? raw.chords[0] : (beatInBar < 2 ? raw.chords[0] : raw.chords[1]);
      notes.push({
        index: index++,
        bar: raw.bar,
        beatInBar,
        beatOffset,
        degree,
        solfege: mapped.solfege,
        pitch: midiToName(mapped.midi),
        midi: mapped.midi,
        beats,
        chord,
        thickened: raw.thickened,
      });
      beatInBar += beats;
      beatOffset += beats;
    }
    if (Math.abs(beatInBar - 4) > 1e-9) throw new Error(`Bar ${raw.bar} has ${beatInBar} beats, expected 4`);
  }

  return { title: "茉莉花", key: "F", timeSignature: "4/4", bpm: 100, bars, notes };
}

export function buildLevel401() {
  const data = JSON.parse(readFileSync(LEVELS24, "utf8")) as {
    levels: { id: number; rows: number[][] }[];
  };
  const stage1 = data.levels.find(entry => entry.id === 1);
  if (!stage1) throw new Error("Missing mainline level 1-1 in data/levels24.json");
  return {
    id: 401,
    stage: 1,
    kind: "climb" as const,
    rows: stage1.rows.map(row => [...row]),
  };
}

export interface Side4SongLevelMeta {
  readonly song: "song_moli";
  readonly mainPathRows: readonly number[];
  readonly nonMainRows: readonly number[];
}

/**
 * Simulates steering from cloud 0 -> 1 -> ... -> 68 -> goal with NO double jumps (pressJump always null)
 * using the production fixed-step World engine. Verifies every step is reachable, never falls below camera,
 * and takes zero damage along the main path for the given character.
 */
export function verifyNoDoubleJumpRoute(
  rows: readonly (readonly number[])[],
  mainPathRows: readonly number[],
  character: CharacterId = CHARACTER.white,
): { readonly cleared: boolean; readonly maxVisited: number; readonly damageTaken: boolean; readonly fellOut: boolean } {
  const world = createWorld(rows, () => 0, null, character);
  const targets = mainPathRows.map(idx => {
    const [x, y] = rows[idx];
    return { x: x + CLOUD_BOX.width / 2, y, rowIndex: idx };
  });
  const goalY = Math.min(...rows.filter(r => r[3] === MARKER.goal).map(r => r[1]));
  let nextIdx = 1; // already spawned on cloud 0
  let maxVisited = 0;
  let damageTaken = false;
  let fellOut = false;

  for (let tick = 0; tick < 3600; tick++) {
    const target = nextIdx < targets.length ? targets[nextIdx] : { x: 64, y: goalY };
    const dx = target.x - world.player.x;
    const heldL = dx < -2;
    const heldR = dx > 2;
    const input: InputSnapshot = {
      heldL,
      heldR,
      pressL: heldL && world.player.vx >= 0,
      pressR: heldR && world.player.vx <= 0,
      pressJump: null, // Strictly NO double jump!
    };
    const prevLives = world.lives;
    stepWorld(world, input);

    if (world.sounds.includes("hurt") || world.sounds.includes("death") || world.lives < prevLives) {
      damageTaken = true;
      if (world.lives < prevLives) fellOut = true;
      break;
    }
    if (world.player.landed) {
      // Check if we landed on target cloud (or ahead along main path)
      while (nextIdx < targets.length) {
        const t = targets[nextIdx];
        if (Math.abs(world.player.y - (t.y + PLATFORM_OFFSET + LAND_BASE)) <= 2
          && Math.abs(world.player.x - t.x) <= CLOUD_BOX.width / 2 + 6) {
          maxVisited = Math.max(maxVisited, nextIdx);
          nextIdx++;
        } else {
          break;
        }
      }
    }
    if (world.result === "finishing" || world.result === "clear") {
      return { cleared: true, maxVisited, damageTaken, fellOut };
    }
  }
  return { cleared: false, maxVisited, damageTaken, fellOut };
}

export function buildLevel402(song: SongScoreData) {
  const rng = mulberry32(402_2026);
  const noteCount = song.notes.length; // 69
  const goalY = 128;

  // Step 1: Vertical gaps between adjacent main-path clouds in [30, 38], mean ~34.
  const gaps: number[] = [];
  for (let i = 0; i < noteCount - 1; i++) {
    // Deterministic gentle variation around 34 inside [30, 38]
    const gap = 30 + Math.floor(rng() * 9); // integer in [30, 38]
    gaps.push(gap);
  }
  const totalMainSpan = gaps.reduce((s, g) => s + g, 0);
  const topCloudY = goalY + 34;
  const startY = topCloudY + totalMainSpan; // ~2474, height startY - goalY ~2346 (target ~2350)

  // Step 2: Lay out 69 main-path clouds with playable horizontal zig-zag (dx in 16..34, easily reachable w/o double jump).
  const mainClouds: { x: number; y: number; noteIndex: number; marker: number }[] = [];
  let curY = startY;
  let curX = 52; // centered start
  let dir = 1;
  const CHECKPOINT_1 = 22;
  const CHECKPOINT_2 = 45;

  for (let i = 0; i < noteCount; i++) {
    const marker = i === 0 ? MARKER.start
      : i === CHECKPOINT_1 ? MARKER.checkpoint
      : i === CHECKPOINT_2 ? MARKER.upperCheckpoint
      : 0;
    mainClouds.push({ x: curX, y: curY, noteIndex: i, marker });
    if (i < noteCount - 1) {
      curY -= gaps[i];
      const stepX = 18 + Math.floor(rng() * 17); // 18..34
      let nextX = curX + dir * stepX;
      if (nextX < 6 || nextX > VIEW - CLOUD_BOX.width - 6) {
        dir = -dir;
        nextX = curX + dir * stepX;
      }
      // Occasionally switch direction for natural play feel
      if (rng() < 0.25) dir = -dir;
      curX = Math.max(6, Math.min(VIEW - CLOUD_BOX.width - 6, Math.round(nextX)));
    }
  }

  // Step 3: Non-main-path clouds (12 total <= 20% of 69):
  // - 7 springs spaced every 9 main-path clouds: indices 6, 15, 24, 33, 42, 51, 60 (8-10 spacing)
  // - 5 neutral ordinary clouds interleaved: indices 11, 20, 29, 47, 65 (overall 1 every 5-6 main clouds)
  const SPRING_INDICES = new Set([6, 15, 24, 33, 42, 51, 60]);
  const NEUTRAL_INDICES = new Set([11, 20, 29, 47, 65]);
  const nonMainClouds: { x: number; y: number; type: number }[] = [];

  for (let i = 0; i < noteCount; i++) {
    const isSpring = SPRING_INDICES.has(i);
    const isNeutral = NEUTRAL_INDICES.has(i);
    if (!isSpring && !isNeutral) continue;
    const anchor = mainClouds[i];
    const boxW = isSpring ? SPRING_BOX.width : CLOUD_BOX.width;
    // Place on the opposite half of the screen with at least 36 units horizontal separation from main cloud
    const x = anchor.x + CLOUD_BOX.width / 2 < VIEW / 2
      ? Math.min(VIEW - boxW - 4, Math.max(anchor.x + CLOUD_BOX.width + 26, 86))
      : Math.max(4, Math.min(anchor.x - boxW - 26, 16));
    const y = anchor.y - 6; // slightly offset vertically so it never shares the exact row
    nonMainClouds.push({ x: Math.round(x), y, type: isSpring ? OBJECT.spring : OBJECT.platform });
  }

  // Step 4: Mainline enemies (none in first screen y > startY - VIEW; strictly off main path).
  const enemyRows: number[][] = [];
  const enemyMainIndices = [13, 27, 41, 56];
  for (const idx of enemyMainIndices) {
    const c = mainClouds[idx];
    const prev = mainClouds[idx - 1];
    const next = mainClouds[idx + 1];
    if (c.y > startY - VIEW - 16) continue; // never in starting screen
    const leftMost = Math.min(prev.x, c.x, next.x);
    const rightMost = Math.max(prev.x, c.x, next.x) + CLOUD_BOX.width;
    let ex: number;
    let patrolTo: number;
    if (rightMost + 14 + ENEMY_BOX.width <= VIEW - 4) {
      ex = Math.min(VIEW - ENEMY_BOX.width - 4, Math.round(rightMost + 14));
      patrolTo = Math.min(VIEW - ENEMY_BOX.width - 2, ex + 14);
      if (patrolTo === ex) ex = Math.max(rightMost + 10, ex - 10);
    } else {
      ex = Math.max(4, Math.round(leftMost - ENEMY_BOX.width - 14));
      patrolTo = Math.max(2, ex - 14);
      if (patrolTo === ex) patrolTo = Math.min(leftMost - ENEMY_BOX.width - 10, ex + 10);
    }
    const enemyType = idx % 2 === 0 ? OBJECT.firstEnemy : OBJECT.firstEnemy + 1;
    enemyRows.push([ex, c.y - 16, enemyType, patrolTo]);
  }

  // Step 5: Assemble rows (tagged so we can resolve row indices after star overlay sorting).
  const baseRows: number[][] = [];
  for (const c of mainClouds) {
    baseRows.push([c.x, c.y, OBJECT.platform, c.marker]);
    if (c.marker === MARKER.checkpoint || c.marker === MARKER.upperCheckpoint) {
      baseRows.push([c.x + 2, c.y + 1, OBJECT.checkpointFlag, 0]);
    }
  }
  for (const c of nonMainClouds) {
    baseRows.push([c.x, c.y, c.type, 0]);
  }
  for (const e of enemyRows) baseRows.push(e);

  // Mainline goal row (5 clouds + finish flag at x=52)
  for (const gx of [4, 28, 52, 76, 100]) baseRows.push([gx, goalY, OBJECT.platform, MARKER.goal]);
  baseRows.push([52, goalY, OBJECT.finishFlag, 0]);

  // Step 6: Generate star route candidates along the main-path jump arcs and run designLevelStars (>= 100).
  const routeCandidates: number[][] = [];
  for (let i = 0; i < mainClouds.length; i++) {
    const cur = mainClouds[i];
    const cx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2, cur.x + Math.floor((CLOUD_BOX.width - STAR_BOX.width) / 2)));
    routeCandidates.push([cx, cur.y - 14, OBJECT.medal, 0]);
    if (i < mainClouds.length - 1) {
      const nxt = mainClouds[i + 1];
      const mx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2,
        Math.round((cur.x + nxt.x) / 2 + (CLOUD_BOX.width - STAR_BOX.width) / 2)));
      const my = Math.round((cur.y + nxt.y) / 2) - 8;
      routeCandidates.push([mx, my, OBJECT.medal, 0]);
    }
  }

  const starEdit = designLevelStars({ id: 402, rows: baseRows }, 12, auditLevel, routeCandidates, 100);
  const withStars = applyOverlay({ id: 402, rows: baseRows }, starEdit);
  const finalRows = withStars.rows;

  // Resolve exact row indices for mainPathRows (69 in note order 0..68) and nonMainRows (12)
  const mainPathRows = mainClouds.map(c => {
    const idx = finalRows.findIndex(r => r[0] === c.x && r[1] === c.y && r[2] === OBJECT.platform && r[3] === c.marker);
    if (idx < 0) throw new Error(`Failed to resolve main-path cloud ${c.noteIndex} at (${c.x}, ${c.y})`);
    return idx;
  });
  const nonMainRows = nonMainClouds.map(c => {
    const idx = finalRows.findIndex(r => r[0] === c.x && r[1] === c.y && r[2] === c.type && r[3] === 0);
    if (idx < 0) throw new Error(`Failed to resolve non-main cloud at (${c.x}, ${c.y})`);
    return idx;
  });

  // Step 7: Strict verification (no-double-jump route for all 4 characters + star_reach audit).
  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const check = verifyNoDoubleJumpRoute(finalRows, mainPathRows, ch);
    if (!check.cleared || check.damageTaken || check.fellOut) {
      throw new Error(`402 no-double-jump check failed for char ${ch}: ${JSON.stringify(check)}`);
    }
  }
  const reach = auditLevel({ id: 402, rows: finalRows });
  if (!reach.goalReachable || reach.reachable < 100 || reach.unreachable.length > 0) {
    throw new Error(`402 star audit failed: ${reach.reachable}/${reach.total}, goal=${reach.goalReachable}, unreachable=${reach.unreachable.length}`);
  }

  const side4: Side4SongLevelMeta = {
    song: "song_moli",
    mainPathRows,
    nonMainRows,
  };

  return {
    level: {
      id: 402,
      stage: 2,
      kind: "climb" as const,
      rows: finalRows,
      side4,
    },
    stats: {
      height: startY - goalY,
      gapsMin: Math.min(...gaps),
      gapsMax: Math.max(...gaps),
      gapsMean: Number((totalMainSpan / gaps.length).toFixed(2)),
      mainCount: mainPathRows.length,
      nonMainCount: nonMainRows.length,
      springCount: nonMainClouds.filter(c => c.type === OBJECT.spring).length,
      enemyCount: enemyRows.length,
      reachableStars: reach.reachable,
      totalStars: reach.total,
    },
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const song = buildSongMoli();
  writeFileSync(OUT_SONG, JSON.stringify(song, null, 2) + "\n");
  const level401 = buildLevel401();
  const { level: level402, stats } = buildLevel402(song);
  writeFileSync(OUT_LEVELS, JSON.stringify({ version: 1, levels: [level401, level402] }, null, 2) + "\n");
  console.log(`Wrote song_moli.json (${song.notes.length} notes, ${song.bars.length} bars)`);
  console.log(`Wrote 401 (${level401.rows.length} rows) & 402 (${level402.rows.length} rows)`);
  console.log(`402 stats:`, stats);
}
