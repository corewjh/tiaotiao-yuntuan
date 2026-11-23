"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/side4/index.ts
var index_exports = {};
__export(index_exports, {
  ACCENT_DB: () => ACCENT_DB,
  ACCOMP_ARP_DB: () => ACCOMP_ARP_DB,
  ACCOMP_DB: () => ACCOMP_DB,
  ACCOMP_ROOT_DB: () => ACCOMP_ROOT_DB,
  BAR_BEATS: () => BAR_BEATS,
  BEAT_BPM: () => BEAT_BPM,
  BEAT_LOOKAHEAD_SEC: () => BEAT_LOOKAHEAD_SEC,
  BEAT_SEC: () => BEAT_SEC,
  BeatGridClock: () => BeatGridClock,
  CLICK_DB: () => CLICK_DB,
  CLICK_DURATION_SEC: () => CLICK_DURATION_SEC,
  CLICK_HIGHPASS_HZ: () => CLICK_HIGHPASS_HZ,
  CloudMusicPlayer: () => CloudMusicPlayer,
  FALLBACK_POOL_SIZE: () => FALLBACK_POOL_SIZE,
  GRID_SNAP_TOLERANCE_SEC: () => GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC: () => HALF_BEAT_SEC,
  LADDER_BASS_FIFTH_DB: () => LADDER_BASS_FIFTH_DB,
  LADDER_CHORDS: () => LADDER_CHORDS,
  LADDER_COMBO_MAX_TICKS: () => LADDER_COMBO_MAX_TICKS,
  LADDER_COMBO_MIN_STREAK: () => LADDER_COMBO_MIN_STREAK,
  LADDER_CRESCENDO_FIFTH_DB: () => LADDER_CRESCENDO_FIFTH_DB,
  LADDER_CRESCENDO_ROOT_DB: () => LADDER_CRESCENDO_ROOT_DB,
  LADDER_CYCLE_LENGTH: () => LADDER_CYCLE_LENGTH,
  LADDER_FALL_DECAY1_DB: () => LADDER_FALL_DECAY1_DB,
  LADDER_FALL_DECAY2_DB: () => LADDER_FALL_DECAY2_DB,
  LADDER_FINALE_NOTES: () => LADDER_FINALE_NOTES,
  LADDER_GOAL_BEATS: () => LADDER_GOAL_BEATS,
  LADDER_GOAL_MIDI: () => LADDER_GOAL_MIDI,
  LADDER_LAYER_MERGE_Y: () => LADDER_LAYER_MERGE_Y,
  LADDER_PAIR_CHORDS: () => LADDER_PAIR_CHORDS,
  LADDER_PHRASES: () => LADDER_PHRASES,
  LADDER_REPEAT_NORMAL_MAX: () => LADDER_REPEAT_NORMAL_MAX,
  LADDER_REPEAT_ORNAMENT_DB: () => LADDER_REPEAT_ORNAMENT_DB,
  LADDER_REPEAT_ORNAMENT_MAX: () => LADDER_REPEAT_ORNAMENT_MAX,
  LADDER_ROUND_BREATH_BEATS: () => LADDER_ROUND_BREATH_BEATS,
  LADDER_ROUND_ROTATION: () => LADDER_ROUND_ROTATION,
  LadderMusicState: () => LadderMusicState,
  LiveAccompaniment: () => LiveAccompaniment,
  MAX_DEFER_SLOTS: () => MAX_DEFER_SLOTS,
  NEUTRAL_CLOUD_COLOR: () => NEUTRAL_CLOUD_COLOR,
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  ON_BEAT_TOLERANCE_SEC: () => ON_BEAT_TOLERANCE_SEC,
  PASSING_NOTE_BEATS: () => PASSING_NOTE_BEATS,
  PASSING_NOTE_DB: () => PASSING_NOTE_DB,
  PASSING_NOTE_MIN_SEMITONES: () => PASSING_NOTE_MIN_SEMITONES,
  PASSING_NOTE_SEC: () => PASSING_NOTE_SEC,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SKIPPED_NOTE_STROKE: () => SKIPPED_NOTE_STROKE,
  SONG_CHORDS: () => SONG_CHORDS,
  SONG_SKIP_THRESHOLD: () => SONG_SKIP_THRESHOLD,
  SPRING_FLYOVER_STAGGER_SEC: () => SPRING_FLYOVER_STAGGER_SEC,
  attach: () => attach,
  barBeatVoice: () => barBeatVoice,
  bossClass: () => bossClass,
  buildLadderReplay: () => buildLadderReplay,
  buildSongReplay: () => buildSongReplay,
  cMajorDegree: () => cMajorDegree,
  cMajorDiatonicToMidi: () => cMajorDiatonicToMidi,
  cMajorSolfege: () => cMajorSolfege,
  chordArpNotes: () => chordArpNotes,
  colorForLadderNote: () => colorForLadderNote,
  colorForSongNote: () => colorForSongNote,
  computeMedian: () => computeMedian,
  computePassingToneMidi: () => computePassingToneMidi,
  createLadderPlayMod: () => createLadderPlayMod,
  createSongPlayMod: () => createSongPlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  dispose: () => dispose,
  extractLevelVerticalBounds: () => extractLevelVerticalBounds,
  handleAudioResume: () => handleAudioResume,
  ladderAccompanimentLevels: () => ladderAccompanimentLevels,
  ladderChordByName: () => ladderChordByName,
  ladderNoteForLayer: () => ladderNoteForLayer,
  ladderVariantForRound: () => ladderVariantForRound,
  loadSongScore: () => loadSongScore,
  midiToCMajorDiatonic: () => midiToCMajorDiatonic,
  midiToName: () => midiToName,
  nameToMidi: () => nameToMidi,
  parseChordVoicing: () => parseChordVoicing,
  pickAvoidanceChordTone: () => pickAvoidanceChordTone,
  pickRepeatChordTone: () => pickRepeatChordTone,
  quantizeOrdinaryBeats: () => quantizeOrdinaryBeats,
  replaceLandingJump: () => replaceLandingJump,
  resolveChordVoicing: () => resolveChordVoicing,
  resolveSample: () => resolveSample,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/music/theory.ts
var SAMPLE_MIN_MIDI = 60;
var SAMPLE_MAX_MIDI = 84;
var ACCOMP_DB = -9;
var ACCENT_DB = 3;
var OCTAVE_DOUBLE_DB = -9;
var NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
var NAME_TO_SEMITONE = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11
};
function dbToGain(db) {
  return Math.pow(10, db / 20);
}
function resolveSample(sampleDir, midi) {
  const sampleMidi = Math.max(SAMPLE_MIN_MIDI, Math.min(SAMPLE_MAX_MIDI, Math.round(midi)));
  const rate = Math.pow(2, (midi - sampleMidi) / 12);
  return { path: `${sampleDir}/n${sampleMidi}.mp3`, sampleMidi, rate };
}
function midiToName(midi) {
  const rounded = Math.round(midi);
  const semitone = (rounded % 12 + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES[semitone]}${octave}`;
}
function nameToMidi(name) {
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(name.trim());
  if (!match) throw new RangeError(`Invalid note name: ${name}`);
  const semitone = NAME_TO_SEMITONE[match[1]];
  if (semitone === void 0) throw new RangeError(`Unknown pitch class: ${match[1]}`);
  return (Number(match[2]) + 1) * 12 + semitone;
}
function replaceLandingJump(sounds, musicEnabled) {
  if (!musicEnabled) return false;
  let replaced = false;
  for (let i = sounds.length - 1; i >= 0; i--) {
    if (sounds[i] === "jump") {
      sounds.splice(i, 1);
      replaced = true;
    }
  }
  return replaced;
}

// minigame/src/music/clock.ts
var BEAT_BPM = 100;
var BEAT_SEC = 60 / BEAT_BPM;
var HALF_BEAT_SEC = BEAT_SEC / 2;
var GRID_SNAP_TOLERANCE_SEC = 0.06;
var MAX_DEFER_SLOTS = 2;
var BEAT_LOOKAHEAD_SEC = 0.15;
var ON_BEAT_TOLERANCE_SEC = 0.15;
var EPS = 1e-9;
var BeatGridClock = class {
  constructor() {
    this.origin = null;
    this.occupiedSlots = /* @__PURE__ */ new Set();
  }
  get anchored() {
    return this.origin !== null;
  }
  get originSec() {
    return this.origin;
  }
  slotTime(slot) {
    if (this.origin === null) return 0;
    return this.origin + slot * HALF_BEAT_SEC;
  }
  beatTime(beatIndex) {
    if (this.origin === null) return 0;
    return this.origin + beatIndex * BEAT_SEC;
  }
  /** Explicitly anchors beat 0 / slot 0 at nowSec and clears slot occupancy. */
  anchorAt(nowSec) {
    this.origin = nowSec;
    this.occupiedSlots.clear();
  }
  /** Quantizes a normal melody landing onto the BPM 100 half-beat grid. */
  quantizeLanding(nowSec) {
    if (this.origin === null || nowSec < this.origin - EPS) {
      this.origin = nowSec;
      this.occupiedSlots.clear();
      this.occupiedSlots.add(0);
      return {
        dropped: false,
        anchoredNow: true,
        immediate: true,
        slot: 0,
        deferredSlots: 0,
        gridTimeSec: nowSec,
        whenSec: nowSec
      };
    }
    const elapsed = nowSec - this.origin;
    const prevSlot = Math.max(0, Math.floor((elapsed + EPS) / HALF_BEAT_SEC));
    const prevTime = this.origin + prevSlot * HALF_BEAT_SEC;
    const dtPrev = nowSec - prevTime;
    const withinSnap = dtPrev <= GRID_SNAP_TOLERANCE_SEC + EPS;
    const baseSlot = withinSnap ? prevSlot : prevSlot + 1;
    if (this.occupiedSlots.size > 32) {
      for (const s of this.occupiedSlots) {
        if (s < prevSlot - 8) this.occupiedSlots.delete(s);
      }
    }
    for (let defer = 0; defer <= MAX_DEFER_SLOTS; defer++) {
      const candidate = baseSlot + defer;
      if (!this.occupiedSlots.has(candidate)) {
        this.occupiedSlots.add(candidate);
        const gridTimeSec = this.origin + candidate * HALF_BEAT_SEC;
        const immediate = defer === 0 && withinSnap;
        const whenSec = immediate ? nowSec : Math.max(nowSec, gridTimeSec);
        return {
          dropped: false,
          anchoredNow: false,
          immediate,
          slot: candidate,
          deferredSlots: defer,
          gridTimeSec,
          whenSec
        };
      }
    }
    return { dropped: true, anchoredNow: false, baseSlot };
  }
  /**
   * Aligns the start of a spring flyover run to the half-beat grid.
   * Exempt from the 1-note-per-slot cap (DEV_SPEC M3.4e Chunk 22 #5).
   */
  quantizeSpringStart(nowSec) {
    if (this.origin === null || nowSec < this.origin - EPS) {
      this.origin = nowSec;
      this.occupiedSlots.clear();
      return {
        anchoredNow: true,
        slot: 0,
        gridTimeSec: nowSec,
        whenSec: nowSec
      };
    }
    const elapsed = nowSec - this.origin;
    const prevSlot = Math.max(0, Math.floor((elapsed + EPS) / HALF_BEAT_SEC));
    const prevTime = this.origin + prevSlot * HALF_BEAT_SEC;
    const dtPrev = nowSec - prevTime;
    const withinSnap = dtPrev <= GRID_SNAP_TOLERANCE_SEC + EPS;
    const slot = withinSnap ? prevSlot : prevSlot + 1;
    const gridTimeSec = this.origin + slot * HALF_BEAT_SEC;
    const whenSec = withinSnap ? nowSec : Math.max(nowSec, gridTimeSec);
    return {
      anchoredNow: false,
      slot,
      gridTimeSec,
      whenSec
    };
  }
  /** Normalized phase [0, 1) within the current whole beat (0 when unanchored). */
  beatPhase(nowSec) {
    if (this.origin === null) return 0;
    const beats = (nowSec - this.origin) / BEAT_SEC;
    const frac = beats - Math.floor(beats);
    return frac < 0 ? frac + 1 : frac;
  }
  /** Distance in seconds to the nearest whole beat (0 when unanchored). */
  distanceToNearestBeat(nowSec) {
    if (this.origin === null) return 0;
    const beats = (nowSec - this.origin) / BEAT_SEC;
    const nearest = Math.round(beats);
    return Math.abs(nowSec - (this.origin + nearest * BEAT_SEC));
  }
  /** Returns true when nowSec is within <= 150 ms (1/4 beat) of the nearest whole beat. */
  isOnBeat(nowSec) {
    if (this.origin === null) return false;
    return this.distanceToNearestBeat(nowSec) <= ON_BEAT_TOLERANCE_SEC + EPS;
  }
  /** Marks the grid unanchored so the next landing rebuilds from currentTime (background/lockscreen recovery). */
  suspend() {
    this.origin = null;
    this.occupiedSlots.clear();
  }
  reset() {
    this.suspend();
  }
};
function handleAudioResume(player, clock) {
  clock.suspend();
  return player.resumeContext();
}

// minigame/src/music/harmony.ts
var PC_TO_C_SOLFEGE = {
  0: "do",
  2: "re",
  4: "mi",
  5: "fa",
  7: "sol",
  9: "la",
  11: "si"
};
function cMajorSolfege(midi) {
  var _a;
  const pc = (Math.round(midi) % 12 + 12) % 12;
  return (_a = PC_TO_C_SOLFEGE[pc]) != null ? _a : "do";
}
function mulberry32(seed) {
  let state = (seed | 0) >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// minigame/src/music/player.ts
var FALLBACK_POOL_SIZE = 6;
var CLICK_DURATION_SEC = 0.01;
var CLICK_HIGHPASS_HZ = 3e3;
var CLICK_DB = -24;
var PENDING_EPS = 1e-9;
var REVERB_TAPS = [
  { delaySec: 0.048, db: -10 },
  { delaySec: 0.105, db: -16 },
  { delaySec: 0.17, db: -22 }
];
function decodeBuffer(ctx, raw) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const ok = (buf) => {
      if (settled) return;
      settled = true;
      resolve(buf);
    };
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    try {
      const maybePromise = ctx.decodeAudioData(raw, ok, fail);
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then(ok, fail);
      }
    } catch (error) {
      fail(error);
    }
  });
}
var CloudMusicPlayer = class {
  constructor(host, options) {
    this.buffers = /* @__PURE__ */ new Map();
    this.activeSources = /* @__PURE__ */ new Map();
    this.voices = [];
    this.clickBuffer = null;
    this.recorder = null;
    this.cancelRecorder = null;
    this.preloadPromise = null;
    this.serial = 0;
    this.disposed = false;
    var _a, _b, _c;
    this.host = host;
    this.sampleDir = options.sampleDir;
    this.isMusicEnabled = options.isMusicEnabled;
    let ctx = null;
    try {
      ctx = (_b = (_a = host.createWebAudioContext) == null ? void 0 : _a.call(host)) != null ? _b : null;
    } catch {
      ctx = null;
    }
    if (ctx) {
      this.mode = "webaudio";
      this.webCtx = ctx;
      this.supportsClick = typeof ctx.createBuffer === "function" && typeof ctx.createBiquadFilter === "function";
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = dbToGain((_c = options.masterDb) != null ? _c : -3.5);
      this.masterGain.connect(ctx.destination);
    } else {
      this.mode = "fallback";
      this.webCtx = null;
      this.supportsClick = false;
      this.masterGain = null;
      for (let i = 0; i < FALLBACK_POOL_SIZE; i++) {
        const audio = host.createInnerAudioContext();
        const voice = { audio, busy: false, order: 0 };
        audio.onEnded(() => {
          voice.busy = false;
        });
        audio.onError(() => {
          voice.busy = false;
        });
        this.voices.push(voice);
      }
    }
  }
  setRecorder(recorder, onCancelAccompaniment) {
    this.recorder = recorder;
    this.cancelRecorder = onCancelAccompaniment != null ? onCancelAccompaniment : null;
  }
  get decodedCount() {
    return this.buffers.size;
  }
  get currentTime() {
    return this.webCtx ? this.webCtx.currentTime : 0;
  }
  /** Pre-reads and decodes all C4-C6 semitone samples into RAM for <= 50 ms landing latency. */
  preload() {
    if (this.mode !== "webaudio" || !this.webCtx || this.disposed) return Promise.resolve(0);
    if (this.preloadPromise) return this.preloadPromise;
    const ctx = this.webCtx;
    const jobs = [];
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
        }
      }));
    }
    this.preloadPromise = Promise.all(jobs).then(() => this.buffers.size);
    return this.preloadPromise;
  }
  pickBuffer(targetMidi) {
    const exact = resolveSample(this.sampleDir, targetMidi).sampleMidi;
    const direct = this.buffers.get(exact);
    if (direct !== void 0) return { buffer: direct, sampleMidi: exact };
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
  scheduleWebVoice(buffer, when, db, startRate, endRate, glissandoSec, accompaniment) {
    var _a, _b, _c;
    const ctx = this.webCtx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (source.playbackRate) {
      if (glissandoSec > 0 && startRate !== endRate && source.playbackRate.setValueAtTime && source.playbackRate.exponentialRampToValueAtTime) {
        source.playbackRate.setValueAtTime(startRate, when);
        source.playbackRate.exponentialRampToValueAtTime(endRate, when + glissandoSec);
      } else {
        source.playbackRate.value = endRate;
      }
    }
    const gain = ctx.createGain();
    const linear = dbToGain(db);
    gain.gain.value = linear;
    (_b = (_a = gain.gain).setValueAtTime) == null ? void 0 : _b.call(_a, linear, when);
    source.connect(gain);
    gain.connect((_c = this.masterGain) != null ? _c : ctx.destination);
    this.activeSources.set(source, { when, accompaniment });
    source.onended = () => {
      var _a2, _b2;
      this.activeSources.delete(source);
      (_a2 = source.disconnect) == null ? void 0 : _a2.call(source);
      (_b2 = gain.disconnect) == null ? void 0 : _b2.call(gain);
    };
    source.start(when);
  }
  ensureClickBuffer() {
    var _a;
    if (this.clickBuffer) return this.clickBuffer;
    if (!this.supportsClick || !((_a = this.webCtx) == null ? void 0 : _a.createBuffer)) return null;
    try {
      const sampleRate = this.webCtx.sampleRate && this.webCtx.sampleRate > 0 ? this.webCtx.sampleRate : 44100;
      const length = Math.max(1, Math.round(sampleRate * CLICK_DURATION_SEC));
      const buffer = this.webCtx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      const rand = mulberry32(6137761);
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
  playClick(whenSec) {
    var _a, _b, _c, _d, _e, _f, _g;
    if (this.disposed || !this.isMusicEnabled() || this.mode !== "webaudio" || !this.webCtx) return false;
    if (!this.supportsClick || !this.webCtx.createBiquadFilter) return false;
    const buffer = this.ensureClickBuffer();
    if (!buffer) return false;
    if (this.webCtx.state === "suspended") void ((_b = (_a = this.webCtx).resume) == null ? void 0 : _b.call(_a));
    try {
      const ctx = this.webCtx;
      if (!ctx.createBiquadFilter) return false;
      const when = whenSec !== void 0 ? Math.max(ctx.currentTime, whenSec) : ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = CLICK_HIGHPASS_HZ;
      (_d = (_c = filter.frequency).setValueAtTime) == null ? void 0 : _d.call(_c, CLICK_HIGHPASS_HZ, when);
      const gain = ctx.createGain();
      const linear = dbToGain(CLICK_DB);
      gain.gain.value = linear;
      (_f = (_e = gain.gain).setValueAtTime) == null ? void 0 : _f.call(_e, linear, when);
      source.connect(filter);
      filter.connect(gain);
      gain.connect((_g = this.masterGain) != null ? _g : ctx.destination);
      this.activeSources.set(source, { when, accompaniment: false });
      source.onended = () => {
        var _a2, _b2, _c2;
        this.activeSources.delete(source);
        (_a2 = source.disconnect) == null ? void 0 : _a2.call(source);
        (_b2 = filter.disconnect) == null ? void 0 : _b2.call(filter);
        (_c2 = gain.disconnect) == null ? void 0 : _c2.call(gain);
      };
      source.start(when);
      return true;
    } catch {
      return false;
    }
  }
  playNote(options) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
    if (this.disposed || !this.isMusicEnabled()) return false;
    if (options.accompaniment && this.mode === "fallback") return false;
    const db = (_a = options.db) != null ? _a : 0;
    const accompaniment = Boolean(options.accompaniment);
    if (this.mode === "webaudio" && this.webCtx) {
      if (this.webCtx.state === "suspended") void ((_c = (_b = this.webCtx).resume) == null ? void 0 : _c.call(_b));
      const picked = this.pickBuffer(options.midi);
      if (!picked) return false;
      const when = options.whenSec !== void 0 ? Math.max(this.webCtx.currentTime, options.whenSec) : this.webCtx.currentTime + Math.max(0, (_d = options.delaySec) != null ? _d : 0);
      const endRate = Math.pow(2, (options.midi - picked.sampleMidi) / 12);
      const gliss = (_e = options.glissandoSemitones) != null ? _e : 0;
      const startRate = gliss !== 0 ? Math.pow(2, (options.midi + gliss - picked.sampleMidi) / 12) : endRate;
      const glissSec = gliss !== 0 ? (_f = options.glissandoSec) != null ? _f : 0.09 : 0;
      this.scheduleWebVoice(picked.buffer, when, db, startRate, endRate, glissSec, accompaniment);
      if (options.reverb) {
        for (const tap of REVERB_TAPS) {
          this.scheduleWebVoice(picked.buffer, when + tap.delaySec, db + tap.db, endRate, endRate, 0, accompaniment);
        }
      }
      (_g = this.recorder) == null ? void 0 : _g.call(this, {
        timeSec: when,
        midi: options.midi,
        db,
        accompaniment,
        reverb: Boolean(options.reverb),
        label: options.label,
        color: options.color
      });
      return true;
    }
    const { path } = resolveSample(this.sampleDir, options.midi);
    const voice = (_i = (_h = this.voices.find((v) => !v.busy && v.audio.src === path)) != null ? _h : this.voices.find((v) => !v.busy)) != null ? _i : this.voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
    if (voice.busy) voice.audio.stop();
    if (voice.audio.src !== path) voice.audio.src = path;
    voice.audio.volume = Math.max(0, Math.min(1, dbToGain(db)));
    voice.busy = true;
    voice.order = ++this.serial;
    voice.audio.play();
    (_k = this.recorder) == null ? void 0 : _k.call(this, {
      timeSec: (_j = options.whenSec) != null ? _j : Date.now() / 1e3,
      midi: options.midi,
      db,
      accompaniment: false,
      reverb: false,
      label: options.label,
      color: options.color
    });
    return true;
  }
  /** Plays chord accompaniment tones at ACCOMP_DB (-9 dB). No-op in InnerAudio fallback mode. */
  playChord(midis, db = ACCOMP_DB, delaySec = 0, strumSec = 0) {
    if (this.disposed || !this.isMusicEnabled() || this.mode === "fallback") return 0;
    let played = 0;
    for (let i = 0; i < midis.length; i++) {
      if (this.playNote({
        midi: midis[i],
        db,
        delaySec: delaySec + i * strumSec,
        accompaniment: true
      })) played++;
    }
    return played;
  }
  /** Cancels pre-scheduled accompaniment voices at or after fromSec (used on live bar switch). */
  cancelAccompanimentFrom(fromSec) {
    var _a, _b, _c;
    if (!this.webCtx) return 0;
    let cancelled = 0;
    for (const [source, info] of [...this.activeSources.entries()]) {
      if (info.accompaniment && info.when >= fromSec - PENDING_EPS) {
        try {
          (_a = source.stop) == null ? void 0 : _a.call(source, 0);
        } catch {
        }
        try {
          (_b = source.disconnect) == null ? void 0 : _b.call(source);
        } catch {
        }
        this.activeSources.delete(source);
        cancelled++;
      }
    }
    (_c = this.cancelRecorder) == null ? void 0 : _c.call(this, fromSec);
    return cancelled;
  }
  /** Cancels and disconnects sources scheduled in the future (unplayed after background/lockscreen). */
  discardPending() {
    var _a, _b;
    if (!this.webCtx) return 0;
    const now = this.webCtx.currentTime;
    let discarded = 0;
    for (const [source, info] of [...this.activeSources.entries()]) {
      if (info.when > now + PENDING_EPS) {
        try {
          (_a = source.stop) == null ? void 0 : _a.call(source, 0);
        } catch {
        }
        try {
          (_b = source.disconnect) == null ? void 0 : _b.call(source);
        } catch {
        }
        this.activeSources.delete(source);
        discarded++;
      }
    }
    return discarded;
  }
  /** Resumes WebAudio context after background/lockscreen and discards any unplayed scheduled sounds. */
  resumeContext() {
    var _a, _b;
    if (this.disposed || !this.webCtx) return 0;
    try {
      void ((_b = (_a = this.webCtx).resume) == null ? void 0 : _b.call(_a));
    } catch {
    }
    return this.discardPending();
  }
  stopAll() {
    var _a, _b;
    for (const source of [...this.activeSources.keys()]) {
      try {
        (_a = source.stop) == null ? void 0 : _a.call(source, 0);
      } catch {
      }
      try {
        (_b = source.disconnect) == null ? void 0 : _b.call(source);
      } catch {
      }
    }
    this.activeSources.clear();
    for (const voice of this.voices) {
      if (voice.busy) {
        try {
          voice.audio.stop();
        } catch {
        }
        voice.busy = false;
      }
    }
  }
  dispose() {
    var _a, _b, _c, _d;
    if (this.disposed) return;
    this.disposed = true;
    this.recorder = null;
    this.cancelRecorder = null;
    this.clickBuffer = null;
    this.stopAll();
    this.buffers.clear();
    for (const voice of this.voices) {
      try {
        (_b = (_a = voice.audio).destroy) == null ? void 0 : _b.call(_a);
      } catch {
      }
    }
    this.voices.length = 0;
    try {
      void ((_d = (_c = this.webCtx) == null ? void 0 : _c.close) == null ? void 0 : _d.call(_c));
    } catch {
    }
  }
};

// minigame/src/music/replay.ts
var REPLAY_BPM = 100;
var REPLAY_BEAT_SEC = 60 / REPLAY_BPM;
var MAX_RECORDED_NOTES = 256;
var MAX_REPLAY_SEC = 30;
var TRUNCATED_FADE_IN_SEC = 1.5;
var SKIPPED_NOTE_STROKE = "#9AA3B5";
var REPLAY_INK = "#171c44";
var DEGREE_FALLBACK_HEX = {
  0: ["#b23442", "#e45662", "#ff949c"],
  // do (red)
  2: ["#be601e", "#f29339", "#ffc076"],
  // re (orange)
  4: ["#c09a1c", "#f5cf42", "#ffe886"],
  // mi (yellow)
  5: ["#329456", "#5ac47e", "#98eab2"],
  // fa (green)
  7: ["#228b99", "#48c6d0", "#88ecf0"],
  // sol (cyan)
  9: ["#3b62c4", "#6c9cf2", "#a4c6ff"],
  // la (blue)
  11: ["#7a4aba", "#a676e2", "#d0aefc"]
  // si (purple)
};
function fallbackDegreeColor(midi) {
  var _a;
  const pc = (Math.round(midi) % 12 + 12) % 12;
  const entry = (_a = DEGREE_FALLBACK_HEX[pc]) != null ? _a : DEGREE_FALLBACK_HEX[0];
  return midi < 65 ? entry[0] : midi >= 72 ? entry[2] : entry[1];
}
var REPLAY_UI = {
  box: { x: 61, y: 8, w: 646, h: 190 },
  ribbon: { x: 87, y: 52, w: 594, h: 62, radius: 14 },
  playheadX: 172,
  pxPerSec: 145,
  buttonGap: 32,
  replayBtn: { x: 208, y: 122, w: 160, h: 64 },
  skipBtn: { x: 400, y: 122, w: 160, h: 64 },
  replayBtnCentered: { x: 304, y: 122, w: 160, h: 64 }
};
function replayButtonRect(playing) {
  return playing ? REPLAY_UI.replayBtn : REPLAY_UI.replayBtnCentered;
}
function skipButtonRect(playing) {
  return playing ? REPLAY_UI.skipBtn : null;
}
function insideRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function replayActionAt(x, y, playing) {
  const skip = skipButtonRect(playing);
  if (skip && insideRect(x, y, skip)) return "skip";
  if (insideRect(x, y, replayButtonRect(playing))) return "replay";
  return null;
}
function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
function drawLoopIcon(ctx, cx, cy) {
  const r = 9;
  ctx.save();
  ctx.strokeStyle = REPLAY_INK;
  ctx.fillStyle = REPLAY_INK;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI * 0.65, Math.PI * 0.85, false);
  ctx.stroke();
  const tipX = cx + Math.cos(-Math.PI * 0.65) * r;
  const tipY = cy + Math.sin(-Math.PI * 0.65) * r;
  ctx.beginPath();
  ctx.moveTo(tipX - 3, tipY - 5);
  ctx.lineTo(tipX + 6, tipY - 1);
  ctx.lineTo(tipX - 1, tipY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function drawSkipIcon(ctx, cx, cy) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  for (const dx of [-9, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy - 8);
    ctx.lineTo(cx + dx + 9, cy);
    ctx.lineTo(cx + dx, cy + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function drawReplayButton(ctx, art, rect, label, kind) {
  const primary = kind === "replay";
  if (art) {
    art.panel(ctx, rect.x, rect.y, rect.w, rect.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  } else {
    roundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fillStyle = primary ? "#ffe694" : "#e7eefc";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (kind === "replay") drawLoopIcon(ctx, cx - 34, cy);
  else drawSkipIcon(ctx, cx - 34, cy);
  ctx.save();
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.strokeText(label, cx + 16, cy);
  ctx.fillStyle = REPLAY_INK;
  ctx.fillText(label, cx + 16, cy);
  ctx.restore();
}
function drawReplayOverlay(ctx, scheduler, meta, musicEnabled, art) {
  var _a, _b;
  const { box, ribbon, playheadX, pxPerSec } = REPLAY_UI;
  ctx.save();
  if (art) {
    art.panel(ctx, box.x, box.y, box.w, box.h, "ui_panel");
  } else {
    roundedRectPath(ctx, box.x, box.y, box.w, box.h, 18);
    ctx.fillStyle = "rgba(255, 252, 245, 0.94)";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = REPLAY_INK;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(meta.title, box.x + 26, box.y + 24);
  if (meta.subtitle || !musicEnabled) {
    ctx.fillStyle = meta.subtitle ? "#4d5c88" : "#6c7694";
    ctx.textAlign = "right";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText((_a = meta.subtitle) != null ? _a : "\u97F3\u4E50\u5DF2\u5173\u95ED", box.x + box.w - 26, box.y + 24);
  }
  ctx.save();
  roundedRectPath(ctx, ribbon.x, ribbon.y, ribbon.w, ribbon.h, ribbon.radius);
  ctx.fillStyle = "rgba(186, 224, 255, 0.42)";
  ctx.fill();
  ctx.strokeStyle = "rgba(63, 108, 214, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  ctx.strokeStyle = "rgba(63, 108, 214, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playheadX, ribbon.y + 4);
  ctx.lineTo(playheadX, ribbon.y + ribbon.h - 4);
  ctx.stroke();
  const elapsed = scheduler.elapsedSec;
  for (const note of scheduler.notes) {
    const nx = playheadX + (note.timeSec - elapsed) * pxPerSec;
    if (nx < ribbon.x - 24 || nx > ribbon.x + ribbon.w + 24) continue;
    const norm = Math.max(0, Math.min(1, (note.midi - 60) / 24));
    const ny = ribbon.y + ribbon.h - 14 - norm * (ribbon.h - 28);
    const skipped = note.rest === true || note.hit === false;
    const active = !skipped && Math.abs(note.timeSec - elapsed) < 0.14 && scheduler.playing;
    const radius = active ? 11 : 7;
    ctx.beginPath();
    ctx.arc(nx, ny, radius, 0, Math.PI * 2);
    if (skipped) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = SKIPPED_NOTE_STROKE;
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    ctx.globalAlpha = active ? 1 : 0.88;
    ctx.fillStyle = (_b = note.color) != null ? _b : fallbackDegreeColor(note.midi);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (note.label) {
        ctx.fillStyle = REPLAY_INK;
        ctx.font = "bold 17px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(note.label, nx, Math.max(ribbon.y + 12, ny - 16));
      }
    }
  }
  ctx.restore();
  const replayRect = replayButtonRect(scheduler.playing);
  drawReplayButton(ctx, art, replayRect, "\u91CD\u542C", "replay");
  const skipRect = skipButtonRect(scheduler.playing);
  if (skipRect) drawReplayButton(ctx, art, skipRect, "\u8DF3\u8FC7", "skip");
  ctx.restore();
}

// minigame/src/music/song.ts
var SONG_CHORDS = {
  F: { name: "F", pcs: [5, 9, 0], voicing: [53, 60, 65, 69] },
  Dm: { name: "Dm", pcs: [2, 5, 9], voicing: [50, 57, 62, 65] },
  Bbadd9: { name: "Bbadd9", pcs: [10, 2, 5, 0], voicing: [58, 60, 62, 65] },
  C: { name: "C", pcs: [0, 4, 7], voicing: [48, 60, 64, 67] },
  Dm7: { name: "Dm7", pcs: [2, 5, 9, 0], voicing: [50, 60, 62, 65] },
  Fadd9: { name: "Fadd9", pcs: [5, 9, 0, 7], voicing: [53, 60, 65, 67] },
  Am7: { name: "Am7", pcs: [9, 0, 4, 7], voicing: [57, 60, 64, 67] },
  C7sus4: { name: "C7sus4", pcs: [0, 5, 7, 10], voicing: [48, 58, 65, 67] },
  Gm7: { name: "Gm7", pcs: [7, 10, 2, 5], voicing: [55, 58, 62, 65] }
};
var ROOT_PC = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11
};
var CHORD_INTERVALS = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  add9: [0, 4, 7, 2],
  madd9: [0, 3, 7, 2],
  sus4: [0, 5, 7],
  "7sus4": [0, 5, 7, 10],
  sus2: [0, 2, 7],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
  "6": [0, 4, 7, 9],
  m6: [0, 3, 7, 9]
};
function parseChordVoicing(name) {
  const preset = SONG_CHORDS[name];
  if (preset) return preset;
  const match = /^([A-G][#b]?)(.*)$/.exec(name.trim());
  if (!match) return null;
  const rootPc = ROOT_PC[match[1]];
  const intervals = CHORD_INTERVALS[match[2]];
  if (rootPc === void 0 || !intervals) return null;
  const pcs = [...new Set(intervals.map((iv) => (rootPc + iv) % 12))];
  const bass = 48 + rootPc;
  const upper = pcs.map((pc) => {
    const midi = 60 + pc;
    return midi <= bass ? midi + 12 : midi;
  }).sort((a, b) => a - b);
  return { name, pcs, voicing: [bass, ...upper] };
}
function resolveChordVoicing(name) {
  var _a;
  return (_a = parseChordVoicing(name)) != null ? _a : SONG_CHORDS.F;
}
function rgbToColor(r, g, b) {
  const hex = `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { rgb: [r, g, b], hex, luminance };
}
var PENTATONIC_BASE_RGB = {
  do: { low: [178, 52, 66], mid: [228, 86, 98], high: [255, 148, 156] },
  // red
  re: { low: [190, 96, 30], mid: [242, 147, 57], high: [255, 192, 118] },
  // orange
  mi: { low: [192, 154, 28], mid: [245, 207, 66], high: [255, 232, 134] },
  // yellow
  fa: { low: [50, 148, 86], mid: [90, 196, 126], high: [152, 234, 178] },
  // green
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] },
  // cyan
  la: { low: [59, 98, 196], mid: [108, 156, 242], high: [164, 198, 255] },
  // blue
  si: { low: [122, 74, 186], mid: [166, 118, 226], high: [208, 174, 252] }
  // purple
};
var NEUTRAL_CLOUD_COLOR = rgbToColor(204, 212, 228);
function colorForSongNote(solfege, midi) {
  const entry = PENTATONIC_BASE_RGB[solfege];
  const [r, g, b] = midi < 65 ? entry.low : midi >= 72 ? entry.high : entry.mid;
  return rgbToColor(r, g, b);
}
function pickAvoidanceChordTone(chordName, melodyMidi, stepIndex = 0) {
  const chord = resolveChordVoicing(chordName);
  const inOctave = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes((midi % 12 + 12) % 12)) inOctave.push(midi);
  }
  const safe = inOctave.filter((midi) => Math.abs(midi - melodyMidi) > 2);
  const pool = safe.length > 0 ? safe : inOctave;
  return pool[(stepIndex % pool.length + pool.length) % pool.length];
}
function pickRepeatChordTone(chordName, stepIndex = 0) {
  const chord = resolveChordVoicing(chordName);
  const inOctave = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes((midi % 12 + 12) % 12)) inOctave.push(midi);
  }
  return inOctave[(stepIndex % inOctave.length + inOctave.length) % inOctave.length];
}
var SONG_SKIP_THRESHOLD = 0.4;
function buildSongReplay(score, hitIndices) {
  const beatSec = 60 / score.bpm || REPLAY_BEAT_SEC;
  const notes = [];
  let prevBarHalf = "";
  for (const spec of score.notes) {
    const hit = hitIndices.has(spec.index);
    const halfKey = `${spec.bar}:${spec.beatInBar < 2 ? 0 : 1}`;
    const chord = halfKey !== prevBarHalf ? resolveChordVoicing(spec.chord).voicing : void 0;
    prevBarHalf = halfKey;
    const color = colorForSongNote(spec.solfege, spec.midi).hex;
    notes.push({
      timeSec: spec.beatOffset * beatSec,
      durationSec: spec.beats * beatSec,
      midi: spec.midi,
      db: 0,
      reverb: hit,
      label: spec.solfege,
      color,
      hit,
      rest: !hit,
      chord
    });
  }
  const last = score.notes[score.notes.length - 1];
  const totalSec = last ? (last.beatOffset + last.beats) * beatSec : 0;
  const totalNotes = score.notes.length;
  const hitCount = score.notes.filter((n) => hitIndices.has(n.index)).length;
  const skipRate = totalNotes > 0 ? (totalNotes - hitCount) / totalNotes : 0;
  const highSkip = skipRate > SONG_SKIP_THRESHOLD;
  return {
    notes,
    totalSec,
    fadeInSec: 0,
    title: highSkip ? "\u539F\u66F2\u56DE\u653E" : "\u4F60\u7684\u6F14\u594F",
    subtitle: highSkip ? `\u4F60\u594F\u51FA\u4E86 ${hitCount}/${totalNotes} \u4E2A\u97F3` : void 0,
    hitCount,
    totalNotes,
    skipRate
  };
}
function songNoteGain(thickened, midi) {
  if (!thickened) return { melodyDb: 0, octaveDouble: null };
  return { melodyDb: ACCENT_DB, octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB } };
}

