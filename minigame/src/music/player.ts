// M3.4: WebAudio sample player with pre-decoded AudioBuffer cache and InnerAudioContext pool fallback (<= 6).
import { ACCOMP_DB, dbToGain, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI } from "./theory.ts";
import type {
  InnerAudioLike, MusicHost, MusicPlayerOptions, PlayNoteOptions,
  WebAudioBufferSourceLike, WebAudioContextLike, WebAudioGainLike,
} from "./types.ts";

/** Maximum InnerAudioContext pool size when WebAudio is unavailable (DEV_SPEC M3.4 §1: <= 6). */
export const FALLBACK_POOL_SIZE = 6;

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

function decodeBuffer(ctx: WebAudioContextLike, raw: ArrayBuffer): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const ok = (buf: unknown) => {
      if (settled) return;
      settled = true;
      resolve(buf);
    };
    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    try {
      const maybePromise = ctx.decodeAudioData(raw, ok, fail);
      if (maybePromise && typeof (maybePromise as Promise<unknown>).then === "function") {
        (maybePromise as Promise<unknown>).then(ok, fail);
      }
    } catch (error) {
      fail(error);
    }
  });
}

export class CloudMusicPlayer {
  readonly mode: "webaudio" | "fallback";
  readonly sampleDir: string;
  private readonly host: MusicHost;
  private readonly isMusicEnabled: () => boolean;
  private readonly webCtx: WebAudioContextLike | null;
  private readonly masterGain: WebAudioGainLike | null;
  private readonly buffers = new Map<number, unknown>();
  private readonly activeSources = new Set<WebAudioBufferSourceLike>();
  private readonly voices: FallbackVoice[] = [];
  private preloadPromise: Promise<number> | null = null;
  private serial = 0;
  private disposed = false;

  constructor(host: MusicHost, options: MusicPlayerOptions) {
    this.host = host;
    this.sampleDir = options.sampleDir;
    this.isMusicEnabled = options.isMusicEnabled;

    let ctx: WebAudioContextLike | null = null;
    try {
      ctx = host.createWebAudioContext?.() ?? null;
    } catch {
      ctx = null;
    }

    if (ctx) {
      this.mode = "webaudio";
      this.webCtx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = dbToGain(options.masterDb ?? -3.5);
      this.masterGain.connect(ctx.destination);
    } else {
      this.mode = "fallback";
      this.webCtx = null;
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

  get decodedCount(): number {
    return this.buffers.size;
  }

  get currentTime(): number {
    return this.webCtx ? this.webCtx.currentTime : 0;
  }

  /** Pre-reads and decodes all C4-C6 semitone samples into RAM for <= 50 ms landing latency. */
  preload(): Promise<number> {
    if (this.mode !== "webaudio" || !this.webCtx || this.disposed) return Promise.resolve(0);
    if (this.preloadPromise) return this.preloadPromise;
    const ctx = this.webCtx;
    const jobs: Promise<void>[] = [];
    for (let midi = SAMPLE_MIN_MIDI; midi <= SAMPLE_MAX_MIDI; midi++) {
      const { path } = resolveSample(this.sampleDir, midi);
      jobs.push(Promise.resolve().then(async () => {
        if (this.disposed) return;
        const raw = this.host.readSampleBinary(path);
        if (!raw) return;
        try {
          const decoded = await decodeBuffer(ctx, raw);
          if (!this.disposed && decoded) this.buffers.set(midi, decoded);
        } catch {
          // Ignore single-sample decode error; nearest decoded sample acts as fallback.
        }
      }));
    }
    this.preloadPromise = Promise.all(jobs).then(() => this.buffers.size);
    return this.preloadPromise;
  }

  private pickBuffer(targetMidi: number): { buffer: unknown; sampleMidi: number } | null {
    const exact = resolveSample(this.sampleDir, targetMidi).sampleMidi;
    const direct = this.buffers.get(exact);
    if (direct !== undefined) return { buffer: direct, sampleMidi: exact };
    let bestMidi = -1;
    let bestDist = Infinity;
    for (const midi of this.buffers.keys()) {
      const dist = Math.abs(midi - targetMidi);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = midi;
      }
    }
    return bestMidi >= 0 ? { buffer: this.buffers.get(bestMidi), sampleMidi: bestMidi } : null;
  }

  private scheduleWebVoice(
    buffer: unknown,
    when: number,
    db: number,
    startRate: number,
    endRate: number,
    glissandoSec: number,
  ) {
    const ctx = this.webCtx!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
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
    source.connect(gain);
    gain.connect(this.masterGain ?? ctx.destination);
    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      source.disconnect?.();
      gain.disconnect?.();
    };
    source.start(when);
  }

  playNote(options: PlayNoteOptions): boolean {
    if (this.disposed || !this.isMusicEnabled()) return false;
    if (options.accompaniment && this.mode === "fallback") return false;
    const db = options.db ?? 0;

    if (this.mode === "webaudio" && this.webCtx) {
      if (this.webCtx.state === "suspended") void this.webCtx.resume?.();
      const picked = this.pickBuffer(options.midi);
      if (!picked) return false;
      const when = this.webCtx.currentTime + Math.max(0, options.delaySec ?? 0);
      const endRate = Math.pow(2, (options.midi - picked.sampleMidi) / 12);
      const gliss = options.glissandoSemitones ?? 0;
      const startRate = gliss !== 0 ? Math.pow(2, (options.midi + gliss - picked.sampleMidi) / 12) : endRate;
      const glissSec = gliss !== 0 ? (options.glissandoSec ?? 0.09) : 0;
      this.scheduleWebVoice(picked.buffer, when, db, startRate, endRate, glissSec);
      if (options.reverb) {
        for (const tap of REVERB_TAPS) {
          this.scheduleWebVoice(picked.buffer, when + tap.delaySec, db + tap.db, endRate, endRate, 0);
        }
      }
      return true;
    }

    // InnerAudioContext fallback pool (<= 6 voices, melody only, no accompaniment).
    const { path } = resolveSample(this.sampleDir, options.midi);
    const voice = this.voices.find(v => !v.busy && v.audio.src === path)
      ?? this.voices.find(v => !v.busy)
      ?? this.voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
    if (voice.busy) voice.audio.stop();
    if (voice.audio.src !== path) voice.audio.src = path;
    voice.audio.volume = Math.max(0, Math.min(1, dbToGain(db)));
    voice.busy = true;
    voice.order = ++this.serial;
    voice.audio.play();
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

  stopAll() {
    for (const source of [...this.activeSources]) {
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
    this.stopAll();
    this.buffers.clear();
    for (const voice of this.voices) {
      try { voice.audio.destroy?.(); } catch { /* ignore */ }
    }
    this.voices.length = 0;
    try { void this.webCtx?.close?.(); } catch { /* ignore */ }
  }
}
