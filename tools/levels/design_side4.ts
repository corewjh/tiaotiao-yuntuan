#!/usr/bin/env node
/** M3.4 / M3.4b: Generic offline designer for Side 4 levels and song_<slug>.json.
 * Usage:
 *   node tools/levels/design_side4.ts              -> regenerates 401 + all tools/songs/*.song.json
 *   node tools/levels/design_side4.ts --song moli  -> regenerates song_moli.json and updates its level in levels.json
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import {
  CHARACTER, LAND_BASE, MARKER, OBJECT, PLATFORM_OFFSET, VIEW,
} from "../../minigame/src/core/constants.ts";
import { isPlatform, objectBox } from "../../minigame/src/core/objects.ts";
import { createWorld, stepWorld } from "../../minigame/src/core/world.ts";
import type { CharacterId, InputSnapshot } from "../../minigame/src/core/types.ts";
import {
  colorForLadderNote, LADDER_LAYER_MERGE_Y, midiToName, mulberry32, parseChordVoicing,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
} from "../../minigame/src/music/index.ts";
import type { SolfegeName, SongBarSpec, SongNoteSpec, SongScoreData } from "../../minigame/src/music/index.ts";
import { applyOverlay, designLevelStars } from "./design_extra_stars.ts";
import { auditLevel } from "./star_reach.ts";

const LEVELS24 = new URL("../../data/levels24.json", import.meta.url);
const SONGS_DIR = new URL("../songs/", import.meta.url);
const SIDE4_DIR = new URL("../../minigame/subpkg_side4/", import.meta.url);
const OUT_LEVELS = new URL("levels.json", SIDE4_DIR);

const CLOUD_BOX = objectBox(OBJECT.platform); // 24x9
const SPRING_BOX = objectBox(OBJECT.spring);  // 24x9
const STAR_BOX = objectBox(OBJECT.medal);
const ENEMY_BOX = objectBox(OBJECT.firstEnemy);

const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;
const DEGREE_SOLFEGE: readonly SolfegeName[] = ["do", "re", "mi", "fa", "sol", "la", "si"];

export interface SongSourceFile {
  readonly slug: string;
  readonly title: string;
  readonly levelId: number;
  readonly key: string;
  readonly tonicMidi: number;
  readonly bpm: number;
  readonly timeSignature: string;
  readonly melody: string;
  readonly chords: readonly (readonly string[])[];
  readonly thickenedBars?: readonly number[];
  readonly allowClash?: readonly string[];
}

export function parseTimeSignatureBeats(timeSignature: string): number {
  const m = /^(\d+)\/(\d+)$/.exec(timeSignature.trim());
  if (!m) throw new Error(`Invalid timeSignature: "${timeSignature}"`);
  const num = Number(m[1]);
  const den = Number(m[2]);
  if (!Number.isInteger(num) || num <= 0 || !Number.isInteger(den) || den <= 0 || (den & (den - 1)) !== 0) {
    throw new Error(`Unsupported timeSignature: "${timeSignature}"`);
  }
  return num * (4 / den);
}

interface ParsedBarNote {
  readonly degree: string;
  readonly scaleIndex: number; // 0..6
  readonly octaveShift: number;
  beats: number;
}

function parseBarMelody(barText: string, barNumber: number): ParsedBarNote[] {
  const tokens = barText.trim().split(/\s+/).filter(Boolean);
  const notes: ParsedBarNote[] = [];
  const noteRe = /([1-7])(['|,]*)(_*)\.?/g;
  for (const tok of tokens) {
    if (tok === "-") {
      if (notes.length === 0) throw new Error(`Bar ${barNumber}: sustain '-' has no preceding note`);
      notes[notes.length - 1].beats += 1;
      continue;
    }
    let pos = 0;
    noteRe.lastIndex = 0;
    while (pos < tok.length) {
      const m = noteRe.exec(tok);
      if (!m || m.index !== pos) {
        throw new Error(`Bar ${barNumber}: invalid melody token "${tok}" at offset ${pos}`);
      }
      const digit = Number(m[1]);
      const octMarks = m[2];
      const underscores = m[3];
      const dotted = m[0].endsWith(".");
      let octaveShift = 0;
      for (const ch of octMarks) {
        if (ch === "'") octaveShift++;
        else if (ch === ",") octaveShift--;
      }
      let beats = 1 / Math.pow(2, underscores.length);
      if (dotted) beats *= 1.5;
      notes.push({
        degree: `${digit}${octMarks}`,
        scaleIndex: digit - 1,
        octaveShift,
        beats,
      });
      pos = noteRe.lastIndex;
    }
  }
  return notes;
}

function semitoneDistance(pcA: number, pcB: number): number {
  const d = ((pcA - pcB) % 12 + 12) % 12;
  return Math.min(d, 12 - d);
}

/**
 * Parses and validates a tools/songs/<slug>.song.json source file into SongScoreData.
 * Throws descriptive errors on:
 * - Bar beat count mismatch against timeSignature
 * - Any note MIDI outside sample range C4–C6 (60–84)
 * - Unparseable chord symbol or mismatched bar count
 * - Minor-2nd (1 semitone) clash on an integer beat against any tone of the active chord
 *   unless explicitly whitelisted in `allowClash` as `"bar:beat"` (1-based beat).
 */
