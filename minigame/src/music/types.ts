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

export interface WebAudioBufferSourceLike extends WebAudioNodeLike {
  buffer: unknown;
  readonly playbackRate?: WebAudioParamLike;
  onended?: (() => void) | null;
  start(when?: number): void;
  stop?(when?: number): void;
}

export interface WebAudioContextLike {
  readonly currentTime: number;
  readonly state?: string;
  readonly destination: unknown;
  resume?(): Promise<void> | void;
  close?(): Promise<void> | void;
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
  /** Delay from current audio time in seconds (0 = immediate). */
  readonly delaySec?: number;
  /** Optional pitch slide starting at midi + glissandoSemitones and arriving at midi over glissandoSec. */
  readonly glissandoSemitones?: number;
  readonly glissandoSec?: number;
  /** Enables short multi-tap reverb (WebAudio mode only). */
  readonly reverb?: boolean;
  /** Accompaniment voice: skipped in InnerAudio fallback mode. */
  readonly accompaniment?: boolean;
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
  /** Optional weak high-octave doubling played alongside the melody note (M3.4d Chunk 19). */
  readonly octaveDouble?: { readonly midi: number; readonly db: number } | null;
  readonly chord?: readonly number[];
}

export interface ReplayBassEvent {
  readonly timeSec: number;
  readonly midi: number;
  readonly db: number;
  readonly role: "root" | "fifth";
  readonly chord: string;
}

export interface MusicPlayerOptions {
  readonly sampleDir: string;
  readonly isMusicEnabled: () => boolean;
  /** Optional master headroom attenuation in dB (default -3.5 dB to avoid polyphonic clipping). */
  readonly masterDb?: number;
}
