// M3.4: Generic music engine types. Zero runtime imports from core or side*.

export interface WebAudioParamLike {
  value: number;
  setValueAtTime?(value: number, startTime: number): void;
  linearRampToValueAtTime?(value: number, endTime: number): void;
  exponentialRampToValueAtTime?(value: number, endTime: number): void;
}

export interface WebAudioNodeLike {
  connect(destination: unknown): void;
  disconnect?(): void;
}

export interface WebAudioGainLike extends WebAudioNodeLike {
  readonly gain: WebAudioParamLike;
}

export interface WebAudioDelayLike extends WebAudioNodeLike {
  readonly delayTime: WebAudioParamLike;
}

export interface WebAudioBufferLike {
  readonly length: number;
  readonly sampleRate: number;
  getChannelData(channel: number): Float32Array;
}

export interface WebAudioBiquadFilterLike extends WebAudioNodeLike {
  type: string;
  readonly frequency: WebAudioParamLike;
  readonly Q?: WebAudioParamLike;
}

export interface WebAudioBufferSourceLike extends WebAudioNodeLike {
  buffer: unknown;
  loop?: boolean;
  loopStart?: number;
  loopEnd?: number;
  readonly playbackRate?: WebAudioParamLike;
  onended?: (() => void) | null;
  start(when?: number): void;
  stop?(when?: number): void;
}

export interface WebAudioContextLike {
  readonly currentTime: number;
  readonly state?: string;
  readonly sampleRate?: number;
  readonly destination: unknown;
  resume?(): Promise<void> | void;
  close?(): Promise<void> | void;
  createBuffer?(numberOfChannels: number, length: number, sampleRate: number): WebAudioBufferLike;
  createBiquadFilter?(): WebAudioBiquadFilterLike;
  createDelay?(maxDelayTime?: number): WebAudioDelayLike;
  createBufferSource(): WebAudioBufferSourceLike;
  createGain(): WebAudioGainLike;
  decodeAudioData(
    data: ArrayBuffer,
    success?: (buffer: unknown) => void,
    fail?: (error: unknown) => void,
  ): Promise<unknown> | void;
}

export interface InnerAudioLike {
  src: string;
  volume: number;
  loop?: boolean;
  paused?: boolean;
  play(): void;
  stop(): void;
  pause?(): void;
  destroy?(): void;
  onEnded(listener: () => void): void;
  onError(listener: () => void): void;
}

export interface MusicHost {
  createWebAudioContext?(): WebAudioContextLike | null | undefined;
  createInnerAudioContext(): InnerAudioLike;
  readSampleBinary(path: string): ArrayBuffer | null;
  readTextFile?(path: string): string | null;
}

export interface PlayNoteOptions {
  readonly midi: number;
  /** Level in dB relative to 0 dB melody reference. */
  readonly db?: number;
  /** Delay from current audio time in seconds (0 = immediate). Ignored when whenSec is set. */
  readonly delaySec?: number;
  /** Absolute WebAudio context timestamp in seconds (clamped to >= currentTime). */
  readonly whenSec?: number;
  /** Optional pitch slide starting at midi + glissandoSemitones and arriving at midi over glissandoSec. */
  readonly glissandoSemitones?: number;
  readonly glissandoSec?: number;
  /** Enables short multi-tap reverb (WebAudio mode only). */
  readonly reverb?: boolean;
  /** Accompaniment voice: skipped in InnerAudio fallback mode. */
  readonly accompaniment?: boolean;
  /** Optional truncated note duration in seconds (fades out at end; e.g. vanishing cloud ~120 ms). */
  readonly durationSec?: number;
  /** Optional fade-out tail in seconds when durationSec is specified. */
  readonly fadeOutSec?: number;
  /** When true alongside durationSec, loops the buffer so long pads sustain across an entire bar (M3.4g Chunk 34). */
  readonly sustain?: boolean;
  /** Explicit override for routing this voice into the DelayNode echo bus (default: !accompaniment). */
  readonly sendToDelay?: boolean;
  /** Optional UI label (e.g. solfege) carried into recorded replay notes. */
  readonly label?: string;
  /** Optional UI hex color carried into recorded replay notes. */
  readonly color?: string;
}

