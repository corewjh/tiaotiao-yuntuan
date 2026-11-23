// M3.4: Generic C-major chord-band harmony & deterministic cloud pitch assigner.
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI } from "./theory.ts";

export const FREE_BAND_HEIGHT = 320;
export const THICKEN_EVERY_BANDS = 3; // every 3 bands (3, 6, 9... within spec's 3-4 bands)

export interface FreeChordDef {
  readonly name: "C" | "G" | "Am" | "F";
  /** Root pitch class (0 = C, 5 = F, 7 = G, 9 = A). */
  readonly rootPc: number;
  /** Chord tones as pitch classes (0..11). */
  readonly chordPcs: readonly number[];
  /** Allowed pentatonic neighbor pitch classes (0..11), enforcing fa only in F and si only in G. */
  readonly neighborPcs: readonly number[];
  /** Accompaniment voicing with lowest note on the chord root. */
  readonly voicing: readonly number[];
}

export const FREE_PROGRESSION: readonly FreeChordDef[] = [
  { name: "C",  rootPc: 0, chordPcs: [0, 4, 7],  neighborPcs: [2, 9],    voicing: [48, 60, 64, 67] },
  { name: "G",  rootPc: 7, chordPcs: [7, 11, 2], neighborPcs: [0, 4, 9], voicing: [55, 59, 62, 67] },
  { name: "Am", rootPc: 9, chordPcs: [9, 0, 4],  neighborPcs: [2, 7],    voicing: [57, 60, 64, 69] },
  { name: "F",  rootPc: 5, chordPcs: [5, 9, 0],  neighborPcs: [2, 4, 7], voicing: [53, 57, 60, 65] },
] as const;

/** Three-section ascending register ranges (DEV_SPEC M3.4 §2): C4-G5, E4-A5, G4-C6. */
export const SECTION_RANGES: readonly (readonly [number, number])[] = [
  [60, 79], // Section 0: C4 - G5
  [64, 81], // Section 1: E4 - A5
  [67, 84], // Section 2: G4 - C6
] as const;

export const GOAL_TONIC_MIDI = 84; // C6 (tonic C in Section 2 range)

export interface CloudLayoutPoint {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly isGoal?: boolean;
}

export interface CloudPitchAssignment {
  readonly index: number;
  readonly midi: number;
  readonly bandIndex: number;
  readonly section: 0 | 1 | 2;
  readonly chord: FreeChordDef;
  readonly isChordTone: boolean;
  readonly isGoal: boolean;
  readonly thickened: boolean;
}

/** Deterministic PRNG (mulberry32) seeded by level id; never uses Math.random(). */
export function mulberry32(seed: number): () => number {
  let state = (seed | 0) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bandIndexForY(y: number, startY: number): number {
  return Math.floor(Math.max(0, startY - y) / FREE_BAND_HEIGHT);
}

export function chordForBand(bandIndex: number): FreeChordDef {
  const idx = ((bandIndex % FREE_PROGRESSION.length) + FREE_PROGRESSION.length) % FREE_PROGRESSION.length;
  return FREE_PROGRESSION[idx];
}

export function isThickenedBand(bandIndex: number): boolean {
  return bandIndex > 0 && bandIndex % THICKEN_EVERY_BANDS === 0;
}

export function sectionForY(y: number, startY: number, goalY: number): 0 | 1 | 2 {
  const span = Math.max(1, startY - goalY);
  const ratio = Math.max(0, Math.min(0.999999, (startY - y) / span));
  return Math.min(2, Math.floor(ratio * 3)) as 0 | 1 | 2;
}

function pitchesInRange(pcs: readonly number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let midi = lo; midi <= hi; midi++) {
    if (pcs.includes(((midi % 12) + 12) % 12)) out.push(midi);
  }
  return out;
}

function nearestAtOrAbove(sorted: readonly number[], target: number, floor: number): number {
  const eligible = sorted.filter(m => m >= floor);
  const pool = eligible.length > 0 ? eligible : sorted;
  let best = pool[0];
  let bestDist = Math.abs(best - target);
  for (const m of pool) {
    const dist = Math.abs(m - target);
    if (dist < bestDist) {
      best = m;
      bestDist = dist;
    }
  }
  return best;
}

/**
 * Assigns deterministic pitches to all clouds in a free-composition level.
 * Guarantees:
 * - C-G-Am-F cycling every 320 units from startY
 * - Chord tone ratio >= 60% (targets ~72%)
 * - fa (PC 5) only in F bands; si (PC 11) only in G bands
 * - Three-section register shift (C4-G5, E4-A5, G4-C6) takes priority over within-band rise
 * - Higher clouds within the same (band, section) have non-decreasing pitches
 * - Goal clouds fixed to tonic C
 */
