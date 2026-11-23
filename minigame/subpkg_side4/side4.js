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
  ACCOMP_DB: () => ACCOMP_DB,
  CloudMusicPlayer: () => CloudMusicPlayer,
  FALLBACK_POOL_SIZE: () => FALLBACK_POOL_SIZE,
  FIRST_NOTE_TARGET_MIDI: () => FIRST_NOTE_TARGET_MIDI,
  FREE_BAND_HEIGHT: () => FREE_BAND_HEIGHT,
  FREE_CHORD_COLORS: () => FREE_CHORD_COLORS,
  FREE_PROGRESSION: () => FREE_PROGRESSION,
  LADDER_COMBO_MAX_TICKS: () => LADDER_COMBO_MAX_TICKS,
  LADDER_COMBO_MIN_STREAK: () => LADDER_COMBO_MIN_STREAK,
  LADDER_CYCLE_LENGTH: () => LADDER_CYCLE_LENGTH,
  LADDER_DEGREE_CHORD: () => LADDER_DEGREE_CHORD,
  LADDER_LAYER_MERGE_Y: () => LADDER_LAYER_MERGE_Y,
  LADDER_SECTION_START_DEGREE: () => LADDER_SECTION_START_DEGREE,
  LadderMusicState: () => LadderMusicState,
  MAX_SAME_BAND_SEMITONES: () => MAX_SAME_BAND_SEMITONES,
  NEUTRAL_CLOUD_COLOR: () => NEUTRAL_CLOUD_COLOR,
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  PASSING_NOTE_BEATS: () => PASSING_NOTE_BEATS,
  PASSING_NOTE_DB: () => PASSING_NOTE_DB,
  PASSING_NOTE_SEC: () => PASSING_NOTE_SEC,
  RelativeFreePitcher: () => RelativeFreePitcher,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SECTION_RANGES: () => SECTION_RANGES,
  SKIPPED_NOTE_STROKE: () => SKIPPED_NOTE_STROKE,
  SONG_CHORDS: () => SONG_CHORDS,
  SONG_SKIP_THRESHOLD: () => SONG_SKIP_THRESHOLD,
  SPRING_FLYOVER_STAGGER_SEC: () => SPRING_FLYOVER_STAGGER_SEC,
  arpeggioFromPitch: () => arpeggioFromPitch,
  attach: () => attach,
  bandIndexForY: () => bandIndexForY,
  bandLadder: () => bandLadder,
  bossClass: () => bossClass,
  buildFreeReplay: () => buildFreeReplay,
  buildSongReplay: () => buildSongReplay,
  cMajorDegree: () => cMajorDegree,
  cMajorDiatonicToMidi: () => cMajorDiatonicToMidi,
  cMajorSolfege: () => cMajorSolfege,
  chordBandColor: () => chordBandColor,
  chordForBand: () => chordForBand,
  colorForLadderNote: () => colorForLadderNote,
  colorForSongNote: () => colorForSongNote,
  computePassingToneMidi: () => computePassingToneMidi,
  createFreePlayMod: () => createFreePlayMod,
  createLadderPlayMod: () => createLadderPlayMod,
  createSongPlayMod: () => createSongPlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  dispose: () => dispose,
  extractLevelVerticalBounds: () => extractLevelVerticalBounds,
  goalTonicMidi: () => goalTonicMidi,
  isThickenedBand: () => isThickenedBand,
  ladderChordByName: () => ladderChordByName,
  ladderNoteForLayer: () => ladderNoteForLayer,
  loadSongScore: () => loadSongScore,
  midiToCMajorDiatonic: () => midiToCMajorDiatonic,
  midiToName: () => midiToName,
  nameToMidi: () => nameToMidi,
  parseChordVoicing: () => parseChordVoicing,
  pickAvoidanceChordTone: () => pickAvoidanceChordTone,
  pickRepeatChordTone: () => pickRepeatChordTone,
  replaceLandingJump: () => replaceLandingJump,
  resolveChordVoicing: () => resolveChordVoicing,
  resolveSample: () => resolveSample,
  selectLadderChord: () => selectLadderChord,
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

