// M3.4 / M3.4b: C-major chord-band harmony, deterministic relative-pitch state machine, and band colors.
// Zero runtime imports from core or side*.
import { ACCENT_DB, OCTAVE_DOUBLE_DB, SAMPLE_MAX_MIDI } from "./theory.ts";
import type { SolfegeName } from "./song.ts";

export const FREE_BAND_HEIGHT = 320;
export const THICKEN_EVERY_BANDS = 3; // every 3 bands (3, 6, 9...)
export const FIRST_NOTE_TARGET_MIDI = 64; // E4 (DEV_SPEC M3.4b §3)
export const MAX_SAME_BAND_SEMITONES = 7;

export type FreeChordName = "C" | "G" | "Am" | "F";

export interface FreeChordDef {
  readonly name: FreeChordName;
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

/** Three-section ascending register ranges (DEV_SPEC M3.4 §2 / M3.4b §3): C4-G5, E4-A5, G4-C6. */
export const SECTION_RANGES: readonly (readonly [number, number])[] = [
  [60, 79], // Section 0: C4 - G5
  [64, 81], // Section 1: E4 - A5
  [67, 84], // Section 2: G4 - C6
] as const;

export interface BandColorInfo {
  readonly rgb: readonly [number, number, number];
  readonly hex: string;
  readonly luminance: number;
}

function makeBandColor(r: number, g: number, b: number): BandColorInfo {
  const rr = Math.min(255, Math.round(r));
  const gg = Math.min(255, Math.round(g));
  const bb = Math.min(255, Math.round(b));
  const hex = `#${[rr, gg, bb].map(v => v.toString(16).padStart(2, "0")).join("")}`;
  return { rgb: [rr, gg, bb], hex, luminance: 0.2126 * rr + 0.7152 * gg + 0.0722 * bb };
}

/**
 * Low-saturation pastel cloud tints per chord band (DEV_SPEC M3.4b §3):
 * C = warm white, G = light blue, Am = light purple, F = light green; thickened bands ~10% brighter.
 */
export const FREE_CHORD_COLORS: Record<FreeChordName, {
  readonly normal: BandColorInfo;
  readonly thickened: BandColorInfo;
}> = {
  C:  { normal: makeBandColor(232, 222, 204), thickened: makeBandColor(255, 245, 226) }, // warm white
  G:  { normal: makeBandColor(186, 212, 236), thickened: makeBandColor(206, 234, 255) }, // light blue
  Am: { normal: makeBandColor(210, 194, 232), thickened: makeBandColor(232, 215, 254) }, // light purple
  F:  { normal: makeBandColor(188, 226, 200), thickened: makeBandColor(208, 248, 221) }, // light green
};

export function chordBandColor(chordName: FreeChordName, thickened: boolean): BandColorInfo {
  return thickened ? FREE_CHORD_COLORS[chordName].thickened : FREE_CHORD_COLORS[chordName].normal;
}

const PC_TO_C_SOLFEGE: Record<number, SolfegeName> = {
  0: "do", 2: "re", 4: "mi", 5: "fa", 7: "sol", 9: "la", 11: "si",
};

export function cMajorSolfege(midi: number): SolfegeName {
  const pc = ((Math.round(midi) % 12) + 12) % 12;
  return PC_TO_C_SOLFEGE[pc] ?? "do";
}

/** Deterministic PRNG (mulberry32) used by offline designers and tests (never by 401 runtime pitch selection). */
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

export function pitchesInRange(pcs: readonly number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let midi = lo; midi <= hi; midi++) {
    if (pcs.includes(((midi % 12) + 12) % 12)) out.push(midi);
  }
  return out;
}

/** Builds the sorted scale ladder for a chord band inside a section's register (chord tones + allowed neighbors). */
export function bandLadder(chord: FreeChordDef, section: 0 | 1 | 2): number[] {
  const [lo, hi] = SECTION_RANGES[section];
  return pitchesInRange([...chord.chordPcs, ...chord.neighborPcs], lo, hi);
}

/** Nearest value in a sorted list; ties prefer the higher pitch. */
function nearestPreferHigher(sorted: readonly number[], target: number): number {
  let best = sorted[0];
  let bestDist = Math.abs(best - target);
  for (let i = 1; i < sorted.length; i++) {
    const dist = Math.abs(sorted[i] - target);
    if (dist < bestDist || (dist === bestDist && sorted[i] > best)) {
      best = sorted[i];
      bestDist = dist;
    }
  }
  return best;
}

/** Nearest tonic C that is >= C5 (72) and inside [72, 84], tie -> higher. */
export function goalTonicMidi(prevMidi: number): number {
  const candidates = [72, 84]; // C5, C6
  return nearestPreferHigher(candidates, prevMidi);
}