// minigame/src/music/accompaniment.ts
var ACCOMP_ROOT_DB = ACCOMP_DB;
var ACCOMP_ARP_DB = -12;
var BAR_BEATS = 4;
var EPS2 = 1e-9;
function chordArpNotes(chordName) {
  var _a, _b, _c, _d;
  const voicing = resolveChordVoicing(chordName);
  const rootPc = (_a = voicing.pcs[0]) != null ? _a : 0;
  const thirdPc = (_b = voicing.pcs[1]) != null ? _b : rootPc;
  const fifthPc = (_c = voicing.pcs[2]) != null ? _c : thirdPc;
  const rootBassMidi = (_d = voicing.voicing[0]) != null ? _d : 48 + rootPc;
  let thirdMidi = rootBassMidi + (thirdPc - rootPc + 12) % 12;
  while (thirdMidi < 60) thirdMidi += 12;
  const thirdToFifth = (fifthPc - thirdPc + 12) % 12;
  let fifthMidi = thirdMidi + (thirdToFifth === 0 ? 7 : thirdToFifth);
  while (fifthMidi < 60) fifthMidi += 12;
  return { chord: voicing.name, rootBassMidi, thirdMidi, fifthMidi };
}
function barBeatVoice(chords, beatInBar, rootDb = ACCOMP_ROOT_DB, arpDb = ACCOMP_ARP_DB) {
  var _a;
  const beat = (Math.floor(beatInBar) % BAR_BEATS + BAR_BEATS) % BAR_BEATS;
  if (chords.length >= 2) {
    const chordName = beat < 2 ? chords[0] : chords[1];
    const notes2 = chordArpNotes(chordName);
    if (beat === 0 || beat === 2) {
      return { chord: notes2.chord, midi: notes2.rootBassMidi, db: rootDb, role: "root" };
    }
    return { chord: notes2.chord, midi: notes2.thirdMidi, db: arpDb, role: "third" };
  }
  const notes = chordArpNotes((_a = chords[0]) != null ? _a : "C");
  if (beat === 0) return { chord: notes.chord, midi: notes.rootBassMidi, db: rootDb, role: "root" };
  if (beat === 2) return { chord: notes.chord, midi: notes.fifthMidi, db: arpDb, role: "fifth" };
  return { chord: notes.chord, midi: notes.thirdMidi, db: arpDb, role: "third" };
}
var LiveAccompaniment = class {
  constructor(player) {
    this.active = false;
    this.mode = "wait";
    this.anchorSec = 0;
    this.nextBeatIndex = 0;
    this.maxBeats = null;
    this.barChords = ["F"];
    this.progression = [["C"], ["Am"], ["F"], ["G"]];
    this.rootDb = ACCOMP_ROOT_DB;
    this.arpDb = ACCOMP_ARP_DB;
    this.pendingSwitches = [];
    this.switchLog = [];
    this.beatLog = [];
    this.player = player;
  }
  get isActive() {
    return this.active || this.pendingSwitches.length > 0;
  }
  setLevels(rootDb, arpDb) {
    this.rootDb = rootDb;
    this.arpDb = arpDb;
  }
  /** Starts a steady multi-bar chord progression (401) anchored at anchorSec. */
  startProgression(progression, anchorSec) {
    var _a;
    if (this.player.mode !== "webaudio") return;
    this.player.cancelAccompanimentFrom(anchorSec);
    this.pruneLogsFrom(anchorSec);
    this.pendingSwitches.length = 0;
    this.mode = "progression";
    this.progression = progression.map((bar) => [...bar]);
    this.anchorSec = anchorSec;
    this.nextBeatIndex = 0;
    this.maxBeats = null;
    this.active = true;
    this.switchLog.push({
      atSec: anchorSec,
      chords: (_a = this.progression[0]) != null ? _a : ["C"],
      closing: false
    });
  }
  /**
   * Queues a bar chord switch at exact timestamp atSec (402 wait-for-player mode).
   * Cancels any pre-scheduled accompaniment voices at or after atSec and restarts the 4-beat pattern on beat 1.
   */
  scheduleSwitch(chords, atSec, barNumber) {
    if (this.player.mode !== "webaudio") return;
    this.enqueueSwitch({ atSec, chords: [...chords], maxBeats: null, barNumber, closing: false });
  }
  /** Schedules 1 final 4-beat closing bar starting at atSec, then stops looping. */
  playClosingBar(chords, atSec, barNumber) {
    if (this.player.mode !== "webaudio") return;
    this.enqueueSwitch({ atSec, chords: [...chords], maxBeats: BAR_BEATS, barNumber, closing: true });
  }
  /** Returns the active chord symbol at a given WebAudio timestamp (used by 401 slot-sequence pitch lookup). */
  getChordAt(timeSec) {
    var _a, _b, _c, _d;
    let activeSwitch = null;
    for (const sw of this.pendingSwitches) {
      if (sw.atSec <= timeSec + EPS2) activeSwitch = sw;
      else break;
    }
    if (activeSwitch) {
      const beats2 = Math.max(0, Math.floor((timeSec - activeSwitch.atSec + EPS2) / BEAT_SEC));
      return barBeatVoice(activeSwitch.chords, beats2, this.rootDb, this.arpDb).chord;
    }
    if (!this.active) {
      const fallback = this.mode === "progression" ? (_b = (_a = this.progression[0]) == null ? void 0 : _a[0]) != null ? _b : "C" : (_c = this.barChords[0]) != null ? _c : "F";
      return resolveChordVoicing(fallback).name;
    }
    const beats = Math.max(0, Math.floor((timeSec - this.anchorSec + EPS2) / BEAT_SEC));
    if (this.mode === "progression") {
      const barIdx = Math.floor(beats / BAR_BEATS) % this.progression.length;
      const barChords = (_d = this.progression[barIdx]) != null ? _d : ["C"];
      return barBeatVoice(barChords, beats % BAR_BEATS, this.rootDb, this.arpDb).chord;
    }
    return barBeatVoice(this.barChords, beats % BAR_BEATS, this.rootDb, this.arpDb).chord;
  }
  /** Schedules all accompaniment beats falling within [nowSec, nowSec + lookaheadSec]. */
  pump(nowSec, lookaheadSec = BEAT_LOOKAHEAD_SEC) {
    if (this.player.mode !== "webaudio") return 0;
    const horizon = nowSec + Math.max(0, lookaheadSec);
    let scheduledCount = 0;
    while (true) {
      const nextSwitch = this.pendingSwitches[0];
      const nextBeatTime = this.active && (this.maxBeats === null || this.nextBeatIndex < this.maxBeats) ? this.anchorSec + this.nextBeatIndex * BEAT_SEC : Infinity;
      if (nextSwitch && nextSwitch.atSec <= horizon + EPS2 && nextSwitch.atSec <= nextBeatTime + EPS2) {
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
          closing: nextSwitch.closing
        });
        continue;
      }
      if (nextBeatTime <= horizon + EPS2) {
        const beatInBar = this.nextBeatIndex % BAR_BEATS;
        const chords = this.mode === "progression" ? this.progression[Math.floor(this.nextBeatIndex / BAR_BEATS) % this.progression.length] : this.barChords;
        const voice = barBeatVoice(chords, beatInBar, this.rootDb, this.arpDb);
        const played = this.player.playNote({
          midi: voice.midi,
          db: voice.db,
          whenSec: nextBeatTime,
          accompaniment: true
        });
        if (played) {
          this.beatLog.push({
            whenSec: nextBeatTime,
            chord: voice.chord,
            midi: voice.midi,
            db: voice.db,
            beatInBar,
            role: voice.role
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
  enqueueSwitch(sw) {
    this.player.cancelAccompanimentFrom(sw.atSec);
    this.pruneLogsFrom(sw.atSec);
    if (this.active) {
      while (this.nextBeatIndex > 0 && this.anchorSec + (this.nextBeatIndex - 1) * BEAT_SEC >= sw.atSec - EPS2) {
        this.nextBeatIndex--;
      }
    }
    this.pendingSwitches = this.pendingSwitches.filter((existing) => existing.atSec < sw.atSec - EPS2);
    this.pendingSwitches.push(sw);
    this.pendingSwitches.sort((a, b) => a.atSec - b.atSec);
  }
  pruneLogsFrom(fromSec) {
    while (this.beatLog.length > 0 && this.beatLog[this.beatLog.length - 1].whenSec >= fromSec - EPS2) {
      this.beatLog.pop();
    }
    while (this.switchLog.length > 0 && this.switchLog[this.switchLog.length - 1].atSec >= fromSec - EPS2) {
      this.switchLog.pop();
    }
  }
};

// minigame/src/music/scheduler.ts
var REPLAY_LOOKAHEAD_SEC = 0.15;
var ReplayScheduler = class {
  constructor(player) {
    this.notes = [];
    this.bassEvents = [];
    this.totalSec = 0;
    this.elapsedSec = 0;
    this.playing = false;
    this.finished = false;
    this.cursor = 0;
    this.bassCursor = 0;
    this.fadeInSec = 0;
    this.accompanimentDb = ACCOMP_DB;
    this.player = player;
  }
  start(notes, totalSec, options = {}) {
    var _a, _b, _c;
    this.player.stopAll();
    this.notes = notes;
    this.bassEvents = (_a = options.bassEvents) != null ? _a : [];
    this.totalSec = Math.max(0, totalSec);
    this.fadeInSec = Math.max(0, (_b = options.fadeInSec) != null ? _b : 0);
    this.accompanimentDb = (_c = options.accompanimentDb) != null ? _c : ACCOMP_DB;
    this.elapsedSec = 0;
    this.cursor = 0;
    this.bassCursor = 0;
    this.finished = notes.length === 0 || this.totalSec === 0;
    this.playing = !this.finished;
    if (this.playing) this.flush();
  }
  restart() {
    this.start(this.notes, this.totalSec, {
      fadeInSec: this.fadeInSec,
      accompanimentDb: this.accompanimentDb,
      bassEvents: this.bassEvents
    });
  }
  skip() {
    this.player.stopAll();
    this.playing = false;
    this.finished = true;
    this.elapsedSec = this.totalSec;
    this.cursor = this.notes.length;
    this.bassCursor = this.bassEvents.length;
  }
  stop() {
    this.player.stopAll();
    this.playing = false;
  }
  step(elapsedMs) {
    if (!this.playing) return;
    const dt = Math.max(0, elapsedMs) / 1e3;
    this.elapsedSec = Math.min(this.totalSec, this.elapsedSec + dt);
    this.flush();
    if (this.elapsedSec >= this.totalSec && this.cursor >= this.notes.length && this.bassCursor >= this.bassEvents.length) {
      this.playing = false;
      this.finished = true;
    }
  }
  flush() {
    const lookahead = this.player.mode === "webaudio" ? REPLAY_LOOKAHEAD_SEC : 0;
    const horizon = this.elapsedSec + lookahead;
    while (this.cursor < this.notes.length && this.notes[this.cursor].timeSec <= horizon) {
      const note = this.notes[this.cursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, note.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && note.timeSec < this.fadeInSec ? -18 * (1 - note.timeSec / this.fadeInSec) : 0;
      if (!note.rest && note.hit !== false) {
        this.player.playNote({
          midi: note.midi,
          db: note.db + fadeDb,
          delaySec,
          reverb: note.reverb
        });
        if (note.octaveDouble) {
          this.player.playNote({
            midi: note.octaveDouble.midi,
            db: note.octaveDouble.db + fadeDb,
            delaySec,
            reverb: note.reverb
          });
        }
      }
      if (note.chord && note.chord.length > 0) {
        this.player.playChord(note.chord, this.accompanimentDb + fadeDb, delaySec);
      }
    }
    while (this.bassCursor < this.bassEvents.length && this.bassEvents[this.bassCursor].timeSec <= horizon) {
      const bass = this.bassEvents[this.bassCursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, bass.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && bass.timeSec < this.fadeInSec ? -18 * (1 - bass.timeSec / this.fadeInSec) : 0;
      this.player.playNote({
        midi: bass.midi,
        db: bass.db + fadeDb,
        delaySec,
        accompaniment: true
      });
    }
  }
};

// minigame/src/music/ladder.ts
var LADDER_CYCLE_LENGTH = 12;
var LADDER_LAYER_MERGE_Y = 12;
var LADDER_COMBO_MAX_TICKS = 10;
var LADDER_COMBO_MIN_STREAK = 3;
var LADDER_REPEAT_NORMAL_MAX = 2;
var LADDER_REPEAT_ORNAMENT_MAX = 6;
var LADDER_REPEAT_ORNAMENT_DB = -6;
var LADDER_FALL_DECAY1_DB = -6;
var LADDER_FALL_DECAY2_DB = -9;
var LADDER_ROUND_BREATH_BEATS = 1;
var LADDER_GOAL_BEATS = 2;
var LADDER_BASS_FIFTH_DB = -12;
var LADDER_CRESCENDO_ROOT_DB = -6;
var LADDER_CRESCENDO_FIFTH_DB = -9;
var PASSING_NOTE_MIN_SEMITONES = 5;
var PASSING_NOTE_BEATS = 0.25;
var PASSING_NOTE_SEC = REPLAY_BEAT_SEC * PASSING_NOTE_BEATS;
var PASSING_NOTE_DB = -3;
var LADDER_FINALE_NOTES = [72, 76, 79];
var LADDER_GOAL_MIDI = 84;
var C_MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
var PC_TO_DEGREE = {
  0: 1,
  2: 2,
  4: 3,
  5: 4,
  7: 5,
  9: 6,
  11: 7
};
var LADDER_CHORDS = {
  C: { name: "C", rootPc: 0, fifthPc: 7, bassRootMidi: 48, bassFifthMidi: 55, chordPcs: [0, 4, 7], voicing: [48, 60, 64, 67] },
  G: { name: "G", rootPc: 7, fifthPc: 2, bassRootMidi: 55, bassFifthMidi: 62, chordPcs: [7, 11, 2], voicing: [55, 59, 62, 67] },
  G7: { name: "G7", rootPc: 7, fifthPc: 2, bassRootMidi: 55, bassFifthMidi: 62, chordPcs: [7, 11, 2, 5], voicing: [55, 59, 62, 65] },
  Am: { name: "Am", rootPc: 9, fifthPc: 4, bassRootMidi: 57, bassFifthMidi: 64, chordPcs: [9, 0, 4], voicing: [57, 60, 64, 69] },
  F: { name: "F", rootPc: 5, fifthPc: 0, bassRootMidi: 53, bassFifthMidi: 60, chordPcs: [5, 9, 0], voicing: [53, 57, 60, 65] }
};
var LADDER_PHRASES = {
  A: [60, 64, 62, 65, 64, 67, 65, 69, 67, 71, 69, 72],
  B: [60, 67, 64, 69, 65, 72, 67, 74, 69, 76, 77, 79],
  C: [72, 69, 67, 64, 65, 62, 64, 60, 62, 71, 60, 64]
};
var LADDER_PAIR_CHORDS = {
  A: ["C", "G7", "C", "F", "G", "Am"],
  B: ["C", "Am", "F", "G", "Am", "G7"],
  C: ["Am", "C", "G7", "C", "G", "C"]
};
var LADDER_ROUND_ROTATION = ["A", "C", "B", "C"];
function ladderVariantForRound(round) {
  const idx = (Math.floor(round) % LADDER_ROUND_ROTATION.length + LADDER_ROUND_ROTATION.length) % LADDER_ROUND_ROTATION.length;
  return LADDER_ROUND_ROTATION[idx];
}
function ladderChordByName(name) {
  return LADDER_CHORDS[name];
}
function cMajorDiatonicToMidi(step) {
  const oct = Math.floor(step / 7);
  const deg = (step % 7 + 7) % 7;
  return SAMPLE_MIN_MIDI + oct * 12 + C_MAJOR_OFFSETS[deg];
}
function midiToCMajorDiatonic(midi) {
  var _a;
  const rounded = Math.round(midi);
  const oct = Math.floor((rounded - SAMPLE_MIN_MIDI) / 12);
  const pc = (rounded % 12 + 12) % 12;
  const deg = ((_a = PC_TO_DEGREE[pc]) != null ? _a : 1) - 1;
  return oct * 7 + deg;
}
function cMajorDegree(midi) {
  var _a;
  const pc = (Math.round(midi) % 12 + 12) % 12;
  return (_a = PC_TO_DEGREE[pc]) != null ? _a : 1;
}
function colorForLadderNote(midi) {
  const solfege = cMajorSolfege(midi);
  if (midi >= SAMPLE_MAX_MIDI && solfege === "do") {
    const [r, g, b] = [255, 188, 194];
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    return { rgb: [r, g, b], hex, luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  return colorForSongNote(solfege, midi);
}
function ladderNoteForLayer(layer, climbLayerCount) {
  const safeLayer = Math.max(0, Math.floor(layer));
  const round = Math.floor(safeLayer / LADDER_CYCLE_LENGTH);
  const slot = safeLayer % LADDER_CYCLE_LENGTH;
  const variant = ladderVariantForRound(round);
  if (climbLayerCount !== void 0 && safeLayer >= climbLayerCount) {
    const midi2 = LADDER_GOAL_MIDI;
    return {
      layer: safeLayer,
      round,
      variant,
      slot,
      midi: midi2,
      degree: 1,
      solfege: "do",
      chord: LADDER_CHORDS.C,
      color: colorForLadderNote(midi2),
      isFinale: false,
      isGoal: true
    };
  }
  if (climbLayerCount !== void 0 && climbLayerCount >= 3 && safeLayer >= climbLayerCount - 3) {
    const finaleIdx = safeLayer - (climbLayerCount - 3);
    const midi2 = LADDER_FINALE_NOTES[finaleIdx];
    return {
      layer: safeLayer,
      round,
      variant,
      slot,
      midi: midi2,
      degree: cMajorDegree(midi2),
      solfege: cMajorSolfege(midi2),
      chord: LADDER_CHORDS.C,
      color: colorForLadderNote(midi2),
      isFinale: true,
      isGoal: false
    };
  }
  const midi = LADDER_PHRASES[variant][slot];
  const pairIndex = Math.floor(slot / 2);
  const chord = LADDER_CHORDS[LADDER_PAIR_CHORDS[variant][pairIndex]];
  return {
    layer: safeLayer,
    round,
    variant,
    slot,
    midi,
    degree: cMajorDegree(midi),
    solfege: cMajorSolfege(midi),
    chord,
    color: colorForLadderNote(midi),
    isFinale: false,
    isGoal: false
  };
}
function computePassingToneMidi(prevMidi, targetMidi) {
  if (prevMidi === null) return null;
  if (Math.abs(targetMidi - prevMidi) < PASSING_NOTE_MIN_SEMITONES) return null;
  const dPrev = midiToCMajorDiatonic(prevMidi);
  const dTarget = midiToCMajorDiatonic(targetMidi);
  const diff = dTarget - dPrev;
  if (Math.abs(diff) <= 1) return null;
  const passingStep = dTarget - Math.sign(diff);
  let midi = cMajorDiatonicToMidi(passingStep);
  while (midi > SAMPLE_MAX_MIDI) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}
function ladderAccompanimentLevels(round, isFinaleOrGoal = false) {
  if (isFinaleOrGoal || round >= 2) {
    return { rootDb: LADDER_CRESCENDO_ROOT_DB, fifthDb: LADDER_CRESCENDO_FIFTH_DB };
  }
  return { rootDb: ACCOMP_DB, fifthDb: LADDER_BASS_FIFTH_DB };
}
var LadderMusicState = class {
  constructor(layerCount, climbLayerCount) {
    this.currentChord = null;
    this.lastLayer = null;
    this.lastMidi = null;
    this.layerCount = Math.max(1, layerCount);
    this.climbLayerCount = climbLayerCount != null ? climbLayerCount : Math.max(0, this.layerCount - 1);
  }
  getChord() {
    return this.currentChord;
  }
  getLastLayer() {
    return this.lastLayer;
  }
  getLastMidi() {
    return this.lastMidi;
  }
  snapshot() {
    var _a, _b;
    return {
      currentChord: (_b = (_a = this.currentChord) == null ? void 0 : _a.name) != null ? _b : null,
      lastLayer: this.lastLayer,
      lastMidi: this.lastMidi
    };
  }
  restore(snap) {
    if (!snap) {
      this.currentChord = null;
      this.lastLayer = null;
      this.lastMidi = null;
      return;
    }
    this.currentChord = snap.currentChord ? LADDER_CHORDS[snap.currentChord] : null;
    this.lastLayer = snap.lastLayer;
    this.lastMidi = snap.lastMidi;
  }
  noteForLayer(layer) {
    return ladderNoteForLayer(layer, this.climbLayerCount);
  }
  landLayer(layer, doubleJumped = false) {
    var _a;
    const note = this.noteForLayer(layer);
    const cycleBoundary = !note.isFinale && !note.isGoal && layer > 0 && note.slot === 0 && this.lastLayer !== null && this.lastLayer < layer;
    const thickened = cycleBoundary;
    const chord = note.chord;
    const chordChanged = ((_a = this.currentChord) == null ? void 0 : _a.name) !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, note.midi) : null;
    const inCrescendoRound = !note.isFinale && !note.isGoal && (note.round === 2 || note.round === 3);
    const wantsHighOctave = thickened || inCrescendoRound;
    const accompDb = ladderAccompanimentLevels(note.round, note.isFinale || note.isGoal).rootDb;
    this.currentChord = chord;
    this.lastLayer = layer;
    this.lastMidi = note.midi;
    return {
      layer,
      round: note.round,
      slot: note.slot,
      midi: note.midi,
      degree: note.degree,
      solfege: note.solfege,
      color: note.color,
      chord,
      chordChanged,
      cycleBoundary,
      thickened,
      melodyDb: thickened ? ACCENT_DB : 0,
      accompDb,
      octaveDouble: wantsHighOctave && note.midi + 12 <= SAMPLE_MAX_MIDI ? { midi: note.midi + 12, db: OCTAVE_DOUBLE_DB } : null,
      passingMidi
    };
  }
  landGoal(doubleJumped = false) {
    var _a;
    const midi = LADDER_GOAL_MIDI;
    const chord = LADDER_CHORDS.C;
    const chordChanged = ((_a = this.currentChord) == null ? void 0 : _a.name) !== chord.name;
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, midi) : null;
    const color = colorForLadderNote(midi);
    const goalLayer = this.layerCount - 1;
    const accompDb = ladderAccompanimentLevels(Math.floor(goalLayer / LADDER_CYCLE_LENGTH), true).rootDb;
    this.currentChord = chord;
    this.lastLayer = goalLayer;
    this.lastMidi = midi;
    return {
      layer: goalLayer,
      round: Math.floor(goalLayer / LADDER_CYCLE_LENGTH),
      slot: goalLayer % LADDER_CYCLE_LENGTH,
      midi,
      degree: 1,
      solfege: "do",
      color,
      chord,
      chordChanged,
      cycleBoundary: false,
      thickened: true,
      melodyDb: ACCENT_DB,
      accompDb,
      // Keep octave thickening within C4-C6 sample ceiling (double C5 under C6).
      octaveDouble: { midi: midi - 12, db: OCTAVE_DOUBLE_DB },
      passingMidi
    };
  }
};
function computeMedian(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
function quantizeOrdinaryBeats(dtTicks, medianTicks) {
  if (dtTicks < 0.75 * medianTicks) return 0.5;
  if (dtTicks < 1.5 * medianTicks) return 1;
  return 2;
}
function buildLadderReplay(recorded) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  if (recorded.length === 0) {
    const rootChord = LADDER_CHORDS.C;
    return {
      notes: [{
        timeSec: 0,
        durationSec: LADDER_GOAL_BEATS * REPLAY_BEAT_SEC,
        midi: LADDER_GOAL_MIDI,
        db: 0,
        hit: true,
        label: "do",
        color: colorForLadderNote(LADDER_GOAL_MIDI).hex
      }],
      bassEvents: [
        { timeSec: 0, midi: rootChord.bassRootMidi, db: ACCOMP_DB, role: "root", chord: "C" },
        { timeSec: REPLAY_BEAT_SEC, midi: rootChord.bassFifthMidi, db: LADDER_BASS_FIFTH_DB, role: "fifth", chord: "C" }
      ],
      totalSec: LADDER_GOAL_BEATS * REPLAY_BEAT_SEC,
      fadeInSec: 0,
      title: "\u4F60\u7684\u6F14\u594F"
    };
  }
  const landingIndices = [];
  for (let i = 0; i < recorded.length; i++) {
    if (!recorded[i].isPassing) landingIndices.push(i);
  }
  const landingDtByIndex = /* @__PURE__ */ new Map();
  const ordinaryIntervals = [];
  for (let k = 0; k < landingIndices.length - 1; k++) {
    const curIdx = landingIndices[k];
    const nextIdx = landingIndices[k + 1];
    const cur = recorded[curIdx];
    const next = recorded[nextIdx];
    const dt = Math.max(1, next.tick - cur.tick);
    landingDtByIndex.set(curIdx, dt);
    if (!cur.isCombo && !cur.isFlyover && !cur.isPassing) {
      ordinaryIntervals.push(dt);
    }
  }
  const medianTicks = (_a = computeMedian(ordinaryIntervals)) != null ? _a : 15;
  const prepared = [];
  let lastLandingLayer = null;
  let sameLayerRun = 0;
  let fallStreak = 0;
  const classifiedByIndex = /* @__PURE__ */ new Map();
  const soundingLandings = [];
  for (const idx of landingIndices) {
    const ev = recorded[idx];
    if (lastLandingLayer === null) {
      sameLayerRun = 1;
      fallStreak = 0;
    } else if (ev.layer === lastLandingLayer) {
      sameLayerRun++;
    } else if (ev.layer < lastLandingLayer) {
      sameLayerRun = 1;
      fallStreak++;
    } else {
      sameLayerRun = 1;
      fallStreak = 0;
    }
    lastLandingLayer = ev.layer;
    if (sameLayerRun > LADDER_REPEAT_ORNAMENT_MAX) {
      classifiedByIndex.set(idx, { index: idx, ev, beats: 0, db: ev.db, silent: true });
      continue;
    }
    let beats;
    let db = ev.db;
    if (ev.isGoal) {
      beats = LADDER_GOAL_BEATS;
    } else if (sameLayerRun > LADDER_REPEAT_NORMAL_MAX) {
      beats = 0.25;
      db = ev.db + LADDER_REPEAT_ORNAMENT_DB;
    } else if (fallStreak >= 4) {
      beats = 0.25;
      db = ev.db + LADDER_FALL_DECAY2_DB;
    } else if (fallStreak >= 2) {
      beats = 0.5;
      db = ev.db + LADDER_FALL_DECAY1_DB;
    } else if (ev.isCombo || ev.isFlyover) {
      beats = 0.5;
    } else {
      const dt = landingDtByIndex.get(idx);
      beats = dt !== void 0 ? quantizeOrdinaryBeats(dt, medianTicks) : 1;
    }
    const item = { index: idx, ev, beats, db, silent: false };
    classifiedByIndex.set(idx, item);
    soundingLandings.push(item);
  }
  const nextSoundingByIndex = /* @__PURE__ */ new Map();
  for (let k = 0; k < soundingLandings.length; k++) {
    nextSoundingByIndex.set(soundingLandings[k].index, (_b = soundingLandings[k + 1]) != null ? _b : null);
  }
  for (let i = 0; i < recorded.length; i++) {
    const ev = recorded[i];
    if (ev.isPassing) {
      const nextLanding = classifiedByIndex.get(i + 1);
      if (!nextLanding || nextLanding.silent) continue;
      prepared.push({ ev, beats: PASSING_NOTE_BEATS, db: ev.db, addBreathAfter: false });
      continue;
    }
    const cls = classifiedByIndex.get(i);
    if (!cls || cls.silent) continue;
    const nextSound = (_c = nextSoundingByIndex.get(i)) != null ? _c : null;
    const sameLayerFollows = nextSound !== null && nextSound.ev.layer === ev.layer;
    const addBreathAfter = !ev.isGoal && !ev.isFinale && nextSound !== null && !sameLayerFollows && (ev.slot === LADDER_CYCLE_LENGTH - 1 || nextSound.ev.round > ev.round || Boolean(nextSound.ev.isFinale));
    prepared.push({ ev, beats: cls.beats, db: cls.db, addBreathAfter });
  }
  const capped = prepared.length > MAX_RECORDED_NOTES ? prepared.slice(prepared.length - MAX_RECORDED_NOTES) : prepared;
  const rawNotes = [];
  const chordTimeline = [];
  let cursorBeat = 0;
  for (const item of capped) {
    const { ev, beats, db, addBreathAfter } = item;
    if (ev.isPassing) {
      const startBeat = rawNotes.length > 0 ? Math.max(0, cursorBeat - PASSING_NOTE_BEATS) : cursorBeat;
      if (rawNotes.length === 0) cursorBeat += PASSING_NOTE_BEATS;
      rawNotes.push({
        timeSec: startBeat * REPLAY_BEAT_SEC,
        durationSec: PASSING_NOTE_BEATS * REPLAY_BEAT_SEC,
        midi: ev.midi,
        db,
        hit: true,
        label: (_d = ev.label) != null ? _d : cMajorSolfege(ev.midi),
        color: (_e = ev.color) != null ? _e : colorForLadderNote(ev.midi).hex
      });
      continue;
    }
    chordTimeline.push({ beat: cursorBeat, chordName: ev.chordName, round: ev.round, isFinale: Boolean(ev.isFinale || ev.isGoal) });
    const roundOctaveDouble = !ev.isFinale && !ev.isGoal && (ev.round === 2 || ev.round === 3) && ev.midi + 12 <= SAMPLE_MAX_MIDI ? { midi: ev.midi + 12, db: OCTAVE_DOUBLE_DB } : null;
    rawNotes.push({
      timeSec: cursorBeat * REPLAY_BEAT_SEC,
      durationSec: beats * REPLAY_BEAT_SEC,
      midi: ev.midi,
      db,
      hit: true,
      octaveDouble: roundOctaveDouble,
      label: (_f = ev.label) != null ? _f : cMajorSolfege(ev.midi),
      color: (_g = ev.color) != null ? _g : colorForLadderNote(ev.midi).hex
    });
    cursorBeat += beats;
    if (addBreathAfter) {
      cursorBeat += LADDER_ROUND_BREATH_BEATS;
    }
  }
  rawNotes.sort((a, b) => a.timeSec - b.timeSec);
  const rawBass = [];
  const totalBeats = cursorBeat;
  let chordIdx = 0;
  for (let beat = 0; beat < totalBeats - 1e-6; beat += 1) {
    while (chordIdx + 1 < chordTimeline.length && chordTimeline[chordIdx + 1].beat <= beat + 1e-6) {
      chordIdx++;
    }
    const active = chordTimeline[chordIdx];
    const chord = LADDER_CHORDS[(_h = active == null ? void 0 : active.chordName) != null ? _h : "C"];
    const levels = ladderAccompanimentLevels((_i = active == null ? void 0 : active.round) != null ? _i : 0, Boolean(active == null ? void 0 : active.isFinale));
    const isRootBeat = beat % 2 === 0;
    rawBass.push({
      timeSec: beat * REPLAY_BEAT_SEC,
      midi: isRootBeat ? chord.bassRootMidi : chord.bassFifthMidi,
      db: isRootBeat ? levels.rootDb : levels.fifthDb,
      role: isRootBeat ? "root" : "fifth",
      chord: chord.name
    });
  }
  let notes = rawNotes;
  let bassEvents = rawBass;
  let totalSec = totalBeats * REPLAY_BEAT_SEC;
  let fadeInSec = 0;
  if (totalSec > MAX_REPLAY_SEC) {
    const cutoff = totalSec - MAX_REPLAY_SEC;
    notes = rawNotes.filter((n) => n.timeSec >= cutoff - 1e-6).map((n) => ({ ...n, timeSec: Math.max(0, n.timeSec - cutoff) }));
    bassEvents = rawBass.filter((b) => b.timeSec >= cutoff - 1e-6).map((b) => ({ ...b, timeSec: Math.max(0, b.timeSec - cutoff) }));
    totalSec = MAX_REPLAY_SEC;
    fadeInSec = TRUNCATED_FADE_IN_SEC;
  }
  return { notes, bassEvents, totalSec, fadeInSec, title: "\u4F60\u7684\u6F14\u594F" };
}

// minigame/src/music/index.ts
var MUSIC_ENGINE_VERSION = 1;
function createWxMusicHost() {
  const getWx = () => globalThis.wx;
  return {
    createWebAudioContext: () => {
      var _a, _b, _c;
      return (_c = (_b = (_a = getWx()) == null ? void 0 : _a.createWebAudioContext) == null ? void 0 : _b.call(_a)) != null ? _c : null;
    },
    createInnerAudioContext: () => {
      const w = getWx();
      if (!w) throw new Error("wx audio host unavailable");
      return w.createInnerAudioContext();
    },
    readSampleBinary: (path) => {
      var _a;
      try {
        const raw = (_a = getWx()) == null ? void 0 : _a.getFileSystemManager().readFileSync(path);
        return raw instanceof ArrayBuffer ? raw : null;
      } catch {
        return null;
      }
    },
    readTextFile: (path) => {
      var _a;
      try {
        const raw = (_a = getWx()) == null ? void 0 : _a.getFileSystemManager().readFileSync(path, "utf8");
        return typeof raw === "string" ? raw : null;
      } catch {
        return null;
      }
    }
  };
}

// minigame/src/core/constants.ts
var VIEW = 128;
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var RUN = 4;
var AUTO_RISE_CAMERA_END = VIEW / 4;
var OBJECT = {
  platform: 0,
  vanish: 1,
  spike: 2,
  spring: 3,
  boost: 4,
  ring: 5,
  checkpointFlag: 6,
  medal: 7,
  orb: 9,
  firstEnemy: 10,
  lastEnemy: 16,
  finishFlag: 17,
  thinCloud: 19,
  flipCloud: 20
};
var MARKER = { start: -1, checkpoint: -2, upperCheckpoint: -3, autoRise: -4, goal: -5 };
var CLOUD_BOX_PIXELS = [46, 18];
var OBJECT_BOX_PIXELS = {
  0: CLOUD_BOX_PIXELS,
  1: [46, 18],
  2: [46, 18],
  3: CLOUD_BOX_PIXELS,
  4: [67, 20],
  5: [70, 20],
  7: [21, 21],
  9: [22, 22],
  10: [41, 38],
  11: [41, 35],
  12: [28, 26],
  13: [59, 37],
  14: [26, 52],
  15: [32, 37],
  16: [31, 47],
  17: [56, 68],
  [OBJECT.thinCloud]: CLOUD_BOX_PIXELS,
  [OBJECT.flipCloud]: CLOUD_BOX_PIXELS
};
var INVINCIBLE_TICKS = 160;
var HURT_RUN = RUN / 2;
var MEDAL_LOSS = 10;
var JOYSTICK = {
  area: 136,
  radius: 55,
  knob: 22,
  horizontal: 0.35,
  jump: -0.55,
  rearm: -0.35,
  angle: Math.PI / 6
};
var ENDLESS_CLOUD = {
  startMeters: 200,
  maxBelowCamera: VIEW,
  catcherDrop: VIEW / 2,
  reviveDrop: VIEW,
  warningDistance: VIEW / 2
};
var PERKS = {
  firstOfferHeight: 1e3,
  // TODO(verify): world units
  offerGapIncrease: 500,
  // TODO(verify): world units
  maxOfferGap: 2500,
  // TODO(verify): DEV_SPEC M2.12, world units
  maxChoices: 3,
  // TODO(verify)
  maxOwned: 5,
  // TODO(verify)
  consumableMaxCharges: 3,
  // TODO(verify): DEV_SPEC M2.10c
  maxRerolls: 1,
  // TODO(verify): per run
  shieldBlinkTicks: 50,
  // TODO(verify)
  frenzyMedalLossMultiplier: 2,
  // TODO(verify)
  cards: {
    shield: { name: "\u4E91\u62A4\u76FE", category: "consumable", effect: "\u62B5\u4F24" },
    keeper: { name: "\u661F\u661F\u4FDD\u7BA1", category: "defense", values: [MEDAL_LOSS, 7, 5, 3] },
    // TODO(verify)
    catcher: { name: "\u515C\u5E95\u4E91", category: "consumable", effect: "\u6258\u56DE" },
    invTime: { name: "\u65E0\u654C\u5EF6\u957F", category: "defense", values: [INVINCIBLE_TICKS, 200, 250, 300] },
    // TODO(verify)
    spring: { name: "\u5F39\u529B\u4E91", category: "movement", values: [JUMP.spring, -14, -15, -16] },
    // TODO(verify)
    airJump: { name: "\u7A7A\u4E2D\u8865\u8DF3", category: "consumable", effect: "\u8865\u8DF3" },
    light: { name: "\u8F7B\u76C8", category: "movement", values: [1, 1.1, 1.2, 1.3] },
    // TODO(verify)
    magnet: { name: "\u661F\u661F\u78C1\u94C1", category: "score", values: [0, 6, 12, 18] },
    // TODO(verify)
    ringCore: { name: "\u73AF\u5FC3\u5438\u9644", category: "score", values: [0, 1, 2, 3] },
    // TODO(verify): offset from RING_POINTS
    bounty: { name: "\u649E\u602A\u5956\u91D1", category: "score", values: [1, 1.5, 2, 2.5] },
    // TODO(verify)
    frenzy: { name: "\u9AD8\u7A7A\u72C2\u70ED", category: "tradeoff", values: [1, 1.3, 1.6, 2] },
    // TODO(verify)
    allIn: { name: "\u5B64\u6CE8\u4E00\u63B7", category: "tradeoff", values: [0, 2] },
    // TODO(verify): one-time shield charges
    fbStars: { name: "\u661F\u661F\u8865\u7ED9", category: "fallback", values: [10] },
    // TODO(verify)
    fbScore: { name: "\u79EF\u5206\u5956\u52B1", category: "fallback", values: [1e3] }
    // TODO(verify)
  }
};

// minigame/src/side4/songPlay.ts
var SIDE4_ROOT = "subpkg_side4";
var DESIGN_WIDTH = 768;
var DESIGN_HEIGHT = 1024;
var SX = DESIGN_WIDTH / VIEW;
var SY = DESIGN_HEIGHT / VIEW;
var POPUP_LIFE_TICKS = 22;
var SPRING_FLYOVER_STAGGER_SEC = 0.15;
function loadSongScore(songName, host) {
  var _a;
  const path = `${SIDE4_ROOT}/${songName}.json`;
  const raw = (_a = host == null ? void 0 : host.readTextFile) == null ? void 0 : _a.call(host, path);
  if (!raw) throw new Error(`\u65E0\u6CD5\u52A0\u8F7D\u66F2\u8C31 ${path}`);
  return JSON.parse(raw);
}
function createSongPlayMod(world, level, player, isMusicEnabled, score) {
  var _a, _b, _c, _d, _e;
  const meta = (_a = level.side4) != null ? _a : {};
  const mainPathRows = (_b = meta.mainPathRows) != null ? _b : [];
  const mainRowToNote = /* @__PURE__ */ new Map();
  const nonMainRows = new Set((_c = meta.nonMainRows) != null ? _c : []);
  for (let i = 0; i < mainPathRows.length; i++) {
    mainRowToNote.set(mainPathRows[i], i);
  }
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  const clock = new BeatGridClock();
  const accompaniment = new LiveAccompaniment(player);
  const tonicChord = (_e = (_d = score.bars[score.bars.length - 1]) == null ? void 0 : _d.chords[0]) != null ? _e : score.key;
  let tonicMidi = 65;
  try {
    tonicMidi = nameToMidi(`${score.key}4`);
  } catch {
    tonicMidi = 65;
  }
  const barChordsFor = (barNum) => {
    var _a2, _b2;
    return (_b2 = (_a2 = score.bars[barNum - 1]) == null ? void 0 : _a2.chords) != null ? _b2 : [tonicChord];
  };
  let progress = -1;
  let activeBar = null;
  let goalSounded = false;
  const hitIndices = /* @__PURE__ */ new Set();
  const flownIndices = /* @__PURE__ */ new Set();
  const skippedIndices = /* @__PURE__ */ new Set();
  const checkpointSnapshots = /* @__PURE__ */ new Map();
  const popups = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay = null;
  let repeatStep = 0;
  let nonMainStep = 0;
  let flyoverActive = false;
  let flyoverBaseWhen = null;
  let flyoverCount = 0;
  let lastFlyoverNote = null;
  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];
  const getPlayedIndices = () => /* @__PURE__ */ new Set([...hitIndices, ...flownIndices]);
  const scheduleMelodySpec = (spec, whenSec) => {
    const visual = colorForSongNote(spec.solfege, spec.midi);
    const layer = songNoteGain(spec.thickened, spec.midi);
    player.playNote({
      midi: spec.midi,
      db: layer.melodyDb,
      whenSec,
      label: spec.solfege,
      color: visual.hex
    });
    if (layer.octaveDouble) {
      player.playNote({
        midi: layer.octaveDouble.midi,
        db: layer.octaveDouble.db,
        whenSec
      });
    }
  };
  const handleGoalLanding = (w) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    flyoverBaseWhen = null;
    flyoverCount = 0;
    lastFlyoverNote = null;
    if (!isMusicEnabled()) return;
    replaceLandingJump(w.sounds, true);
    if (player.mode === "fallback") {
      player.playNote({ midi: tonicMidi, db: 0 });
      return;
    }
    const now = player.currentTime;
    player.playClick(now);
    const q = clock.quantizeLanding(now);
    const whenSec = q.dropped ? now : q.whenSec;
    player.playNote({ midi: tonicMidi, db: 0, whenSec });
    accompaniment.playClosingBar([tonicChord], whenSec);
    accompaniment.pump(now);
  };
  const snapshotCheckpoint = (obj) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          progress,
          hit: [...hitIndices],
          flown: [...flownIndices],
          skipped: [...skippedIndices]
        });
      }
    }
  };
  const mod = {
    score,
    clock,
    accompaniment,
    scheduler,
    popups,
    getProgress: () => progress,
    getHitIndices: () => hitIndices,
    getFlownIndices: () => flownIndices,
    getPlayedIndices,
    getSkippedIndices: () => skippedIndices,
    isFlyoverActive: () => flyoverActive,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return;
      const enabled = isMusicEnabled();
      if (obj.param === MARKER.goal) {
        handleGoalLanding(w);
        return;
      }
      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== void 0) {
        const spec = score.notes[noteIdx];
        if (!spec) return;
        if (noteIdx === progress && lastFlyoverNote === noteIdx) {
          lastFlyoverNote = null;
          if (enabled) {
            replaceLandingJump(w.sounds, true);
            if (player.mode === "webaudio") player.playClick(player.currentTime);
          }
          snapshotCheckpoint(obj);
          return;
        }
        lastFlyoverNote = null;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        popups.push({ text: spec.solfege, x: obj.x + 12, y: obj.y - 4, color: visual.hex, age: 0 });
        if (noteIdx > progress) {
          for (let k = progress + 1; k < noteIdx; k++) {
            if (!hitIndices.has(k) && !flownIndices.has(k)) skippedIndices.add(k);
          }
          hitIndices.add(noteIdx);
          skippedIndices.delete(noteIdx);
          progress = noteIdx;
          if (enabled) {
            replaceLandingJump(w.sounds, true);
            if (player.mode === "fallback") {
              scheduleMelodySpec(spec);
            } else {
              const now = player.currentTime;
              player.playClick(now);
              const q = clock.quantizeLanding(now);
              if (!q.dropped) {
                scheduleMelodySpec(spec, q.whenSec);
                if (activeBar !== spec.bar || !accompaniment.isActive) {
                  activeBar = spec.bar;
                  accompaniment.scheduleSwitch(barChordsFor(spec.bar), q.whenSec, spec.bar);
                }
                accompaniment.pump(now);
              }
            }
          }
        } else if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          if (player.mode === "fallback") {
            player.playNote({ midi, db: 0 });
          } else {
            const now = player.currentTime;
            player.playClick(now);
            const q = clock.quantizeLanding(now);
            if (!q.dropped) {
              player.playNote({ midi, db: 0, whenSec: q.whenSec });
              if (!accompaniment.isActive) {
                activeBar = cur.bar;
                accompaniment.scheduleSwitch(barChordsFor(cur.bar), q.whenSec, cur.bar);
              }
              accompaniment.pump(now);
            }
          }
        }
        snapshotCheckpoint(obj);
        return;
      }
      if (nonMainRows.has(rowIndex)) {
        lastFlyoverNote = null;
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        }
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          if (player.mode === "fallback") {
            player.playNote({ midi, db: ACCOMP_DB });
          } else {
            const now = player.currentTime;
            player.playClick(now);
            const q = clock.quantizeLanding(now);
            if (!q.dropped) {
              player.playNote({ midi, db: ACCOMP_DB, whenSec: q.whenSec });
              accompaniment.pump(now);
            }
          }
        }
      }
    },
    stepAfter(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      const enabled = isMusicEnabled();
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w);
      }
      if (flyoverActive) {
        if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
          flyoverActive = false;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        } else {
          const now = player.currentTime;
          let lastCrossedSpec = null;
          let lastCrossedWhen = now;
          let crossedThisTick = 0;
          while (progress + 1 < score.notes.length) {
            const nextIdx = progress + 1;
            const rowIdx = mainPathRows[nextIdx];
            const cloud = rowIdx !== void 0 ? w.objects[rowIdx] : void 0;
            if (!cloud || w.player.y >= cloud.y) break;
            const spec = score.notes[nextIdx];
            progress = nextIdx;
            flownIndices.add(nextIdx);
            skippedIndices.delete(nextIdx);
            lastFlyoverNote = nextIdx;
            const visual = colorForSongNote(spec.solfege, spec.midi);
            popups.push({ text: spec.solfege, x: cloud.x + 12, y: cloud.y - 4, color: visual.hex, age: 0 });
            if (enabled) {
              if (player.mode === "fallback") {
                scheduleMelodySpec(spec);
              } else {
                if (flyoverBaseWhen === null) {
                  flyoverBaseWhen = clock.quantizeSpringStart(now).whenSec;
                }
                const whenSec = Math.max(now, flyoverBaseWhen + flyoverCount * SPRING_FLYOVER_STAGGER_SEC);
                scheduleMelodySpec(spec, whenSec);
                lastCrossedSpec = spec;
                lastCrossedWhen = whenSec;
                flyoverCount++;
              }
            }
            crossedThisTick++;
          }
          if (enabled && player.mode === "webaudio" && crossedThisTick > 0 && lastCrossedSpec) {
            if (activeBar !== lastCrossedSpec.bar || !accompaniment.isActive) {
              activeBar = lastCrossedSpec.bar;
              accompaniment.scheduleSwitch(barChordsFor(lastCrossedSpec.bar), lastCrossedWhen, lastCrossedSpec.bar);
            }
          }
        }
      }
      if (enabled && player.mode === "webaudio" && accompaniment.isActive) {
        accompaniment.pump(player.currentTime);
      }
    },
    onReset(w) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;
      lastFlyoverNote = null;
      activeBar = null;
      goalSounded = false;
      hitIndices.clear();
      flownIndices.clear();
      skippedIndices.clear();
      const snap = w.checkpoint === MARKER.start ? void 0 : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        progress = snap.progress;
        for (const h of snap.hit) hitIndices.add(h);
        for (const f of snap.flown) flownIndices.add(f);
        for (const s of snap.skipped) skippedIndices.add(s);
      } else {
        progress = -1;
      }
      clock.reset();
      accompaniment.reset();
      player.stopAll();
    },
    drawCloud(ctx, art, obj, x, y) {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return false;
      const spriteArt = art;
      const noteIdx = mainRowToNote.get(rowIndex);
      if (noteIdx !== void 0) {
        const spec = score.notes[noteIdx];
        if (!spec) return false;
        const visual = colorForSongNote(spec.solfege, spec.midi);
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, visual.rgb);
        return true;
      }
      if (nonMainRows.has(rowIndex) && obj.type === OBJECT.platform) {
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, NEUTRAL_CLOUD_COLOR.rgb);
        return true;
      }
      return false;
    },
    drawFront(ctx, _art, _w, camera) {
      if (popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS;
        const sx = p.x * SX;
        const sy = (p.y - camera) * SY - t * 44;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },
    onClear() {
      accompaniment.suspend();
      builtReplay = buildSongReplay(score, getPlayedIndices());
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec);
      }
    },
    stepClear(elapsedMs) {
      if (!isMusicEnabled()) {
        if (scheduler.playing) scheduler.stop();
        return;
      }
      scheduler.step(elapsedMs);
    },
    drawClear(ctx, art) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled(), art);
    },
    touchClear(x, y) {
      if (!builtReplay) return false;
      const action = replayActionAt(x, y, scheduler.playing);
      if (action === "skip") {
        scheduler.skip();
        return true;
      }
      if (action === "replay") {
        if (isMusicEnabled()) scheduler.restart();
        return true;
      }
      return false;
    },
    onAudioStop() {
      scheduler.stop();
      accompaniment.suspend();
      clock.suspend();
      player.stopAll();
    },
    onAudioResume() {
      accompaniment.suspend();
      handleAudioResume(player, clock);
    }
  };
  return mod;
}