export function parseAndValidateSong(source: SongSourceFile): SongScoreData {
  const beatsPerBar = parseTimeSignatureBeats(source.timeSignature);
  const halfBar = beatsPerBar / 2;
  const cleanedMelody = source.melody.replace(/\|\|\s*$/, "");
  const rawBars = cleanedMelody.split("|").map(s => s.trim()).filter(Boolean);

  if (rawBars.length !== source.chords.length) {
    throw new Error(
      `Song "${source.slug}": melody has ${rawBars.length} bars, but chords has ${source.chords.length} entries`,
    );
  }

  const thickenedSet = new Set(source.thickenedBars ?? []);
  const allowClashSet = new Set(source.allowClash ?? []);
  const bars: SongBarSpec[] = [];
  const notes: SongNoteSpec[] = [];
  let beatOffset = 0;
  let noteIndex = 0;

  for (let b = 0; b < rawBars.length; b++) {
    const barNum = b + 1;
    const barChords = source.chords[b];
    if (!Array.isArray(barChords) || barChords.length === 0) {
      throw new Error(`Song "${source.slug}" bar ${barNum}: chords array must be non-empty`);
    }
    const parsedChords = barChords.map(name => {
      const voicing = parseChordVoicing(name);
      if (!voicing) throw new Error(`Song "${source.slug}" bar ${barNum}: unparseable chord "${name}"`);
      return voicing;
    });

    const thickened = thickenedSet.has(barNum);
    bars.push({ bar: barNum, chords: [...barChords], thickened });

    const parsedNotes = parseBarMelody(rawBars[b], barNum);
    let beatInBar = 0;
    for (const pn of parsedNotes) {
      const midi = source.tonicMidi + MAJOR_SCALE_OFFSETS[pn.scaleIndex] + pn.octaveShift * 12;
      if (midi < SAMPLE_MIN_MIDI || midi > SAMPLE_MAX_MIDI) {
        throw new Error(
          `Song "${source.slug}" bar ${barNum} note "${pn.degree}" (MIDI ${midi} = ${midiToName(midi)}) out of C4-C6 (${SAMPLE_MIN_MIDI}-${SAMPLE_MAX_MIDI})`,
        );
      }
      const chordIdx = parsedChords.length === 1 ? 0 : Math.min(parsedChords.length - 1, Math.floor(beatInBar / halfBar));
      const activeChord = parsedChords[chordIdx];

      // Check minor-2nd clash on integer beats
      const nearestBeat = Math.round(beatInBar);
      if (Math.abs(beatInBar - nearestBeat) < 1e-6) {
        const notePc = ((midi % 12) + 12) % 12;
        const clashTag = `${barNum}:${nearestBeat + 1}`;
        const hasClash = activeChord.pcs.some(cp => semitoneDistance(notePc, cp) === 1);
        if (hasClash && !allowClashSet.has(clashTag)) {
          throw new Error(
            `Song "${source.slug}" bar ${barNum} beat ${nearestBeat + 1}: note ${midiToName(midi)} clashes by minor 2nd with chord ${activeChord.name} (add "${clashTag}" to allowClash if intentional)`,
          );
        }
      }

      notes.push({
        index: noteIndex++,
        bar: barNum,
        beatInBar,
        beatOffset,
        degree: pn.degree,
        solfege: DEGREE_SOLFEGE[pn.scaleIndex],
        pitch: midiToName(midi),
        midi,
        beats: pn.beats,
        chord: activeChord.name,
        thickened,
      });
      beatInBar += pn.beats;
      beatOffset += pn.beats;
    }

    if (Math.abs(beatInBar - beatsPerBar) > 1e-6) {
      throw new Error(
        `Song "${source.slug}" bar ${barNum}: has ${beatInBar} beats, expected ${beatsPerBar} for ${source.timeSignature}`,
      );
    }
  }

  return {
    title: source.title,
    key: source.key,
    timeSignature: source.timeSignature,
    bpm: source.bpm,
    bars,
    notes,
  };
}

