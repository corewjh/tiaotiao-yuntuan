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
  CLOUD_BREATH_AMPLITUDE: () => CLOUD_BREATH_AMPLITUDE,
  CLOUD_FLASH_SEC: () => CLOUD_FLASH_SEC,
  CloudBeatVisuals: () => CloudBeatVisuals,
  CloudMusicPlayer: () => CloudMusicPlayer,
  DEBUG_PANEL_UI: () => DEBUG_PANEL_UI,
  FALLBACK_POOL_SIZE: () => FALLBACK_POOL_SIZE,
  GRID_SNAP_TOLERANCE_SEC: () => GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC: () => HALF_BEAT_SEC,
  LADDER_LAYER_MERGE_Y: () => LADDER_LAYER_MERGE_Y,
  LiveAccompaniment: () => LiveAccompaniment,
  MAX_DEFER_SLOTS: () => MAX_DEFER_SLOTS,
  MUSE_DEGREE_COLORS: () => MUSE_DEGREE_COLORS,
  MUSE_MAX_MIDI_A6: () => MUSE_MAX_MIDI_A6,
  MUSE_MAX_MIDI_C6: () => MUSE_MAX_MIDI_C6,
  MUSE_OCTAVE_SEGMENTS: () => MUSE_OCTAVE_SEGMENTS,
  MUSIC_BOX_16TH_SEC: () => MUSIC_BOX_16TH_SEC,
  MUSIC_BOX_32ND_SEC: () => MUSIC_BOX_32ND_SEC,
  MUSIC_BOX_BANDS: () => MUSIC_BOX_BANDS,
  MUSIC_BOX_BEAT_SEC: () => MUSIC_BOX_BEAT_SEC,
  MUSIC_BOX_BGM_ATTEN_DB: () => MUSIC_BOX_BGM_ATTEN_DB,
  MUSIC_BOX_BPM: () => MUSIC_BOX_BPM,
  MUSIC_BOX_CLEAR_UI: () => MUSIC_BOX_CLEAR_UI,
  MUSIC_BOX_DELAY_FEEDBACK: () => MUSIC_BOX_DELAY_FEEDBACK,
  MUSIC_BOX_DELAY_SEC: () => MUSIC_BOX_DELAY_SEC,
  MUSIC_BOX_DELAY_WET_DB: () => MUSIC_BOX_DELAY_WET_DB,
  MUSIC_BOX_DRONE_DB: () => MUSIC_BOX_DRONE_DB,
  MUSIC_BOX_DRONE_MIDIS: () => MUSIC_BOX_DRONE_MIDIS,
  MUSIC_BOX_EIGHTH_SEC: () => MUSIC_BOX_EIGHTH_SEC,
  MUSIC_BOX_ENDING_CHORD: () => MUSIC_BOX_ENDING_CHORD,
  MUSIC_BOX_LAYER_ROOT_DB: () => MUSIC_BOX_LAYER_ROOT_DB,
  MUSIC_BOX_LAYER_ROOT_MIDI: () => MUSIC_BOX_LAYER_ROOT_MIDI,
  MUSIC_BOX_LIVE_MASTER_DB: () => MUSIC_BOX_LIVE_MASTER_DB,
  MUSIC_BOX_ON_BEAT_TOLERANCE_SEC: () => MUSIC_BOX_ON_BEAT_TOLERANCE_SEC,
  MUSIC_BOX_PAD_VOICING: () => MUSIC_BOX_PAD_VOICING,
  MUSIC_BOX_PENTATONIC: () => MUSIC_BOX_PENTATONIC,
  MUSIC_BOX_PENTATONIC_MUSE: () => MUSIC_BOX_PENTATONIC_MUSE,
  MUSIC_BOX_REPEAT_MIN_DB: () => MUSIC_BOX_REPEAT_MIN_DB,
  MUSIC_BOX_REPEAT_STEP_DB: () => MUSIC_BOX_REPEAT_STEP_DB,
  MUSIC_BOX_SONG_CHORDS: () => MUSIC_BOX_SONG_CHORDS,
  MUSIC_BOX_SONG_MASTER_DB: () => MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_NOTES: () => MUSIC_BOX_SONG_MAX_NOTES,
  MUSIC_BOX_SONG_MAX_SEC: () => MUSIC_BOX_SONG_MAX_SEC,
  MUSIC_BOX_SONG_PAD_DB: () => MUSIC_BOX_SONG_PAD_DB,
  MUSIC_BOX_SONG_PASS_GAP_SLOTS: () => MUSIC_BOX_SONG_PASS_GAP_SLOTS,
  MUSIC_BOX_SONG_SLOTS_PER_BAR: () => MUSIC_BOX_SONG_SLOTS_PER_BAR,
  MUSIC_BOX_SONG_VANISH_DB: () => MUSIC_BOX_SONG_VANISH_DB,
  MUSIC_BOX_SONG_VANISH_DURATION_SEC: () => MUSIC_BOX_SONG_VANISH_DURATION_SEC,
  MUSIC_BOX_SPRING_ARP_COUNT: () => MUSIC_BOX_SPRING_ARP_COUNT,
  MUSIC_BOX_SPRING_STAGGER_SEC: () => MUSIC_BOX_SPRING_STAGGER_SEC,
  MUSIC_BOX_THIRD_DB: () => MUSIC_BOX_THIRD_DB,
  MUSIC_BOX_VANISH_DB: () => MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC: () => MUSIC_BOX_VANISH_DURATION_SEC,
  MusicBoxClearUi: () => MusicBoxClearUi,
  MusicBoxDebugPanel: () => MusicBoxDebugPanel,
  NEUTRAL_CLOUD_COLOR: () => NEUTRAL_CLOUD_COLOR,
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  ON_BEAT_TOLERANCE_SEC: () => ON_BEAT_TOLERANCE_SEC,
  PENTATONIC_PCS: () => PENTATONIC_PCS,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SKIPPED_NOTE_STROKE: () => SKIPPED_NOTE_STROKE,
  SLOT_CRESCENDO_ARP_DB: () => SLOT_CRESCENDO_ARP_DB,
  SLOT_CRESCENDO_ROOT_DB: () => SLOT_CRESCENDO_ROOT_DB,
  SLOT_CYCLE_LENGTH: () => SLOT_CYCLE_LENGTH,
  SLOT_PROGRESSION: () => SLOT_PROGRESSION,
  SLOT_SEQUENCE: () => SLOT_SEQUENCE,
  SONG_CHORDS: () => SONG_CHORDS,
  SONG_SKIP_THRESHOLD: () => SONG_SKIP_THRESHOLD,
  SPRING_FLYOVER_STAGGER_SEC: () => SPRING_FLYOVER_STAGGER_SEC,
  assignMuseCloudDegrees: () => assignMuseCloudDegrees,
  attach: () => attach,
  barBeatVoice: () => barBeatVoice,
  bossClass: () => bossClass,
  buildMusicBoxSong: () => buildMusicBoxSong,
  buildRecordedReplay: () => buildRecordedReplay,
  buildSongReplay: () => buildSongReplay,
  cMajorSolfege: () => cMajorSolfege,
  chordArpNotes: () => chordArpNotes,
  chordTonesInRange: () => chordTonesInRange,
  cloudBreathScale: () => cloudBreathScale,
  colorForLadderNote: () => colorForLadderNote,
  colorForMusicBoxRow: () => colorForMusicBoxRow,
  colorForSongNote: () => colorForSongNote,
  computeMusicBoxSnap: () => computeMusicBoxSnap,
  createDefaultMusicBoxSettings: () => createDefaultMusicBoxSettings,
  createLadderPlayMod: () => createLadderPlayMod,
  createMusicBoxPlayMod: () => createMusicBoxPlayMod,
  createSongPlayMod: () => createSongPlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  debugSwitchOptionRect: () => debugSwitchOptionRect,
  describeMusicBoxPitch: () => describeMusicBoxPitch,
  dispose: () => dispose,
  extractLevelVerticalBounds: () => extractLevelVerticalBounds,
  formatMelodyLogEntry: () => formatMelodyLogEntry,
  handleAudioResume: () => handleAudioResume,
  hashRowToPentatonicDegree: () => hashRowToPentatonicDegree,
  highestChordRootInRange: () => highestChordRootInRange,
  isMusicBoxOnBeat: () => isMusicBoxOnBeat,
  isPentatonicInRange: () => isPentatonicInRange,
  isPentatonicPc: () => isPentatonicPc,
  loadSongScore: () => loadSongScore,
  midiToName: () => midiToName,
  museColorForDegree: () => museColorForDegree,
  museColorForMidi: () => museColorForMidi,
  musicBoxPhaseStatusText: () => musicBoxPhaseStatusText,
  musicBoxUnitsToMeters: () => musicBoxUnitsToMeters,
  nameToMidi: () => nameToMidi,
  onBeatOctaveDouble: () => onBeatOctaveDouble,
  parseChordVoicing: () => parseChordVoicing,
  pickAvoidanceChordTone: () => pickAvoidanceChordTone,
  pickRepeatChordTone: () => pickRepeatChordTone,
  pitchBarHeightPx: () => pitchBarHeightPx,
  replaceLandingJump: () => replaceLandingJump,
  resetMusicBoxSessionSettings: () => resetMusicBoxSessionSettings,
  resolveChordVoicing: () => resolveChordVoicing,
  resolveGoalSlotNote: () => resolveGoalSlotNote,
  resolveMusicBoxClearPhase: () => resolveMusicBoxClearPhase,
  resolveMusicBoxPitch: () => resolveMusicBoxPitch,
  resolveMusicBoxPlaybackCursor: () => resolveMusicBoxPlaybackCursor,
  resolveMusicBoxRepeat: () => resolveMusicBoxRepeat,
  resolvePentatonicThird: () => resolvePentatonicThird,
  resolveSample: () => resolveSample,
  resolveSlotNote: () => resolveSlotNote,
  resolveSpringArpeggio: () => resolveSpringArpeggio,
  slotAccompanimentLevels: () => slotAccompanimentLevels,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/music/types.ts