// minigame/src/music/player.ts
var FALLBACK_POOL_SIZE = 6;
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
    this.activeSources = /* @__PURE__ */ new Set();
    this.voices = [];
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
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = dbToGain((_c = options.masterDb) != null ? _c : -3.5);
      this.masterGain.connect(ctx.destination);
    } else {
      this.mode = "fallback";
      this.webCtx = null;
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
  scheduleWebVoice(buffer, when, db, startRate, endRate, glissandoSec) {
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
    this.activeSources.add(source);
    source.onended = () => {
      var _a2, _b2;
      this.activeSources.delete(source);
      (_a2 = source.disconnect) == null ? void 0 : _a2.call(source);
      (_b2 = gain.disconnect) == null ? void 0 : _b2.call(gain);
    };
    source.start(when);
  }
  playNote(options) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    if (this.disposed || !this.isMusicEnabled()) return false;
    if (options.accompaniment && this.mode === "fallback") return false;
    const db = (_a = options.db) != null ? _a : 0;
    if (this.mode === "webaudio" && this.webCtx) {
      if (this.webCtx.state === "suspended") void ((_c = (_b = this.webCtx).resume) == null ? void 0 : _c.call(_b));
      const picked = this.pickBuffer(options.midi);
      if (!picked) return false;
      const when = this.webCtx.currentTime + Math.max(0, (_d = options.delaySec) != null ? _d : 0);
      const endRate = Math.pow(2, (options.midi - picked.sampleMidi) / 12);
      const gliss = (_e = options.glissandoSemitones) != null ? _e : 0;
      const startRate = gliss !== 0 ? Math.pow(2, (options.midi + gliss - picked.sampleMidi) / 12) : endRate;
      const glissSec = gliss !== 0 ? (_f = options.glissandoSec) != null ? _f : 0.09 : 0;
      this.scheduleWebVoice(picked.buffer, when, db, startRate, endRate, glissSec);
      if (options.reverb) {
        for (const tap of REVERB_TAPS) {
          this.scheduleWebVoice(picked.buffer, when + tap.delaySec, db + tap.db, endRate, endRate, 0);
        }
      }
      return true;
    }
    const { path } = resolveSample(this.sampleDir, options.midi);
    const voice = (_h = (_g = this.voices.find((v) => !v.busy && v.audio.src === path)) != null ? _g : this.voices.find((v) => !v.busy)) != null ? _h : this.voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
    if (voice.busy) voice.audio.stop();
    if (voice.audio.src !== path) voice.audio.src = path;
    voice.audio.volume = Math.max(0, Math.min(1, dbToGain(db)));
    voice.busy = true;
    voice.order = ++this.serial;
    voice.audio.play();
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
  stopAll() {
    var _a, _b;
    for (const source of [...this.activeSources]) {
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

// minigame/src/music/scheduler.ts
var REPLAY_LOOKAHEAD_SEC = 0.15;
var ReplayScheduler = class {
  constructor(player) {
    this.notes = [];
    this.totalSec = 0;
    this.elapsedSec = 0;
    this.playing = false;
    this.finished = false;
    this.cursor = 0;
    this.fadeInSec = 0;
    this.accompanimentDb = ACCOMP_DB;
    this.player = player;
  }
  start(notes, totalSec, options = {}) {
    var _a, _b;
    this.player.stopAll();
    this.notes = notes;
    this.totalSec = Math.max(0, totalSec);
    this.fadeInSec = Math.max(0, (_a = options.fadeInSec) != null ? _a : 0);
    this.accompanimentDb = (_b = options.accompanimentDb) != null ? _b : ACCOMP_DB;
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
  step(elapsedMs) {
    if (!this.playing) return;
    const dt = Math.max(0, elapsedMs) / 1e3;
    this.elapsedSec = Math.min(this.totalSec, this.elapsedSec + dt);
    this.flush();
    if (this.elapsedSec >= this.totalSec && this.cursor >= this.notes.length) {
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
      }
      if (note.chord && note.chord.length > 0) {
        this.player.playChord(note.chord, this.accompanimentDb + fadeDb, delaySec);
      }
    }
  }
};

// minigame/src/music/harmony.ts
var FREE_BAND_HEIGHT = 320;
var THICKEN_EVERY_BANDS = 3;
var FIRST_NOTE_TARGET_MIDI = 64;
var MAX_SAME_BAND_SEMITONES = 7;
var FREE_PROGRESSION = [
  { name: "C", rootPc: 0, chordPcs: [0, 4, 7], neighborPcs: [2, 9], voicing: [48, 60, 64, 67] },
  { name: "G", rootPc: 7, chordPcs: [7, 11, 2], neighborPcs: [0, 4, 9], voicing: [55, 59, 62, 67] },
  { name: "Am", rootPc: 9, chordPcs: [9, 0, 4], neighborPcs: [2, 7], voicing: [57, 60, 64, 69] },
  { name: "F", rootPc: 5, chordPcs: [5, 9, 0], neighborPcs: [2, 4, 7], voicing: [53, 57, 60, 65] }
];
var SECTION_RANGES = [
  [60, 79],
  // Section 0: C4 - G5
  [64, 81],
  // Section 1: E4 - A5
  [67, 84]
  // Section 2: G4 - C6
];
function makeBandColor(r, g, b) {
  const rr = Math.min(255, Math.round(r));
  const gg = Math.min(255, Math.round(g));
  const bb = Math.min(255, Math.round(b));
  const hex = `#${[rr, gg, bb].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return { rgb: [rr, gg, bb], hex, luminance: 0.2126 * rr + 0.7152 * gg + 0.0722 * bb };
}
var FREE_CHORD_COLORS = {
  C: { normal: makeBandColor(232, 222, 204), thickened: makeBandColor(255, 245, 226) },
  // warm white
  G: { normal: makeBandColor(186, 212, 236), thickened: makeBandColor(206, 234, 255) },
  // light blue
  Am: { normal: makeBandColor(210, 194, 232), thickened: makeBandColor(232, 215, 254) },
  // light purple
  F: { normal: makeBandColor(188, 226, 200), thickened: makeBandColor(208, 248, 221) }
  // light green
};
function chordBandColor(chordName, thickened) {
  return thickened ? FREE_CHORD_COLORS[chordName].thickened : FREE_CHORD_COLORS[chordName].normal;
}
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
function bandIndexForY(y, startY) {
  return Math.floor(Math.max(0, startY - y) / FREE_BAND_HEIGHT);
}
function chordForBand(bandIndex) {
  const idx = (bandIndex % FREE_PROGRESSION.length + FREE_PROGRESSION.length) % FREE_PROGRESSION.length;
  return FREE_PROGRESSION[idx];
}
function isThickenedBand(bandIndex) {
  return bandIndex > 0 && bandIndex % THICKEN_EVERY_BANDS === 0;
}
function sectionForY(y, startY, goalY) {
  const span = Math.max(1, startY - goalY);
  const ratio = Math.max(0, Math.min(0.999999, (startY - y) / span));
  return Math.min(2, Math.floor(ratio * 3));
}
function pitchesInRange(pcs, lo, hi) {
  const out = [];
  for (let midi = lo; midi <= hi; midi++) {
    if (pcs.includes((midi % 12 + 12) % 12)) out.push(midi);
  }
  return out;
}
function bandLadder(chord, section) {
  const [lo, hi] = SECTION_RANGES[section];
  return pitchesInRange([...chord.chordPcs, ...chord.neighborPcs], lo, hi);
}
function nearestPreferHigher(sorted, target) {
  let best = sorted[0];
  let bestDist = Math.abs(best - target);
  for (let i = 1; i < sorted.length; i++) {
    const dist = Math.abs(sorted[i] - target);
    if (dist < bestDist || dist === bestDist && sorted[i] > best) {
      best = sorted[i];
      bestDist = dist;
    }
  }
  return best;
}
function goalTonicMidi(prevMidi) {
  const candidates = [72, 84];
  return nearestPreferHigher(candidates, prevMidi);
}
function arpeggioFromPitch(chord, baseMidi, section) {
  const [, sectionHi] = SECTION_RANGES[section];
  const hi = Math.max(sectionHi, SAMPLE_MAX_MIDI);
  const above = pitchesInRange(chord.chordPcs, baseMidi + 1, hi);
  return [baseMidi, ...above];
}
var RelativeFreePitcher = class {
  constructor(startY, goalY) {
    this.currentMidi = null;
    this.lastCloudKey = null;
    this.lastX = 0;
    this.lastY = 0;
    this.lastBand = null;
    this.lastSection = null;
    this.prevWasNeighbor = false;
    this.chordRun = 0;
    this.repeatBaseMidi = null;
    this.repeatStep = 0;
    this.startY = startY;
    this.goalY = goalY;
  }
  snapshot() {
    return {
      currentMidi: this.currentMidi,
      lastCloudKey: this.lastCloudKey,
      lastX: this.lastX,
      lastY: this.lastY,
      lastBand: this.lastBand,
      lastSection: this.lastSection,
      prevWasNeighbor: this.prevWasNeighbor,
      chordRun: this.chordRun,
      repeatBaseMidi: this.repeatBaseMidi,
      repeatStep: this.repeatStep
    };
  }
  restore(snap) {
    if (!snap) {
      this.currentMidi = null;
      this.lastCloudKey = null;
      this.lastX = 0;
      this.lastY = 0;
      this.lastBand = null;
      this.lastSection = null;
      this.prevWasNeighbor = false;
      this.chordRun = 0;
      this.repeatBaseMidi = null;
      this.repeatStep = 0;
      return;
    }
    this.currentMidi = snap.currentMidi;
    this.lastCloudKey = snap.lastCloudKey;
    this.lastX = snap.lastX;
    this.lastY = snap.lastY;
    this.lastBand = snap.lastBand;
    this.lastSection = snap.lastSection;
    this.prevWasNeighbor = snap.prevWasNeighbor;
    this.chordRun = snap.chordRun;
    this.repeatBaseMidi = snap.repeatBaseMidi;
    this.repeatStep = snap.repeatStep;
  }
  land(input) {
    var _a, _b;
    const bandIndex = bandIndexForY(input.y, this.startY);
    const section = sectionForY(input.y, this.startY, this.goalY);
    const chord = chordForBand(bandIndex);
    const [lo, hi] = SECTION_RANGES[section];
    const chordTones = pitchesInRange(chord.chordPcs, lo, hi);
    const ladder = bandLadder(chord, section);
    const thickened = isThickenedBand(bandIndex);
    const bandChanged = this.lastBand !== bandIndex;
    let chosenMidi;
    if (input.isGoal) {
      const ref = (_a = this.currentMidi) != null ? _a : FIRST_NOTE_TARGET_MIDI;
      chosenMidi = goalTonicMidi(ref);
      this.repeatBaseMidi = null;
      this.repeatStep = 0;
    } else if (this.currentMidi === null) {
      chosenMidi = nearestPreferHigher(chordTones, FIRST_NOTE_TARGET_MIDI);
      this.repeatBaseMidi = chosenMidi;
      this.repeatStep = 0;
    } else if (this.lastCloudKey === input.cloudKey) {
      const base = (_b = this.repeatBaseMidi) != null ? _b : this.currentMidi;
      const arp = arpeggioFromPitch(chord, base, section).filter((m) => m >= lo && m <= hi);
      const safeArp = arp.length > 0 ? arp : chordTones;
      this.repeatStep = (this.repeatStep + 1) % safeArp.length;
      chosenMidi = safeArp[this.repeatStep];
    } else {
      let refMidi = this.currentMidi;
      if (this.lastSection !== null && section !== this.lastSection) {
        while (refMidi < lo) refMidi += 12;
        while (refMidi > hi) refMidi -= 12;
      }
      if (bandChanged) {
        chosenMidi = nearestPreferHigher(chordTones, refMidi);
      } else {
        const dy = this.lastY - input.y;
        const absDy = Math.abs(dy);
        let steps;
        let dir;
        if (absDy < 12) {
          steps = 1;
          dir = input.x >= this.lastX ? 1 : -1;
        } else if (absDy < 50) {
          steps = 1;
          dir = dy >= 0 ? 1 : -1;
        } else if (absDy < 100) {
          steps = 2;
          dir = dy >= 0 ? 1 : -1;
        } else {
          steps = 3;
          dir = dy >= 0 ? 1 : -1;
        }
        const nearestIdx = ladder.reduce(
          (best, m, i) => Math.abs(m - refMidi) < Math.abs(ladder[best] - refMidi) ? i : best,
          0
        );
        let effDir = dir;
        let targetIdx = nearestIdx + effDir * steps;
        if (effDir > 0 && targetIdx >= ladder.length) {
          effDir = -1;
          targetIdx = Math.max(0, nearestIdx - steps);
        } else if (effDir < 0 && targetIdx < 0) {
          effDir = 1;
          targetIdx = Math.min(ladder.length - 1, nearestIdx + steps);
        }
        const candidate = ladder[targetIdx];
        const candidateIsChord = chord.chordPcs.includes((candidate % 12 + 12) % 12);
        const allowNeighbor = steps === 1 && !this.prevWasNeighbor && this.chordRun >= 3;
        if (candidateIsChord && Math.abs(candidate - refMidi) <= MAX_SAME_BAND_SEMITONES) {
          chosenMidi = candidate;
        } else if (allowNeighbor && Math.abs(candidate - refMidi) <= MAX_SAME_BAND_SEMITONES) {
          chosenMidi = candidate;
        } else {
          const pickChord = (direction, preferClosestToRef) => {
            const dirPool = chordTones.filter(
              (m) => (direction > 0 ? m > refMidi : m < refMidi) && Math.abs(m - refMidi) <= MAX_SAME_BAND_SEMITONES
            );
            if (dirPool.length === 0) return null;
            return preferClosestToRef ? nearestPreferHigher(dirPool, refMidi) : nearestPreferHigher(dirPool, candidate);
          };
          const preferNearestRef = this.prevWasNeighbor || steps === 1;
          const primary = pickChord(effDir, preferNearestRef);
          const bounced = primary != null ? primary : pickChord(effDir === 1 ? -1 : 1, preferNearestRef);
          const fallbackPool = chordTones.filter((m) => Math.abs(m - refMidi) <= MAX_SAME_BAND_SEMITONES);
          chosenMidi = bounced != null ? bounced : nearestPreferHigher(fallbackPool.length ? fallbackPool : chordTones, refMidi);
        }
      }
      this.repeatBaseMidi = chosenMidi;
      this.repeatStep = 0;
    }
    const isChordTone = chord.chordPcs.includes((chosenMidi % 12 + 12) % 12);
    this.currentMidi = chosenMidi;
    this.lastCloudKey = input.cloudKey;
    this.lastX = input.x;
    this.lastY = input.y;
    this.lastBand = bandIndex;
    this.lastSection = section;
    this.prevWasNeighbor = !isChordTone;
    this.chordRun = isChordTone ? this.chordRun + 1 : 0;
    return {
      midi: chosenMidi,
      bandIndex,
      section,
      chord,
      isChordTone,
      bandChanged,
      thickened,
      solfege: cMajorSolfege(chosenMidi)
    };
  }
};
function ornamentMidiForChord(chord, referenceMidi) {
  var _a;
  const candidates = pitchesInRange(chord.chordPcs, referenceMidi + 2, SAMPLE_MAX_MIDI);
  return (_a = candidates[0]) != null ? _a : Math.min(SAMPLE_MAX_MIDI, referenceMidi + 4);
}
function thickeningLayer(thickened, midi) {
  if (!thickened) return { melodyDb: 0, octaveDouble: null };
  return {
    melodyDb: ACCENT_DB,
    octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB }
  };
}

// minigame/src/music/replay.ts
var REPLAY_BPM = 100;
var REPLAY_BEAT_SEC = 60 / REPLAY_BPM;
var MAX_RECORDED_NOTES = 256;
var MAX_REPLAY_SEC = 30;
var TRUNCATED_FADE_IN_SEC = 1.5;
function intervalTicksToBeats(dtTicks) {
  if (dtTicks <= 10) return 0.5;
  if (dtTicks <= 20) return 1;
  return Math.min(2, Math.round(dtTicks * 0.06 / REPLAY_BEAT_SEC * 2) / 2);
}
function buildFreeReplay(recorded) {
  const capped = recorded.length > MAX_RECORDED_NOTES ? recorded.slice(recorded.length - MAX_RECORDED_NOTES) : [...recorded];
  if (capped.length === 0) {
    return {
      notes: [{ timeSec: 0, durationSec: REPLAY_BEAT_SEC, midi: 72, db: 0, hit: true }],
      totalSec: REPLAY_BEAT_SEC,
      fadeInSec: 0,
      title: "\u4F60\u7684\u6F14\u594F"
    };
  }
  const raw = [];
  let cursorSec = 0;
  for (let i = 0; i < capped.length; i++) {
    const cur = capped[i];
    const beats = cur.forcedBeats !== void 0 ? cur.forcedBeats : i < capped.length - 1 ? intervalTicksToBeats(Math.max(1, capped[i + 1].tick - cur.tick)) : 1;
    const durationSec = beats * REPLAY_BEAT_SEC;
    raw.push({
      timeSec: cursorSec,
      durationSec,
      midi: cur.midi,
      db: cur.db,
      hit: true,
      chord: cur.chord,
      label: cur.label,
      color: cur.color
    });
    cursorSec += durationSec;
  }
  const last = raw[raw.length - 1];
  if ((last.midi % 12 + 12) % 12 !== 0) {
    const tonic = last.midi >= 78 ? 84 : last.midi >= 66 ? 72 : 60;
    raw.push({
      timeSec: cursorSec,
      durationSec: REPLAY_BEAT_SEC * 1.5,
      midi: tonic,
      db: 0,
      hit: true
    });
    cursorSec += REPLAY_BEAT_SEC * 1.5;
  }
  let notes = raw;
  let totalSec = cursorSec;
  let fadeInSec = 0;
  if (totalSec > MAX_REPLAY_SEC) {
    const cutoff = totalSec - MAX_REPLAY_SEC;
    notes = raw.filter((note) => note.timeSec >= cutoff - 1e-6).map((note) => ({ ...note, timeSec: Math.max(0, note.timeSec - cutoff) }));
    totalSec = MAX_REPLAY_SEC;
    fadeInSec = TRUNCATED_FADE_IN_SEC;
  }
  return { notes, totalSec, fadeInSec, title: "\u4F60\u7684\u6F14\u594F" };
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

// minigame/src/music/ladder.ts
var LADDER_CYCLE_LENGTH = 12;
var LADDER_LAYER_MERGE_Y = 12;
var LADDER_COMBO_MAX_TICKS = 10;
var LADDER_COMBO_MIN_STREAK = 3;
var PASSING_NOTE_BEATS = 0.25;
var PASSING_NOTE_SEC = REPLAY_BEAT_SEC * PASSING_NOTE_BEATS;
var PASSING_NOTE_DB = -3;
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
var LADDER_SECTION_START_DEGREE = [0, 2, 4];
var LADDER_DEGREE_CHORD = {
  1: "C",
  2: "G",
  3: "Am",
  4: "F",
  5: "C",
  6: "F",
  7: "G"
};
var CHORD_BY_NAME = {
  C: FREE_PROGRESSION[0],
  G: FREE_PROGRESSION[1],
  Am: FREE_PROGRESSION[2],
  F: FREE_PROGRESSION[3]
};
function ladderChordByName(name) {
  return CHORD_BY_NAME[name];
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
function ladderNoteForLayer(layer, layerY, startY, goalY) {
  const section = sectionForY(layerY, startY, goalY);
  const slot = (layer % LADDER_CYCLE_LENGTH + LADDER_CYCLE_LENGTH) % LADDER_CYCLE_LENGTH;
  const startStep = LADDER_SECTION_START_DEGREE[section];
  let midi = cMajorDiatonicToMidi(startStep + slot);
  while (midi > SAMPLE_MAX_MIDI) midi -= 12;
  const degree = cMajorDegree(midi);
  const solfege = cMajorSolfege(midi);
  return {
    layer,
    slot,
    section,
    midi,
    degree,
    solfege,
    color: colorForLadderNote(midi)
  };
}
function selectLadderChord(currentChord, midi, forceC = false) {
  if (forceC) {
    const chord = CHORD_BY_NAME.C;
    return { chord, changed: (currentChord == null ? void 0 : currentChord.name) !== chord.name };
  }
  const pc = (Math.round(midi) % 12 + 12) % 12;
  if (currentChord && currentChord.chordPcs.includes(pc)) {
    return { chord: currentChord, changed: false };
  }
  const degree = cMajorDegree(midi);
  const next = CHORD_BY_NAME[LADDER_DEGREE_CHORD[degree]];
  return { chord: next, changed: (currentChord == null ? void 0 : currentChord.name) !== next.name };
}
function computePassingToneMidi(prevMidi, targetMidi) {
  if (prevMidi === null) return null;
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
var LadderMusicState = class {
  constructor(startY, goalY, layerYs) {
    this.currentChord = null;
    this.lastLayer = null;
    this.lastMidi = null;
    this.startY = startY;
    this.goalY = goalY;
    this.layerYs = layerYs;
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
    this.currentChord = snap.currentChord ? CHORD_BY_NAME[snap.currentChord] : null;
    this.lastLayer = snap.lastLayer;
    this.lastMidi = snap.lastMidi;
  }
  noteForLayer(layer) {
    var _a;
    const clamped = Math.max(0, Math.min(this.layerYs.length - 1, layer));
    const layerY = (_a = this.layerYs[clamped]) != null ? _a : this.startY;
    return ladderNoteForLayer(layer, layerY, this.startY, this.goalY);
  }
  landLayer(layer, doubleJumped = false) {
    const note = this.noteForLayer(layer);
    const cycleBoundary = layer > 0 && layer % LADDER_CYCLE_LENGTH === 0 && this.lastLayer !== null && this.lastLayer < layer;
    const thickened = cycleBoundary;
    const { chord, changed } = selectLadderChord(this.currentChord, note.midi, cycleBoundary);
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, note.midi) : null;
    this.currentChord = chord;
    this.lastLayer = layer;
    this.lastMidi = note.midi;
    return {
      layer,
      midi: note.midi,
      degree: note.degree,
      solfege: note.solfege,
      color: note.color,
      chord,
      chordChanged: changed,
      cycleBoundary,
      thickened,
      melodyDb: thickened ? ACCENT_DB : 0,
      octaveDouble: thickened ? { midi: note.midi + 12, db: OCTAVE_DOUBLE_DB } : null,
      passingMidi
    };
  }
  landGoal(doubleJumped = false) {
    var _a;
    const midi = goalTonicMidi((_a = this.lastMidi) != null ? _a : SAMPLE_MIN_MIDI);
    const { chord, changed } = selectLadderChord(this.currentChord, midi, true);
    const passingMidi = doubleJumped ? computePassingToneMidi(this.lastMidi, midi) : null;
    const color = colorForLadderNote(midi);
    this.currentChord = chord;
    this.lastLayer = this.layerYs.length - 1;
    this.lastMidi = midi;
    return {
      layer: this.lastLayer,
      midi,
      degree: 1,
      solfege: "do",
      color,
      chord,
      chordChanged: changed,
      cycleBoundary: false,
      thickened: true,
      melodyDb: ACCENT_DB,
      octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB },
      passingMidi
    };
  }
};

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

// minigame/src/side4/freePlay.ts
var DESIGN_WIDTH = 768;
var DESIGN_HEIGHT = 1024;
var SX = DESIGN_WIDTH / VIEW;
var SY = DESIGN_HEIGHT / VIEW;
var POPUP_LIFE_TICKS = 22;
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
function createFreePlayMod(world, level, player, isMusicEnabled) {
  const { startY, goalY } = extractLevelVerticalBounds(level.rows);
  const pitcher = new RelativeFreePitcher(startY, goalY);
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
  let currentBand = null;
  let lastPitchMidi = 64;
  const mod = {
    pitcher,
    recorded,
    popups,
    scheduler,
    startY,
    goalY,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return;
      const outcome = pitcher.land({
        cloudKey: rowIndex,
        x: obj.x,
        y: obj.y,
        isGoal: obj.param === MARKER.goal
      });
      const bandColor = chordBandColor(outcome.chord.name, outcome.thickened);
      popups.push({ text: outcome.solfege, x: obj.x + 12, y: obj.y - 4, color: bandColor.hex, age: 0 });
      const enabled = isMusicEnabled();
      if (enabled) {
        replaceLandingJump(w.sounds, true);
        let bandChord;
        if (currentBand !== outcome.bandIndex) {
          currentBand = outcome.bandIndex;
          bandChord = outcome.chord.voicing;
          player.playChord(bandChord, ACCOMP_DB);
        }
        const layer = thickeningLayer(outcome.thickened, outcome.midi);
        const isSpring = obj.type === OBJECT.spring;
        const playMidi = isSpring ? outcome.midi + 12 : outcome.midi;
        player.playNote({
          midi: playMidi,
          db: layer.melodyDb,
          glissandoSemitones: isSpring ? -5 : 0,
          glissandoSec: isSpring ? 0.09 : 0
        });
        if (layer.octaveDouble) {
          player.playNote({
            midi: isSpring ? layer.octaveDouble.midi + 12 : layer.octaveDouble.midi,
            db: layer.octaveDouble.db
          });
        }
        lastPitchMidi = playMidi;
        if (recorded.length >= MAX_RECORDED_NOTES) recorded.shift();
        recorded.push({
          tick: w.tick,
          midi: playMidi,
          db: layer.melodyDb,
          chord: bandChord,
          label: outcome.solfege,
          color: colorForLadderNote(playMidi).hex
        });
      } else {
        currentBand = outcome.bandIndex;
        lastPitchMidi = outcome.midi;
      }
      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointSnapshots.has(obj.param)) {
          checkpointSnapshots.set(obj.param, {
            recordLen: recorded.length,
            pitcher: pitcher.snapshot(),
            currentBand,
            lastPitchMidi
          });
        }
      }
    },
    stepAfter(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      if (!isMusicEnabled()) return;
      if (w.sounds.includes("double_jump")) {
        const chord = chordForBand(currentBand != null ? currentBand : 0);
        const graceMidi = ornamentMidiForChord(chord, lastPitchMidi);
        player.playNote({ midi: graceMidi, db: -6 });
      }
    },
    onReset(w) {
      syncObjectMap(w);
      popups.length = 0;
      const snap = w.checkpoint === MARKER.start ? void 0 : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        pitcher.restore(snap.pitcher);
        currentBand = snap.currentBand;
        lastPitchMidi = snap.lastPitchMidi;
        if (recorded.length > snap.recordLen) recorded.length = snap.recordLen;
      } else {
        pitcher.restore();
        currentBand = null;
        lastPitchMidi = 64;
        recorded.length = 0;
      }
      player.stopAll();
    },
    drawCloud(ctx, art, obj, x, y) {
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const band = bandIndexForY(obj.y, startY);
      const chord = chordForBand(band);
      const color = chordBandColor(chord.name, isThickenedBand(band));
      art.sprite(ctx, "plat_normal", x, y, void 0, void 0, color.rgb);
      return true;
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
      builtReplay = buildFreeReplay(recorded);
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec, { fadeInSec: builtReplay.fadeInSec });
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

// minigame/src/side4/songPlay.ts
var SIDE4_ROOT = "subpkg_side4";
var DESIGN_WIDTH2 = 768;
var DESIGN_HEIGHT2 = 1024;
var SX2 = DESIGN_WIDTH2 / VIEW;
var SY2 = DESIGN_HEIGHT2 / VIEW;
var POPUP_LIFE_TICKS2 = 22;
var SPRING_FLYOVER_STAGGER_SEC = 0.07;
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
  let progress = -1;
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
        lastFlyoverNote = null;
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          player.playNote({ midi: 65, db: 0 });
        }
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
        if (popups[i].age >= POPUP_LIFE_TICKS2) popups.splice(i, 1);
      }
      if (!flyoverActive) return;
      if (w.player.vy >= 0 || w.player.state === "dead" || w.player.state === "hurt") {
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
    }
  };
  return mod;
}

// minigame/src/side4/ladderPlay.ts
var DESIGN_WIDTH3 = 768;
var DESIGN_HEIGHT3 = 1024;
var SX3 = DESIGN_WIDTH3 / VIEW;
var SY3 = DESIGN_HEIGHT3 / VIEW;
var POPUP_LIFE_TICKS3 = 22;
function createLadderPlayMod(world, level, player, isMusicEnabled) {
  var _a, _b, _c, _d;
  const { startY, goalY } = extractLevelVerticalBounds(level.rows);
  const meta = (_a = level.side4) != null ? _a : {};
  const layerYs = (_b = meta.layerYs) != null ? _b : [];
  const layerCount = (_c = meta.layerCount) != null ? _c : layerYs.length;
  const rowToLayer = /* @__PURE__ */ new Map();
  for (const entry of (_d = meta.clouds) != null ? _d : []) {
    rowToLayer.set(entry.row, entry.layer);
  }
  let goalLayer = layerCount;
  for (let i = 0; i < level.rows.length; i++) {
    if (level.rows[i][3] === MARKER.goal) {
      const gl = rowToLayer.get(i);
      if (gl !== void 0 && gl < goalLayer) goalLayer = gl;
    }
  }
  const music = new LadderMusicState(startY, goalY, layerYs);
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
    if (recorded.length >= MAX_RECORDED_NOTES) {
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
      player.playChord(outcome.chord.voicing, ACCOMP_DB, noteDelay);
    }
  };
  const recordOutcome = (tick, outcome, isFlyover) => {
    if (outcome.passingMidi !== null) {
      pushRecorded({
        tick,
        midi: outcome.passingMidi,
        db: PASSING_NOTE_DB,
        forcedBeats: PASSING_NOTE_BEATS,
        label: cMajorSolfege(outcome.passingMidi),
        color: colorForLadderNote(outcome.passingMidi).hex
      });
    }
    const chordVoicing = outcome.chordChanged ? outcome.chord.voicing : void 0;
    if (isFlyover) {
      comboCount = 0;
      comboIndices = [];
      pushRecorded({
        tick,
        midi: outcome.midi,
        db: outcome.melodyDb,
        chord: chordVoicing,
        forcedBeats: 0.5,
        label: outcome.solfege,
        color: outcome.color.hex
      });
      return;
    }
    const dtTicks = lastLandTick === null ? null : tick - lastLandTick;
    if (dtTicks !== null && dtTicks > 20 && comboCount < LADDER_COMBO_MIN_STREAK && comboIndices.length > 0) {
      const prevIdx = comboIndices[comboIndices.length - 1];
      if (recorded[prevIdx]) recorded[prevIdx].forcedBeats = void 0;
    }
    const noteIdx = pushRecorded({
      tick,
      midi: outcome.midi,
      db: outcome.melodyDb,
      chord: chordVoicing,
      forcedBeats: 1,
      label: outcome.solfege,
      color: outcome.color.hex
    });
    if (dtTicks !== null && dtTicks <= LADDER_COMBO_MAX_TICKS) {
      comboCount++;
      comboIndices.push(noteIdx);
      if (comboCount >= LADDER_COMBO_MIN_STREAK) {
        for (const ci of comboIndices) {
          if (recorded[ci]) recorded[ci].forcedBeats = 0.5;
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
    recordOutcome(w.tick, outcome, false);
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
        if (popups[i].age >= POPUP_LIFE_TICKS3) popups.splice(i, 1);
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
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal || obj.param > 0) return false;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return false;
      const layer = rowToLayer.get(rowIndex);
      if (layer === void 0) return false;
      const note = music.noteForLayer(layer);
      art.sprite(ctx, "plat_normal", x, y, void 0, void 0, note.color.rgb);
      return true;
    },
    drawFront(ctx, _art, _w, camera) {
      if (popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS3;
        const sx = p.x * SX3;
        const sy = (p.y - camera) * SY3 - t * 44;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },
    onClear() {
      builtReplay = buildFreeReplay(recorded);
      if (isMusicEnabled()) {
        scheduler.start(builtReplay.notes, builtReplay.totalSec, { fadeInSec: builtReplay.fadeInSec });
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
  } else if ((meta == null ? void 0 : meta.mode) === "ladder" && Array.isArray(meta.clouds)) {
    world.sideMod = createLadderPlayMod(world, level, player, () => musicEnabledFn());
  } else {
    world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
  }
}
function dispose() {
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