export function loadSongSource(slug: string): SongSourceFile {
  const path = new URL(`${slug}.song.json`, SONGS_DIR);
  return JSON.parse(readFileSync(path, "utf8")) as SongSourceFile;
}

export function listSongSlugs(): string[] {
  return readdirSync(SONGS_DIR)
    .filter(name => name.endsWith(".song.json"))
    .map(name => name.slice(0, -".song.json".length))
    .sort();
}

function readMainlineStage1Rows(): number[][] {
  const data = JSON.parse(readFileSync(LEVELS24, "utf8")) as {
    levels: { id: number; rows: number[][] }[];
  };
  const stage1 = data.levels.find(entry => entry.id === 1);
  if (!stage1) throw new Error("Missing mainline level 1-1 in data/levels24.json");
  return stage1.rows.map(row => [...row]);
}

export interface Side4LadderCloudEntry {
  readonly row: number;
  readonly layer: number;
  readonly color: string;
}

export interface Side4LadderLevelMeta {
  readonly mode: "ladder";
  readonly layerCount: number;
  readonly layerYs: readonly number[];
  readonly layerColors: readonly (readonly [number, number, number])[];
  readonly clouds: readonly Side4LadderCloudEntry[];
}

/**
 * Offline cloud layering and 7-degree coloring for 401 Scale Ladder (DEV_SPEC M3.4b §4 / M3.4c Chunk 14):
 * Sorts all landable platforms bottom-to-top (descending y); clouds within <= 12 units of
 * the current layer merge into the same layer, numbered 0, 1, 2, ... from bottom to top,
 * and precomputes each layer's melody color offline into levels.json.
 */
export function assignCloudLayers(
  rows: readonly (readonly number[])[],
  mergeThreshold = LADDER_LAYER_MERGE_Y,
): {
  readonly layerCount: number;
  readonly layerYs: readonly number[];
  readonly layerColors: readonly (readonly [number, number, number])[];
  readonly clouds: readonly Side4LadderCloudEntry[];
} {
  const landable: { readonly row: number; readonly y: number; readonly isGoal: boolean }[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (isPlatform(rows[i][2])) {
      landable.push({ row: i, y: rows[i][1], isGoal: rows[i][3] === MARKER.goal });
    }
  }
  landable.sort((a, b) => b.y - a.y || a.row - b.row);

  const layerYs: number[] = [];
  const layerIsGoal: boolean[] = [];
  const assigned: { readonly row: number; readonly layer: number }[] = [];
  for (const item of landable) {
    if (layerYs.length === 0 || Math.abs(item.y - layerYs[layerYs.length - 1]) > mergeThreshold) {
      layerYs.push(item.y);
      layerIsGoal.push(item.isGoal);
    } else if (item.isGoal) {
      layerIsGoal[layerIsGoal.length - 1] = true;
    }
    assigned.push({ row: item.row, layer: layerYs.length - 1 });
  }

  const layerColors: (readonly [number, number, number])[] = [];
  const layerHexes: string[] = [];
  const DIATONIC_VISUAL_MIDI = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  for (let layer = 0; layer < layerYs.length; layer++) {
    const visual = layerIsGoal[layer]
      ? colorForLadderNote(SAMPLE_MAX_MIDI)
      : colorForLadderNote(DIATONIC_VISUAL_MIDI[layer % DIATONIC_VISUAL_MIDI.length]);
    layerColors.push(visual.rgb);
    layerHexes.push(visual.hex);
  }

  const clouds: Side4LadderCloudEntry[] = assigned
    .map(item => ({ row: item.row, layer: item.layer, color: layerHexes[item.layer] }))
    .sort((a, b) => a.row - b.row);

  return { layerCount: layerYs.length, layerYs, layerColors, clouds };
}

