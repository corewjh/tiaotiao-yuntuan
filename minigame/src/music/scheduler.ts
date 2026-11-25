// M3.4: Lookahead replay scheduler for clear-screen playback (WebAudio clock + fallback stepping).
import { ACCOMP_DB } from "./theory.ts";
import type { CloudMusicPlayer } from "./player.ts";
import type { PlayFailureReason, ReplayBassEvent, ReplayNote, ReplayPadEvent } from "./types.ts";

/** Schedule WebAudio notes up to 150 ms ahead for jitter-free timing without flooding nodes. */
export const REPLAY_LOOKAHEAD_SEC = 0.15;

export interface ReplayOptions {
  readonly fadeInSec?: number;
  readonly accompanimentDb?: number;
  readonly bassEvents?: readonly ReplayBassEvent[];
  readonly padEvents?: readonly ReplayPadEvent[];
  readonly onDrop?: (reason: PlayFailureReason) => void;
}

export class ReplayScheduler {
  private readonly player: CloudMusicPlayer;
  notes: readonly ReplayNote[] = [];
  bassEvents: readonly ReplayBassEvent[] = [];
  padEvents: readonly ReplayPadEvent[] = [];
  totalSec = 0;
  elapsedSec = 0;
  playing = false;
  finished = false;
  private cursor = 0;
  private bassCursor = 0;
  private padCursor = 0;
  private fadeInSec = 0;
  private accompanimentDb = ACCOMP_DB;
  private onDrop: ((reason: PlayFailureReason) => void) | null = null;

  constructor(player: CloudMusicPlayer) {
    this.player = player;
  }

  start(notes: readonly ReplayNote[], totalSec: number, options: ReplayOptions = {}) {
    this.player.stopAll();
    this.notes = notes;
    this.bassEvents = options.bassEvents ?? [];
    this.padEvents = options.padEvents ?? [];
    this.totalSec = Math.max(0, totalSec);
    this.fadeInSec = Math.max(0, options.fadeInSec ?? 0);
    this.accompanimentDb = options.accompanimentDb ?? ACCOMP_DB;
    this.onDrop = options.onDrop ?? null;
    this.elapsedSec = 0;
    this.cursor = 0;
    this.bassCursor = 0;
    this.padCursor = 0;
    this.finished = notes.length === 0 || this.totalSec === 0;
    this.playing = !this.finished;
    if (this.playing) this.flush();
  }

  restart() {
    this.start(this.notes, this.totalSec, {
      fadeInSec: this.fadeInSec,
      accompanimentDb: this.accompanimentDb,
      bassEvents: this.bassEvents,
      padEvents: this.padEvents,
      onDrop: this.onDrop ?? undefined,
    });
  }

  skip() {
    this.player.stopAll();
    this.playing = false;
    this.finished = true;
    this.elapsedSec = this.totalSec;
    this.cursor = this.notes.length;
    this.bassCursor = this.bassEvents.length;
    this.padCursor = this.padEvents.length;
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
    if (
      this.elapsedSec >= this.totalSec
      && this.cursor >= this.notes.length
      && this.bassCursor >= this.bassEvents.length
      && this.padCursor >= this.padEvents.length
    ) {
      this.playing = false;
      this.finished = true;
    }
  }

  private reportIfDropped(ok: boolean) {
    if (!ok && this.onDrop) {
      this.onDrop(this.player.lastFailureReason ?? "other");
    }
  }

  private flush() {
    const lookahead = this.player.mode === "webaudio" ? REPLAY_LOOKAHEAD_SEC : 0;
    const horizon = this.elapsedSec + lookahead;
    while (this.cursor < this.notes.length && this.notes[this.cursor].timeSec <= horizon) {
      const note = this.notes[this.cursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, note.timeSec - this.elapsedSec) : 0;
      // Cap fade-in depth at -9 dB so even a -3 dB vanish note at t=0 stays >= -12 dB (M3.4g Chunk 32, TODO(verify)).
      const fadeDb = this.fadeInSec > 0 && note.timeSec < this.fadeInSec
        ? -9 * (1 - note.timeSec / this.fadeInSec)
        : 0;
      if (!note.rest && note.hit !== false) {
        this.reportIfDropped(this.player.playNote({
          midi: note.midi,
          db: note.db + fadeDb,
          delaySec,
          reverb: note.reverb,
          durationSec: note.short ? (note.shortDurationSec ?? 0.18) : undefined,
          fadeOutSec: note.fadeOutSec,
          sendToDelay: note.sendToDelay,
        }));
        if (note.click && this.player.mode === "webaudio") {
          this.player.playClick(this.player.currentTime + delaySec);
        }
        if (note.octaveDouble) {
          this.reportIfDropped(this.player.playNote({
            midi: note.octaveDouble.midi,
            db: note.octaveDouble.db + fadeDb,
            delaySec,
            reverb: note.reverb,
          }));
        }
        if (note.harmony) {
          this.reportIfDropped(this.player.playNote({
            midi: note.harmony.midi,
            db: note.harmony.db + fadeDb,
            delaySec,
            reverb: note.reverb,
            accompaniment: true,
            durationSec: note.short ? (note.shortDurationSec ?? 0.18) : undefined,
            fadeOutSec: note.fadeOutSec,
            sendToDelay: note.sendToDelay,
          }));
        }
      }
      if (note.chord && note.chord.length > 0) {
        const chordDb = (note.chordDb ?? this.accompanimentDb) + fadeDb;
        if (note.short && note.shortDurationSec) {
          for (const midi of note.chord) {
            this.reportIfDropped(this.player.playNote({
              midi,
              db: chordDb,
              delaySec,
              accompaniment: true,
              durationSec: note.shortDurationSec,
              fadeOutSec: note.fadeOutSec,
              sendToDelay: note.sendToDelay,
            }));
          }
        } else {
          for (const midi of note.chord) {
            this.reportIfDropped(this.player.playNote({
              midi,
              db: chordDb,
              delaySec,
              accompaniment: true,
              sendToDelay: note.sendToDelay,
            }));
          }
        }
      }
    }
    while (this.bassCursor < this.bassEvents.length && this.bassEvents[this.bassCursor].timeSec <= horizon) {
      const bass = this.bassEvents[this.bassCursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, bass.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && bass.timeSec < this.fadeInSec
        ? -9 * (1 - bass.timeSec / this.fadeInSec)
        : 0;
      this.reportIfDropped(this.player.playNote({
        midi: bass.midi,
        db: bass.db + fadeDb,
        delaySec,
        accompaniment: true,
      }));
    }
    while (this.padCursor < this.padEvents.length && this.padEvents[this.padCursor].timeSec <= horizon) {
      const pad = this.padEvents[this.padCursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, pad.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && pad.timeSec < this.fadeInSec
        ? -9 * (1 - pad.timeSec / this.fadeInSec)
        : 0;
      for (const midi of pad.midis) {
        this.reportIfDropped(this.player.playNote({
          midi,
          db: pad.db + fadeDb,
          delaySec,
          accompaniment: true,
          durationSec: pad.durationSec,
          fadeOutSec: 0.25,
          sustain: true,
          sendToDelay: false,
        }));
      }
    }
  }
}