// minigame/src/side4/ladderPlay.ts
function extractLevelVerticalBounds(rows) {
  let startY = 0;
  let goalY = Infinity;
  let minY = Infinity;
  for (const [, y, type, param] of rows) {
    if (type === OBJECT.platform && param === MARKER.start) startY = y;
    if (param === MARKER.goal && y < goalY) goalY = y;
    if (y < minY) minY = y;
  }
  if (!Number.isFinite(goalY)) goalY = minY;
  return { startY, goalY };
}
var DESIGN_WIDTH2 = 768;
var DESIGN_HEIGHT2 = 1024;
var SX2 = DESIGN_WIDTH2 / VIEW;
var SY2 = DESIGN_HEIGHT2 / VIEW;
var POPUP_LIFE_TICKS2 = 22;
function createLadderPlayMod(world, level, player, isMusicEnabled) {
  var _a, _b, _c, _d, _e;
  const { startY, goalY } = extractLevelVerticalBounds(level.rows);
  const meta = (_a = level.side4) != null ? _a : {};
  const layerYs = (_b = meta.layerYs) != null ? _b : [];
  const layerColors = (_c = meta.layerColors) != null ? _c : [];
  const layerCount = (_d = meta.layerCount) != null ? _d : layerYs.length;
  const rowToLayer = /* @__PURE__ */ new Map();
  for (const entry of (_e = meta.clouds) != null ? _e : []) {
    rowToLayer.set(entry.row, entry.layer);
  }
  let goalLayer = layerCount;
  for (let i = 0; i < level.rows.length; i++) {
    if (level.rows[i][3] === MARKER.goal) {
      const gl = rowToLayer.get(i);
      if (gl !== void 0 && gl < goalLayer) goalLayer = gl;
    }
  }
  const music = new LadderMusicState(layerCount, goalLayer);
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  const recorded = [];
  const checkpointSnapshots = /* @__PURE__ */ new Map();
  const popups = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay = null;
  let doubleJumpedSinceLastLand = false;
  let lastLandTick = null;
  let comboCount = 0;
  let comboIndices = [];
  let flyoverActive = false;
  let flyoverLayer = -1;
  let lastFlownLayer = null;
  let goalSounded = false;
  const pushRecorded = (entry) => {
    if (recorded.length >= MAX_RECORDED_NOTES * 2) {
      recorded.shift();
      comboIndices = comboIndices.map((i) => i - 1).filter((i) => i >= 0);
    }
    recorded.push(entry);
    return recorded.length - 1;
  };
  const playOutcomeAudio = (outcome, baseDelaySec) => {
    let noteDelay = baseDelaySec;
    if (outcome.passingMidi !== null) {
      player.playNote({ midi: outcome.passingMidi, db: PASSING_NOTE_DB, delaySec: baseDelaySec });
      noteDelay = baseDelaySec + PASSING_NOTE_SEC;
    }
    player.playNote({ midi: outcome.midi, db: outcome.melodyDb, delaySec: noteDelay });
    if (outcome.octaveDouble) {
      player.playNote({
        midi: outcome.octaveDouble.midi,
        db: outcome.octaveDouble.db,
        delaySec: noteDelay
      });
    }
    if (outcome.chordChanged) {
      player.playChord(outcome.chord.voicing, outcome.accompDb, noteDelay);
    }
  };
  const recordOutcome = (tick, outcome, isFlyover, isGoal = false) => {
    var _a2, _b2, _c2;
    const layer = (_a2 = outcome.layer) != null ? _a2 : 0;
    const round = (_b2 = outcome.round) != null ? _b2 : 0;
    const slot = (_c2 = outcome.slot) != null ? _c2 : 0;
    if (outcome.passingMidi !== null) {
      pushRecorded({
        tick,
        layer,
        round,
        slot,
        midi: outcome.passingMidi,
        db: PASSING_NOTE_DB,
        chordName: outcome.chord.name,
        isPassing: true,
        label: cMajorSolfege(outcome.passingMidi),
        color: colorForLadderNote(outcome.passingMidi).hex
      });
    }
    if (isFlyover) {
      comboCount = 0;
      comboIndices = [];
      pushRecorded({
        tick,
        layer,
        round,
        slot,
        midi: outcome.midi,
        db: outcome.melodyDb,
        chordName: outcome.chord.name,
        isFlyover: true,
        isFinale: layer >= goalLayer - 3 && layer < goalLayer,
        label: outcome.solfege,
        color: outcome.color.hex
      });
      return;
    }
    const dtTicks = lastLandTick === null ? null : tick - lastLandTick;
    const noteIdx = pushRecorded({
      tick,
      layer,
      round,
      slot,
      midi: outcome.midi,
      db: outcome.melodyDb,
      chordName: outcome.chord.name,
      isCombo: false,
      isFinale: !isGoal && layer >= goalLayer - 3 && layer < goalLayer,
      isGoal,
      label: outcome.solfege,
      color: outcome.color.hex
    });
    if (dtTicks !== null && dtTicks <= LADDER_COMBO_MAX_TICKS) {
      comboCount++;
      comboIndices.push(noteIdx);
      if (comboCount >= LADDER_COMBO_MIN_STREAK) {
        for (const ci of comboIndices) {
          if (recorded[ci]) recorded[ci].isCombo = true;
        }
      }
    } else {
      comboCount = 0;
      comboIndices = [noteIdx];
    }
    lastLandTick = tick;
  };
  const handleGoalLanding = (w, popupX, popupY) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    lastFlownLayer = null;
    const outcome = music.landGoal(doubleJumpedSinceLastLand);
    doubleJumpedSinceLastLand = false;
    popups.push({ text: outcome.solfege, x: popupX, y: popupY, color: outcome.color.hex, age: 0 });
    if (isMusicEnabled()) {
      replaceLandingJump(w.sounds, true);
      playOutcomeAudio(outcome, 0);
    }
    recordOutcome(w.tick, outcome, false, true);
  };
  const snapshotCheckpoint = (obj) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          recordLen: recorded.length,
          music: music.snapshot(),
          lastLandTick,
          comboCount,
          comboIndices: [...comboIndices]
        });
      }
    }
  };
  const mod = {
    music,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    layerCount,
    layerYs,
    getLayerForRow: (rowIndex) => rowToLayer.get(rowIndex),
    isFlyoverActive: () => flyoverActive,
    getComboCount: () => comboCount,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      flyoverActive = false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return;
      if (obj.param === MARKER.goal) {
        handleGoalLanding(w, obj.x + 12, obj.y - 4);
        return;
      }
      const layer = rowToLayer.get(rowIndex);
      if (layer === void 0) return;
      if (layer === lastFlownLayer) {
        lastFlownLayer = null;
        doubleJumpedSinceLastLand = false;
        if (isMusicEnabled()) replaceLandingJump(w.sounds, true);
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverLayer = layer;
        }
        snapshotCheckpoint(obj);
        return;
      }
      lastFlownLayer = null;
      const outcome = music.landLayer(layer, doubleJumpedSinceLastLand);
      doubleJumpedSinceLastLand = false;
      popups.push({ text: outcome.solfege, x: obj.x + 12, y: obj.y - 4, color: outcome.color.hex, age: 0 });
      if (isMusicEnabled()) {
        replaceLandingJump(w.sounds, true);
        playOutcomeAudio(outcome, 0);
      }
      recordOutcome(w.tick, outcome, false);
      if (obj.type === OBJECT.spring) {
        flyoverActive = true;
        flyoverLayer = layer;
      }
      snapshotCheckpoint(obj);
    },
    stepAfter(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS2) popups.splice(i, 1);
      }
      if (w.sounds.includes("double_jump")) {
        doubleJumpedSinceLastLand = true;
      }
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w, w.player.x, w.player.y - 8);
        return;
      }
      if (!flyoverActive) return;
      if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
        flyoverActive = false;
        return;
      }
      let crossedThisTick = 0;
      const enabled = isMusicEnabled();
      while (flyoverLayer + 1 < goalLayer && flyoverLayer + 1 < layerYs.length) {
        const nextLayer = flyoverLayer + 1;
        const nextY = layerYs[nextLayer];
        if (w.player.y >= nextY) break;
        flyoverLayer = nextLayer;
        lastFlownLayer = nextLayer;
        const outcome = music.landLayer(nextLayer, false);
        popups.push({ text: outcome.solfege, x: w.player.x, y: nextY - 4, color: outcome.color.hex, age: 0 });
        if (enabled) {
          playOutcomeAudio(outcome, crossedThisTick * SPRING_FLYOVER_STAGGER_SEC);
        }
        recordOutcome(w.tick, outcome, true);
        crossedThisTick++;
      }
    },
    onReset(w) {
      syncObjectMap(w);
      popups.length = 0;
      doubleJumpedSinceLastLand = false;
      flyoverActive = false;
      flyoverLayer = -1;
      lastFlownLayer = null;
      goalSounded = false;
      const snap = w.checkpoint === MARKER.start ? void 0 : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        music.restore(snap.music);
        lastLandTick = snap.lastLandTick;
        comboCount = snap.comboCount;
        comboIndices = [...snap.comboIndices];
        if (recorded.length > snap.recordLen) recorded.length = snap.recordLen;
      } else {
        music.restore();
        lastLandTick = null;
        comboCount = 0;
        comboIndices = [];
        recorded.length = 0;
      }
      player.stopAll();
    },
    drawCloud(ctx, art, obj, x, y) {
      var _a2;
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return false;
      const layer = rowToLayer.get(rowIndex);
      if (layer === void 0) return false;
      const rgb = (_a2 = layerColors[layer]) != null ? _a2 : music.noteForLayer(layer).color.rgb;
      art.sprite(ctx, "plat_normal", x, y, void 0, void 0, rgb);
      return true;
    },
    drawFront(ctx, _art, _w, camera) {
      if (popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS2;
        const sx = p.x * SX2;
        const sy = (p.y - camera) * SY2 - t * 44;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },
    onClear() {
      builtReplay = buildLadderReplay(recorded);
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec, {
          fadeInSec: builtReplay.fadeInSec,
          bassEvents: builtReplay.bassEvents
        });
      }
    },
    stepClear(elapsedMs) {
      if (!isMusicEnabled()) {
        if (scheduler.playing) scheduler.stop();
        return;
      }
      scheduler.step(elapsedMs);
    },
    drawClear(ctx, art) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled(), art);
    },
    touchClear(x, y) {
      if (!builtReplay) return false;
      const action = replayActionAt(x, y, scheduler.playing);
      if (action === "skip") {
        scheduler.skip();
        return true;
      }
      if (action === "replay") {
        if (isMusicEnabled()) scheduler.restart();
        return true;
      }
      return false;
    },
    onAudioStop() {
      scheduler.stop();
      player.stopAll();
    }
  };
  return mod;
}