export function buildLevel401() {
  const rows = readMainlineStage1Rows();
  const layered = assignCloudLayers(rows);
  const side4: Side4LadderLevelMeta = {
    mode: "ladder",
    layerCount: layered.layerCount,
    layerYs: layered.layerYs,
    layerColors: layered.layerColors,
    clouds: layered.clouds,
  };
  return {
    id: 401,
    stage: 1,
    kind: "climb" as const,
    rows,
    side4,
  };
}

export interface Side4SongLevelMeta {
  readonly song: string;
  readonly mainPathRows: readonly number[];
  readonly nonMainRows: readonly number[];
}

export interface Side4MusicBoxLevelMeta {
  readonly mode: "musicbox";
  readonly startY: number;
  readonly goalY: number;
  readonly mainPathRows: readonly number[];
  readonly sections: {
    readonly widePlatformRows: readonly number[];
    readonly vanishChainRows: readonly number[];
    readonly springChainRows: readonly number[];
  };
}

/**
 * Simulates steering from cloud 0 -> 1 -> ... -> N-1 -> goal with NO double jumps (pressJump always null)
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
  let nextIdx = 1;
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
      pressJump: null,
    };
    const prevLives = world.lives;
    stepWorld(world, input);

    if (world.sounds.includes("hurt") || world.sounds.includes("death") || world.lives < prevLives) {
      damageTaken = true;
      if (world.lives < prevLives) fellOut = true;
      break;
    }
    if (world.player.landed) {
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

export function buildSongLevel(source: SongSourceFile, song: SongScoreData) {
  const levelId = source.levelId;
  const rng = mulberry32(levelId * 10000 + 2026);
  const noteCount = song.notes.length;
  const goalY = 128;

  const gaps: number[] = [];
  for (let i = 0; i < noteCount - 1; i++) {
    const gap = 30 + Math.floor(rng() * 9); // integer in [30, 38]
    gaps.push(gap);
  }
  const totalMainSpan = gaps.reduce((s, g) => s + g, 0);
  const topCloudY = goalY + 34;
  const startY = topCloudY + totalMainSpan;

  const mainClouds: { x: number; y: number; noteIndex: number; marker: number }[] = [];
  let curY = startY;
  let curX = 52;
  let dir = 1;
  const checkpoint1 = Math.floor(noteCount / 3) - 1;
  const checkpoint2 = Math.floor((noteCount * 2) / 3) - 1;

  for (let i = 0; i < noteCount; i++) {
    const marker = i === 0 ? MARKER.start
      : i === checkpoint1 ? MARKER.checkpoint
      : i === checkpoint2 ? MARKER.upperCheckpoint
      : 0;
    mainClouds.push({ x: curX, y: curY, noteIndex: i, marker });
    if (i < noteCount - 1) {
      curY -= gaps[i];
      const stepX = 18 + Math.floor(rng() * 17);
      let nextX = curX + dir * stepX;
      if (nextX < 6 || nextX > VIEW - CLOUD_BOX.width - 6) {
        dir = -dir;
        nextX = curX + dir * stepX;
      }
      if (rng() < 0.25) dir = -dir;
      curX = Math.max(6, Math.min(VIEW - CLOUD_BOX.width - 6, Math.round(nextX)));
    }
  }

  // Non-main-path clouds: springs every 9 main clouds (6, 15, 24, ...), neutral clouds interleaved, total <= 20%
  const springIndices = new Set<number>();
  for (let i = 6; i < noteCount - 4; i += 9) springIndices.add(i);
  const maxNonMain = Math.floor(noteCount * 0.20);
  const neutralIndices = new Set<number>();
  const neutralBase = [11, 20, 29, 47, 65];
  for (const idx of neutralBase) {
    if (idx < noteCount - 2 && !springIndices.has(idx) && springIndices.size + neutralIndices.size < maxNonMain) {
      neutralIndices.add(idx);
    }
  }
  const nonMainClouds: { x: number; y: number; type: number }[] = [];

  for (let i = 0; i < noteCount; i++) {
    const isSpring = springIndices.has(i);
    const isNeutral = neutralIndices.has(i);
    if (!isSpring && !isNeutral) continue;
    const anchor = mainClouds[i];
    const boxW = isSpring ? SPRING_BOX.width : CLOUD_BOX.width;
    const x = anchor.x + CLOUD_BOX.width / 2 < VIEW / 2
      ? Math.min(VIEW - boxW - 4, Math.max(anchor.x + CLOUD_BOX.width + 26, 86))
      : Math.max(4, Math.min(anchor.x - boxW - 26, 16));
    const y = anchor.y - 6;
    nonMainClouds.push({ x: Math.round(x), y, type: isSpring ? OBJECT.spring : OBJECT.platform });
  }

  // Mainline enemies off main path, strictly above starting screen
  const enemyRows: number[][] = [];
  const enemyMainIndices = [13, 27, 41, 56].filter(idx => idx > 1 && idx < noteCount - 2);
  for (const idx of enemyMainIndices) {
    const c = mainClouds[idx];
    const prev = mainClouds[idx - 1];
    const next = mainClouds[idx + 1];
    if (c.y > startY - VIEW - 16) continue;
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

  const baseRows: number[][] = [];
  for (const c of mainClouds) {
    baseRows.push([c.x, c.y, OBJECT.platform, c.marker]);
    if (c.marker === MARKER.checkpoint || c.marker === MARKER.upperCheckpoint) {
      baseRows.push([c.x + 2, c.y + 1, OBJECT.checkpointFlag, 0]);
    }
  }
  for (const c of nonMainClouds) baseRows.push([c.x, c.y, c.type, 0]);
  for (const e of enemyRows) baseRows.push(e);

  for (const gx of [4, 28, 52, 76, 100]) baseRows.push([gx, goalY, OBJECT.platform, MARKER.goal]);
  baseRows.push([52, goalY, OBJECT.finishFlag, 0]);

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

  const starEdit = designLevelStars({ id: levelId, rows: baseRows }, 12, auditLevel, routeCandidates, 100);
  const withStars = applyOverlay({ id: levelId, rows: baseRows }, starEdit);
  const finalRows = withStars.rows;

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

  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const check = verifyNoDoubleJumpRoute(finalRows, mainPathRows, ch);
    if (!check.cleared || check.damageTaken || check.fellOut) {
      throw new Error(`Level ${levelId} no-double-jump check failed for char ${ch}: ${JSON.stringify(check)}`);
    }
  }
  const reach = auditLevel({ id: levelId, rows: finalRows });
  if (!reach.goalReachable || reach.reachable < 100 || reach.unreachable.length > 0) {
    throw new Error(`Level ${levelId} star audit failed: ${reach.reachable}/${reach.total}, goal=${reach.goalReachable}, unreachable=${reach.unreachable.length}`);
  }

  const side4: Side4SongLevelMeta = {
    song: `song_${source.slug}`,
    mainPathRows,
    nonMainRows,
  };

  return {
    level: {
      id: levelId,
      stage: levelId - 400,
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

/**
 * Procedural generator for Level 403 "音乐盒" feasibility demo (DEV_SPEC M3.4f Chunk 27):
 * - Height ~2300 units (comparable to 401/402), zero enemies, only normal/vanish/spring clouds
 * - Follows LEVELS.md spacing: vertical gap <= 68 (<= 96 after spring), horizontal <= 60
 * - Includes 3 intentional test scenes: wide normal cloud shelf, consecutive vanish chain, consecutive spring chain
 * - Neutral cloud coloring by default (color-by-pitch is debug mode C only)
 */