/** Upward chord arpeggio from a current pitch up to C6, wrapping back to baseMidi after the top. */
export function arpeggioFromPitch(chord: FreeChordDef, baseMidi: number, section: 0 | 1 | 2): number[] {
  const [, sectionHi] = SECTION_RANGES[section];
  const hi = Math.max(sectionHi, SAMPLE_MAX_MIDI);
  const above = pitchesInRange(chord.chordPcs, baseMidi + 1, hi);
  return [baseMidi, ...above];
}

export interface RelativeLandingInput {
  readonly cloudKey: number;
  readonly x: number;
  readonly y: number;
  readonly isGoal?: boolean;
}

export interface RelativePitchOutcome {
  readonly midi: number;
  readonly bandIndex: number;
  readonly section: 0 | 1 | 2;
  readonly chord: FreeChordDef;
  readonly isChordTone: boolean;
  readonly bandChanged: boolean;
  readonly thickened: boolean;
  readonly solfege: SolfegeName;
}

export interface RelativePitchSnapshot {
  readonly currentMidi: number | null;
  readonly lastCloudKey: number | null;
  readonly lastX: number;
  readonly lastY: number;
  readonly lastBand: number | null;
  readonly lastSection: 0 | 1 | 2 | null;
  readonly prevWasNeighbor: boolean;
  readonly chordRun: number;
  readonly repeatBaseMidi: number | null;
  readonly repeatStep: number;
}

/**
 * M3.4b §3: Fully deterministic relative-pitch selector for 401 (no RNG, no level-id seed).
 * Every landing's pitch is determined strictly by the previous note + height/horizontal delta.
 */
export class RelativeFreePitcher {
  private readonly startY: number;
  private readonly goalY: number;
  private currentMidi: number | null = null;
  private lastCloudKey: number | null = null;
  private lastX = 0;
  private lastY = 0;
  private lastBand: number | null = null;
  private lastSection: 0 | 1 | 2 | null = null;
  private prevWasNeighbor = false;
  private chordRun = 0;
  private repeatBaseMidi: number | null = null;
  private repeatStep = 0;

  constructor(startY: number, goalY: number) {
    this.startY = startY;
    this.goalY = goalY;
  }

  snapshot(): RelativePitchSnapshot {
    return {
      currentMidi: this.currentMidi,
      lastCloudKey: this.lastCloudKey,
      lastX: this.lastX,
      lastY: this.lastY,
      lastBand: this.lastBand,
      lastSection: this.lastSection,
      prevWasNeighbor: this.prevWasNeighbor,
      chordRun: this.chordRun,
      repeatBaseMidi: this.repeatBaseMidi,
      repeatStep: this.repeatStep,
    };
  }

  restore(snap?: RelativePitchSnapshot) {
    if (!snap) {
      this.currentMidi = null;
      this.lastCloudKey = null;
      this.lastX = 0;
      this.lastY = 0;
      this.lastBand = null;
      this.lastSection = null;
      this.prevWasNeighbor = false;
      this.chordRun = 0;
      this.repeatBaseMidi = null;
      this.repeatStep = 0;
      return;
    }
    this.currentMidi = snap.currentMidi;
    this.lastCloudKey = snap.lastCloudKey;
    this.lastX = snap.lastX;
    this.lastY = snap.lastY;
    this.lastBand = snap.lastBand;
    this.lastSection = snap.lastSection;
    this.prevWasNeighbor = snap.prevWasNeighbor;
    this.chordRun = snap.chordRun;
    this.repeatBaseMidi = snap.repeatBaseMidi;
    this.repeatStep = snap.repeatStep;
  }

