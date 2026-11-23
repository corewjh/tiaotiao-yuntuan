// M3.4: Lookahead replay scheduler for clear-screen playback (WebAudio clock + fallback stepping).
import { ACCOMP_DB } from "./theory.ts";
import type { CloudMusicPlayer } from "./player.ts";
import type { ReplayNote } from "./types.ts";

/** Schedule WebAudio notes up to 150 ms ahead for jitter-free timing without flooding nodes. */
export const REPLAY_LOOKAHEAD_SEC = 0.15;

export interface ReplayOptions {
  readonly fadeInSec?: number;
  readonly accompanimentDb?: number;
}

export class ReplayScheduler {
  private readonly player: CloudMusicPlayer;
  notes: readonly ReplayNote[] = [];
  totalSec = 0;
  elapsedSec = 0;
  playing = false;
  finished = false;
  private cursor = 0;
  private fadeInSec = 0;
  private accompanimentDb = ACCOMP_DB;

  constructor(player: CloudMusicPlayer) {
    this.player = player;
  }

  start(notes: readonly ReplayNote[], totalSec: number, options: ReplayOptions = {}) {
    this.player.stopAll();
    this.notes = notes;
    this.totalSec = Math.max(0, totalSec);
    this.fadeInSec = Math.max(0, options.fadeInSec ?? 0);
    this.accompanimentDb = options.accompanimentDb ?? ACCOMP_DB;
    this.elapsedSec = 0;
    this.cursor = 0;
    this.finished = notes.length === 0 || this.totalSec === 0;
    this.playing = !this.finished;
    if (this.playing) this.flush();
  }

  restart() {
    this.start(this.notes, this.totalSec, { fadeInSec: this.fadeInSec, accompanimentDb: this.accompanimentDb });
  }

  skip() {
    this.player.stopAll();
    this.playing = false;
    this.finished = true;
    this.elapsedSec = this.totalSec;
    this.cursor = this.notes.length;
  }

  stop() {
    this.player.stopAll();
    this.playing = false;
  }

  step(elapsedMs: number) {
    if (!this.playing) return;
    const dt = Math.max(0, elapsedMs) / 1000;
    this.elapsedSec = Math.min(this.totalSec, this.elapsedSec + dt);
    this.flush();
    if (this.elapsedSec >= this.totalSec && this.cursor >= this.notes.length) {
      this.playing = false;
      this.finished = true;
    }
  }

  private flush() {
    const lookahead = this.player.mode === "webaudio" ? REPLAY_LOOKAHEAD_SEC : 0;
    const horizon = this.elapsedSec + lookahead;
    while (this.cursor < this.notes.length && this.notes[this.cursor].timeSec <= horizon) {
      const note = this.notes[this.cursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, note.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && note.timeSec < this.fadeInSec
        ? -18 * (1 - note.timeSec / this.fadeInSec)
        : 0;
      if (!note.rest && note.hit !== false) {
        this.player.playNote({
          midi: note.midi,
          db: note.db + fadeDb,
          delaySec,
          reverb: note.reverb,
        });
      }
      if (note.chord && note.chord.length > 0) {
        this.player.playChord(note.chord, this.accompanimentDb + fadeDb, delaySec);
      }
    }
  }
}