/** Exact note scheduled on the music engine (used for M3.4e verbatim replay; excludes "嗒" clicks). */
export interface ScheduledNoteRecord {
  readonly timeSec: number;
  readonly midi: number;
  readonly db: number;
  readonly accompaniment: boolean;
  readonly reverb: boolean;
  readonly label?: string;
  readonly color?: string;
}

/** Reason why CloudMusicPlayer.playNote returned false (DEV_SPEC M3.4g Chunk 32). */
export type PlayFailureReason = "no_sample" | "music_off" | "fallback" | "other";

export interface PlayDropCounts {
  total: number;
  noSample: number;
  musicOff: number;
  fallback: number;
  other: number;
}

export function createPlayDropCounts(): PlayDropCounts {
  return { total: 0, noSample: 0, musicOff: 0, fallback: 0, other: 0 };
}

export function recordPlayDrop(counts: PlayDropCounts, reason: PlayFailureReason) {
  counts.total++;
  if (reason === "no_sample") counts.noSample++;
  else if (reason === "music_off") counts.musicOff++;
  else if (reason === "fallback") counts.fallback++;
  else counts.other++;
}

export interface ReplayNote {
  readonly timeSec: number;
  readonly durationSec: number;
  readonly midi: number;
  readonly db: number;
  readonly reverb?: boolean;
  readonly label?: string;
  readonly color?: string;
  readonly hit?: boolean;
  /** When true, the melody note is silent (rest) while preserving timeline duration and accompaniment. */
  readonly rest?: boolean;
  /** When true, truncates playback duration (e.g. vanishing-cloud note in 403 end-of-run song). */
  readonly short?: boolean;
  /** Optional explicit truncation duration in seconds when short is true. */
  readonly shortDurationSec?: number;
  /** Optional fade-out tail in seconds when short/truncated playback is active. */
  readonly fadeOutSec?: number;
  /** When true, layers the synthesized shatter "嗒" click alongside the note (M3.4g Chunk 32). */
  readonly click?: boolean;
  /** Optional weak high-octave doubling played alongside the melody note (M3.4d Chunk 19). */
  readonly octaveDouble?: { readonly midi: number; readonly db: number } | null;
  /** Optional upper pentatonic 3rd harmony layered with the melody note (M3.4g Chunk 34). */
  readonly harmony?: { readonly midi: number; readonly db: number } | null;
  /** Optional explicit DelayNode echo send override for this note and its chord voices (M3.4g Chunk 34). */
  readonly sendToDelay?: boolean;
  /** Pass number (1 or 2) in two-pass Muse end-of-run playback (M3.4g Chunk 34). */
  readonly pass?: 1 | 2;
  /** Index into the single-pass melody array (0..N-1) for UI progress syncing (M3.4g Chunk 34-35). */
  readonly sourceIndex?: number;
  readonly chord?: readonly number[];
  /** Optional override gain in dB for chord voices attached to this ReplayNote. */
  readonly chordDb?: number;
}

export interface ReplayBassEvent {
  readonly timeSec: number;
  readonly midi: number;
  readonly db: number;
  readonly role: "root" | "fifth";
  readonly chord: string;
  readonly pass?: 1 | 2;
}

export interface ReplayPadEvent {
  readonly timeSec: number;
  readonly durationSec: number;
  readonly midis: readonly number[];
  readonly db: number;
  readonly chord: string;
  readonly pass?: 1 | 2;
}

export interface MusicPlayerOptions {
  readonly sampleDir: string;
  readonly isMusicEnabled: () => boolean;
  /** Optional master headroom attenuation in dB (default -3.5 dB to avoid polyphonic clipping). */
  readonly masterDb?: number;
}
