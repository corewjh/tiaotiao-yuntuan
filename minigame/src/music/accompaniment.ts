// M3.4e Chunks 22-23: Live music-box accompaniment generator on the unified WebAudio beat grid.
// Zero runtime imports from core or side*. Never uses setTimeout or setInterval.
import { BEAT_LOOKAHEAD_SEC, BEAT_SEC } from "./clock.ts";
import { resolveChordVoicing } from "./song.ts";
import { ACCOMP_DB } from "./theory.ts";
import type { CloudMusicPlayer } from "./player.ts";

export const ACCOMP_ROOT_DB = ACCOMP_DB; // -9 dB
export const ACCOMP_ARP_DB = -12; // -12 dB
export const BAR_BEATS = 4;

const EPS = 1e-9;

export interface ChordArpNotes {
  readonly chord: string;
  readonly rootBassMidi: number;
  readonly thirdMidi: number;
  readonly fifthMidi: number;
}

export interface BarBeatVoice {
  readonly chord: string;
  readonly midi: number;
  readonly db: number;
  readonly role: "root" | "third" | "fifth";
}

export interface AccompanimentSwitchRecord {
  readonly atSec: number;
  readonly chords: readonly string[];
  readonly barNumber?: number;
  readonly closing: boolean;
}

export interface AccompanimentBeatRecord {
  readonly whenSec: number;
  readonly chord: string;
  readonly midi: number;
  readonly db: number;
  readonly beatInBar: number;
  readonly role: "root" | "third" | "fifth";
}

interface PendingSwitch {
  readonly atSec: number;
  readonly chords: readonly string[];
  readonly maxBeats: number | null;
  readonly barNumber?: number;
  readonly closing: boolean;
}

/**
 * Extracts low-octave bass root (played via pitch-down) and ascending C4-D5 3rd/5th arpeggio pitches
 * for any chord symbol supported by resolveChordVoicing.
 */
export function chordArpNotes(chordName: string): ChordArpNotes {
  const voicing = resolveChordVoicing(chordName);
  const rootPc = voicing.pcs[0] ?? 0;
  const thirdPc = voicing.pcs[1] ?? rootPc;
  const fifthPc = voicing.pcs[2] ?? thirdPc;
  const rootBassMidi = voicing.voicing[0] ?? (48 + rootPc);

  let thirdMidi = rootBassMidi + ((thirdPc - rootPc + 12) % 12);
  while (thirdMidi < 60) thirdMidi += 12;

  const thirdToFifth = (fifthPc - thirdPc + 12) % 12;
  let fifthMidi = thirdMidi + (thirdToFifth === 0 ? 7 : thirdToFifth);
  while (fifthMidi < 60) fifthMidi += 12;

  return { chord: voicing.name, rootBassMidi, thirdMidi, fifthMidi };
}

/**
 * Resolves the music-box accompaniment voice for beat 0..3 of a 4-beat bar:
 * - 1 chord in bar: beat 0 = bass root (-9 dB), beats 1/2/3 = arpeggio 3rd / 5th / 3rd (-12 dB).
 * - 2 chords in bar (half-bar each): beats 0-1 = chord[0] root / 3rd, beats 2-3 = chord[1] root / 3rd.
 */
export function barBeatVoice(
  chords: readonly string[],
  beatInBar: number,
  rootDb = ACCOMP_ROOT_DB,
  arpDb = ACCOMP_ARP_DB,
): BarBeatVoice {
  const beat = ((Math.floor(beatInBar) % BAR_BEATS) + BAR_BEATS) % BAR_BEATS;
  if (chords.length >= 2) {
    const chordName = beat < 2 ? chords[0] : chords[1];
    const notes = chordArpNotes(chordName);
    if (beat === 0 || beat === 2) {
      return { chord: notes.chord, midi: notes.rootBassMidi, db: rootDb, role: "root" };
    }
    return { chord: notes.chord, midi: notes.thirdMidi, db: arpDb, role: "third" };
  }

  const notes = chordArpNotes(chords[0] ?? "C");
  if (beat === 0) return { chord: notes.chord, midi: notes.rootBassMidi, db: rootDb, role: "root" };
  if (beat === 2) return { chord: notes.chord, midi: notes.fifthMidi, db: arpDb, role: "fifth" };
  return { chord: notes.chord, midi: notes.thirdMidi, db: arpDb, role: "third" };
}

