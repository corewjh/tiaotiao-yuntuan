// M3.5 Chunk 44 + M3.6c Chunk 64: Custom BGM looping playback engine (lives exclusively in subpkg_side4).
// Rebuilds saved melody via buildSongFromPhraseCards / buildMusicBoxSong (single-pass + chord bass + open-fifth pads),
// loops with 1 full bar silence gap, WebAudio-only (no setTimeout/setInterval/ConvolverNode),
// pauses on hide, resumes on next bar on show, and records fallback count for the debug panel.
// All numeric constants are design proposals: TODO(verify).
import type { CustomBgmRecord } from "../platform/audio.ts";
import {
  buildMusicBoxSong, buildSongFromPhraseCards, deserializeCustomBgmCards, deserializeCustomBgmNotes,
  getMoodMusicProfile, MOOD_MUSIC_PROFILE, MUSIC_BOX_DELAY_FEEDBACK, MUSIC_BOX_DELAY_SEC,
  MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_SONG_SLOTS_PER_BAR, ReplayScheduler,
  sampleDirForLevel,
} from "../music/index.ts";
import type { BuiltMusicBoxSong, CloudMusicPlayer } from "../music/index.ts";

/** Master loudness for custom BGM across game scenes (~-12 dB, softer than Cloud Song stage play). TODO(verify) */
export const CUSTOM_BGM_MASTER_DB = -12;

/** Number of empty bars inserted between consecutive 2-pass loops (1 bar = 8 eighths ≈ 2.07 s). TODO(verify) */
export const CUSTOM_BGM_LOOP_GAP_BARS = 1;

/** Duration of one 4/4 bar at 116 BPM in seconds. TODO(verify) */
export const CUSTOM_BGM_BAR_SEC = MUSIC_BOX_SONG_SLOTS_PER_BAR * MUSIC_BOX_EIGHTH_SEC;

export interface CustomBgmSyncState {
  readonly active: boolean;
  readonly paused?: boolean;
  readonly record: CustomBgmRecord | null;
}

export interface CustomBgmSnapshot {
  readonly playing: boolean;
  readonly paused: boolean;
  readonly loopCount: number;
  readonly elapsedSec: number;
  readonly loopTotalSec: number;
  readonly fallbackCount: number;
  readonly mode: "webaudio" | "fallback";
  readonly recordKey: string | null;
  /** M3.6e Chunk 66: active instrument sample directory selected by record.levelId. */
  readonly sampleDir: string;
}

let moduleFallbackCount = 0;

/** Returns total custom BGM WebAudio-unavailable fallback events recorded for the debug panel. */
export function getCustomBgmFallbackCount(): number {
  return moduleFallbackCount;
}

/** Resets module fallback counter (used by tests). */
export function resetCustomBgmFallbackCount() {
  moduleFallbackCount = 0;
}

function makeRecordKey(record: CustomBgmRecord | null): string | null {
  if (!record || !Array.isArray(record.notes) || record.notes.length === 0) return null;
  const first = record.notes[0];
  const last = record.notes[record.notes.length - 1];
  const cardsSig = Array.isArray(record.cards)
    ? record.cards.map(c => `${c.moodId}:${c.count}`).join(",")
    : "";
  return `${record.savedAt}:${record.levelId}:${record.moodId ?? ""}:${cardsSig}:${record.notes.length}:${first?.[0] ?? 0}:${first?.[3] ?? 1}:${last?.[0] ?? 0}:${last?.[3] ?? 1}`;
}

export class CustomBgmController {
  private readonly player: CloudMusicPlayer;
  private readonly scheduler: ReplayScheduler;
  private song: BuiltMusicBoxSong | null = null;
  private profileDelaySec = MUSIC_BOX_DELAY_SEC;
  private recordKey: string | null = null;
  private lastRecord: CustomBgmRecord | null = null;
  private loopTotalSec = 0;
  private loopCount = 0;
  private pausedState = false;
  private desiredActive = false;
  private waitingPreload = false;
  private fallbackCount = 0;
  private fallbackRecorded = false;

