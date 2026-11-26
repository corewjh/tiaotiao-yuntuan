// M3.4 / M3.4e: WebAudio sample player with pre-decoded AudioBuffer cache, synthesized "嗒" click,
// absolute WebAudio clock scheduling, interrupt recovery, and InnerAudioContext pool fallback (<= 6).
import { mulberry32 } from "./harmony.ts";
import { ACCOMP_DB, dbToGain, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import type {
  InnerAudioLike, MusicHost, MusicPlayerOptions, PlayFailureReason, PlayNoteOptions,
  ScheduledNoteRecord, WebAudioBufferLike, WebAudioBufferSourceLike, WebAudioContextLike,
  WebAudioDelayLike, WebAudioGainLike,
} from "./types.ts";

/** Maximum InnerAudioContext pool size when WebAudio is unavailable (DEV_SPEC M3.4 §1: <= 6). */
export const FALLBACK_POOL_SIZE = 6;

/** Synthesized landing click ("嗒") parameters (DEV_SPEC M3.4e Chunk 21: ~10 ms white noise, 3 kHz HPF, -24 dB). */
export const CLICK_DURATION_SEC = 0.01;
export const CLICK_HIGHPASS_HZ = 3000;
export const CLICK_DB = -24;

const PENDING_EPS = 1e-9;

const REVERB_TAPS = [
  { delaySec: 0.048, db: -10 },
  { delaySec: 0.105, db: -16 },
  { delaySec: 0.17, db: -22 },
] as const;

interface FallbackVoice {
  audio: InnerAudioLike;
  busy: boolean;
  order: number;
}

export class CloudMusicPlayer {
  readonly mode: "webaudio" | "fallback";
  readonly supportsClick: boolean;
  readonly supportsDelay: boolean;
  lastFailureReason: PlayFailureReason | null = null;
  fallbackStolenCount = 0;
  private readonly host: MusicHost;
  private currentSampleDir: string;
  private readonly isMusicEnabled: () => boolean;
  private readonly webCtx: WebAudioContextLike | null;
  private readonly masterGain: WebAudioGainLike | null;
  private currentMasterDb: number;
  private readonly buffersByDir = new Map<string, Map<number, unknown>>();
  private readonly preloadPromisesByDir = new Map<string, Promise<number>>();
  private readonly activeSources = new Map<WebAudioBufferSourceLike, { when: number; accompaniment: boolean }>();
  private readonly droneSources: { source: WebAudioBufferSourceLike; gain: WebAudioGainLike }[] = [];
  private readonly voices: FallbackVoice[] = [];
  private clickBuffer: WebAudioBufferLike | null = null;
  private delayBus: {
    input: WebAudioGainLike;
    delay: WebAudioDelayLike;
    feedback: WebAudioGainLike;
    wet: WebAudioGainLike;
  } | null = null;
  private delayEnabled = false;
  private droneDesired: { midis: readonly number[]; db: number } | null = null;
  private recorder: ((note: ScheduledNoteRecord) => void) | null = null;
  private cancelRecorder: ((fromSec: number) => void) | null = null;
  private serial = 0;
  private disposed = false;

  constructor(host: MusicHost, options: MusicPlayerOptions) {
    this.host = host;
    this.currentSampleDir = options.sampleDir;
    this.isMusicEnabled = options.isMusicEnabled;
    this.currentMasterDb = options.masterDb ?? -3.5;

    let ctx: WebAudioContextLike | null = null;
    try {
      ctx = host.createWebAudioContext?.() ?? null;
    } catch {
      ctx = null;
    }

    if (ctx) {
      this.mode = "webaudio";
      this.webCtx = ctx;
      this.supportsClick = typeof ctx.createBuffer === "function" && typeof ctx.createBiquadFilter === "function";
      this.supportsDelay = typeof ctx.createDelay === "function";
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = dbToGain(this.currentMasterDb);
      this.masterGain.connect(ctx.destination);
    } else {
      this.mode = "fallback";
      this.webCtx = null;
      this.supportsClick = false;
      this.supportsDelay = false;
      this.masterGain = null;
      for (let i = 0; i < FALLBACK_POOL_SIZE; i++) {
        const audio = host.createInnerAudioContext();
        const voice: FallbackVoice = { audio, busy: false, order: 0 };
        audio.onEnded(() => { voice.busy = false; });
        audio.onError(() => { voice.busy = false; });
        this.voices.push(voice);
      }
    }
  }

  setRecorder(
    recorder: ((note: ScheduledNoteRecord) => void) | null,
    onCancelAccompaniment?: ((fromSec: number) => void) | null,
  ) {
    this.recorder = recorder;
    this.cancelRecorder = onCancelAccompaniment ?? null;
  }

  private getBuffersForDir(dir: string): Map<number, unknown> {
    let map = this.buffersByDir.get(dir);
    if (!map) {
      map = new Map<number, unknown>();
      this.buffersByDir.set(dir, map);
    }
    return map;
  }

  get sampleDir(): string {
    return this.currentSampleDir;
  }

  get decodedCount(): number {
    return this.buffersByDir.get(this.currentSampleDir)?.size ?? 0;
  }

  /** M3.6e Chunk 66: Switches active instrument sample directory (sharing one WebAudioContext & per-dir decoded cache). */
  setSampleDir(sampleDir: string): Promise<number> {
    const changed = sampleDir !== this.currentSampleDir;
    this.currentSampleDir = sampleDir;
    const ready = this.preload();
    if (changed && this.droneDesired && !this.disposed && this.decodedCount > 0) {
      this.startDroneVoices(this.droneDesired.midis, this.droneDesired.db);
    }
    return ready;
  }

  get currentTime(): number {
    return this.webCtx ? this.webCtx.currentTime : 0;
  }

  get masterDb(): number {
    return this.currentMasterDb;
  }

  /** Adjusts WebAudio master gain headroom in dB (e.g. matching 403 end-of-run song peak to BGM). */
  setMasterDb(db: number) {
    this.currentMasterDb = db;
    if (this.masterGain && this.webCtx) {
      const linear = dbToGain(db);
      this.masterGain.gain.value = linear;
      this.masterGain.gain.setValueAtTime?.(linear, this.webCtx.currentTime);
    }
  }

  /** Pre-reads and decodes all C4-C6 semitone samples for the current sampleDir into RAM for <= 50 ms landing latency. */
  preload(): Promise<number> {
    if (this.mode !== "webaudio" || !this.webCtx || this.disposed) return Promise.resolve(0);
    const targetDir = this.currentSampleDir;
    const existing = this.preloadPromisesByDir.get(targetDir);
    if (existing) return existing;
    const ctx = this.webCtx;
    const dirBuffers = this.getBuffersForDir(targetDir);
    const jobs: Promise<void>[] = [];
    for (let midi = SAMPLE_MIN_MIDI; midi <= SAMPLE_MAX_MIDI; midi++) {
      const { path } = resolveSample(targetDir, midi);
      const raw = this.host.readSampleBinary(path);
      if (!raw) continue;
      jobs.push(new Promise<void>(resolve => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        const ok = (decoded: unknown) => {
          if (!this.disposed && decoded) dirBuffers.set(midi, decoded);
          done();
        };
        try {
          const maybePromise = ctx.decodeAudioData(raw, ok, done);
          if (maybePromise && typeof (maybePromise as Promise<unknown>).then === "function") {
            (maybePromise as Promise<unknown>).then(ok, done);
          }
        } catch {
          done();
        }
      }));
    }
    const promise = Promise.all(jobs).then(() => {
      if (this.currentSampleDir === targetDir && this.droneDesired && !this.disposed) {
        this.startDroneVoices(this.droneDesired.midis, this.droneDesired.db);
      }
      return dirBuffers.size;
    });
    this.preloadPromisesByDir.set(targetDir, promise);
    return promise;
  }

  private pickBuffer(targetMidi: number): { buffer: unknown; sampleMidi: number } | null {
    const dirBuffers = this.buffersByDir.get(this.currentSampleDir);
    if (!dirBuffers || dirBuffers.size === 0) return null;
    const exact = resolveSample(this.currentSampleDir, targetMidi).sampleMidi;
    const direct = dirBuffers.get(exact);
    if (direct !== undefined) return { buffer: direct, sampleMidi: exact };
    let bestMidi = -1;
    let bestDist = Infinity;
    for (const midi of dirBuffers.keys()) {
      const dist = Math.abs(midi - targetMidi);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = midi;
      }
    }
    return bestMidi >= 0 ? { buffer: dirBuffers.get(bestMidi), sampleMidi: bestMidi } : null;
  }

  private scheduleWebVoice(
    buffer: unknown,
    when: number,
    db: number,
    startRate: number,
    endRate: number,
    glissandoSec: number,
    accompaniment: boolean,
    durationSec = 0,
    fadeOutSec = 0.04,
    sustain = false,
    sendToDelay?: boolean,
  ) {
    const ctx = this.webCtx!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (sustain && durationSec > 0) {
      source.loop = true;
    }
    if (source.playbackRate) {
      if (glissandoSec > 0 && startRate !== endRate
        && source.playbackRate.setValueAtTime && source.playbackRate.exponentialRampToValueAtTime) {
        source.playbackRate.setValueAtTime(startRate, when);
        source.playbackRate.exponentialRampToValueAtTime(endRate, when + glissandoSec);
      } else {
        source.playbackRate.value = endRate;
      }
    }
    const gain = ctx.createGain();
    const linear = dbToGain(db);
    gain.gain.value = linear;
    gain.gain.setValueAtTime?.(linear, when);
    if (durationSec > 0) {
      const fade = Math.min(Math.max(0.01, fadeOutSec), durationSec * 0.5);
      const fadeStart = when + Math.max(0, durationSec - fade);
      gain.gain.setValueAtTime?.(linear, fadeStart);
      gain.gain.linearRampToValueAtTime?.(0.0001, when + durationSec);
    }
    source.connect(gain);
    gain.connect(this.masterGain ?? ctx.destination);
    const routeDelay = sendToDelay !== undefined ? sendToDelay : !accompaniment;
    if (routeDelay && this.delayEnabled && this.delayBus) {
      gain.connect(this.delayBus.input);
    }
    this.activeSources.set(source, { when, accompaniment });
    source.onended = () => {
      this.activeSources.delete(source);
      source.disconnect?.();
      gain.disconnect?.();
    };
    source.start(when);
    if (durationSec > 0) {
      try { source.stop?.(when + durationSec + 0.01); } catch { /* ignore */ }
    }
  }

  /**
   * Configures a DelayNode feedback echo bus (no ConvolverNode; DEV_SPEC M3.4f Chunk 28 #6).
   * Returns false if the host WebAudio context lacks createDelay.
   */
  setDelayEffect(options: {
    readonly enabled: boolean;
    readonly delaySec?: number;
    readonly feedback?: number;
    readonly wetDb?: number;
  }): boolean {
    if (this.disposed || this.mode !== "webaudio" || !this.webCtx) {
      this.delayEnabled = false;
      return false;
    }
    if (!options.enabled) {
      this.delayEnabled = false;
      if (this.delayBus) {
        this.delayBus.feedback.gain.value = 0;
        this.delayBus.wet.gain.value = 0;
      }
      return true;
    }
    const createDelay = this.webCtx.createDelay;
    if (!createDelay) {
      this.delayEnabled = false;
      return false;
    }
    const ctx = this.webCtx;
    const delaySec = Math.max(0.02, Math.min(1.5, options.delaySec ?? 0.388));
    const feedback = Math.max(0, Math.min(0.85, options.feedback ?? 0.25));
    const wetLinear = dbToGain(options.wetDb ?? -12);
    if (!this.delayBus) {
      const input = ctx.createGain();
      const delay = createDelay.call(ctx, 2.0);
      const fb = ctx.createGain();
      const wet = ctx.createGain();
      input.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.masterGain ?? ctx.destination);
      this.delayBus = { input, delay, feedback: fb, wet };
    }
    const now = ctx.currentTime;
    this.delayBus.delay.delayTime.value = delaySec;
    this.delayBus.delay.delayTime.setValueAtTime?.(delaySec, now);
    this.delayBus.feedback.gain.value = feedback;
    this.delayBus.feedback.gain.setValueAtTime?.(feedback, now);
    this.delayBus.wet.gain.value = wetLinear;
    this.delayBus.wet.gain.setValueAtTime?.(wetLinear, now);
    this.delayEnabled = true;
    return true;
  }

  private stopDroneVoices() {
    for (const entry of this.droneSources) {
      try { entry.source.stop?.(0); } catch { /* already stopped */ }
      try { entry.source.disconnect?.(); } catch { /* ignore */ }
      try { entry.gain.disconnect?.(); } catch { /* ignore */ }
    }
    this.droneSources.length = 0;
  }

  private startDroneVoices(midis: readonly number[], db: number): boolean {
    this.stopDroneVoices();
    if (this.disposed || this.mode !== "webaudio" || !this.webCtx || !this.isMusicEnabled()) return false;
    const ctx = this.webCtx;
    if (ctx.state === "suspended") void ctx.resume?.();
    const now = ctx.currentTime;
    const linear = dbToGain(db);
    let started = 0;
    for (const midi of midis) {
      const picked = this.pickBuffer(midi);
      if (!picked) continue;
      const source = ctx.createBufferSource();
      source.buffer = picked.buffer;
      source.loop = true;
      const rate = Math.pow(2, (midi - picked.sampleMidi) / 12);
      if (source.playbackRate) source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = linear;
      gain.gain.setValueAtTime?.(linear, now);
      source.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      source.start(now);
      this.droneSources.push({ source, gain });
      started++;
    }
    return started > 0;
  }

  /**
   * Toggles a soft looped drone pad using existing samples pitch-shifted down (e.g. C3-G3 open fifth at -18 dB).
   * No-op in InnerAudio fallback mode.
   */
  setDronePad(enabled: boolean, midis: readonly number[] = [48, 55], db = -18): boolean {
    if (!enabled) {
      this.droneDesired = null;
      this.stopDroneVoices();
      return false;
    }
    this.droneDesired = { midis: [...midis], db };
    return this.startDroneVoices(midis, db);
  }

  private ensureClickBuffer(): WebAudioBufferLike | null {
    if (this.clickBuffer) return this.clickBuffer;
    if (!this.supportsClick || !this.webCtx?.createBuffer) return null;
    try {
      const sampleRate = this.webCtx.sampleRate && this.webCtx.sampleRate > 0 ? this.webCtx.sampleRate : 44100;
      const length = Math.max(1, Math.round(sampleRate * CLICK_DURATION_SEC));
      const buffer = this.webCtx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      const rand = mulberry32(0x5da7a1);
      for (let i = 0; i < length; i++) {
        const env = 1 - i / length;
        data[i] = (rand() * 2 - 1) * env;
      }
      this.clickBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  /**
   * Plays an immediate unpitched ~10 ms white-noise click ("嗒") through a 3 kHz high-pass filter at -24 dB.
   * Gracefully skips if the host lacks createBuffer or createBiquadFilter, or in fallback mode.
   * Never recorded into replay streams.
   */
  playClick(whenSec?: number): boolean {
    if (this.disposed || !this.isMusicEnabled() || this.mode !== "webaudio" || !this.webCtx) return false;
    if (!this.supportsClick || !this.webCtx.createBiquadFilter) return false;
    const buffer = this.ensureClickBuffer();
    if (!buffer) return false;
    if (this.webCtx.state === "suspended") void this.webCtx.resume?.();

    try {
      const ctx = this.webCtx;
      if (!ctx.createBiquadFilter) return false;
      const when = whenSec !== undefined ? Math.max(ctx.currentTime, whenSec) : ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = CLICK_HIGHPASS_HZ;
      filter.frequency.setValueAtTime?.(CLICK_HIGHPASS_HZ, when);
      const gain = ctx.createGain();
      const linear = dbToGain(CLICK_DB);
      gain.gain.value = linear;
      gain.gain.setValueAtTime?.(linear, when);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      this.activeSources.set(source, { when, accompaniment: false });
      source.onended = () => {
        this.activeSources.delete(source);
        source.disconnect?.();
        filter.disconnect?.();
        gain.disconnect?.();
      };
      source.start(when);
      return true;
    } catch {
      return false;
    }
  }

  playNote(options: PlayNoteOptions): boolean {
    this.lastFailureReason = null;
    if (this.disposed) {
      this.lastFailureReason = "other";
      return false;
    }
    if (!this.isMusicEnabled()) {
      this.lastFailureReason = "music_off";
      return false;
    }
    if (options.accompaniment && this.mode === "fallback") {
      this.lastFailureReason = "fallback";
      return false;
    }
    const db = options.db ?? 0;
    const accompaniment = Boolean(options.accompaniment);

    if (this.mode === "webaudio" && this.webCtx) {
      if (this.webCtx.state === "suspended") void this.webCtx.resume?.();
      const picked = this.pickBuffer(options.midi);
      if (!picked) {
        this.lastFailureReason = "no_sample";
        return false;
      }
      const when = options.whenSec !== undefined
        ? Math.max(this.webCtx.currentTime, options.whenSec)
        : this.webCtx.currentTime + Math.max(0, options.delaySec ?? 0);
      const endRate = Math.pow(2, (options.midi - picked.sampleMidi) / 12);
      const gliss = options.glissandoSemitones ?? 0;
      const startRate = gliss !== 0 ? Math.pow(2, (options.midi + gliss - picked.sampleMidi) / 12) : endRate;
      const glissSec = gliss !== 0 ? (options.glissandoSec ?? 0.09) : 0;
      try {
        this.scheduleWebVoice(
          picked.buffer, when, db, startRate, endRate, glissSec, accompaniment,
          options.durationSec ?? 0, options.fadeOutSec ?? 0.04, Boolean(options.sustain), options.sendToDelay,
        );
        if (options.reverb) {
          for (const tap of REVERB_TAPS) {
            this.scheduleWebVoice(
              picked.buffer, when + tap.delaySec, db + tap.db, endRate, endRate, 0, accompaniment,
              0, 0.04, false, false,
            );
          }
        }
      } catch {
        this.lastFailureReason = "other";
        return false;
      }
      this.recorder?.({
        timeSec: when,
        midi: options.midi,
        db,
        accompaniment,
        reverb: Boolean(options.reverb),
        label: options.label,
        color: options.color,
      });
      return true;
    }

    // InnerAudioContext fallback pool (<= 6 voices, melody only, no accompaniment).
    try {
      const { path } = resolveSample(this.sampleDir, options.midi);
      const voice = this.voices.find(v => !v.busy && v.audio.src === path)
        ?? this.voices.find(v => !v.busy)
        ?? this.voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
      if (voice.busy) {
        this.fallbackStolenCount++;
        voice.audio.stop();
      }
      if (voice.audio.src !== path) voice.audio.src = path;
      voice.audio.volume = Math.max(0, Math.min(1, dbToGain(db)));
      voice.busy = true;
      voice.order = ++this.serial;
      voice.audio.play();
    } catch {
      this.lastFailureReason = "fallback";
      return false;
    }
    this.recorder?.({
      timeSec: options.whenSec ?? Date.now() / 1000,
      midi: options.midi,
      db,
      accompaniment: false,
      reverb: false,
      label: options.label,
      color: options.color,
    });
    return true;
  }

  /** Plays chord accompaniment tones at ACCOMP_DB (-9 dB). No-op in InnerAudio fallback mode. */
  playChord(midis: readonly number[], db = ACCOMP_DB, delaySec = 0, strumSec = 0): number {
    if (this.disposed || !this.isMusicEnabled() || this.mode === "fallback") return 0;
    let played = 0;
    for (let i = 0; i < midis.length; i++) {
      if (this.playNote({
        midi: midis[i],
        db,
        delaySec: delaySec + i * strumSec,
        accompaniment: true,
      })) played++;
    }
    return played;
  }

  /** Cancels pre-scheduled accompaniment voices at or after fromSec (used on live bar switch). */
  cancelAccompanimentFrom(fromSec: number): number {
    if (!this.webCtx) return 0;
    let cancelled = 0;
    for (const [source, info] of [...this.activeSources.entries()]) {
      if (info.accompaniment && info.when >= fromSec - PENDING_EPS) {
        try { source.stop?.(0); } catch { /* already ended */ }
        try { source.disconnect?.(); } catch { /* ignore */ }
        this.activeSources.delete(source);
        cancelled++;
      }
    }
    this.cancelRecorder?.(fromSec);
    return cancelled;
  }

  /** Cancels and disconnects sources scheduled in the future (unplayed after background/lockscreen). */
  discardPending(): number {
    if (!this.webCtx) return 0;
    const now = this.webCtx.currentTime;
    let discarded = 0;
    for (const [source, info] of [...this.activeSources.entries()]) {
      if (info.when > now + PENDING_EPS) {
        try { source.stop?.(0); } catch { /* already ended */ }
        try { source.disconnect?.(); } catch { /* ignore */ }
        this.activeSources.delete(source);
        discarded++;
      }
    }
    return discarded;
  }

  /** Resumes WebAudio context after background/lockscreen and discards any unplayed scheduled sounds. */
  resumeContext(): number {
    if (this.disposed || !this.webCtx) return 0;
    try {
      void this.webCtx.resume?.();
    } catch {
      // Ignore host resume errors.
    }
    return this.discardPending();
  }

  stopAll() {
    this.stopDroneVoices();
    for (const source of [...this.activeSources.keys()]) {
      try { source.stop?.(0); } catch { /* already ended */ }
      try { source.disconnect?.(); } catch { /* ignore */ }
    }
    this.activeSources.clear();
    for (const voice of this.voices) {
      if (voice.busy) {
        try { voice.audio.stop(); } catch { /* ignore */ }
        voice.busy = false;
      }
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.recorder = null;
    this.cancelRecorder = null;
    this.clickBuffer = null;
    this.droneDesired = null;
    this.delayEnabled = false;
    if (this.delayBus) {
      try { this.delayBus.input.disconnect?.(); } catch { /* ignore */ }
      try { this.delayBus.delay.disconnect?.(); } catch { /* ignore */ }
      try { this.delayBus.feedback.disconnect?.(); } catch { /* ignore */ }
      try { this.delayBus.wet.disconnect?.(); } catch { /* ignore */ }
      this.delayBus = null;
    }
    this.stopAll();
    this.buffersByDir.clear();
    this.preloadPromisesByDir.clear();
    for (const voice of this.voices) {
      try { voice.audio.destroy?.(); } catch { /* ignore */ }
    }
    this.voices.length = 0;
    try { void this.webCtx?.close?.(); } catch { /* ignore */ }
  }
}