/**
 * Unified WebAudio lookahead accompaniment scheduler supporting:
 * - Wait-for-player bar looping (402): loops active bar chords until a new bar's melody note sounds,
 *   switching chords and restarting on beat 1 at that exact timestamp.
 * - Steady progression looping (401): loops a fixed multi-bar chord progression (C, Am, F, G)
 *   continuously on the beat grid.
 * - Closing bar: plays 1 full 4-beat bar on the tonic/active chord and stops cleanly.
 */
export class LiveAccompaniment {
  private readonly player: CloudMusicPlayer;
  private active = false;
  private mode: "wait" | "progression" = "wait";
  private anchorSec = 0;
  private nextBeatIndex = 0;
  private maxBeats: number | null = null;
  private barChords: readonly string[] = ["F"];
  private progression: readonly (readonly string[])[] = [["C"], ["Am"], ["F"], ["G"]];
  private rootDb = ACCOMP_ROOT_DB;
  private arpDb = ACCOMP_ARP_DB;
  private pendingSwitches: PendingSwitch[] = [];
  readonly switchLog: AccompanimentSwitchRecord[] = [];
  readonly beatLog: AccompanimentBeatRecord[] = [];

  constructor(player: CloudMusicPlayer) {
    this.player = player;
  }

  get isActive(): boolean {
    return this.active || this.pendingSwitches.length > 0;
  }

  setLevels(rootDb: number, arpDb: number) {
    this.rootDb = rootDb;
    this.arpDb = arpDb;
  }

  /** Starts a steady multi-bar chord progression (401) anchored at anchorSec. */
  startProgression(progression: readonly (readonly string[])[], anchorSec: number) {
    if (this.player.mode !== "webaudio") return;
    this.player.cancelAccompanimentFrom(anchorSec);
    this.pruneLogsFrom(anchorSec);
    this.pendingSwitches.length = 0;
    this.mode = "progression";
    this.progression = progression.map(bar => [...bar]);
    this.anchorSec = anchorSec;
    this.nextBeatIndex = 0;
    this.maxBeats = null;
    this.active = true;
    this.switchLog.push({
      atSec: anchorSec,
      chords: this.progression[0] ?? ["C"],
      closing: false,
    });
  }

  /**
   * Queues a bar chord switch at exact timestamp atSec (402 wait-for-player mode).
   * Cancels any pre-scheduled accompaniment voices at or after atSec and restarts the 4-beat pattern on beat 1.
   */
  scheduleSwitch(chords: readonly string[], atSec: number, barNumber?: number) {
    if (this.player.mode !== "webaudio") return;
    this.enqueueSwitch({ atSec, chords: [...chords], maxBeats: null, barNumber, closing: false });
  }

  /** Schedules 1 final 4-beat closing bar starting at atSec, then stops looping. */
  playClosingBar(chords: readonly string[], atSec: number, barNumber?: number) {
    if (this.player.mode !== "webaudio") return;
    this.enqueueSwitch({ atSec, chords: [...chords], maxBeats: BAR_BEATS, barNumber, closing: true });
  }

  /** Returns the active chord symbol at a given WebAudio timestamp (used by 401 slot-sequence pitch lookup). */
  getChordAt(timeSec: number): string {
    // Check if any pending switch takes effect at or before timeSec.
    let activeSwitch: PendingSwitch | null = null;
    for (const sw of this.pendingSwitches) {
      if (sw.atSec <= timeSec + EPS) activeSwitch = sw;
      else break;
    }
    if (activeSwitch) {
      const beats = Math.max(0, Math.floor((timeSec - activeSwitch.atSec + EPS) / BEAT_SEC));
      return barBeatVoice(activeSwitch.chords, beats, this.rootDb, this.arpDb).chord;
    }
    if (!this.active) {
      const fallback = this.mode === "progression" ? (this.progression[0]?.[0] ?? "C") : (this.barChords[0] ?? "F");
      return resolveChordVoicing(fallback).name;
    }
    const beats = Math.max(0, Math.floor((timeSec - this.anchorSec + EPS) / BEAT_SEC));
    if (this.mode === "progression") {
      const barIdx = Math.floor(beats / BAR_BEATS) % this.progression.length;
      const barChords = this.progression[barIdx] ?? ["C"];
      return barBeatVoice(barChords, beats % BAR_BEATS, this.rootDb, this.arpDb).chord;
    }
    return barBeatVoice(this.barChords, beats % BAR_BEATS, this.rootDb, this.arpDb).chord;
  }