  constructor(player: CloudMusicPlayer) {
    this.player = player;
    this.scheduler = new ReplayScheduler(player);
  }

  get isActive(): boolean {
    return this.scheduler.playing;
  }

  get isPaused(): boolean {
    return this.pausedState;
  }

  get builtSong(): BuiltMusicBoxSong | null {
    return this.song;
  }

  get sampleDir(): string {
    return this.player.sampleDir;
  }

  snapshot(): CustomBgmSnapshot {
    return {
      playing: this.scheduler.playing,
      paused: this.pausedState,
      loopCount: this.loopCount,
      elapsedSec: this.scheduler.elapsedSec,
      loopTotalSec: this.loopTotalSec,
      fallbackCount: this.fallbackCount,
      mode: this.player.mode,
      recordKey: this.recordKey,
      sampleDir: this.player.sampleDir,
    };
  }

  private rebuild(record: CustomBgmRecord, key: string) {
    this.scheduler.stop();
    // M3.6e Chunk 66: route custom BGM instrument by saved stage levelId (defaults to 401 music box for legacy/unknown).
    void this.player.setSampleDir(sampleDirForLevel(record.levelId));
    this.pausedState = false;
    this.waitingPreload = false;
    this.fallbackRecorded = false;
    this.loopCount = 0;
    // M3.6b Chunk 62/63: rebuild from ordered phrase cards (with per-card moods & transitions) when present.
    const cards = deserializeCustomBgmCards(record);
    if (cards && cards.length > 0) {
      this.song = buildSongFromPhraseCards(cards, { ivBassMode: "F", octaveCap: "A6" });
      const firstProf = MOOD_MUSIC_PROFILE[cards[0].moodId];
      const lastProf = MOOD_MUSIC_PROFILE[cards[cards.length - 1].moodId];
      this.profileDelaySec = firstProf.delaySec;
      const barSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * lastProf.eighthSec;
      this.loopTotalSec = this.song.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * barSec;
      this.recordKey = key;
      this.lastRecord = record;
      return;
    }
    // M3.6 Chunk 59: reconstruct legacy saved melody by moodId (with legacy levelId fallback 401->morning, 402->starry, 403->rainy).
    const profile = getMoodMusicProfile(record.moodId, record.levelId);
    const notes = deserializeCustomBgmNotes(record.notes, record.levelId, record.moodId);
    if (notes.length === 0) {
      this.song = null;
      this.profileDelaySec = MUSIC_BOX_DELAY_SEC;
      this.recordKey = null;
      this.lastRecord = null;
      this.loopTotalSec = 0;
      return;
    }
    // M3.5d Chunk 55: reconstruct saved melody with the saved stage's key, BPM, chords, intro, ending, delay, and bar length.
    this.song = buildMusicBoxSong(notes, { ivBassMode: "F", octaveCap: "A6", profile });
    this.profileDelaySec = profile.delaySec;
    const barSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * profile.eighthSec;
    this.loopTotalSec = this.song.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * barSec;
    this.recordKey = key;
    this.lastRecord = record;
  }

  private applyAudioBus() {
    this.player.resumeContext();
    this.player.setDronePad(false);
    this.player.setMasterDb(CUSTOM_BGM_MASTER_DB);
    this.player.setDelayEffect({
      enabled: true,
      delaySec: this.profileDelaySec,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB,
    });
  }

  private startLoopFromZero() {
    if (!this.song) return;
    this.scheduler.start(this.song.notes, this.loopTotalSec, {
      fadeInSec: this.song.fadeInSec,
      bassEvents: this.song.bassEvents,
      padEvents: this.song.padEvents,
    });
  }

  /** Finds the exact timestamp of the next musical bar downbeat strictly after elapsedSec, or 0 to wrap to bar 1. */
  private findNextBarSec(elapsedSec: number): number {
    if (!this.song) return 0;
    for (const pad of this.song.padEvents) {
      if (pad.timeSec > elapsedSec + 1e-6) return pad.timeSec;
    }
    return 0;
  }