  land(input: RelativeLandingInput): RelativePitchOutcome {
    const bandIndex = bandIndexForY(input.y, this.startY);
    const section = sectionForY(input.y, this.startY, this.goalY);
    const chord = chordForBand(bandIndex);
    const [lo, hi] = SECTION_RANGES[section];
    const chordTones = pitchesInRange(chord.chordPcs, lo, hi);
    const ladder = bandLadder(chord, section);
    const thickened = isThickenedBand(bandIndex);
    const bandChanged = this.lastBand !== bandIndex;

    let chosenMidi: number;

    if (input.isGoal) {
      const ref = this.currentMidi ?? FIRST_NOTE_TARGET_MIDI;
      chosenMidi = goalTonicMidi(ref);
      this.repeatBaseMidi = null;
      this.repeatStep = 0;
    } else if (this.currentMidi === null) {
      // First note: chord tone of band 0 closest to E4 (64), tie -> higher.
      chosenMidi = nearestPreferHigher(chordTones, FIRST_NOTE_TARGET_MIDI);
      this.repeatBaseMidi = chosenMidi;
      this.repeatStep = 0;
    } else if (this.lastCloudKey === input.cloudKey) {
      // Consecutive landings on the same cloud: arpeggiate up the current chord from base pitch, wrap on top.
      const base = this.repeatBaseMidi ?? this.currentMidi;
      const arp = arpeggioFromPitch(chord, base, section).filter(m => m >= lo && m <= hi);
      const safeArp = arp.length > 0 ? arp : chordTones;
      this.repeatStep = (this.repeatStep + 1) % safeArp.length;
      chosenMidi = safeArp[this.repeatStep];
    } else {
      // Different cloud!
      // Step 1: Adjust reference pitch if entering a new section (below new lower bound -> raise octave).
      let refMidi = this.currentMidi;
      if (this.lastSection !== null && section !== this.lastSection) {
        while (refMidi < lo) refMidi += 12;
        while (refMidi > hi) refMidi -= 12;
      }

      if (bandChanged) {
        // Crossing into a new chord band: pick nearest chord tone of the new chord (tie -> higher), no steps.
        chosenMidi = nearestPreferHigher(chordTones, refMidi);
      } else {
        // Same chord band: step along ladder according to dy = lastY - y (positive = upward).
        const dy = this.lastY - input.y;
        const absDy = Math.abs(dy);
        let steps: number;
        let dir: -1 | 1;
        if (absDy < 12) {
          steps = 1;
          dir = input.x >= this.lastX ? 1 : -1;
        } else if (absDy < 50) {
          steps = 1;
          dir = dy >= 0 ? 1 : -1;
        } else if (absDy < 100) {
          steps = 2;
          dir = dy >= 0 ? 1 : -1;
        } else {
          steps = 3;
          dir = dy >= 0 ? 1 : -1;
        }

        const nearestIdx = ladder.reduce(
          (best, m, i) => Math.abs(m - refMidi) < Math.abs(ladder[best] - refMidi) ? i : best,
          0,
        );

        // Bounds bounce: exceeding section top reverses downward by same steps; below bottom reverses upward.
        let effDir: -1 | 1 = dir;
        let targetIdx = nearestIdx + effDir * steps;
        if (effDir > 0 && targetIdx >= ladder.length) {
          effDir = -1;
          targetIdx = Math.max(0, nearestIdx - steps);
        } else if (effDir < 0 && targetIdx < 0) {
          effDir = 1;
          targetIdx = Math.min(ladder.length - 1, nearestIdx + steps);
        }

        const candidate = ladder[targetIdx];
        const candidateIsChord = chord.chordPcs.includes(((candidate % 12) + 12) % 12);

        // Neighbor passing-tone rule:
        // - Only 1-step moves may land on a neighbor, and only after >= 3 chord tones (guarantees >= 70% chord tones).
        // - If previous note was a neighbor, must resolve to nearest chord tone in movement direction.
        // - 2+ step moves always land on a chord tone within <= 7 semitones of refMidi.
        const allowNeighbor = steps === 1 && !this.prevWasNeighbor && this.chordRun >= 3;

        if (candidateIsChord && Math.abs(candidate - refMidi) <= MAX_SAME_BAND_SEMITONES) {
          chosenMidi = candidate;
        } else if (allowNeighbor && Math.abs(candidate - refMidi) <= MAX_SAME_BAND_SEMITONES) {
          chosenMidi = candidate;
        } else {
          // Pick chord tone in movement direction within <= 7 semitones of refMidi (bounce if at section boundary).
          const pickChord = (direction: -1 | 1, preferClosestToRef: boolean) => {
            const dirPool = chordTones.filter(m =>
              (direction > 0 ? m > refMidi : m < refMidi) && Math.abs(m - refMidi) <= MAX_SAME_BAND_SEMITONES,
            );
            if (dirPool.length === 0) return null;
            return preferClosestToRef
              ? nearestPreferHigher(dirPool, refMidi)
              : nearestPreferHigher(dirPool, candidate);
          };
          const preferNearestRef = this.prevWasNeighbor || steps === 1;
          const primary = pickChord(effDir, preferNearestRef);
          const bounced = primary ?? pickChord((effDir === 1 ? -1 : 1) as -1 | 1, preferNearestRef);
          const fallbackPool = chordTones.filter(m => Math.abs(m - refMidi) <= MAX_SAME_BAND_SEMITONES);
          chosenMidi = bounced ?? nearestPreferHigher(fallbackPool.length ? fallbackPool : chordTones, refMidi);
        }
      }

      this.repeatBaseMidi = chosenMidi;
      this.repeatStep = 0;
    }

    const isChordTone = chord.chordPcs.includes(((chosenMidi % 12) + 12) % 12);
    this.currentMidi = chosenMidi;
    this.lastCloudKey = input.cloudKey;
    this.lastX = input.x;
    this.lastY = input.y;
    this.lastBand = bandIndex;
    this.lastSection = section;
    this.prevWasNeighbor = !isChordTone;
    this.chordRun = isChordTone ? this.chordRun + 1 : 0;

    return {
      midi: chosenMidi,
      bandIndex,
      section,
      chord,
      isChordTone,
      bandChanged,
      thickened,
      solfege: cMajorSolfege(chosenMidi),
    };
  }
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