// minigame/src/side4/index.ts
var version = MUSIC_ENGINE_VERSION;
var SAMPLE_DIR = "subpkg_side4/samples";
var sharedPlayer = null;
var sharedHost = null;
var musicEnabledFn = () => true;
function getPlayer(host) {
  var _a;
  const activeHost = (_a = host != null ? host : sharedHost) != null ? _a : createWxMusicHost();
  sharedHost = activeHost;
  if (!sharedPlayer) {
    sharedPlayer = new CloudMusicPlayer(activeHost, {
      sampleDir: SAMPLE_DIR,
      isMusicEnabled: () => musicEnabledFn()
    });
    void sharedPlayer.preload();
  }
  return { player: sharedPlayer, host: activeHost };
}
function bossClass(_level) {
  return null;
}
function attach(world, level, context, host, preloadedScore) {
  var _a;
  musicEnabledFn = (_a = context == null ? void 0 : context.isMusicEnabled) != null ? _a : (() => true);
  const { player, host: activeHost } = getPlayer(host);
  const meta = level.side4;
  if ((meta == null ? void 0 : meta.song) && Array.isArray(meta.mainPathRows)) {
    const score = preloadedScore != null ? preloadedScore : loadSongScore(meta.song, activeHost);
    world.sideMod = createSongPlayMod(world, level, player, () => musicEnabledFn(), score);
  } else {
    world.sideMod = createLadderPlayMod(world, level, player, () => musicEnabledFn());
  }
}
function dispose() {
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