  private beginOrResume() {
    if (!this.song || this.player.mode !== "webaudio") return;
    this.applyAudioBus();
    if (this.pausedState && this.scheduler.paused) {
      const nextBar = this.findNextBarSec(this.scheduler.elapsedSec);
      this.pausedState = false;
      if (nextBar > 0) {
        this.scheduler.seekTo(nextBar);
        this.scheduler.resume();
      } else {
        this.loopCount++;
        this.startLoopFromZero();
      }
      return;
    }
    this.pausedState = false;
    this.startLoopFromZero();
  }

  sync(state: CustomBgmSyncState) {
    const key = makeRecordKey(state.record);
    if (!state.record || !key) {
      this.stop();
      this.song = null;
      this.recordKey = null;
      this.lastRecord = null;
      this.loopTotalSec = 0;
      return;
    }
    if (key !== this.recordKey) {
      this.rebuild(state.record, key);
    } else {
      this.lastRecord = state.record;
      // Ensure instrument sampleDir stays aligned if a stage visit switched sharedPlayer's sampleDir.
      if (state.active) {
        const expectedDir = sampleDirForLevel(state.record.levelId);
        if (this.player.sampleDir !== expectedDir) {
          void this.player.setSampleDir(expectedDir);
        }
      }
    }
    if (!this.song) {
      this.stop();
      return;
    }

    if (!state.active) {
      this.desiredActive = false;
      this.waitingPreload = false;
      if (state.paused) {
        if (this.scheduler.playing) {
          this.scheduler.pause();
          this.pausedState = true;
        }
      } else {
        this.stop();
      }
      return;
    }

    this.desiredActive = true;
    // Spec Chunk 44 #5: WebAudio-only; never play BGM on InnerAudio fallback, record once for debug panel.
    if (this.player.mode !== "webaudio") {
      if (!this.fallbackRecorded) {
        this.fallbackRecorded = true;
        this.fallbackCount++;
        moduleFallbackCount++;
      }
      return;
    }
    if (this.scheduler.playing) return;
    if (this.player.decodedCount === 0) {
      if (!this.waitingPreload) {
        this.waitingPreload = true;
        void this.player.preload().then(count => {
          this.waitingPreload = false;
          if (count > 0 && this.desiredActive && this.song && !this.scheduler.playing) {
            this.beginOrResume();
          }
        });
      }
      return;
    }
    this.beginOrResume();
  }

  step(elapsedMs: number) {
    if (!this.scheduler.playing || !this.song || this.loopTotalSec <= 0 || this.player.mode !== "webaudio") return;
    let remainingMs = Math.max(0, elapsedMs);
    for (let guard = 0; guard < 8 && remainingMs > 0; guard++) {
      const leftSec = Math.max(0, this.loopTotalSec - this.scheduler.elapsedSec);
      const dtSec = remainingMs / 1000;
      if (dtSec < leftSec - 1e-9) {
        this.scheduler.step(remainingMs);
        break;
      }
      if (leftSec > 0) {
        this.scheduler.step(leftSec * 1000);
      }
      remainingMs = Math.max(0, remainingMs - leftSec * 1000);
      this.loopCount++;
      this.startLoopFromZero();
      if (remainingMs <= 1e-6) break;
    }
  }

  onHide() {
    this.desiredActive = false;
    this.waitingPreload = false;
    if (this.scheduler.playing) {
      this.scheduler.pause();
      this.pausedState = true;
    }
  }

  onShow(active: boolean) {
    if (active && this.lastRecord) {
      this.sync({ active: true, paused: false, record: this.lastRecord });
    } else if (!active) {
      this.desiredActive = false;
    }
  }

  stop() {
    this.desiredActive = false;
    this.pausedState = false;
    this.waitingPreload = false;
    this.fallbackRecorded = false;
    if (this.scheduler.playing || this.scheduler.paused) {
      this.scheduler.stop();
    }
  }
}