export function assignFreeCloudPitches(
  clouds: readonly CloudLayoutPoint[],
  startY: number,
  goalY: number,
  seed: number,
): Map<number, CloudPitchAssignment> {
  const rng = mulberry32(seed);
  const result = new Map<number, CloudPitchAssignment>();
  const groups = new Map<string, { bandIndex: number; section: 0 | 1 | 2; items: CloudLayoutPoint[] }>();

  for (const cloud of clouds) {
    const bandIndex = bandIndexForY(cloud.y, startY);
    const section = sectionForY(cloud.y, startY, goalY);
    const chord = chordForBand(bandIndex);
    if (cloud.isGoal) {
      result.set(cloud.index, {
        index: cloud.index,
        midi: GOAL_TONIC_MIDI,
        bandIndex,
        section,
        chord,
        isChordTone: chord.chordPcs.includes(0),
        isGoal: true,
        thickened: isThickenedBand(bandIndex),
      });
      continue;
    }
    const key = `${bandIndex}:${section}`;
    let group = groups.get(key);
    if (!group) {
      group = { bandIndex, section, items: [] };
      groups.set(key, group);
    }
    group.items.push(cloud);
  }

  // Sort group keys deterministically so PRNG consumption order is stable.
  const orderedGroups = [...groups.values()].sort((a, b) => a.bandIndex - b.bandIndex || a.section - b.section);

  for (const group of orderedGroups) {
    const { bandIndex, section, items } = group;
    const chord = chordForBand(bandIndex);
    const [lo, hi] = SECTION_RANGES[section];
    const chordTones = pitchesInRange(chord.chordPcs, lo, hi);
    const neighborTones = pitchesInRange(chord.neighborPcs, lo, hi);
    const thickened = isThickenedBand(bandIndex);

    // Bottom-to-top order (larger y -> smaller y), deterministic tie-break by x then index.
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x || a.index - b.index);
    const count = sorted.length;
    let prevMidi = lo;
    let chordCount = 0;

    for (let i = 0; i < count; i++) {
      const cloud = sorted[i];
      const u = count > 1 ? i / (count - 1) : 0.5;
      const target = lo + u * (hi - lo);

      // Keep chord-tone share reliably >= 65% while remaining seeded and varied.
      const remaining = count - i;
      const needed = Math.ceil(count * 0.65) - chordCount;
      const forceChord = needed >= remaining;
      const wantChord = forceChord || neighborTones.length === 0 || rng() < 0.72;

      const primary = wantChord ? chordTones : neighborTones;
      const eligible = primary.filter(m => m >= prevMidi);
      const chosen = eligible.length > 0
        ? nearestAtOrAbove(primary, target, prevMidi)
        : nearestAtOrAbove(chordTones, target, prevMidi);
      const isChordTone = chord.chordPcs.includes(((chosen % 12) + 12) % 12);
      if (isChordTone) chordCount++;
      prevMidi = chosen;

      result.set(cloud.index, {
        index: cloud.index,
        midi: chosen,
        bandIndex,
        section,
        chord,
        isChordTone,
        isGoal: false,
        thickened,
      });
    }
  }

  return result;
}

/**
 * Returns the upward chord arpeggio sequence starting from a cloud's base pitch.
 * Repeated landings walk up this list and wrap back to index 0 (original pitch) after the top.
 */
export function cloudArpeggio(assignment: Readonly<CloudPitchAssignment>): number[] {
  if (assignment.isGoal) return [assignment.midi];
  const [, sectionHi] = SECTION_RANGES[assignment.section];
  const hi = Math.max(sectionHi, SAMPLE_MAX_MIDI);
  const above = pitchesInRange(assignment.chord.chordPcs, assignment.midi + 1, hi);
  return [assignment.midi, ...above];
}

/** Returns a subtle upper chord-tone ornament MIDI for double-jump grace notes. */
export function ornamentMidiForChord(chord: FreeChordDef, referenceMidi: number): number {
  const candidates = pitchesInRange(chord.chordPcs, referenceMidi + 2, SAMPLE_MAX_MIDI);
  return candidates[0] ?? Math.min(SAMPLE_MAX_MIDI, referenceMidi + 4);
}

/** Returns melody dB and optional high-octave doubling for a band. */
export function thickeningLayer(thickened: boolean, midi: number): {
  readonly melodyDb: number;
  readonly octaveDouble: { readonly midi: number; readonly db: number } | null;
} {
  if (!thickened) return { melodyDb: 0, octaveDouble: null };
  return {
    melodyDb: ACCENT_DB,
    octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB },
  };
}