export function buildLevel403() {
  const levelId = 403;
  const rng = mulberry32(levelId * 10000 + 2026);
  const goalY = 128;
  const minX = 6;
  const maxX = VIEW - CLOUD_BOX.width - 6; // 98
  const randInt = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

  type CloudKind = "normal" | "vanish" | "spring";
  interface MainNode {
    x: number;
    y: number;
    type: number;
    marker: number;
    section?: "wide" | "vanish" | "spring";
  }

  // Build bottom-up in relative coordinates (dy subtracted upward), then normalize to goalY.
  const specs: { kind: CloudKind; dyFromPrev: number; section?: "wide" | "vanish" | "spring"; checkpoint?: number }[] = [];
  const pushSteps = (count: number, kind: CloudKind, dyLo: number, dyHi: number, section?: "wide" | "vanish" | "spring") => {
    for (let i = 0; i < count; i++) {
      specs.push({ kind, dyFromPrev: randInt(dyLo, dyHi), section });
    }
  };

  // Start cloud (step 0)
  specs.push({ kind: "normal", dyFromPrev: 0 });
  // 1. Warmup normal climb (~320 units)
  pushSteps(8, "normal", 36, 44);
  // 2. Test scene 1: Wide normal cloud shelf + 2 normal follow-ups (~120 units)
  specs.push({ kind: "normal", dyFromPrev: randInt(36, 42), section: "wide" });
  pushSteps(2, "normal", 36, 42);
  // 3. Mid climb A leading to checkpoint -2 (~295 units)
  pushSteps(6, "normal", 38, 46);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.checkpoint });
  // 4. Test scene 2: Consecutive vanishing clouds (6 vanish + 1 landing normal, ~265 units)
  pushSteps(6, "vanish", 34, 42, "vanish");
  specs.push({ kind: "normal", dyFromPrev: randInt(34, 40) });
  // 5. Mid climb B leading to checkpoint -3 (~335 units)
  pushSteps(7, "normal", 38, 46);
  specs.push({ kind: "normal", dyFromPrev: randInt(38, 44), checkpoint: MARKER.upperCheckpoint });
  // 6. Test scene 3: Consecutive springs (5 springs + 1 landing normal after last spring, ~480 units)
  specs.push({ kind: "spring", dyFromPrev: randInt(36, 42), section: "spring" });
  pushSteps(4, "spring", 76, 86, "spring");
  specs.push({ kind: "normal", dyFromPrev: randInt(74, 84) });
  // 7. Upper climb to goal (~460 units)
  pushSteps(11, "normal", 38, 45);

  const totalSpan = specs.reduce((s, item) => s + item.dyFromPrev, 0);
  const topCloudY = goalY + 38;
  const startY = topCloudY + totalSpan;

  const mainNodes: MainNode[] = [];
  const extraClouds: { x: number; y: number; type: number; section?: "wide" }[] = [];
  let curY = startY;
  let curX = Math.round((minX + maxX) / 2);
  let dir = 1;

  for (let i = 0; i < specs.length; i++) {
    const item = specs[i];
    if (i > 0) {
      curY -= item.dyFromPrev;
      const stepX = item.section === "vanish" || item.section === "spring" ? randInt(16, 36) : randInt(18, 42);
      let nextX = curX + dir * stepX;
      if (nextX < minX || nextX > maxX) {
        dir = -dir;
        nextX = curX + dir * stepX;
      }
      if (rng() < 0.25) dir = -dir;
      curX = Math.max(minX, Math.min(maxX, Math.round(nextX)));
    }
    const type = item.kind === "vanish" ? OBJECT.vanish : item.kind === "spring" ? OBJECT.spring : OBJECT.platform;
    const marker = i === 0 ? MARKER.start : (item.checkpoint ?? 0);

    // Wide normal cloud platform: 4 evenly spaced clouds across the width on the same y.
    if (item.section === "wide") {
      const shelfCount = 4;
      const shelfXs = Array.from(
        { length: shelfCount },
        (_, k) => Math.round(minX + k * ((maxX - minX) / (shelfCount - 1))),
      );
      // Anchor main node to the shelf cloud nearest curX so horizontal step stays <= 60.
      let bestX = shelfXs[0];
      for (const sx of shelfXs) {
        if (Math.abs(sx - curX) < Math.abs(bestX - curX)) bestX = sx;
      }
      curX = bestX;
      mainNodes.push({ x: curX, y: curY, type: OBJECT.platform, marker, section: "wide" });
      for (const sx of shelfXs) {
        if (sx !== curX) extraClouds.push({ x: sx, y: curY, type: OBJECT.platform, section: "wide" });
      }
      continue;
    }

    mainNodes.push({ x: curX, y: curY, type, marker, section: item.section });
  }

  // Validate LEVELS.md spacing rules on the generated main path before placing stars.
  for (let i = 1; i < mainNodes.length; i++) {
    const prev = mainNodes[i - 1];
    const cur = mainNodes[i];
    const dy = prev.y - cur.y;
    const dx = Math.abs(cur.x - prev.x);
    const maxDy = prev.type === OBJECT.spring ? 96 : 68;
    if (dy <= 0 || dy > maxDy || dx > 60) {
      throw new Error(`Level 403 spacing violation at step ${i}: dy=${dy} (max ${maxDy}), dx=${dx}`);
    }
  }

  const baseRows: number[][] = [];
  for (const c of mainNodes) {
    baseRows.push([c.x, c.y, c.type, c.marker]);
    if (c.marker === MARKER.checkpoint || c.marker === MARKER.upperCheckpoint) {
      baseRows.push([c.x + 2, c.y + 1, OBJECT.checkpointFlag, 0]);
    }
  }
  for (const c of extraClouds) {
    baseRows.push([c.x, c.y, c.type, 0]);
  }
  for (const gx of [4, 28, 52, 76, 100]) baseRows.push([gx, goalY, OBJECT.platform, MARKER.goal]);
  baseRows.push([52, goalY, OBJECT.finishFlag, 0]);

  const routeCandidates: number[][] = [];
  for (let i = 0; i < mainNodes.length; i++) {
    const cur = mainNodes[i];
    const cx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2, cur.x + Math.floor((CLOUD_BOX.width - STAR_BOX.width) / 2)));
    routeCandidates.push([cx, cur.y - 14, OBJECT.medal, 0]);
    if (i < mainNodes.length - 1) {
      const nxt = mainNodes[i + 1];
      const mx = Math.max(2, Math.min(VIEW - STAR_BOX.width - 2,
        Math.round((cur.x + nxt.x) / 2 + (CLOUD_BOX.width - STAR_BOX.width) / 2)));
      const my = Math.round((cur.y + nxt.y) / 2) - 8;
      routeCandidates.push([mx, my, OBJECT.medal, 0]);
    }
  }

  const starEdit = designLevelStars({ id: levelId, rows: baseRows }, 12, auditLevel, routeCandidates, 80);
  const withStars = applyOverlay({ id: levelId, rows: baseRows }, starEdit);
  const finalRows = withStars.rows;

  const findRow = (x: number, y: number, type: number, marker: number) => {
    const idx = finalRows.findIndex(r => r[0] === x && r[1] === y && r[2] === type && r[3] === marker);
    if (idx < 0) throw new Error(`Level 403 failed to resolve cloud at (${x}, ${y}, type=${type})`);
    return idx;
  };

  const mainPathRows = mainNodes.map(c => findRow(c.x, c.y, c.type, c.marker));
  const widePlatformRows = [
    ...mainNodes.filter(c => c.section === "wide").map(c => findRow(c.x, c.y, c.type, c.marker)),
    ...extraClouds.filter(c => c.section === "wide").map(c => findRow(c.x, c.y, c.type, 0)),
  ].sort((a, b) => a - b);
  const vanishChainRows = mainNodes.filter(c => c.section === "vanish").map(c => findRow(c.x, c.y, c.type, c.marker));
  const springChainRows = mainNodes.filter(c => c.section === "spring").map(c => findRow(c.x, c.y, c.type, c.marker));

  for (const ch of [CHARACTER.white, CHARACTER.pink, CHARACTER.lazy, CHARACTER.egg] as const) {
    const check = verifyNoDoubleJumpRoute(finalRows, mainPathRows, ch);
    if (!check.cleared || check.damageTaken || check.fellOut) {
      throw new Error(`Level 403 no-double-jump check failed for char ${ch}: ${JSON.stringify(check)}`);
    }
  }
  const reach = auditLevel({ id: levelId, rows: finalRows });
  if (!reach.goalReachable || reach.unreachable.length > 0) {
    throw new Error(`Level 403 star audit failed: ${reach.reachable}/${reach.total}, goal=${reach.goalReachable}, unreachable=${reach.unreachable.length}`);
  }

  const side4: Side4MusicBoxLevelMeta = {
    mode: "musicbox",
    startY,
    goalY,
    mainPathRows,
    sections: {
      widePlatformRows,
      vanishChainRows,
      springChainRows,
    },
  };

  return {
    level: {
      id: levelId,
      stage: 3,
      kind: "climb" as const,
      rows: finalRows,
      side4,
    },
    stats: {
      height: startY - goalY,
      mainCount: mainPathRows.length,
      widePlatformCount: widePlatformRows.length,
      vanishCount: vanishChainRows.length,
      springCount: springChainRows.length,
      reachableStars: reach.reachable,
      totalStars: reach.total,
    },
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const songFlagIdx = process.argv.indexOf("--song");
  const singleSlug = songFlagIdx >= 0 ? process.argv[songFlagIdx + 1] : undefined;
  const levelFlagIdx = process.argv.indexOf("--level");
  const singleLevel = levelFlagIdx >= 0 ? Number(process.argv[levelFlagIdx + 1]) : undefined;
  if (songFlagIdx >= 0 && !singleSlug) {
    throw new Error("Usage: node tools/levels/design_side4.ts [--song <slug>] [--level <id>]");
  }

  const slugs = singleSlug ? [singleSlug] : (singleLevel ? [] : listSongSlugs());
  const existing = JSON.parse(readFileSync(OUT_LEVELS, "utf8")) as {
    version: number;
    levels: { id: number; stage: number; kind: string; rows: number[][]; side4?: unknown }[];
  };
  const byId = new Map(existing.levels.map(l => [l.id, l]));

  if (!singleSlug && (!singleLevel || singleLevel === 401)) {
    const level401 = buildLevel401();
    byId.set(level401.id, level401);
    console.log(`Built level 401 Scale Ladder (1-1 copy): ${level401.side4.layerCount} layers across ${level401.side4.clouds.length} landable clouds`);
  }
  if (!singleSlug && (!singleLevel || singleLevel === 403)) {
    const built403 = buildLevel403();
    byId.set(built403.level.id, built403.level);
    console.log(`Built level 403 Music Box Demo`, built403.stats);
  }

  for (const slug of slugs) {
    const source = loadSongSource(slug);
    const song = parseAndValidateSong(source);
    const outSong = new URL(`song_${slug}.json`, SIDE4_DIR);
    writeFileSync(outSong, JSON.stringify(song, null, 2) + "\n");
    const { level, stats } = buildSongLevel(source, song);
    byId.set(level.id, level);
    console.log(`Wrote song_${slug}.json (${song.notes.length} notes, ${song.bars.length} bars) and level ${level.id}`, stats);
  }

  const ordered = [...byId.values()].sort((a, b) => a.id - b.id);
  writeFileSync(OUT_LEVELS, JSON.stringify({ version: 1, levels: ordered }, null, 2) + "\n");
}