  /** Schedules all accompaniment beats falling within [nowSec, nowSec + lookaheadSec]. */
  pump(nowSec: number, lookaheadSec = BEAT_LOOKAHEAD_SEC): number {
    if (this.player.mode !== "webaudio") return 0;
    const horizon = nowSec + Math.max(0, lookaheadSec);
    let scheduledCount = 0;

    while (true) {
      const nextSwitch = this.pendingSwitches[0];
      const nextBeatTime = this.active && (this.maxBeats === null || this.nextBeatIndex < this.maxBeats)
        ? this.anchorSec + this.nextBeatIndex * BEAT_SEC
        : Infinity;

      if (nextSwitch && nextSwitch.atSec <= horizon + EPS && nextSwitch.atSec <= nextBeatTime + EPS) {
        this.pendingSwitches.shift();
        this.active = true;
        this.mode = "wait";
        this.anchorSec = nextSwitch.atSec;
        this.barChords = nextSwitch.chords;
        this.nextBeatIndex = 0;
        this.maxBeats = nextSwitch.maxBeats;
        this.switchLog.push({
          atSec: nextSwitch.atSec,
          chords: nextSwitch.chords,
          barNumber: nextSwitch.barNumber,
          closing: nextSwitch.closing,
        });
        continue;
      }

      if (nextBeatTime <= horizon + EPS) {
        const beatInBar = this.nextBeatIndex % BAR_BEATS;
        const chords = this.mode === "progression"
          ? this.progression[Math.floor(this.nextBeatIndex / BAR_BEATS) % this.progression.length]
          : this.barChords;
        const voice = barBeatVoice(chords, beatInBar, this.rootDb, this.arpDb);
        const played = this.player.playNote({
          midi: voice.midi,
          db: voice.db,
          whenSec: nextBeatTime,
          accompaniment: true,
        });
        if (played) {
          this.beatLog.push({
            whenSec: nextBeatTime,
            chord: voice.chord,
            midi: voice.midi,
            db: voice.db,
            beatInBar,
            role: voice.role,
          });
          scheduledCount++;
        }
        this.nextBeatIndex++;
        continue;
      }

      break;
    }

    return scheduledCount;
  }

  /** Stops scheduling on background/pause until the next landing re-anchors the grid. */
  suspend() {
    this.active = false;
    this.pendingSwitches.length = 0;
    this.nextBeatIndex = 0;
    this.maxBeats = null;
  }

  /** Full reset (checkpoint/retry) clearing logs as well. */
  reset() {
    this.suspend();
    this.switchLog.length = 0;
    this.beatLog.length = 0;
  }

  private enqueueSwitch(sw: PendingSwitch) {
    this.player.cancelAccompanimentFrom(sw.atSec);
    this.pruneLogsFrom(sw.atSec);
    if (this.active) {
      while (this.nextBeatIndex > 0 && this.anchorSec + (this.nextBeatIndex - 1) * BEAT_SEC >= sw.atSec - EPS) {
        this.nextBeatIndex--;
      }
    }
    this.pendingSwitches = this.pendingSwitches.filter(existing => existing.atSec < sw.atSec - EPS);
    this.pendingSwitches.push(sw);
    this.pendingSwitches.sort((a, b) => a.atSec - b.atSec);
  }

  private pruneLogsFrom(fromSec: number) {
    while (this.beatLog.length > 0 && this.beatLog[this.beatLog.length - 1].whenSec >= fromSec - EPS) {
      this.beatLog.pop();
    }
    while (this.switchLog.length > 0 && this.switchLog[this.switchLog.length - 1].atSec >= fromSec - EPS) {
      this.switchLog.pop();
    }
  }
}