function createPlayDropCounts() {
  return { total: 0, noSample: 0, musicOff: 0, fallback: 0, other: 0 };
}
function recordPlayDrop(counts, reason) {
  counts.total++;
  if (reason === "no_sample") counts.noSample++;
  else if (reason === "music_off") counts.musicOff++;
  else if (reason === "fallback") counts.fallback++;
  else counts.other++;
}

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
    this.lastFailureReason = null;
    this.fallbackStolenCount = 0;
    this.buffers = /* @__PURE__ */ new Map();
    this.activeSources = /* @__PURE__ */ new Map();
    this.droneSources = [];
    this.voices = [];
    this.clickBuffer = null;
    this.delayBus = null;
    this.delayEnabled = false;
    this.droneDesired = null;
    this.recorder = null;
    this.cancelRecorder = null;
    this.preloadPromise = null;
    this.serial = 0;
    this.disposed = false;
    var _a, _b, _c;
    this.host = host;
    this.sampleDir = options.sampleDir;
    this.isMusicEnabled = options.isMusicEnabled;
    this.currentMasterDb = (_a = options.masterDb) != null ? _a : -3.5;
    let ctx = null;
    try {
      ctx = (_c = (_b = host.createWebAudioContext) == null ? void 0 : _b.call(host)) != null ? _c : null;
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
  get masterDb() {
    return this.currentMasterDb;
  }
  /** Adjusts WebAudio master gain headroom in dB (e.g. matching 403 end-of-run song peak to BGM). */
  setMasterDb(db) {
    var _a, _b;
    this.currentMasterDb = db;
    if (this.masterGain && this.webCtx) {
      const linear = dbToGain(db);
      this.masterGain.gain.value = linear;
      (_b = (_a = this.masterGain.gain).setValueAtTime) == null ? void 0 : _b.call(_a, linear, this.webCtx.currentTime);
    }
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
    this.preloadPromise = Promise.all(jobs).then(() => {
      if (this.droneDesired && !this.disposed) {
        this.startDroneVoices(this.droneDesired.midis, this.droneDesired.db);
      }
      return this.buffers.size;
    });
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
  scheduleWebVoice(buffer, when, db, startRate, endRate, glissandoSec, accompaniment, durationSec = 0, fadeOutSec = 0.04, sustain = false, sendToDelay) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const ctx = this.webCtx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (sustain && durationSec > 0) {
      source.loop = true;
    }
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
    if (durationSec > 0) {
      const fade = Math.min(Math.max(0.01, fadeOutSec), durationSec * 0.5);
      const fadeStart = when + Math.max(0, durationSec - fade);
      (_d = (_c = gain.gain).setValueAtTime) == null ? void 0 : _d.call(_c, linear, fadeStart);
      (_f = (_e = gain.gain).linearRampToValueAtTime) == null ? void 0 : _f.call(_e, 1e-4, when + durationSec);
    }
    source.connect(gain);
    gain.connect((_g = this.masterGain) != null ? _g : ctx.destination);
    const routeDelay = sendToDelay !== void 0 ? sendToDelay : !accompaniment;
    if (routeDelay && this.delayEnabled && this.delayBus) {
      gain.connect(this.delayBus.input);
    }
    this.activeSources.set(source, { when, accompaniment });
    source.onended = () => {
      var _a2, _b2;
      this.activeSources.delete(source);
      (_a2 = source.disconnect) == null ? void 0 : _a2.call(source);
      (_b2 = gain.disconnect) == null ? void 0 : _b2.call(gain);
    };
    source.start(when);
    if (durationSec > 0) {
      try {
        (_h = source.stop) == null ? void 0 : _h.call(source, when + durationSec + 0.01);
      } catch {
      }
    }
  }
  /**
   * Configures a DelayNode feedback echo bus (no ConvolverNode; DEV_SPEC M3.4f Chunk 28 #6).
   * Returns false if the host WebAudio context lacks createDelay.
   */
  setDelayEffect(options) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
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
    const delaySec = Math.max(0.02, Math.min(1.5, (_a = options.delaySec) != null ? _a : 0.388));
    const feedback = Math.max(0, Math.min(0.85, (_b = options.feedback) != null ? _b : 0.25));
    const wetLinear = dbToGain((_c = options.wetDb) != null ? _c : -12);
    if (!this.delayBus) {
      const input = ctx.createGain();
      const delay = createDelay.call(ctx, 2);
      const fb = ctx.createGain();
      const wet = ctx.createGain();
      input.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect((_d = this.masterGain) != null ? _d : ctx.destination);
      this.delayBus = { input, delay, feedback: fb, wet };
    }
    const now = ctx.currentTime;
    this.delayBus.delay.delayTime.value = delaySec;
    (_f = (_e = this.delayBus.delay.delayTime).setValueAtTime) == null ? void 0 : _f.call(_e, delaySec, now);
    this.delayBus.feedback.gain.value = feedback;
    (_h = (_g = this.delayBus.feedback.gain).setValueAtTime) == null ? void 0 : _h.call(_g, feedback, now);
    this.delayBus.wet.gain.value = wetLinear;
    (_j = (_i = this.delayBus.wet.gain).setValueAtTime) == null ? void 0 : _j.call(_i, wetLinear, now);
    this.delayEnabled = true;
    return true;
  }
  stopDroneVoices() {
    var _a, _b, _c, _d, _e, _f;
    for (const entry of this.droneSources) {
      try {
        (_b = (_a = entry.source).stop) == null ? void 0 : _b.call(_a, 0);
      } catch {
      }
      try {
        (_d = (_c = entry.source).disconnect) == null ? void 0 : _d.call(_c);
      } catch {
      }
      try {
        (_f = (_e = entry.gain).disconnect) == null ? void 0 : _f.call(_e);
      } catch {
      }
    }
    this.droneSources.length = 0;
  }
  startDroneVoices(midis, db) {
    var _a, _b, _c, _d;
    this.stopDroneVoices();
    if (this.disposed || this.mode !== "webaudio" || !this.webCtx || !this.isMusicEnabled()) return false;
    const ctx = this.webCtx;
    if (ctx.state === "suspended") void ((_a = ctx.resume) == null ? void 0 : _a.call(ctx));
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
      (_c = (_b = gain.gain).setValueAtTime) == null ? void 0 : _c.call(_b, linear, now);
      source.connect(gain);
      gain.connect((_d = this.masterGain) != null ? _d : ctx.destination);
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
  setDronePad(enabled, midis = [48, 55], db = -18) {
    if (!enabled) {
      this.droneDesired = null;
      this.stopDroneVoices();
      return false;
    }
    this.droneDesired = { midis: [...midis], db };
    return this.startDroneVoices(midis, db);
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
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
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
    const db = (_a = options.db) != null ? _a : 0;
    const accompaniment = Boolean(options.accompaniment);
    if (this.mode === "webaudio" && this.webCtx) {
      if (this.webCtx.state === "suspended") void ((_c = (_b = this.webCtx).resume) == null ? void 0 : _c.call(_b));
      const picked = this.pickBuffer(options.midi);
      if (!picked) {
        this.lastFailureReason = "no_sample";
        return false;
      }
      const when = options.whenSec !== void 0 ? Math.max(this.webCtx.currentTime, options.whenSec) : this.webCtx.currentTime + Math.max(0, (_d = options.delaySec) != null ? _d : 0);
      const endRate = Math.pow(2, (options.midi - picked.sampleMidi) / 12);
      const gliss = (_e = options.glissandoSemitones) != null ? _e : 0;
      const startRate = gliss !== 0 ? Math.pow(2, (options.midi + gliss - picked.sampleMidi) / 12) : endRate;
      const glissSec = gliss !== 0 ? (_f = options.glissandoSec) != null ? _f : 0.09 : 0;
      try {
        this.scheduleWebVoice(
          picked.buffer,
          when,
          db,
          startRate,
          endRate,
          glissSec,
          accompaniment,
          (_g = options.durationSec) != null ? _g : 0,
          (_h = options.fadeOutSec) != null ? _h : 0.04,
          Boolean(options.sustain),
          options.sendToDelay
        );
        if (options.reverb) {
          for (const tap of REVERB_TAPS) {
            this.scheduleWebVoice(
              picked.buffer,
              when + tap.delaySec,
              db + tap.db,
              endRate,
              endRate,
              0,
              accompaniment,
              0,
              0.04,
              false,
              false
            );
          }
        }
      } catch {
        this.lastFailureReason = "other";
        return false;
      }
      (_i = this.recorder) == null ? void 0 : _i.call(this, {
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
    try {
      const { path } = resolveSample(this.sampleDir, options.midi);
      const voice = (_k = (_j = this.voices.find((v) => !v.busy && v.audio.src === path)) != null ? _j : this.voices.find((v) => !v.busy)) != null ? _k : this.voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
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
    (_m = this.recorder) == null ? void 0 : _m.call(this, {
      timeSec: (_l = options.whenSec) != null ? _l : Date.now() / 1e3,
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
    this.stopDroneVoices();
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
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    if (this.disposed) return;
    this.disposed = true;
    this.recorder = null;
    this.cancelRecorder = null;
    this.clickBuffer = null;
    this.droneDesired = null;
    this.delayEnabled = false;
    if (this.delayBus) {
      try {
        (_b = (_a = this.delayBus.input).disconnect) == null ? void 0 : _b.call(_a);
      } catch {
      }
      try {
        (_d = (_c = this.delayBus.delay).disconnect) == null ? void 0 : _d.call(_c);
      } catch {
      }
      try {
        (_f = (_e = this.delayBus.feedback).disconnect) == null ? void 0 : _f.call(_e);
      } catch {
      }
      try {
        (_h = (_g = this.delayBus.wet).disconnect) == null ? void 0 : _h.call(_g);
      } catch {
      }
      this.delayBus = null;
    }
    this.stopAll();
    this.buffers.clear();
    for (const voice of this.voices) {
      try {
        (_j = (_i = voice.audio).destroy) == null ? void 0 : _j.call(_i);
      } catch {
      }
    }
    this.voices.length = 0;
    try {
      void ((_l = (_k = this.webCtx) == null ? void 0 : _k.close) == null ? void 0 : _l.call(_k));
    } catch {
    }
  }
};

// minigame/src/music/replay.ts
var REPLAY_BPM = 100;
var REPLAY_BEAT_SEC = 60 / REPLAY_BPM;
var MAX_REPLAY_SEC = 30;
var TRUNCATED_FADE_IN_SEC = 1.5;
function buildRecordedReplay(records, options = {}) {
  var _a, _b;
  const title = (_a = options.title) != null ? _a : "\u4F60\u7684\u6F14\u594F";
  const subtitle = options.subtitle;
  if (records.length === 0) {
    return { notes: [], bassEvents: [], totalSec: 0, fadeInSec: 0, title, subtitle };
  }
  const tailSec = Math.max(0.3, (_b = options.tailSec) != null ? _b : REPLAY_BEAT_SEC);
  const sorted = [...records].sort((a, b) => a.timeSec - b.timeSec);
  const firstSec = sorted[0].timeSec;
  const lastSec = sorted[sorted.length - 1].timeSec;
  const rawTotal = lastSec - firstSec + tailSec;
  const truncated = rawTotal > MAX_REPLAY_SEC;
  const windowStart = truncated ? lastSec + tailSec - MAX_REPLAY_SEC : firstSec;
  const totalSec = truncated ? MAX_REPLAY_SEC : rawTotal;
  const fadeInSec = truncated ? TRUNCATED_FADE_IN_SEC : Math.min(0.3, totalSec * 0.15);
  const notes = [];
  const bassEvents = [];
  for (const rec of sorted) {
    if (rec.timeSec < windowStart - 1e-6) continue;
    const timeSec = Math.max(0, rec.timeSec - windowStart);
    if (rec.accompaniment) {
      bassEvents.push({
        timeSec,
        midi: rec.midi,
        db: rec.db,
        role: rec.midi < 60 ? "root" : "fifth",
        chord: ""
      });
    } else {
      notes.push({
        timeSec,
        durationSec: 0.3,
        midi: rec.midi,
        db: rec.db,
        reverb: rec.reverb,
        hit: true,
        label: rec.label,
        color: rec.color
      });
    }
  }
  return { notes, bassEvents, totalSec, fadeInSec, title, subtitle };
}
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
  const compact = label.length > 2;
  const iconX = compact ? rect.x + 22 : cx - 34;
  const textX = compact ? cx + 14 : cx + 16;
  if (kind === "replay") drawLoopIcon(ctx, iconX, cy);
  else drawSkipIcon(ctx, iconX, cy);
  ctx.save();
  ctx.font = compact ? "bold 22px sans-serif" : "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.strokeText(label, textX, cy);
  ctx.fillStyle = REPLAY_INK;
  ctx.fillText(label, textX, cy);
  ctx.restore();
}
function drawReplayOverlay(ctx, scheduler, meta, musicEnabled, art) {
  var _a, _b, _c;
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
  drawReplayButton(ctx, art, replayRect, (_c = meta.replayLabel) != null ? _c : "\u91CD\u542C", "replay");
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
    this.padEvents = [];
    this.totalSec = 0;
    this.elapsedSec = 0;
    this.playing = false;
    this.finished = false;
    this.cursor = 0;
    this.bassCursor = 0;
    this.padCursor = 0;
    this.fadeInSec = 0;
    this.accompanimentDb = ACCOMP_DB;
    this.onDrop = null;
    this.player = player;
  }
  start(notes, totalSec, options = {}) {
    var _a, _b, _c, _d, _e;
    this.player.stopAll();
    this.notes = notes;
    this.bassEvents = (_a = options.bassEvents) != null ? _a : [];
    this.padEvents = (_b = options.padEvents) != null ? _b : [];
    this.totalSec = Math.max(0, totalSec);
    this.fadeInSec = Math.max(0, (_c = options.fadeInSec) != null ? _c : 0);
    this.accompanimentDb = (_d = options.accompanimentDb) != null ? _d : ACCOMP_DB;
    this.onDrop = (_e = options.onDrop) != null ? _e : null;
    this.elapsedSec = 0;
    this.cursor = 0;
    this.bassCursor = 0;
    this.padCursor = 0;
    this.finished = notes.length === 0 || this.totalSec === 0;
    this.playing = !this.finished;
    if (this.playing) this.flush();
  }
  restart() {
    var _a;
    this.start(this.notes, this.totalSec, {
      fadeInSec: this.fadeInSec,
      accompanimentDb: this.accompanimentDb,
      bassEvents: this.bassEvents,
      padEvents: this.padEvents,
      onDrop: (_a = this.onDrop) != null ? _a : void 0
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
  step(elapsedMs) {
    if (!this.playing) return;
    const dt = Math.max(0, elapsedMs) / 1e3;
    this.elapsedSec = Math.min(this.totalSec, this.elapsedSec + dt);
    this.flush();
    if (this.elapsedSec >= this.totalSec && this.cursor >= this.notes.length && this.bassCursor >= this.bassEvents.length && this.padCursor >= this.padEvents.length) {
      this.playing = false;
      this.finished = true;
    }
  }
  reportIfDropped(ok) {
    var _a;
    if (!ok && this.onDrop) {
      this.onDrop((_a = this.player.lastFailureReason) != null ? _a : "other");
    }
  }
  flush() {
    var _a, _b, _c;
    const lookahead = this.player.mode === "webaudio" ? REPLAY_LOOKAHEAD_SEC : 0;
    const horizon = this.elapsedSec + lookahead;
    while (this.cursor < this.notes.length && this.notes[this.cursor].timeSec <= horizon) {
      const note = this.notes[this.cursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, note.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && note.timeSec < this.fadeInSec ? -9 * (1 - note.timeSec / this.fadeInSec) : 0;
      if (!note.rest && note.hit !== false) {
        this.reportIfDropped(this.player.playNote({
          midi: note.midi,
          db: note.db + fadeDb,
          delaySec,
          reverb: note.reverb,
          durationSec: note.short ? (_a = note.shortDurationSec) != null ? _a : 0.18 : void 0,
          fadeOutSec: note.fadeOutSec,
          sendToDelay: note.sendToDelay
        }));
        if (note.click && this.player.mode === "webaudio") {
          this.player.playClick(this.player.currentTime + delaySec);
        }
        if (note.octaveDouble) {
          this.reportIfDropped(this.player.playNote({
            midi: note.octaveDouble.midi,
            db: note.octaveDouble.db + fadeDb,
            delaySec,
            reverb: note.reverb
          }));
        }
        if (note.harmony) {
          this.reportIfDropped(this.player.playNote({
            midi: note.harmony.midi,
            db: note.harmony.db + fadeDb,
            delaySec,
            reverb: note.reverb,
            accompaniment: true,
            durationSec: note.short ? (_b = note.shortDurationSec) != null ? _b : 0.18 : void 0,
            fadeOutSec: note.fadeOutSec,
            sendToDelay: note.sendToDelay
          }));
        }
      }
      if (note.chord && note.chord.length > 0) {
        const chordDb = ((_c = note.chordDb) != null ? _c : this.accompanimentDb) + fadeDb;
        if (note.short && note.shortDurationSec) {
          for (const midi of note.chord) {
            this.reportIfDropped(this.player.playNote({
              midi,
              db: chordDb,
              delaySec,
              accompaniment: true,
              durationSec: note.shortDurationSec,
              fadeOutSec: note.fadeOutSec,
              sendToDelay: note.sendToDelay
            }));
          }
        } else {
          for (const midi of note.chord) {
            this.reportIfDropped(this.player.playNote({
              midi,
              db: chordDb,
              delaySec,
              accompaniment: true,
              sendToDelay: note.sendToDelay
            }));
          }
        }
      }
    }
    while (this.bassCursor < this.bassEvents.length && this.bassEvents[this.bassCursor].timeSec <= horizon) {
      const bass = this.bassEvents[this.bassCursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, bass.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && bass.timeSec < this.fadeInSec ? -9 * (1 - bass.timeSec / this.fadeInSec) : 0;
      this.reportIfDropped(this.player.playNote({
        midi: bass.midi,
        db: bass.db + fadeDb,
        delaySec,
        accompaniment: true
      }));
    }
    while (this.padCursor < this.padEvents.length && this.padEvents[this.padCursor].timeSec <= horizon) {
      const pad = this.padEvents[this.padCursor++];
      const delaySec = this.player.mode === "webaudio" ? Math.max(0, pad.timeSec - this.elapsedSec) : 0;
      const fadeDb = this.fadeInSec > 0 && pad.timeSec < this.fadeInSec ? -9 * (1 - pad.timeSec / this.fadeInSec) : 0;
      for (const midi of pad.midis) {
        this.reportIfDropped(this.player.playNote({
          midi,
          db: pad.db + fadeDb,
          delaySec,
          accompaniment: true,
          durationSec: pad.durationSec,
          fadeOutSec: 0.25,
          sustain: true,
          sendToDelay: false
        }));
      }
    }
  }
};

// minigame/src/music/ladder.ts
var LADDER_LAYER_MERGE_Y = 12;
var SLOT_PROGRESSION = [["C"], ["Am"], ["F"], ["G"]];
var SLOT_SEQUENCE = [
  0,
  1,
  2,
  3,
  2,
  3,
  4,
  5,
  4,
  5,
  6,
  5,
  4,
  3,
  2,
  1
];
var SLOT_CYCLE_LENGTH = SLOT_SEQUENCE.length;
var SLOT_CRESCENDO_ROOT_DB = -6;
var SLOT_CRESCENDO_ARP_DB = -9;
function colorForLadderNote(midi) {
  const solfege = cMajorSolfege(midi);
  if (midi >= SAMPLE_MAX_MIDI && solfege === "do") {
    const [r, g, b] = [255, 188, 194];
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    return { rgb: [r, g, b], hex, luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  }
  return colorForSongNote(solfege, midi);
}
function chordTonesInRange(chordName, minMidi = SAMPLE_MIN_MIDI, maxMidi = SAMPLE_MAX_MIDI) {
  const pcs = resolveChordVoicing(chordName).pcs;
  const tones = [];
  for (let midi = minMidi; midi <= maxMidi; midi++) {
    if (pcs.includes((midi % 12 + 12) % 12)) tones.push(midi);
  }
  return tones;
}
function highestChordRootInRange(chordName, minMidi = SAMPLE_MIN_MIDI, maxMidi = SAMPLE_MAX_MIDI) {
  var _a;
  const rootPc = (_a = resolveChordVoicing(chordName).pcs[0]) != null ? _a : 0;
  for (let midi = maxMidi; midi >= minMidi; midi--) {
    if ((midi % 12 + 12) % 12 === rootPc) return midi;
  }
  return maxMidi;
}
function slotAccompanimentLevels(round, isGoal = false) {
  if (isGoal || round >= 2) {
    return { rootDb: SLOT_CRESCENDO_ROOT_DB, arpDb: SLOT_CRESCENDO_ARP_DB };
  }
  return { rootDb: ACCOMP_ROOT_DB, arpDb: ACCOMP_ARP_DB };
}
function resolveSlotNote(landingIndex, chordName) {
  var _a;
  const safeIdx = Math.max(0, Math.floor(landingIndex));
  const round = Math.floor(safeIdx / SLOT_CYCLE_LENGTH);
  const slot = safeIdx % SLOT_CYCLE_LENGTH;
  const r = SLOT_SEQUENCE[slot];
  const tones = chordTonesInRange(chordName);
  const midi = (_a = tones[Math.min(r, tones.length - 1)]) != null ? _a : SAMPLE_MIN_MIDI;
  const octaveDouble = round >= 1 && midi + 12 <= SAMPLE_MAX_MIDI ? { midi: midi + 12, db: OCTAVE_DOUBLE_DB } : null;
  return {
    landingIndex: safeIdx,
    round,
    slot,
    r,
    chord: chordName,
    midi,
    solfege: cMajorSolfege(midi),
    color: colorForLadderNote(midi),
    melodyDb: 0,
    octaveDouble,
    levels: slotAccompanimentLevels(round, false)
  };
}
function resolveGoalSlotNote(chordName) {
  const midi = highestChordRootInRange(chordName);
  const doubleMidi = midi + 12 <= SAMPLE_MAX_MIDI ? midi + 12 : midi - 12;
  return {
    chord: chordName,
    midi,
    solfege: cMajorSolfege(midi),
    color: colorForLadderNote(midi),
    melodyDb: ACCENT_DB,
    octaveDouble: { midi: doubleMidi, db: OCTAVE_DOUBLE_DB },
    levels: slotAccompanimentLevels(0, true)
  };
}

// minigame/src/music/musicBox.ts
var PENTATONIC_PCS = [0, 2, 4, 7, 9];
var MUSIC_BOX_PENTATONIC = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
var MUSIC_BOX_PENTATONIC_MUSE = [
  60,
  62,
  64,
  67,
  69,
  // Group 4: C4 D4 E4 G4 A4
  72,
  74,
  76,
  79,
  81,
  // Group 5: C5 D5 E5 G5 A5
  84,
  86,
  88,
  91,
  93
  // Group 6: C6 D6 E6 G6 A6
];
var MUSE_MAX_MIDI_A6 = 93;
var MUSE_MAX_MIDI_C6 = SAMPLE_MAX_MIDI;
var MUSE_OCTAVE_SEGMENTS = [4, 5, 6];
var MUSIC_BOX_BANDS = [
  [60, 62, 64, 67, 69],
  // Seg 1: C4–A4
  [72, 74, 76, 79, 81],
  // Seg 2: C5–A5
  [76, 79, 81, 84]
  // Seg 3: E5–C6
];
var MODE_C_BANDS = [
  [60, 62, 64, 67, 69],
  [72, 74, 76, 79, 81],
  [84, 74, 76, 79, 81]
];
var PENTATONIC_SOLFEGE = ["do", "re", "mi", "sol", "la"];
var MUSE_DEGREE_COLORS = [
  { degree: 0, noteLetter: "C", solfege: "do", colorName: "\u5929\u84DD", rgb: [94, 184, 248], hex: "#5eb8f8" },
  { degree: 1, noteLetter: "D", solfege: "re", colorName: "\u8584\u8377\u7EFF", rgb: [96, 214, 168], hex: "#60d6a8" },
  { degree: 2, noteLetter: "E", solfege: "mi", colorName: "\u6696\u9EC4", rgb: [248, 212, 92], hex: "#f8d45c" },
  { degree: 3, noteLetter: "G", solfege: "sol", colorName: "\u6A59", rgb: [248, 152, 74], hex: "#f8984a" },
  { degree: 4, noteLetter: "A", solfege: "la", colorName: "\u7C89", rgb: [244, 130, 178], hex: "#f482b2" }
];
var MUSIC_BOX_BPM = 116;
var MUSIC_BOX_BEAT_SEC = 60 / MUSIC_BOX_BPM;
var MUSIC_BOX_EIGHTH_SEC = MUSIC_BOX_BEAT_SEC / 2;
var MUSIC_BOX_16TH_SEC = MUSIC_BOX_BEAT_SEC / 4;
var MUSIC_BOX_32ND_SEC = MUSIC_BOX_BEAT_SEC / 8;
var MUSIC_BOX_ON_BEAT_TOLERANCE_SEC = 0.04;
var MUSIC_BOX_THIRD_DB = -6;
var MUSIC_BOX_VANISH_DURATION_SEC = 0.12;
var MUSIC_BOX_VANISH_FADE_SEC = 0.04;
var MUSIC_BOX_VANISH_ONBEAT_FADE_SEC = 0.07;
var MUSIC_BOX_VANISH_DB = -6;
var MUSIC_BOX_SONG_VANISH_DURATION_SEC = 0.18;
var MUSIC_BOX_SONG_VANISH_FADE_SEC = 0.06;
var MUSIC_BOX_SONG_VANISH_DB = -3;
var MUSIC_BOX_SPRING_ARP_COUNT = 4;
var MUSIC_BOX_SPRING_STAGGER_SEC = 0.07;
var MUSIC_BOX_SPRING_JUMP_HEIGHT = 104;
var MUSIC_BOX_REPEAT_STEP_DB = -3;
var MUSIC_BOX_REPEAT_MIN_DB = -12;
var MUSIC_BOX_BGM_BASE_VOL = 0.55;
var MUSIC_BOX_BGM_ATTEN_DB = -12;
var MUSIC_BOX_DRONE_MIDIS = [48];
var MUSIC_BOX_DRONE_DB = -18;
var MUSIC_BOX_LAYER_ROOT_MIDI = 48;
var MUSIC_BOX_LAYER_ROOT_DB = -15;
var MUSIC_BOX_LAYER_ROOT_DURATION_SEC = 0.22;
var MUSIC_BOX_DELAY_SEC = MUSIC_BOX_BEAT_SEC * 0.75;
var MUSIC_BOX_DELAY_FEEDBACK = 0.25;
var MUSIC_BOX_DELAY_WET_DB = -12;
function createDefaultMusicBoxSettings() {
  return {
    pitchMode: "M",
    octaveCap: "A6",
    snapMode: "16th",
    bgmMode: "mute",
    droneEnabled: true,
    echoEnabled: true,
    ivBassMode: "F"
  };
}
function maxMidiForCap(cap) {
  return cap === "C6" ? MUSE_MAX_MIDI_C6 : MUSE_MAX_MIDI_A6;
}
function pentatonicPoolForCap(cap) {
  return cap === "C6" ? MUSIC_BOX_PENTATONIC : MUSIC_BOX_PENTATONIC_MUSE;
}
function isPentatonicPc(midi) {
  const pc = (Math.round(midi) % 12 + 12) % 12;
  return PENTATONIC_PCS.includes(pc);
}
function isPentatonicInRange(midi, maxMidi = SAMPLE_MAX_MIDI) {
  return midi >= SAMPLE_MIN_MIDI && midi <= maxMidi && isPentatonicPc(midi);
}
function resolveMusicBoxProgress(y, startY, goalY) {
  const span = Math.max(1, startY - goalY);
  return Math.max(0, Math.min(1, (startY - y) / span));
}
function resolveMusicBoxSegment(progress) {
  if (progress < 1 / 3) return 0;
  if (progress < 2 / 3) return 1;
  return 2;
}
function hashRowToPentatonicDegree(rowIndex) {
  let h = (rowIndex + 1) * 2654435761;
  h = (h >>> 16 ^ h) * 73244475;
  h = h >>> 16 ^ h;
  return (h % 5 + 5) % 5;
}
function assignMuseCloudDegrees(rows) {
  const clouds = [];
  for (let i = 0; i < rows.length; i++) {
    const type = rows[i][2];
    if (type === 0 || type === 1 || type === 3) {
      clouds.push({ rowIndex: i, x: rows[i][0], y: rows[i][1] });
    }
  }
  clouds.sort((a, b) => b.y - a.y || a.x - b.x || a.rowIndex - b.rowIndex);
  const map = /* @__PURE__ */ new Map();
  let prevDeg = -1;
  for (const c of clouds) {
    let deg = hashRowToPentatonicDegree(c.rowIndex);
    if (deg === prevDeg) deg = (deg + 1) % 5;
    map.set(c.rowIndex, deg);
    prevDeg = deg;
  }
  return map;
}
function museColorForDegree(degree) {
  return MUSE_DEGREE_COLORS[(degree % 5 + 5) % 5];
}
function pentatonicDegreeForMidi(midi) {
  const pc = (Math.round(midi) % 12 + 12) % 12;
  const idx = PENTATONIC_PCS.indexOf(pc);
  return idx >= 0 ? idx : 0;
}
function museColorForMidi(midi) {
  return museColorForDegree(pentatonicDegreeForMidi(midi));
}
function museMidiForDegreeAndOctave(degree, octave, cap = "A6") {
  const deg = (degree % 5 + 5) % 5;
  let midi = (octave + 1) * 12 + PENTATONIC_PCS[deg];
  const maxMidi = maxMidiForCap(cap);
  while (midi > maxMidi) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}
function resolvePentatonicThird(midi, cap = "A6") {
  const pc = (Math.round(midi) % 12 + 12) % 12;
  const delta = pc === 0 ? 4 : pc === 2 ? 5 : pc === 4 ? 3 : pc === 7 ? 5 : pc === 9 ? 3 : 4;
  let third = midi + delta;
  const maxMidi = maxMidiForCap(cap);
  while (third > maxMidi) third -= 12;
  while (third < SAMPLE_MIN_MIDI) third += 12;
  return third;
}
function resolveMusicBoxPitch(params) {
  var _a, _b;
  const viewWidth = (_a = params.viewWidth) != null ? _a : 128;
  const cap = (_b = params.octaveCap) != null ? _b : "A6";
  const progress = resolveMusicBoxProgress(params.y, params.startY, params.goalY);
  const seg = resolveMusicBoxSegment(progress);
  if (params.mode === "M") {
    const deg = params.fixedDegree !== void 0 ? params.fixedDegree : hashRowToPentatonicDegree(params.rowIndex);
    const octave = MUSE_OCTAVE_SEGMENTS[seg];
    return museMidiForDegreeAndOctave(deg, octave, cap);
  }
  if (params.mode === "B") {
    const idx = Math.min(
      MUSIC_BOX_PENTATONIC.length - 1,
      Math.floor(progress * MUSIC_BOX_PENTATONIC.length)
    );
    return MUSIC_BOX_PENTATONIC[idx];
  }
  if (params.mode === "C") {
    const deg = hashRowToPentatonicDegree(params.rowIndex);
    return MODE_C_BANDS[seg][deg];
  }
  const band = MUSIC_BOX_BANDS[seg];
  const xNorm = Math.max(0, Math.min(1, params.x / Math.max(1, viewWidth)));
  const bin = Math.min(band.length - 1, Math.floor(xNorm * band.length));
  return band[bin];
}
function musicBoxSolfege(midi) {
  const pc = (Math.round(midi) % 12 + 12) % 12;
  switch (pc) {
    case 0:
      return "do";
    case 2:
      return "re";
    case 4:
      return "mi";
    case 7:
      return "sol";
    case 9:
      return "la";
    default:
      return "do";
  }
}
function colorForMusicBoxRow(rowIndex, y, startY, goalY) {
  const progress = resolveMusicBoxProgress(y, startY, goalY);
  const seg = resolveMusicBoxSegment(progress);
  const deg = hashRowToPentatonicDegree(rowIndex);
  const midi = MODE_C_BANDS[seg][deg];
  return colorForSongNote(PENTATONIC_SOLFEGE[deg], midi);
}
function resolveMusicBoxRepeat(baseMidi, repeatStreak, cap = "C6") {
  if (repeatStreak <= 0) return { midi: baseMidi, dbDelta: 0 };
  const dbDelta = Math.max(MUSIC_BOX_REPEAT_MIN_DB, MUSIC_BOX_REPEAT_STEP_DB * repeatStreak);
  if (repeatStreak % 2 === 0) return { midi: baseMidi, dbDelta };
  const maxMidi = maxMidiForCap(cap);
  const pool = pentatonicPoolForCap(cap);
  const exactFifth = baseMidi + 7;
  if (isPentatonicInRange(exactFifth, maxMidi)) return { midi: exactFifth, dbDelta };
  const idx = pool.indexOf(baseMidi);
  if (idx >= 0 && idx + 3 < pool.length) {
    return { midi: pool[idx + 3], dbDelta };
  }
  const lowerIdx = Math.max(0, (idx >= 0 ? idx : 0) - 2);
  return { midi: pool[lowerIdx], dbDelta };
}
function resolveSpringArpeggio(baseMidi, cap = "C6", apexOctave) {
  const pool = pentatonicPoolForCap(cap);
  let startIdx = pool.indexOf(baseMidi);
  if (startIdx < 0) {
    startIdx = 0;
    let best = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const dist = Math.abs(pool[i] - baseMidi);
      if (dist < best) {
        best = dist;
        startIdx = i;
      }
    }
  }
  let endIdx = Math.min(pool.length - 1, startIdx + MUSIC_BOX_SPRING_ARP_COUNT - 1);
  if (apexOctave !== void 0) {
    const maxMidi = maxMidiForCap(cap);
    const apexMinMidi = Math.min(maxMidi, (apexOctave + 1) * 12);
    const apexFirstIdx = pool.findIndex((m) => m >= apexMinMidi);
    if (apexFirstIdx > endIdx) {
      endIdx = apexFirstIdx;
    }
  }
  const span = endIdx - startIdx;
  if (span < MUSIC_BOX_SPRING_ARP_COUNT - 1) {
    return pool.slice(startIdx, endIdx + 1);
  }
  const out = [];
  for (let k = 0; k < MUSIC_BOX_SPRING_ARP_COUNT; k++) {
    const idx = k === MUSIC_BOX_SPRING_ARP_COUNT - 1 ? endIdx : startIdx + Math.round(k * span / (MUSIC_BOX_SPRING_ARP_COUNT - 1));
    if (out.length === 0 || pool[idx] > out[out.length - 1]) {
      out.push(pool[idx]);
    }
  }
  return out;
}
function computeMusicBoxSnap(nowSec, anchorSec, snapMode) {
  if (snapMode === "off") return { whenSec: nowSec, delaySec: 0, gridSec: 0 };
  const gridSec = snapMode === "32nd" ? MUSIC_BOX_32ND_SEC : MUSIC_BOX_16TH_SEC;
  const steps = Math.ceil((nowSec - anchorSec - 1e-9) / gridSec);
  const whenSec = Math.max(nowSec, anchorSec + Math.max(0, steps) * gridSec);
  return { whenSec, delaySec: Math.max(0, whenSec - nowSec), gridSec };
}
function isMusicBoxOnBeat(nowSec, anchorSec) {
  const nearestStep = Math.round((nowSec - anchorSec) / MUSIC_BOX_16TH_SEC);
  const nearestGrid = anchorSec + nearestStep * MUSIC_BOX_16TH_SEC;
  return Math.abs(nowSec - nearestGrid) <= MUSIC_BOX_ON_BEAT_TOLERANCE_SEC + 1e-9;
}
function describeMusicBoxPitch(midi) {
  const full = midiToName(midi);
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(full);
  return {
    noteName: full,
    octave: match ? Number(match[2]) : 4
  };
}
var MUSIC_BOX_SONG_SLOTS_PER_BAR = 8;
var MUSIC_BOX_SONG_MAX_NOTES = 104;
var MUSIC_BOX_SONG_MAX_SEC = 60;
var MUSIC_BOX_SONG_PASS_GAP_SLOTS = 2;
var MUSIC_BOX_SONG_PAD_DB = -18;
var MUSIC_BOX_SONG_CHORDS = ["C", "Am", "F", "G"];
var MUSIC_BOX_ENDING_CHORD = [60, 64, 67, 72];
var MUSIC_BOX_ENDING_TAIL_SLOTS = 8;
var MUSIC_BOX_ENDING_FADE_DURATION_SEC = 1.6;
var MUSIC_BOX_ENDING_FADE_TAIL_SEC = 0.9;
var MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK = 0.42;
var MUSIC_BOX_SONG_ENDING_DELAY_WET_DB = -9;
var MUSIC_BOX_LIVE_MASTER_DB = -3.5;
var MUSIC_BOX_SONG_MASTER_DB = -6;
var MUSIC_BOX_BASS_VOICING = {
  C: { root: 48, fifth: 55 },
  // C3, G3 (low octave)
  Am: { root: 57, fifth: 52 },
  // A3, E3 (low octave)
  F: { root: 53, fifth: 48 },
  // F3, C3 (low octave, Muse IV bass default)
  G: { root: 55, fifth: 50 }
  // G3, D3 (low octave)
};
var MUSIC_BOX_BASS_VOICING_IV_A = {
  C: { root: 48, fifth: 55 },
  // C3, G3
  Am: { root: 57, fifth: 52 },
  // A3, E3
  F: { root: 57, fifth: 52 },
  // A3, E3 (all-pentatonic IV bass debug toggle)
  G: { root: 55, fifth: 50 }
  // G3, D3
};
var MUSIC_BOX_PAD_VOICING = {
  C: [48, 55],
  // C3, G3
  Am: [45, 52],
  // A2, E3
  F: [45, 52],
  // A2, E3 (pentatonic only!)
  G: [43, 50]
  // G2, D3
};
function buildMusicBoxSong(recorded, options = {}) {
  var _a, _b;
  const ivBassMode = (_a = options.ivBassMode) != null ? _a : "F";
  const octaveCap = (_b = options.octaveCap) != null ? _b : "A6";
  const bassTable = ivBassMode === "A" ? MUSIC_BOX_BASS_VOICING_IV_A : MUSIC_BOX_BASS_VOICING;
  const sourceNoteCount = recorded.length;
  const truncated = sourceNoteCount > MUSIC_BOX_SONG_MAX_NOTES;
  const slice = truncated ? recorded.slice(sourceNoteCount - MUSIC_BOX_SONG_MAX_NOTES) : recorded;
  const eighthSec = MUSIC_BOX_EIGHTH_SEC;
  const passCount = slice.length > 0 ? 2 : 0;
  const pass1DurationSec = slice.length * eighthSec;
  const passGapSec = slice.length > 0 ? MUSIC_BOX_SONG_PASS_GAP_SLOTS * eighthSec : 0;
  const pass2StartSec = pass1DurationSec + passGapSec;
  const notes = [];
  const bassEvents = [];
  const padEvents = [];
  const barChords = [];
  const pass1Notes = [];
  for (let pass = 1; pass <= passCount; pass++) {
    const passNum = pass;
    const passOffsetSec = pass === 1 ? 0 : pass2StartSec;
    const passEndSec = passOffsetSec + pass1DurationSec;
    for (let i = 0; i < slice.length; i++) {
      const rec = slice[i];
      const barIndex = Math.floor(i / MUSIC_BOX_SONG_SLOTS_PER_BAR);
      const slotInBar = i % MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const chordName = MUSIC_BOX_SONG_CHORDS[barIndex % MUSIC_BOX_SONG_CHORDS.length];
      const timeSec = passOffsetSec + i * eighthSec;
      if (slotInBar === 0) {
        if (pass === 1) barChords.push(chordName);
        bassEvents.push({
          timeSec,
          midi: bassTable[chordName].root,
          db: ACCOMP_ROOT_DB,
          role: "root",
          chord: chordName,
          pass: passNum
        });
        const remainingInPass = Math.max(eighthSec, passEndSec - timeSec);
        const padDurationSec = Math.min(MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec, remainingInPass);
        padEvents.push({
          timeSec,
          durationSec: padDurationSec,
          midis: MUSIC_BOX_PAD_VOICING[chordName],
          db: MUSIC_BOX_SONG_PAD_DB,
          chord: chordName,
          pass: passNum
        });
      } else if (slotInBar === 4) {
        bassEvents.push({
          timeSec,
          midi: bassTable[chordName].fifth,
          db: ACCOMP_ARP_DB,
          role: "fifth",
          chord: chordName,
          pass: passNum
        });
      }
      const solfege = musicBoxSolfege(rec.midi);
      const color = museColorForMidi(rec.midi).hex;
      const isDownbeat = slotInBar === 0;
      const db = isDownbeat ? ACCENT_DB : rec.short ? MUSIC_BOX_SONG_VANISH_DB : 0;
      const addThird = isDownbeat || pass === 2;
      const thirdDb = (rec.short && !isDownbeat ? MUSIC_BOX_SONG_VANISH_DB : 0) + MUSIC_BOX_THIRD_DB;
      const harmony = addThird ? { midi: resolvePentatonicThird(rec.midi, octaveCap), db: thirdDb } : null;
      notes.push({
        timeSec,
        durationSec: eighthSec,
        midi: rec.midi,
        db,
        reverb: true,
        label: solfege,
        color,
        hit: true,
        short: rec.short,
        shortDurationSec: rec.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : void 0,
        fadeOutSec: rec.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : void 0,
        click: rec.short ? true : void 0,
        harmony,
        pass: passNum,
        sourceIndex: i
      });
      if (pass === 1) {
        pass1Notes.push({
          index: i,
          midi: rec.midi,
          noteName: rec.noteName,
          octave: rec.octave,
          color,
          cloudKind: rec.cloudKind,
          short: rec.short,
          onBeat: Boolean(rec.onBeat),
          heightUnits: rec.heightUnits,
          timeSec,
          pass2TimeSec: pass2StartSec + i * eighthSec
        });
      }
    }
  }
  const endingTimeSec = passCount > 0 ? pass2StartSec + pass1DurationSec : 0;
  notes.push({
    timeSec: endingTimeSec,
    durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec,
    midi: MUSIC_BOX_ENDING_CHORD[3],
    // C5 top voice
    db: 0,
    reverb: true,
    label: "do",
    color: museColorForMidi(MUSIC_BOX_ENDING_CHORD[3]).hex,
    hit: true,
    short: true,
    shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
    fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
    chord: MUSIC_BOX_ENDING_CHORD.slice(0, 3),
    // C4, E4, G4
    chordDb: -3,
    sendToDelay: true
  });
  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec;
  const fadeInSec = truncated ? 1 : 0;
  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount,
    pass1DurationSec,
    passGapSec,
    pass2StartSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec,
    title: "\u97F3\u4E50\u76D2\u6210\u66F2",
    subtitle: truncated ? `\u672B ${slice.length}/${sourceNoteCount} \u4E2A\u97F3` : `\u5171 ${slice.length} \u4E2A\u97F3`,
    replayLabel: "\u91CD\u64AD\u8FD9\u9996",
    bpm: MUSIC_BOX_BPM,
    eighthSec,
    barChords,
    endingChord: MUSIC_BOX_ENDING_CHORD,
    endingTimeSec,
    truncated,
    sourceNoteCount,
    melodyNoteCount: slice.length
  };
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

// minigame/src/side4/beatVisuals.ts
var CLOUD_BREATH_AMPLITUDE = 0.03;
var CLOUD_FLASH_SEC = 0.15;
function cloudBreathScale(clock, nowSec) {
  if (!clock.anchored) return 1;
  const phase = clock.beatPhase(nowSec);
  return 1 + CLOUD_BREATH_AMPLITUDE * Math.cos(2 * Math.PI * phase);
}
function onBeatOctaveDouble(midi, onBeat) {
  if (!onBeat || midi + 12 > SAMPLE_MAX_MIDI) return null;
  return { midi: midi + 12, db: OCTAVE_DOUBLE_DB };
}
var CloudBeatVisuals = class {
  constructor() {
    this.flashUntil = /* @__PURE__ */ new Map();
  }
  triggerFlash(obj, nowSec) {
    this.flashUntil.set(obj, nowSec + CLOUD_FLASH_SEC);
  }
  flashStrength(obj, nowSec) {
    const until = this.flashUntil.get(obj);
    if (until === void 0) return 0;
    const remaining = until - nowSec;
    if (remaining <= 0) {
      this.flashUntil.delete(obj);
      return 0;
    }
    return Math.min(1, remaining / CLOUD_FLASH_SEC);
  }
  isFlashing(obj, nowSec) {
    return this.flashStrength(obj, nowSec) > 0;
  }
  clear() {
    this.flashUntil.clear();
  }
  /** Draws a colored cloud with beat breathing (±3% scale) and optional ~150 ms white flash overlay. */
  drawColoredCloud(ctx, art, obj, x, y, rgb, clock, nowSec) {
    const scale = cloudBreathScale(clock, nowSec);
    const flash = this.flashStrength(obj, nowSec);
    ctx.save();
    ctx.translate(x, y);
    if (Math.abs(scale - 1) > 1e-6) ctx.scale(scale, scale);
    art.sprite(ctx, "plat_normal", 0, 0, void 0, void 0, rgb);
    if (flash > 0) {
      ctx.globalAlpha = Math.min(1, 0.85 * flash);
      art.sprite(ctx, "plat_normal", 0, 0, void 0, void 0, true);
    }
    ctx.restore();
  }
};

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
var ENDLESS = {
  spawnXs: [4, 28, 52, 76, 100],
  spawnX: 52,
  worldStep: 4500,
  worldCount: 8,
  seamRise: 68,
  seamRun: 60,
  spikeClearance: 62,
  spikeHorizontalPadding: 4,
  orbInterval: 1e3,
  orbOffset: 24,
  aheadPieces: 2,
  keepBelow: VIEW,
  lives: 1,
  unitsPerMeter: 10,
  unlockLevel: 3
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
  var _a, _b, _c;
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
  player.setRecorder(null);
  let tonicMidi = 65;
  try {
    tonicMidi = nameToMidi(`${score.key}4`);
  } catch {
    tonicMidi = 65;
  }
  let progress = -1;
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
  let lastFlyoverNote = null;
  let lastPlayedChord = null;
  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];
  const getPlayedIndices = () => /* @__PURE__ */ new Set([...hitIndices, ...flownIndices]);
  const handleGoalLanding = (w) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    lastFlyoverNote = null;
    if (isMusicEnabled()) {
      replaceLandingJump(w.sounds, true);
      player.playNote({ midi: tonicMidi, db: 0 });
    }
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
          if (enabled) replaceLandingJump(w.sounds, true);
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
            const layer = songNoteGain(spec.thickened, spec.midi);
            player.playNote({ midi: spec.midi, db: layer.melodyDb });
            if (layer.octaveDouble) {
              player.playNote({ midi: layer.octaveDouble.midi, db: layer.octaveDouble.db });
            }
            const chord = resolveChordVoicing(spec.chord);
            lastPlayedChord = spec.chord;
            player.playChord(chord.voicing, ACCOMP_DB);
          }
        } else if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          player.playNote({ midi, db: 0 });
        }
        snapshotCheckpoint(obj);
        return;
      }
      if (nonMainRows.has(rowIndex)) {
        lastFlyoverNote = null;
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
        }
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          player.playNote({ midi, db: ACCOMP_DB });
        }
      }
    },
    stepAfter(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w);
      }
      if (!flyoverActive) return;
      if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
        flyoverActive = false;
        return;
      }
      let crossedThisTick = 0;
      const enabled = isMusicEnabled();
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
          const delaySec = crossedThisTick * SPRING_FLYOVER_STAGGER_SEC;
          const layer = songNoteGain(spec.thickened, spec.midi);
          player.playNote({ midi: spec.midi, db: layer.melodyDb, delaySec });
          if (layer.octaveDouble) {
            player.playNote({ midi: layer.octaveDouble.midi, db: layer.octaveDouble.db, delaySec });
          }
          if (spec.chord !== lastPlayedChord) {
            lastPlayedChord = spec.chord;
            const chord = resolveChordVoicing(spec.chord);
            player.playChord(chord.voicing, ACCOMP_DB, delaySec);
          }
        }
        crossedThisTick++;
      }
    },
    onReset(w) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      flyoverActive = false;
      lastFlyoverNote = null;
      lastPlayedChord = null;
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
      player.setRecorder(null);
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
      player.stopAll();
    },
    onAudioResume() {
      player.resumeContext();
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
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  const clock = new BeatGridClock();
  const accompaniment = new LiveAccompaniment(player);
  const visuals = new CloudBeatVisuals();
  const recorded = [];
  const checkpointSnapshots = /* @__PURE__ */ new Map();
  const popups = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay = null;
  let landingCount = 0;
  let flyoverActive = false;
  let flyoverLayer = -1;
  let flyoverBaseWhen = null;
  let flyoverCount = 0;
  let lastFlownLayer = null;
  let goalSounded = false;
  const attachRecorder = () => {
    player.setRecorder(
      (note) => {
        recorded.push(note);
      },
      (fromSec) => {
        for (let i = recorded.length - 1; i >= 0; i--) {
          if (recorded[i].accompaniment && recorded[i].timeSec >= fromSec - 1e-9) {
            recorded.splice(i, 1);
          }
        }
      }
    );
  };
  attachRecorder();
  const fallbackChordFor = (idx) => SLOT_PROGRESSION[Math.floor(idx / 4) % SLOT_PROGRESSION.length][0];
  const triggerSlotAt = (popupX, popupY, whenSec, onBeat = false) => {
    var _a2;
    const idx = landingCount++;
    const chordName = player.mode === "webaudio" && whenSec !== void 0 ? accompaniment.getChordAt(whenSec) : fallbackChordFor(idx);
    const outcome = resolveSlotNote(idx, chordName);
    accompaniment.setLevels(outcome.levels.rootDb, outcome.levels.arpDb);
    popups.push({ text: outcome.solfege, x: popupX, y: popupY, color: outcome.color.hex, age: 0 });
    if (!isMusicEnabled()) return;
    player.playNote({
      midi: outcome.midi,
      db: outcome.melodyDb,
      whenSec,
      label: outcome.solfege,
      color: outcome.color.hex
    });
    const doubleVoice = (_a2 = outcome.octaveDouble) != null ? _a2 : onBeatOctaveDouble(outcome.midi, onBeat);
    if (doubleVoice) {
      player.playNote({
        midi: doubleVoice.midi,
        db: doubleVoice.db,
        whenSec
      });
    }
  };
  const handleGoalLanding = (w, popupX, popupY) => {
    if (goalSounded) return;
    goalSounded = true;
    flyoverActive = false;
    flyoverBaseWhen = null;
    flyoverCount = 0;
    lastFlownLayer = null;
    const enabled = isMusicEnabled();
    if (enabled) replaceLandingJump(w.sounds, true);
    if (player.mode === "fallback") {
      const goal2 = resolveGoalSlotNote(fallbackChordFor(landingCount));
      popups.push({ text: goal2.solfege, x: popupX, y: popupY, color: goal2.color.hex, age: 0 });
      if (enabled) {
        player.playNote({ midi: goal2.midi, db: goal2.melodyDb, label: goal2.solfege, color: goal2.color.hex });
      }
      return;
    }
    const now = player.currentTime;
    if (enabled) player.playClick(now);
    const q = clock.quantizeLanding(now);
    const whenSec = q.dropped ? now : q.whenSec;
    if (!accompaniment.isActive) {
      accompaniment.startProgression(SLOT_PROGRESSION, whenSec);
    }
    const chordName = accompaniment.getChordAt(whenSec);
    const goal = resolveGoalSlotNote(chordName);
    popups.push({ text: goal.solfege, x: popupX, y: popupY, color: goal.color.hex, age: 0 });
    if (enabled) {
      accompaniment.setLevels(goal.levels.rootDb, goal.levels.arpDb);
      player.playNote({
        midi: goal.midi,
        db: goal.melodyDb,
        whenSec,
        label: goal.solfege,
        color: goal.color.hex
      });
      player.playNote({
        midi: goal.octaveDouble.midi,
        db: goal.octaveDouble.db,
        whenSec
      });
      accompaniment.playClosingBar([chordName], whenSec);
      accompaniment.pump(now);
    }
  };
  const snapshotCheckpoint = (obj) => {
    if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
      if (!checkpointSnapshots.has(obj.param)) {
        checkpointSnapshots.set(obj.param, {
          landingCount,
          recordedLen: recorded.length
        });
      }
    }
  };
  const mod = {
    clock,
    accompaniment,
    visuals,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    layerCount,
    layerYs,
    getLandingCount: () => landingCount,
    getLayerForRow: (rowIndex) => rowToLayer.get(rowIndex),
    isFlyoverActive: () => flyoverActive,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      flyoverActive = false;
      flyoverBaseWhen = null;
      flyoverCount = 0;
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
        if (isMusicEnabled()) {
          replaceLandingJump(w.sounds, true);
          if (player.mode === "webaudio") player.playClick(player.currentTime);
        }
        if (obj.type === OBJECT.spring) {
          flyoverActive = true;
          flyoverLayer = layer;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        }
        snapshotCheckpoint(obj);
        return;
      }
      lastFlownLayer = null;
      const enabled = isMusicEnabled();
      if (enabled) replaceLandingJump(w.sounds, true);
      if (player.mode === "fallback") {
        triggerSlotAt(obj.x + 12, obj.y - 4);
      } else {
        const now = player.currentTime;
        const wasAnchored = clock.anchored;
        const onBeat = wasAnchored && clock.isOnBeat(now);
        if (enabled) player.playClick(now);
        const q = clock.quantizeLanding(now);
        if (!q.dropped) {
          if (onBeat) visuals.triggerFlash(obj, now);
          if (enabled && !accompaniment.isActive) {
            accompaniment.startProgression(SLOT_PROGRESSION, q.whenSec);
          }
          triggerSlotAt(obj.x + 12, obj.y - 4, q.whenSec, onBeat);
          if (enabled) accompaniment.pump(now);
        }
      }
      if (obj.type === OBJECT.spring) {
        flyoverActive = true;
        flyoverLayer = layer;
        flyoverBaseWhen = null;
        flyoverCount = 0;
      }
      snapshotCheckpoint(obj);
    },
    stepAfter(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS2) popups.splice(i, 1);
      }
      const enabled = isMusicEnabled();
      if (w.result === "finishing" && !goalSounded) {
        handleGoalLanding(w, w.player.x, w.player.y - 8);
      }
      if (flyoverActive) {
        if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt" || w.result !== "playing") {
          flyoverActive = false;
          flyoverBaseWhen = null;
          flyoverCount = 0;
        } else {
          const now = player.currentTime;
          while (flyoverLayer + 1 < goalLayer && flyoverLayer + 1 < layerYs.length) {
            const nextLayer = flyoverLayer + 1;
            const nextY = layerYs[nextLayer];
            if (w.player.y >= nextY) break;
            flyoverLayer = nextLayer;
            lastFlownLayer = nextLayer;
            if (player.mode === "fallback") {
              triggerSlotAt(w.player.x, nextY - 4);
            } else {
              if (flyoverBaseWhen === null) {
                flyoverBaseWhen = clock.quantizeSpringStart(now).whenSec;
                if (enabled && !accompaniment.isActive) {
                  accompaniment.startProgression(SLOT_PROGRESSION, flyoverBaseWhen);
                }
              }
              const whenSec = Math.max(now, flyoverBaseWhen + flyoverCount * SPRING_FLYOVER_STAGGER_SEC);
              triggerSlotAt(w.player.x, nextY - 4, whenSec);
              flyoverCount++;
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
      flyoverActive = false;
      flyoverLayer = -1;
      flyoverBaseWhen = null;
      flyoverCount = 0;
      lastFlownLayer = null;
      goalSounded = false;
      const snap = w.checkpoint === MARKER.start ? void 0 : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        landingCount = snap.landingCount;
        if (recorded.length > snap.recordedLen) recorded.length = snap.recordedLen;
      } else {
        landingCount = 0;
        recorded.length = 0;
      }
      clock.reset();
      accompaniment.reset();
      visuals.clear();
      attachRecorder();
      player.stopAll();
    },
    cloudHighlight(obj) {
      return visuals.isFlashing(obj, player.currentTime);
    },
    drawCloud(ctx, art, obj, x, y) {
      var _a2;
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return false;
      const layer = rowToLayer.get(rowIndex);
      if (layer === void 0) return false;
      const rgb = (_a2 = layerColors[layer]) != null ? _a2 : colorForLadderNote(60 + layer % 12).rgb;
      visuals.drawColoredCloud(ctx, art, obj, x, y, rgb, clock, player.currentTime);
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
      accompaniment.suspend();
      player.setRecorder(null);
      builtReplay = buildRecordedReplay(recorded);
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

// minigame/src/side4/musicBoxClearUi.ts
var MUSIC_BOX_CLEAR_UI = {
  // Panel 1: 成曲面板
  panel1: { x: 24, y: 14, w: 720, h: 634 },
  climbBar: { x: 44, y: 100, w: 680, h: 18 },
  pitchStrip: { x: 44, y: 130, w: 680, h: 192 },
  visibleBarsPerScreen: 9,
  pitchBarMinH: 32,
  pitchBarMaxH: 124,
  seqBox: { x: 44, y: 334, w: 680, h: 138 },
  seqUpBtn: { x: 644, y: 340, w: 34, h: 28 },
  seqDownBtn: { x: 684, y: 340, w: 34, h: 28 },
  seqNotesPerLine: 10,
  seqVisibleLines: 4,
  playBar: { x: 44, y: 508, w: 680, h: 18 },
  replayBtn: { x: 96, y: 556, w: 260, h: 64 },
  stopBtn: { x: 412, y: 556, w: 260, h: 64 },
  // Panel 2: 种类与音高面板 (collapsed bar directly below Panel 1; expanded sheet below pitch strip)
  panel2CollapsedBar: { x: 24, y: 660, w: 720, h: 56 },
  panel2ExpandedBox: { x: 24, y: 428, w: 720, h: 576 },
  panel2ExpandedHeader: { x: 24, y: 428, w: 720, h: 52 },
  logUpBtn: { x: 644, y: 718, w: 34, h: 28 },
  logDownBtn: { x: 684, y: 718, w: 34, h: 28 },
  logVisibleRows: 7,
  // Bottom pass-through buttons aligned 1:1 with menu.ts CLEAR_RETRY (center 230,780) & back_select (center 538,780)
  retryBtn: { x: 103, y: 734, w: 254, h: 92 },
  selectBtn: { x: 411, y: 734, w: 254, h: 92 }
};
var INK_DARK = "#171c44";
var INK_MUTED = "#55607a";
var PINK_ACTIVE = "#FF4F9A";
function musicBoxUnitsToMeters(units) {
  return Math.floor(Math.max(0, units) / ENDLESS.unitsPerMeter);
}
function musicBoxPhaseStatusText(phase) {
  switch (phase) {
    case "climbing":
      return "\u722C\u5347\u4E2D \xB7 \u6536\u96C6\u65CB\u5F8B\u97F3\u7B26";
    case "stopped":
      return "\u5DF2\u5230\u8FBE\u76EE\u6807\u9AD8\u5EA6 \xB7 \u5DF2\u505C\u4E0B";
    case "composing":
      return "\u5DF2\u5230\u8FBE\u76EE\u6807\u9AD8\u5EA6 \xB7 \u5DF2\u505C\u4E0B \xB7 \u6210\u66F2\u5408\u6210\u4E2D";
    case "playing":
      return "\u5DF2\u5230\u8FBE\u76EE\u6807\u9AD8\u5EA6 \xB7 \u5DF2\u505C\u4E0B \xB7 \u6210\u66F2\u64AD\u653E\u4E2D";
    case "finished":
      return "\u5DF2\u5230\u8FBE\u76EE\u6807\u9AD8\u5EA6 \xB7 \u5DF2\u505C\u4E0B \xB7 \u6210\u66F2\u64AD\u653E\u5B8C\u6210";
  }
}
function resolveMusicBoxClearPhase(song, scheduler) {
  if (!song) return "composing";
  if (scheduler.playing) return "playing";
  if (scheduler.finished) return "finished";
  return "stopped";
}
function pitchBarHeightPx(midi) {
  const span = Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI);
  const clamped = Math.max(SAMPLE_MIN_MIDI, Math.min(MUSE_MAX_MIDI_A6, midi));
  const t = (clamped - SAMPLE_MIN_MIDI) / span;
  return MUSIC_BOX_CLEAR_UI.pitchBarMinH + t * (MUSIC_BOX_CLEAR_UI.pitchBarMaxH - MUSIC_BOX_CLEAR_UI.pitchBarMinH);
}
function resolveMusicBoxPlaybackCursor(song, elapsedSec, finished) {
  const n = song.melodyNoteCount;
  if (n <= 0) {
    return { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, inGap: false, inEnding: true };
  }
  const t = Math.max(0, elapsedSec);
  if (finished || t >= song.endingTimeSec - 1e-9) {
    return { pass: 2, activeIndex: -1, playedCount: n, continuousIndex: n - 1, inGap: false, inEnding: true };
  }
  if (t < song.pass1DurationSec - 1e-9) {
    const rawIdx2 = t / song.eighthSec;
    const activeIndex2 = Math.max(0, Math.min(n - 1, Math.floor(rawIdx2 + 1e-9)));
    return {
      pass: 1,
      activeIndex: activeIndex2,
      playedCount: activeIndex2 + 1,
      continuousIndex: Math.min(n - 1, rawIdx2),
      inGap: false,
      inEnding: false
    };
  }
  if (t < song.pass2StartSec - 1e-9) {
    return { pass: 1, activeIndex: -1, playedCount: n, continuousIndex: n - 1, inGap: true, inEnding: false };
  }
  const p2Elapsed = Math.max(0, t - song.pass2StartSec);
  const rawIdx = p2Elapsed / song.eighthSec;
  const activeIndex = Math.max(0, Math.min(n - 1, Math.floor(rawIdx + 1e-9)));
  return {
    pass: 2,
    activeIndex,
    playedCount: activeIndex + 1,
    continuousIndex: Math.min(n - 1, rawIdx),
    inGap: false,
    inEnding: false
  };
}
function formatMelodyLogEntry(rec) {
  const meters = musicBoxUnitsToMeters(rec.heightUnits);
  const beatTag = rec.onBeat ? "\u8E29\u51C6\u8282\u62CD" : "\u672A\u8E29\u51C6";
  return `${rec.noteName}\uFF0C${meters} \u7C73\u5904 \xB7 ${beatTag}`;
}
function hitRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function drawSpiralIcon(ctx, cx, cy, radius, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const turns = 2.25;
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const r = radius * t;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}
function drawButton(ctx, r, label, fill, stroke, textColor, fontSize = 24) {
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
}
function buildSequenceLines(items) {
  if (items.length === 0) return ["\uFF08\u672C\u5C40\u672A\u6536\u96C6\u5230\u97F3\u7B26\uFF09"];
  const lines = [];
  const perLine = MUSIC_BOX_CLEAR_UI.seqNotesPerLine;
  for (let i = 0; i < items.length; i += perLine) {
    const chunk = items.slice(i, i + perLine).map((n) => n.noteName);
    const suffix = i + perLine < items.length ? " \xB7" : "";
    lines.push(chunk.join(" \xB7 ") + suffix);
  }
  return lines;
}
var MusicBoxClearUi = class {
  constructor() {
    this.panel2Expanded = false;
    this.seqScrollLine = 0;
    this.logScrollOffset = 0;
  }
  reset() {
    this.panel2Expanded = false;
    this.seqScrollLine = 0;
    this.logScrollOffset = 0;
  }
  snapshot(song, scheduler, stopHeightUnits, targetHeightUnits) {
    const phase = resolveMusicBoxClearPhase(song, scheduler);
    const stopHeightMeters = musicBoxUnitsToMeters(stopHeightUnits);
    const targetHeightMeters = Math.max(1, musicBoxUnitsToMeters(targetHeightUnits));
    const climbPercent = Math.min(100, Math.round(stopHeightMeters / targetHeightMeters * 100));
    const cursor = song ? resolveMusicBoxPlaybackCursor(song, scheduler.elapsedSec, scheduler.finished) : { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, inGap: false, inEnding: false };
    return {
      phase,
      statusText: musicBoxPhaseStatusText(phase),
      panel2Expanded: this.panel2Expanded,
      seqScrollLine: this.seqScrollLine,
      logScrollOffset: this.logScrollOffset,
      cursor,
      stopHeightMeters,
      targetHeightMeters,
      climbPercent
    };
  }
  touch(x, y, song, recordedNotes, actions) {
    if (!song) return false;
    if (this.panel2Expanded) {
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader)) {
        this.panel2Expanded = false;
        return true;
      }
      const maxLogScroll = Math.max(0, recordedNotes.length - MUSIC_BOX_CLEAR_UI.logVisibleRows);
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.logUpBtn)) {
        this.logScrollOffset = Math.max(0, this.logScrollOffset - 3);
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.logDownBtn)) {
        this.logScrollOffset = Math.min(maxLogScroll, this.logScrollOffset + 3);
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2ExpandedBox)) {
        if (y >= 776) {
          const midY = 885;
          if (y < midY) this.logScrollOffset = Math.max(0, this.logScrollOffset - 2);
          else this.logScrollOffset = Math.min(maxLogScroll, this.logScrollOffset + 2);
        }
        return true;
      }
    }
    if (!this.panel2Expanded && (hitRect(x, y, MUSIC_BOX_CLEAR_UI.retryBtn) || hitRect(x, y, MUSIC_BOX_CLEAR_UI.selectBtn))) {
      return false;
    }
    if (!this.panel2Expanded && hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel2CollapsedBar)) {
      this.panel2Expanded = true;
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.replayBtn)) {
      actions.restartSong();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.stopBtn)) {
      actions.stopSong();
      return true;
    }
    const seqLines = buildSequenceLines(song.pass1Notes);
    const maxSeqScroll = Math.max(0, seqLines.length - MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqUpBtn)) {
      this.seqScrollLine = Math.max(0, this.seqScrollLine - 2);
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqDownBtn)) {
      this.seqScrollLine = Math.min(maxSeqScroll, this.seqScrollLine + 2);
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.seqBox) && maxSeqScroll > 0) {
      const midY = MUSIC_BOX_CLEAR_UI.seqBox.y + MUSIC_BOX_CLEAR_UI.seqBox.h / 2;
      if (y < midY) this.seqScrollLine = Math.max(0, this.seqScrollLine - 1);
      else this.seqScrollLine = Math.min(maxSeqScroll, this.seqScrollLine + 1);
      return true;
    }
    return hitRect(x, y, MUSIC_BOX_CLEAR_UI.panel1);
  }
  draw(ctx, song, scheduler, stats, recordedNotes, stopHeightUnits, targetHeightUnits, musicEnabled) {
    const snap = this.snapshot(song, scheduler, stopHeightUnits, targetHeightUnits);
    const p1 = MUSIC_BOX_CLEAR_UI.panel1;
    ctx.save();
    ctx.fillStyle = "rgba(18, 25, 56, 0.78)";
    ctx.fillRect(0, 0, 768, 1024);
    roundRectPath(ctx, p1.x, p1.y, p1.w, p1.h, 24);
    ctx.fillStyle = "rgba(255, 253, 248, 0.97)";
    ctx.fill();
    ctx.strokeStyle = "#d9e2f2";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 24px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(snap.statusText, p1.x + 20, p1.y + 28);
    ctx.fillStyle = INK_MUTED;
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      `\u5DF2\u6536\u96C6 ${stats.totalNotes} \u97F3 \xB7 \u505C\u70B9 ${snap.stopHeightMeters} \u7C73 / \u76EE\u6807 ${snap.targetHeightMeters} \u7C73`,
      p1.x + 20,
      p1.y + 62
    );
    const cb = MUSIC_BOX_CLEAR_UI.climbBar;
    roundRectPath(ctx, cb.x, cb.y, cb.w, cb.h, 9);
    ctx.fillStyle = "#e6ecf7";
    ctx.fill();
    const climbFillW = Math.max(cb.h, Math.round(cb.w * snap.climbPercent / 100));
    roundRectPath(ctx, cb.x, cb.y, climbFillW, cb.h, 9);
    ctx.fillStyle = "#5CE1B8";
    ctx.fill();
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 14px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`\u722C\u5347\u8FDB\u5EA6 ${snap.climbPercent}%`, cb.x + cb.w - 8, cb.y + cb.h / 2);
    this.drawPitchStrip(ctx, song, snap.cursor);
    this.drawSequenceBox(ctx, song);
    const pb = MUSIC_BOX_CLEAR_UI.playBar;
    const totalCount = song.melodyNoteCount;
    const playedCount = snap.cursor.playedCount;
    const passLabel = scheduler.finished ? "\u64AD\u653E\u5B8C\u6210 \xB7 \u7B2C 2/2 \u904D" : snap.cursor.pass === 2 ? "\u64AD\u653E\u8FDB\u5EA6 \xB7 \u7B2C 2/2 \u904D" : "\u64AD\u653E\u8FDB\u5EA6 \xB7 \u7B2C 1/2 \u904D";
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(passLabel, pb.x, pb.y - 16);
    ctx.textAlign = "right";
    ctx.fillText(`${playedCount} / ${totalCount}`, pb.x + pb.w, pb.y - 16);
    roundRectPath(ctx, pb.x, pb.y, pb.w, pb.h, 9);
    ctx.fillStyle = "#e6ecf7";
    ctx.fill();
    const playRatio = scheduler.finished || snap.cursor.inEnding ? 1 : totalCount > 0 ? playedCount / totalCount : 1;
    if (playRatio > 0) {
      roundRectPath(ctx, pb.x, pb.y, Math.max(pb.h, Math.round(pb.w * playRatio)), pb.h, 9);
      ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : "#56CCF2";
      ctx.fill();
    }
    drawButton(
      ctx,
      MUSIC_BOX_CLEAR_UI.replayBtn,
      musicEnabled ? "\u91CD\u64AD\u8FD9\u9996" : "\u97F3\u4E50\u5DF2\u5173",
      musicEnabled ? "#56CCF2" : "#cfd6e4",
      "#2b8cb0",
      INK_DARK,
      24
    );
    drawButton(
      ctx,
      MUSIC_BOX_CLEAR_UI.stopBtn,
      "\u505C\u6B62\u64AD\u653E",
      scheduler.playing ? "#FFD166" : "#eceff6",
      "#d49b22",
      INK_DARK,
      24
    );
    if (!this.panel2Expanded) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.retryBtn, "\u518D\u722C\u4E00\u6B21", "#5CE1B8", "#239d78", INK_DARK, 28);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.selectBtn, "\u8FD4\u56DE\u9009\u5173", "#f2f5fb", "#b7c2d8", INK_DARK, 28);
    }
    if (!this.panel2Expanded) {
      const bar = MUSIC_BOX_CLEAR_UI.panel2CollapsedBar;
      roundRectPath(ctx, bar.x, bar.y, bar.w, bar.h, 16);
      ctx.fillStyle = "rgba(255, 253, 248, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#cbd6eb";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 22px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("\u79CD\u7C7B\u4E0E\u97F3\u9AD8\u9762\u677F\uFF08\u56FE\u4F8B \xB7 4\u9879\u7EDF\u8BA1 \xB7 \u65CB\u5F8B\u6D41\u6C34\uFF09", bar.x + 20, bar.y + bar.h / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#2b8cb0";
      ctx.fillText("\u5C55\u5F00 \u25BC", bar.x + bar.w - 20, bar.y + bar.h / 2);
    } else {
      this.drawPanel2Expanded(ctx, stats, recordedNotes);
    }
    ctx.restore();
  }
  drawPitchStrip(ctx, song, cursor) {
    var _a, _b;
    const strip = MUSIC_BOX_CLEAR_UI.pitchStrip;
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 16);
    ctx.fillStyle = "#f2f6ff";
    ctx.fill();
    ctx.strokeStyle = "#d5dff2";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const items = song.pass1Notes;
    if (items.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u6682\u65E0\u97F3\u9AD8\u6761", strip.x + strip.w / 2, strip.y + strip.h / 2);
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x + 4, strip.y + 4, strip.w - 8, strip.h - 8);
    ctx.clip();
    const barStep = strip.w / MUSIC_BOX_CLEAR_UI.visibleBarsPerScreen;
    const baseBarW = 46;
    const anchorX = strip.x + strip.w * (2 / 3);
    const baselineY = strip.y + strip.h - 44;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cx = anchorX + (i - cursor.continuousIndex) * barStep;
      if (cx < strip.x - barStep || cx > strip.x + strip.w + barStep) continue;
      const isActive = i === cursor.activeIndex;
      const isPlayed = cursor.inGap || cursor.inEnding || cursor.activeIndex >= 0 && i < cursor.activeIndex;
      const scale = isActive ? 1.12 : 1;
      const w = baseBarW * scale;
      const h = pitchBarHeightPx(item.midi) * scale;
      const x = cx - w / 2;
      const y = baselineY - h;
      ctx.save();
      ctx.globalAlpha = isActive ? 1 : isPlayed ? 0.94 : 0.36;
      roundRectPath(ctx, x, y, w, h, 10);
      ctx.fillStyle = item.color;
      ctx.fill();
      if (item.cloudKind === "vanish") {
        ctx.strokeStyle = isActive ? PINK_ACTIVE : INK_DARK;
        ctx.lineWidth = isActive ? 4 : 2.5;
        (_a = ctx.setLineDash) == null ? void 0 : _a.call(ctx, [6, 4]);
        ctx.stroke();
        (_b = ctx.setLineDash) == null ? void 0 : _b.call(ctx, []);
      } else if (isActive) {
        ctx.strokeStyle = PINK_ACTIVE;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.fillStyle = isActive ? PINK_ACTIVE : INK_DARK;
      ctx.font = isActive ? "700 18px sans-serif" : "600 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.noteName, cx, baselineY + 15);
      if (item.cloudKind === "spring") {
        drawSpiralIcon(ctx, cx, baselineY + 33, 7, isActive ? PINK_ACTIVE : "#2b8cb0");
      }
      ctx.restore();
    }
    ctx.restore();
  }
  drawSequenceBox(ctx, song) {
    const box = MUSIC_BOX_CLEAR_UI.seqBox;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = "#f7f9fd";
    ctx.fill();
    ctx.strokeStyle = "#dce3f2";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const lines = buildSequenceLines(song.pass1Notes);
    const maxScroll = Math.max(0, lines.length - MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    if (this.seqScrollLine > maxScroll) this.seqScrollLine = maxScroll;
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 18px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const countText = song.truncated ? `\u5B8C\u6574\u97F3\u5E8F\uFF08\u5171 ${song.melodyNoteCount} \u97F3 \xB7 \u672C\u5C40\u6536\u96C6 ${song.sourceNoteCount} \u97F3\uFF09` : `\u5B8C\u6574\u97F3\u5E8F\uFF08\u5171 ${song.melodyNoteCount} \u97F3\uFF09`;
    ctx.fillText(countText, box.x + 14, box.y + 20);
    if (maxScroll > 0) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.seqUpBtn, "\u25B2", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.seqDownBtn, "\u25BC", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
    }
    ctx.fillStyle = INK_MUTED;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    const visible = lines.slice(this.seqScrollLine, this.seqScrollLine + MUSIC_BOX_CLEAR_UI.seqVisibleLines);
    for (let i = 0; i < visible.length; i++) {
      ctx.fillText(visible[i], box.x + 14, box.y + 48 + i * 24);
    }
  }
  drawPanel2Expanded(ctx, stats, recordedNotes) {
    var _a, _b;
    const box = MUSIC_BOX_CLEAR_UI.panel2ExpandedBox;
    const hdr = MUSIC_BOX_CLEAR_UI.panel2ExpandedHeader;
    roundRectPath(ctx, box.x, box.y, box.w, box.h, 22);
    ctx.fillStyle = "rgba(255, 253, 248, 0.98)";
    ctx.fill();
    ctx.strokeStyle = "#b8c7e4";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 23px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("\u79CD\u7C7B\u4E0E\u97F3\u9AD8\u9762\u677F", hdr.x + 20, hdr.y + hdr.h / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#2b8cb0";
    ctx.fillText("\u6536\u8D77 \u25B2", hdr.x + hdr.w - 20, hdr.y + hdr.h / 2);
    const legendY = hdr.y + hdr.h + 14;
    const pillW = 130;
    const pillGap = 10;
    const startX = box.x + 16;
    for (let i = 0; i < MUSE_DEGREE_COLORS.length; i++) {
      const deg = MUSE_DEGREE_COLORS[i];
      const px = startX + i * (pillW + pillGap);
      roundRectPath(ctx, px, legendY, pillW, 40, 12);
      ctx.fillStyle = "#f4f7fd";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 20, legendY + 20, 9, 0, Math.PI * 2);
      ctx.fillStyle = deg.hex;
      ctx.fill();
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 18px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${deg.noteLetter} ${deg.solfege}`, px + 36, legendY + 20);
    }
    const vanishY = legendY + 52;
    ctx.save();
    roundRectPath(ctx, startX, vanishY, 44, 28, 8);
    ctx.fillStyle = "rgba(86, 204, 242, 0.35)";
    ctx.fill();
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    (_a = ctx.setLineDash) == null ? void 0 : _a.call(ctx, [5, 4]);
    ctx.stroke();
    (_b = ctx.setLineDash) == null ? void 0 : _b.call(ctx, []);
    ctx.restore();
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("\u6D88\u5931\u4E91\uFF1A\u8E29\u4E00\u6B21\u5C31\u788E\uFF0C\u540C\u4E00\u4E2A\u97F3\uFF0C\u66F4\u77ED\u66F4\u8F7B", startX + 56, vanishY + 14);
    const springY = vanishY + 38;
    roundRectPath(ctx, startX, springY, 44, 28, 8);
    ctx.fillStyle = "#eef7ff";
    ctx.fill();
    drawSpiralIcon(ctx, startX + 22, springY + 14, 9, "#2b8cb0");
    ctx.fillStyle = INK_DARK;
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("\u5F39\u7C27\u4E91\uFF1A\u5F39\u98DE + \u4E0A\u884C\u7436\u97F3", startX + 56, springY + 14);
    const statsY = springY + 42;
    const cardW = 164;
    const cardGap = 10;
    const statCards = [
      { title: "\u5DF2\u5F39\u97F3\u6570", value: `${stats.totalNotes}`, sub: "" },
      { title: "\u8E29\u51C6\u8282\u62CD\u6B21\u6570", value: `${stats.onBeatCount}`, sub: "\u53E0\u4E09\u5EA6\u548C\u58F0" },
      { title: "\u5F39\u7C27\u5F39\u98DE\u6B21\u6570", value: `${stats.springCount}`, sub: "" },
      { title: "\u8E29\u788E\u6D88\u5931\u4E91\u6735\u6570", value: `${stats.vanishCount}`, sub: "" }
    ];
    for (let i = 0; i < statCards.length; i++) {
      const c = statCards[i];
      const cx = startX + i * (cardW + cardGap);
      roundRectPath(ctx, cx, statsY, cardW, 78, 12);
      ctx.fillStyle = "#f2f6ff";
      ctx.fill();
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(c.title, cx + cardW / 2, statsY + 18);
      ctx.fillStyle = INK_DARK;
      ctx.font = "700 26px sans-serif";
      ctx.fillText(c.value, cx + cardW / 2, statsY + 46);
      if (c.sub) {
        ctx.fillStyle = PINK_ACTIVE;
        ctx.font = "600 13px sans-serif";
        ctx.fillText(c.sub, cx + cardW / 2, statsY + 66);
      }
    }
    const logHeaderY = statsY + 94;
    ctx.fillStyle = INK_DARK;
    ctx.font = "700 19px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`\u65CB\u5F8B\u6D41\u6C34\uFF08\u5012\u5E8F \xB7 \u5171 ${recordedNotes.length} \u6761\uFF09`, startX, logHeaderY + 12);
    const maxLogScroll = Math.max(0, recordedNotes.length - MUSIC_BOX_CLEAR_UI.logVisibleRows);
    if (this.logScrollOffset > maxLogScroll) this.logScrollOffset = maxLogScroll;
    if (maxLogScroll > 0) {
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.logUpBtn, "\u25B2", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
      drawButton(ctx, MUSIC_BOX_CLEAR_UI.logDownBtn, "\u25BC", "#e6ecf7", "#b7c2d8", INK_DARK, 14);
    }
    const logStartY = logHeaderY + 38;
    const rowH = 30;
    if (recordedNotes.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "600 18px sans-serif";
      ctx.fillText("\u6682\u65E0\u6F14\u594F\u8BB0\u5F55", startX, logStartY + 12);
    } else {
      for (let i = 0; i < MUSIC_BOX_CLEAR_UI.logVisibleRows; i++) {
        const revIdx = recordedNotes.length - 1 - (this.logScrollOffset + i);
        if (revIdx < 0) break;
        const rec = recordedNotes[revIdx];
        const ry = logStartY + i * rowH;
        ctx.fillStyle = rec.onBeat ? INK_DARK : INK_MUTED;
        ctx.font = rec.onBeat ? "700 18px sans-serif" : "500 18px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(formatMelodyLogEntry(rec), startX + 4, ry + 12);
      }
    }
  }
};

// minigame/src/side4/musicBoxPanel.ts
var DEBUG_PANEL_UI = {
  toggleBtn: { x: 16, y: 120, w: 128, h: 44 },
  panelBox: { x: 16, y: 120, w: 368, h: 590 },
  rowStartY: 174,
  rowStepY: 34,
  rowHeight: 27,
  optStartX: 98,
  optAreaW: 274,
  optGap: 5,
  statsY: 424,
  dropsY: 448,
  logHeaderY: 474,
  logStartY: 498,
  logRowH: 22
};
var SWITCH_ROWS = [
  {
    label: "\u97F3\u9AD8",
    options: [
      { text: "M Muse", active: (s) => s.pitchMode === "M", apply: (h) => h.setPitchMode("M") },
      { text: "A \u9AD8\u5EA6+\u6A2A", active: (s) => s.pitchMode === "A", apply: (h) => h.setPitchMode("A") },
      { text: "B \u9AD8\u5EA6", active: (s) => s.pitchMode === "B", apply: (h) => h.setPitchMode("B") },
      { text: "C \u989C\u8272", active: (s) => s.pitchMode === "C", apply: (h) => h.setPitchMode("C") }
    ]
  },
  {
    label: "\u5438\u9644",
    options: [
      { text: "\u5173", active: (s) => s.snapMode === "off", apply: (h) => h.setSnapMode("off") },
      { text: "32\u5206", active: (s) => s.snapMode === "32nd", apply: (h) => h.setSnapMode("32nd") },
      { text: "16\u5206", active: (s) => s.snapMode === "16th", apply: (h) => h.setSnapMode("16th") }
    ]
  },
  {
    label: "BGM",
    options: [
      { text: "\u539F\u6837", active: (s) => s.bgmMode === "original", apply: (h) => h.setBgmMode("original") },
      { text: "-12dB", active: (s) => s.bgmMode === "-12db", apply: (h) => h.setBgmMode("-12db") },
      { text: "\u9759\u97F3", active: (s) => s.bgmMode === "mute", apply: (h) => h.setBgmMode("mute") }
    ]
  },
  {
    label: "\u57AB\u5E95",
    options: [
      { text: "\u5173", active: (s) => !s.droneEnabled, apply: (h) => h.setDroneEnabled(false) },
      { text: "\u5F00 C3", active: (s) => s.droneEnabled, apply: (h) => h.setDroneEnabled(true) }
    ]
  },
  {
    label: "\u4F59\u97F3",
    options: [
      { text: "\u5173", active: (s) => !s.echoEnabled, apply: (h) => h.setEchoEnabled(false) },
      { text: "\u5F00 Delay", active: (s) => s.echoEnabled, apply: (h) => h.setEchoEnabled(true) }
    ]
  },
  {
    label: "\u516B\u5EA6\u9876",
    options: [
      { text: "A6(6\u7EC4)", active: (s) => s.octaveCap === "A6", apply: (h) => h.setOctaveCap("A6") },
      { text: "C6\u5C01\u9876", active: (s) => s.octaveCap === "C6", apply: (h) => h.setOctaveCap("C6") }
    ]
  },
  {
    label: "IV\u4F4E\u97F3",
    options: [
      { text: "F(\u539F\u6848)", active: (s) => s.ivBassMode === "F", apply: (h) => h.setIvBassMode("F") },
      { text: "\u6539\u5F39A", active: (s) => s.ivBassMode === "A", apply: (h) => h.setIvBassMode("A") }
    ]
  }
];
function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function debugSwitchOptionRect(rowIndex, optionIndex) {
  const row = SWITCH_ROWS[rowIndex];
  const count = row.options.length;
  const { rowStartY, rowStepY, rowHeight, optStartX, optAreaW, optGap } = DEBUG_PANEL_UI;
  const w = (optAreaW - optGap * (count - 1)) / count;
  return {
    x: optStartX + optionIndex * (w + optGap),
    y: rowStartY + rowIndex * rowStepY,
    w,
    h: rowHeight
  };
}
function cloudKindLabel(kind) {
  return kind === "vanish" ? "\u6D88\u5931" : kind === "spring" ? "\u5F39\u7C27" : "\u666E\u901A";
}
function fillRoundedRect(ctx, r, radius) {
  const rad = Math.min(radius, r.w / 2, r.h / 2);
  ctx.beginPath();
  ctx.moveTo(r.x + rad, r.y);
  ctx.lineTo(r.x + r.w - rad, r.y);
  ctx.quadraticCurveTo(r.x + r.w, r.y, r.x + r.w, r.y + rad);
  ctx.lineTo(r.x + r.w, r.y + r.h - rad);
  ctx.quadraticCurveTo(r.x + r.w, r.y + r.h, r.x + r.w - rad, r.y + r.h);
  ctx.lineTo(r.x + rad, r.y + r.h);
  ctx.quadraticCurveTo(r.x, r.y + r.h, r.x, r.y + r.h - rad);
  ctx.lineTo(r.x, r.y + rad);
  ctx.quadraticCurveTo(r.x, r.y, r.x + rad, r.y);
  ctx.closePath();
}
var MusicBoxDebugPanel = class {
  constructor(showDevTools) {
    this.expanded = false;
    this.visible = showDevTools;
  }
  snapshot(settings, stats, recentNotes, liveDrops, songDrops) {
    return {
      visible: this.visible,
      expanded: this.visible && this.expanded,
      settings: { ...settings },
      stats: { ...stats },
      liveDrops: { ...liveDrops },
      songDrops: { ...songDrops },
      recentNotes: recentNotes.slice(-8)
    };
  }
  touch(x, y, handlers) {
    if (!this.visible) return false;
    if (inside(x, y, DEBUG_PANEL_UI.toggleBtn)) {
      this.expanded = !this.expanded;
      return true;
    }
    if (!this.expanded) return false;
    if (!inside(x, y, DEBUG_PANEL_UI.panelBox)) return false;
    for (let r = 0; r < SWITCH_ROWS.length; r++) {
      const row = SWITCH_ROWS[r];
      for (let o = 0; o < row.options.length; o++) {
        if (inside(x, y, debugSwitchOptionRect(r, o))) {
          row.options[o].apply(handlers);
          return true;
        }
      }
    }
    return true;
  }
  draw(ctx, settings, stats, recentNotes, liveDrops, songDrops) {
    if (!this.visible) return;
    ctx.save();
    if (!this.expanded) {
      const btn2 = DEBUG_PANEL_UI.toggleBtn;
      fillRoundedRect(ctx, btn2, 12);
      ctx.fillStyle = "rgba(23, 28, 68, 0.82)";
      ctx.fill();
      ctx.strokeStyle = "rgba(186, 224, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u8C03\u8BD5 \u25BC", btn2.x + btn2.w / 2, btn2.y + btn2.h / 2);
      ctx.restore();
      return;
    }
    const box = DEBUG_PANEL_UI.panelBox;
    fillRoundedRect(ctx, box, 14);
    ctx.fillStyle = "rgba(20, 25, 58, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(176, 212, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const btn = DEBUG_PANEL_UI.toggleBtn;
    fillRoundedRect(ctx, { x: btn.x + 8, y: btn.y + 8, w: 104, h: 32 }, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("\u6536\u8D77 \u25B2", btn.x + 60, btn.y + 24);
    ctx.textAlign = "right";
    ctx.fillStyle = "#bcd8ff";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("403 \u97F3\u4E50\u76D2 Demo", box.x + box.w - 14, btn.y + 24);
    for (let r = 0; r < SWITCH_ROWS.length; r++) {
      const row = SWITCH_ROWS[r];
      const ry = DEBUG_PANEL_UI.rowStartY + r * DEBUG_PANEL_UI.rowStepY;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#dce8ff";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(row.label, box.x + 14, ry + DEBUG_PANEL_UI.rowHeight / 2);
      for (let o = 0; o < row.options.length; o++) {
        const opt = row.options[o];
        const rect = debugSwitchOptionRect(r, o);
        const active = opt.active(settings);
        fillRoundedRect(ctx, rect, 7);
        ctx.fillStyle = active ? "#ffe082" : "rgba(255, 255, 255, 0.12)";
        ctx.fill();
        ctx.fillStyle = active ? "#171c44" : "#e8f0ff";
        ctx.font = "bold 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(opt.text, rect.x + rect.w / 2, rect.y + rect.h / 2);
      }
    }
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x + 12, DEBUG_PANEL_UI.statsY - 14);
    ctx.lineTo(box.x + box.w - 12, DEBUG_PANEL_UI.statsY - 14);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#9be3ff";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(
      `\u97F3:${stats.totalNotes}  \u7C27:${stats.springCount}  \u6D88:${stats.vanishCount}  \u8FDE\u8E29:${stats.maxSameCloudStreak}`,
      box.x + 14,
      DEBUG_PANEL_UI.statsY + 4
    );
    ctx.fillStyle = liveDrops.total + songDrops.total > 0 ? "#ff9e9e" : "#98e6b8";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText(
      `\u4E22\u97F3 \u5B9E:${liveDrops.total}(\u6837${liveDrops.noSample}/\u5173${liveDrops.musicOff}/\u9000${liveDrops.fallback}/\u4ED6${liveDrops.other}) \u66F2:${songDrops.total}`,
      box.x + 14,
      DEBUG_PANEL_UI.dropsY + 4
    );
    ctx.fillStyle = "#b8c8e8";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText("\u6700\u8FD18\u97F3 (\u97F3\u540D / \u9AD8\u5EA6 / \u4E91 / \u5EF6\u8FDFms)", box.x + 14, DEBUG_PANEL_UI.logHeaderY);
    const latest = recentNotes.slice(-8).reverse();
    ctx.font = "15px monospace";
    for (let i = 0; i < latest.length; i++) {
      const n = latest[i];
      const y = DEBUG_PANEL_UI.logStartY + i * DEBUG_PANEL_UI.logRowH;
      const delayStr = `${n.delayMs.toFixed(1)}ms`;
      ctx.fillStyle = i === 0 ? "#ffe082" : "#eef4ff";
      ctx.fillText(
        `${n.noteName.padEnd(3, " ")} H${String(n.heightUnits).padStart(4, " ")} ${cloudKindLabel(n.cloudKind)} +${delayStr}`,
        box.x + 14,
        y
      );
    }
    ctx.restore();
  }
};

// minigame/src/side4/musicBoxPlay.ts
var BGM_MORNING_SRC = "audio/bgm_morning.mp3";
var RECENT_NOTES_MAX = 8;
var sessionSettings = createDefaultMusicBoxSettings();
function resetMusicBoxSessionSettings() {
  Object.assign(sessionSettings, createDefaultMusicBoxSettings());
}
function createMusicBoxPlayMod(world, level, player, isMusicEnabled, showDevTools = false, host) {
  var _a, _b, _c;
  const meta = (_a = level.side4) != null ? _a : {};
  const fallbackBounds = extractLevelVerticalBounds(level.rows);
  const startY = (_b = meta.startY) != null ? _b : fallbackBounds.startY;
  const goalY = (_c = meta.goalY) != null ? _c : fallbackBounds.goalY;
  const cloudDegrees = assignMuseCloudDegrees(level.rows);
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  player.setRecorder(null);
  const settings = sessionSettings;
  const panel = new MusicBoxDebugPanel(showDevTools);
  const clearUi = new MusicBoxClearUi();
  const scheduler = new ReplayScheduler(player);
  const targetHeightUnits = Math.max(1, Math.round(startY - goalY));
  let stopHeightUnits = targetHeightUnits;
  const recordedNotes = [];
  const recentNotes = [];
  const checkpointLengths = /* @__PURE__ */ new Map();
  const stats = {
    totalNotes: 0,
    onBeatCount: 0,
    springCount: 0,
    vanishCount: 0,
    maxSameCloudStreak: 0
  };
  const liveDrops = createPlayDropCounts();
  const songDrops = createPlayDropCounts();
  const playLiveNote = (opts) => {
    var _a2;
    const ok = player.playNote(opts);
    if (!ok) recordPlayDrop(liveDrops, (_a2 = player.lastFailureReason) != null ? _a2 : "other");
    return ok;
  };
  let builtSong = null;
  let snapAnchorSec = null;
  let lastCloudObj = null;
  let sameCloudStreak = 0;
  let highestLandedY = Infinity;
  let bgmAudio = null;
  let bgmPlaying = false;
  const ensureBgm = () => {
    if (bgmAudio) return bgmAudio;
    if (!host) return null;
    try {
      const ctx = host.createInnerAudioContext();
      ctx.loop = true;
      ctx.src = BGM_MORNING_SRC;
      ctx.onError(() => {
      });
      ctx.onEnded(() => {
      });
      bgmAudio = ctx;
      return ctx;
    } catch {
      return null;
    }
  };
  const applyBgm = () => {
    if (!isMusicEnabled() || settings.bgmMode === "mute") {
      if (bgmAudio && bgmPlaying) {
        try {
          if (bgmAudio.pause) bgmAudio.pause();
          else bgmAudio.stop();
        } catch {
        }
      }
      bgmPlaying = false;
      return;
    }
    const ctx = ensureBgm();
    if (!ctx) return;
    const vol = settings.bgmMode === "original" ? MUSIC_BOX_BGM_BASE_VOL : MUSIC_BOX_BGM_BASE_VOL * dbToGain(MUSIC_BOX_BGM_ATTEN_DB);
    ctx.volume = Math.max(0, Math.min(1, vol));
    if (!bgmPlaying) {
      try {
        ctx.play();
        bgmPlaying = true;
      } catch {
        bgmPlaying = false;
      }
    }
  };
  const pauseBgm = () => {
    if (bgmAudio && bgmPlaying) {
      try {
        if (bgmAudio.pause) bgmAudio.pause();
        else bgmAudio.stop();
      } catch {
      }
    }
    bgmPlaying = false;
  };
  const disposeBgm = () => {
    var _a2;
    pauseBgm();
    if (bgmAudio) {
      try {
        (_a2 = bgmAudio.destroy) == null ? void 0 : _a2.call(bgmAudio);
      } catch {
      }
      bgmAudio = null;
    }
  };
  const applyDelay = () => {
    player.setDelayEffect({
      enabled: settings.echoEnabled && isMusicEnabled(),
      delaySec: MUSIC_BOX_DELAY_SEC,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB
    });
  };
  const applyDrone = () => {
    player.setDronePad(settings.droneEnabled && isMusicEnabled(), MUSIC_BOX_DRONE_MIDIS, MUSIC_BOX_DRONE_DB);
  };
  const pushRecordedNote = (entry) => {
    recordedNotes.push(entry);
    recentNotes.push(entry);
    if (recentNotes.length > RECENT_NOTES_MAX) recentNotes.shift();
    stats.totalNotes++;
  };
  applyDelay();
  applyDrone();
  applyBgm();
  const mod = {
    levelId: level.id,
    showDevTools,
    settings,
    panel,
    clearUi,
    scheduler,
    cloudDegrees,
    recordedNotes,
    recentNotes,
    stats,
    liveDrops,
    songDrops,
    getBuiltSong: () => builtSong,
    getDebugPanelSnapshot: () => panel.snapshot(settings, stats, recentNotes, liveDrops, songDrops),
    getClearUiSnapshot: () => clearUi.snapshot(builtSong, scheduler, stopHeightUnits, targetHeightUnits),
    setPitchMode(mode) {
      settings.pitchMode = mode;
    },
    setOctaveCap(cap) {
      settings.octaveCap = cap;
    },
    setSnapMode(mode) {
      settings.snapMode = mode;
      snapAnchorSec = null;
    },
    setBgmMode(mode) {
      settings.bgmMode = mode;
      applyBgm();
    },
    setDroneEnabled(enabled) {
      settings.droneEnabled = enabled;
      applyDrone();
    },
    setEchoEnabled(enabled) {
      settings.echoEnabled = enabled;
      applyDelay();
    },
    setIvBassMode(mode) {
      settings.ivBassMode = mode;
    },
    disposeBgm,
    onLand(w, obj) {
      var _a2;
      const rowIndex = (_a2 = objectToRowIndex.get(obj)) != null ? _a2 : 0;
      const cloudKind = obj.type === OBJECT.vanish ? "vanish" : obj.type === OBJECT.spring ? "spring" : "normal";
      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointLengths.has(obj.param)) checkpointLengths.set(obj.param, recordedNotes.length);
      }
      if (obj === lastCloudObj) {
        sameCloudStreak++;
      } else {
        lastCloudObj = obj;
        sameCloudStreak = 0;
      }
      const sameCloudCount = sameCloudStreak + 1;
      if (sameCloudCount > stats.maxSameCloudStreak) stats.maxSameCloudStreak = sameCloudCount;
      if (cloudKind === "vanish") stats.vanishCount++;
      else if (cloudKind === "spring") stats.springCount++;
      const cap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
      const baseMidi = resolveMusicBoxPitch({
        mode: settings.pitchMode,
        x: w.player.x,
        y: obj.y,
        rowIndex,
        startY,
        goalY,
        viewWidth: VIEW,
        octaveCap: cap,
        fixedDegree: cloudDegrees.get(rowIndex)
      });
      const repeat = resolveMusicBoxRepeat(baseMidi, sameCloudStreak, cap);
      const heightUnits = Math.max(0, Math.round(startY - obj.y));
      const enabled = isMusicEnabled();
      const now = player.currentTime;
      const wasAnchored = snapAnchorSec !== null;
      if (snapAnchorSec === null) snapAnchorSec = now;
      const onBeat = player.mode === "webaudio" && wasAnchored && isMusicBoxOnBeat(now, snapAnchorSec);
      if (onBeat) stats.onBeatCount++;
      const snap = player.mode === "webaudio" ? computeMusicBoxSnap(now, snapAnchorSec, settings.snapMode) : { whenSec: now, delaySec: 0, gridSec: 0 };
      if (enabled) replaceLandingJump(w.sounds, true);
      if (obj.y < highestLandedY - 1) {
        highestLandedY = obj.y;
        if (player.mode === "webaudio" && enabled) {
          player.playNote({
            midi: MUSIC_BOX_LAYER_ROOT_MIDI,
            db: MUSIC_BOX_LAYER_ROOT_DB,
            whenSec: snap.whenSec,
            accompaniment: true,
            durationSec: MUSIC_BOX_LAYER_ROOT_DURATION_SEC,
            fadeOutSec: 0.08
          });
        }
      }
      const useLongReverb = settings.echoEnabled;
      const onBeatBoost = onBeat ? ACCENT_DB : 0;
      if (cloudKind === "spring") {
        const apexY = Math.max(goalY, obj.y - MUSIC_BOX_SPRING_JUMP_HEIGHT);
        const apexOctave = settings.pitchMode === "M" ? MUSE_OCTAVE_SEGMENTS[resolveMusicBoxSegment(resolveMusicBoxProgress(apexY, startY, goalY))] : void 0;
        const arpMidis = resolveSpringArpeggio(repeat.midi, cap, apexOctave);
        for (let i = 0; i < arpMidis.length; i++) {
          const midi = arpMidis[i];
          const noteWhen = snap.whenSec + i * MUSIC_BOX_SPRING_STAGGER_SEC;
          const db = repeat.dbDelta + (i === 0 ? onBeatBoost : 0);
          playLiveNote({
            midi,
            db,
            whenSec: player.mode === "webaudio" ? noteWhen : void 0,
            reverb: useLongReverb
          });
          if (i === 0 && onBeat && enabled) {
            player.playNote({
              midi: resolvePentatonicThird(midi, cap),
              db: repeat.dbDelta + MUSIC_BOX_THIRD_DB,
              whenSec: player.mode === "webaudio" ? noteWhen : void 0,
              reverb: useLongReverb
            });
          }
          const desc2 = describeMusicBoxPitch(midi);
          pushRecordedNote({
            midi,
            noteName: desc2.noteName,
            octave: desc2.octave,
            cloudKind: "spring",
            landTimeSec: now,
            startTimeSec: noteWhen,
            delayMs: Math.round((noteWhen - now) * 1e3 * 10) / 10,
            heightUnits,
            short: false,
            onBeat: i === 0 ? onBeat : false
          });
        }
        return;
      }
      if (cloudKind === "vanish") {
        const db = MUSIC_BOX_VANISH_DB + repeat.dbDelta + onBeatBoost;
        playLiveNote({
          midi: repeat.midi,
          db,
          whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
          durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
          fadeOutSec: onBeat ? MUSIC_BOX_VANISH_ONBEAT_FADE_SEC : MUSIC_BOX_VANISH_FADE_SEC,
          reverb: useLongReverb
        });
        if (onBeat && enabled) {
          player.playNote({
            midi: resolvePentatonicThird(repeat.midi, cap),
            db: MUSIC_BOX_VANISH_DB + repeat.dbDelta + MUSIC_BOX_THIRD_DB,
            whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
            durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
            fadeOutSec: MUSIC_BOX_VANISH_ONBEAT_FADE_SEC,
            reverb: useLongReverb
          });
        }
        if (enabled) player.playClick(snap.whenSec);
        const desc2 = describeMusicBoxPitch(repeat.midi);
        pushRecordedNote({
          midi: repeat.midi,
          noteName: desc2.noteName,
          octave: desc2.octave,
          cloudKind: "vanish",
          landTimeSec: now,
          startTimeSec: snap.whenSec,
          delayMs: Math.round(snap.delaySec * 1e3 * 10) / 10,
          heightUnits,
          short: true,
          onBeat
        });
        return;
      }
      playLiveNote({
        midi: repeat.midi,
        db: repeat.dbDelta + onBeatBoost,
        whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
        reverb: useLongReverb || onBeat
      });
      if (onBeat && enabled) {
        player.playNote({
          midi: resolvePentatonicThird(repeat.midi, cap),
          db: repeat.dbDelta + MUSIC_BOX_THIRD_DB,
          whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
          reverb: useLongReverb || true
        });
      }
      const desc = describeMusicBoxPitch(repeat.midi);
      pushRecordedNote({
        midi: repeat.midi,
        noteName: desc.noteName,
        octave: desc.octave,
        cloudKind: "normal",
        landTimeSec: now,
        startTimeSec: snap.whenSec,
        delayMs: Math.round(snap.delaySec * 1e3 * 10) / 10,
        heightUnits,
        short: false,
        onBeat
      });
    },
    drawCloud(ctx, art, obj, x, y) {
      var _a2, _b2, _c2, _d, _e;
      const spriteArt = art;
      const rowIndex = (_a2 = objectToRowIndex.get(obj)) != null ? _a2 : 0;
      if (obj.type === OBJECT.vanish) {
        if (settings.pitchMode !== "M") return false;
        const deg = (_b2 = cloudDegrees.get(rowIndex)) != null ? _b2 : 0;
        const visual = museColorForDegree(deg);
        ctx.save();
        ctx.globalAlpha = obj.vanish > 0 ? 0.35 : 0.72;
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, visual.rgb);
        ctx.strokeStyle = visual.hex;
        ctx.lineWidth = 3;
        (_c2 = ctx.setLineDash) == null ? void 0 : _c2.call(ctx, [8, 6]);
        ctx.strokeRect(x - 66, y + 2, 132, 46);
        (_d = ctx.setLineDash) == null ? void 0 : _d.call(ctx, []);
        ctx.restore();
        return true;
      }
      if (obj.type !== OBJECT.platform) return false;
      if (settings.pitchMode === "M") {
        const deg = (_e = cloudDegrees.get(rowIndex)) != null ? _e : 0;
        const visual = museColorForDegree(deg);
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, visual.rgb);
        return true;
      }
      if (settings.pitchMode === "C") {
        const visual = colorForMusicBoxRow(rowIndex, obj.y, startY, goalY);
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, visual.rgb);
        return true;
      }
      spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, NEUTRAL_CLOUD_COLOR.rgb);
      return true;
    },
    drawHud(ctx) {
      panel.draw(ctx, settings, stats, recentNotes, liveDrops, songDrops);
    },
    touchPlay(x, y) {
      return panel.touch(x, y, mod);
    },
    onReset(w) {
      syncObjectMap(w);
      snapAnchorSec = null;
      lastCloudObj = null;
      sameCloudStreak = 0;
      highestLandedY = Infinity;
      stopHeightUnits = targetHeightUnits;
      builtSong = null;
      clearUi.reset();
      scheduler.stop();
      const cpLen = w.checkpoint === MARKER.start ? void 0 : checkpointLengths.get(w.checkpoint);
      if (cpLen !== void 0 && recordedNotes.length > cpLen) {
        recordedNotes.length = cpLen;
      } else if (w.checkpoint === MARKER.start) {
        recordedNotes.length = 0;
        recentNotes.length = 0;
        stats.totalNotes = 0;
        stats.onBeatCount = 0;
        stats.springCount = 0;
        stats.vanishCount = 0;
        stats.maxSameCloudStreak = 0;
        Object.assign(liveDrops, createPlayDropCounts());
        Object.assign(songDrops, createPlayDropCounts());
      }
      player.stopAll();
      player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
      applyDelay();
      applyDrone();
      applyBgm();
    },
    onClear(w) {
      pauseBgm();
      player.setDronePad(false);
      player.setMasterDb(MUSIC_BOX_SONG_MASTER_DB);
      player.setDelayEffect({
        enabled: true,
        delaySec: MUSIC_BOX_DELAY_SEC,
        feedback: MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK,
        wetDb: MUSIC_BOX_SONG_ENDING_DELAY_WET_DB
      });
      const landedHeight = highestLandedY < Infinity ? Math.round(startY - highestLandedY) : 0;
      stopHeightUnits = Math.max(targetHeightUnits, Math.round(startY - w.player.y), landedHeight);
      clearUi.reset();
      Object.assign(songDrops, createPlayDropCounts());
      builtSong = buildMusicBoxSong(recordedNotes, {
        ivBassMode: settings.ivBassMode,
        octaveCap: settings.pitchMode === "M" ? settings.octaveCap : "C6"
      });
      if (isMusicEnabled()) {
        scheduler.start(builtSong.notes, builtSong.totalSec, {
          fadeInSec: builtSong.fadeInSec,
          bassEvents: builtSong.bassEvents,
          padEvents: builtSong.padEvents,
          onDrop: (reason) => recordPlayDrop(songDrops, reason)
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
    drawClear(ctx) {
      if (!builtSong) return;
      clearUi.draw(ctx, builtSong, scheduler, stats, recordedNotes, stopHeightUnits, targetHeightUnits, isMusicEnabled());
    },
    touchClear(x, y) {
      if (!builtSong) return false;
      return clearUi.touch(x, y, builtSong, recordedNotes, {
        restartSong: () => {
          if (isMusicEnabled()) scheduler.restart();
        },
        stopSong: () => {
          scheduler.stop();
        }
      });
    },
    onAudioStop() {
      scheduler.stop();
      pauseBgm();
      player.setDronePad(false);
      player.stopAll();
    },
    onAudioResume() {
      player.resumeContext();
      snapAnchorSec = null;
      applyDelay();
      applyDrone();
      applyBgm();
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
  player.setDelayEffect({ enabled: false });
  player.setDronePad(false);
  const meta = level.side4;
  if ((meta == null ? void 0 : meta.mode) === "musicbox" || level.id === 403) {
    world.sideMod = createMusicBoxPlayMod(
      world,
      level,
      player,
      () => musicEnabledFn(),
      Boolean(context == null ? void 0 : context.showDevTools),
      activeHost
    );
  } else if ((meta == null ? void 0 : meta.song) && Array.isArray(meta.mainPathRows)) {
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
