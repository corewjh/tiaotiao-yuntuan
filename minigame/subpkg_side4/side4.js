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
  FREE_BAND_HEIGHT: () => FREE_BAND_HEIGHT,
  FREE_PROGRESSION: () => FREE_PROGRESSION,
  GOAL_TONIC_MIDI: () => GOAL_TONIC_MIDI,
  NEUTRAL_CLOUD_COLOR: () => NEUTRAL_CLOUD_COLOR,
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SECTION_RANGES: () => SECTION_RANGES,
  SKIPPED_REPLAY_DB: () => SKIPPED_REPLAY_DB,
  SONG_CHORDS: () => SONG_CHORDS,
  SONG_MOLI: () => SONG_MOLI,
  SONG_SKIP_THRESHOLD: () => SONG_SKIP_THRESHOLD,
  assignFreeCloudPitches: () => assignFreeCloudPitches,
  attach: () => attach,
  bossClass: () => bossClass,
  buildFreeReplay: () => buildFreeReplay,
  buildSongReplay: () => buildSongReplay,
  cloudArpeggio: () => cloudArpeggio,
  colorForSongNote: () => colorForSongNote,
  createFreePlayMod: () => createFreePlayMod,
  createSongPlayMod: () => createSongPlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  dispose: () => dispose,
  extractCloudPoints: () => extractCloudPoints,
  isThickenedBand: () => isThickenedBand,
  midiToName: () => midiToName,
  nameToMidi: () => nameToMidi,
  pickAvoidanceChordTone: () => pickAvoidanceChordTone,
  pickRepeatChordTone: () => pickRepeatChordTone,
  replaceLandingJump: () => replaceLandingJump,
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
var SKIPPED_REPLAY_DB = -12;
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
      this.player.playNote({
        midi: note.midi,
        db: note.db + fadeDb,
        delaySec,
        reverb: note.reverb
      });
      if (note.chord && note.chord.length > 0) {
        this.player.playChord(note.chord, this.accompanimentDb + fadeDb, delaySec);
      }
    }
  }
};

// minigame/src/music/harmony.ts
var FREE_BAND_HEIGHT = 320;
var THICKEN_EVERY_BANDS = 3;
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
var GOAL_TONIC_MIDI = 84;
function mulberry32(seed) {
  let state = (seed | 0) >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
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
function nearestAtOrAbove(sorted, target, floor) {
  const eligible = sorted.filter((m) => m >= floor);
  const pool = eligible.length > 0 ? eligible : sorted;
  let best = pool[0];
  let bestDist = Math.abs(best - target);
  for (const m of pool) {
    const dist = Math.abs(m - target);
    if (dist < bestDist) {
      best = m;
      bestDist = dist;
    }
  }
  return best;
}
function assignFreeCloudPitches(clouds, startY, goalY, seed) {
  const rng = mulberry32(seed);
  const result = /* @__PURE__ */ new Map();
  const groups = /* @__PURE__ */ new Map();
  for (const cloud of clouds) {
    const bandIndex = bandIndexForY(cloud.y, startY);
    const section = sectionForY(cloud.y, startY, goalY);
    const chord = chordForBand(bandIndex);
    if (cloud.isGoal) {
      result.set(cloud.index, {
        index: cloud.index,
        midi: GOAL_TONIC_MIDI,
        bandIndex,
        section,
        chord,
        isChordTone: chord.chordPcs.includes(0),
        isGoal: true,
        thickened: isThickenedBand(bandIndex)
      });
      continue;
    }
    const key = `${bandIndex}:${section}`;
    let group = groups.get(key);
    if (!group) {
      group = { bandIndex, section, items: [] };
      groups.set(key, group);
    }
    group.items.push(cloud);
  }
  const orderedGroups = [...groups.values()].sort((a, b) => a.bandIndex - b.bandIndex || a.section - b.section);
  for (const group of orderedGroups) {
    const { bandIndex, section, items } = group;
    const chord = chordForBand(bandIndex);
    const [lo, hi] = SECTION_RANGES[section];
    const chordTones = pitchesInRange(chord.chordPcs, lo, hi);
    const neighborTones = pitchesInRange(chord.neighborPcs, lo, hi);
    const thickened = isThickenedBand(bandIndex);
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x || a.index - b.index);
    const count = sorted.length;
    let prevMidi = lo;
    let chordCount = 0;
    for (let i = 0; i < count; i++) {
      const cloud = sorted[i];
      const u = count > 1 ? i / (count - 1) : 0.5;
      const target = lo + u * (hi - lo);
      const remaining = count - i;
      const needed = Math.ceil(count * 0.65) - chordCount;
      const forceChord = needed >= remaining;
      const wantChord = forceChord || neighborTones.length === 0 || rng() < 0.72;
      const primary = wantChord ? chordTones : neighborTones;
      const eligible = primary.filter((m) => m >= prevMidi);
      const chosen = eligible.length > 0 ? nearestAtOrAbove(primary, target, prevMidi) : nearestAtOrAbove(chordTones, target, prevMidi);
      const isChordTone = chord.chordPcs.includes((chosen % 12 + 12) % 12);
      if (isChordTone) chordCount++;
      prevMidi = chosen;
      result.set(cloud.index, {
        index: cloud.index,
        midi: chosen,
        bandIndex,
        section,
        chord,
        isChordTone,
        isGoal: false,
        thickened
      });
    }
  }
  return result;
}
function cloudArpeggio(assignment) {
  if (assignment.isGoal) return [assignment.midi];
  const [, sectionHi] = SECTION_RANGES[assignment.section];
  const hi = Math.max(sectionHi, SAMPLE_MAX_MIDI);
  const above = pitchesInRange(assignment.chord.chordPcs, assignment.midi + 1, hi);
  return [assignment.midi, ...above];
}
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
    const beats = i < capped.length - 1 ? intervalTicksToBeats(Math.max(1, capped[i + 1].tick - cur.tick)) : 1;
    const durationSec = beats * REPLAY_BEAT_SEC;
    raw.push({
      timeSec: cursorSec,
      durationSec,
      midi: cur.midi,
      db: cur.db,
      hit: true,
      chord: cur.chord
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
var REPLAY_UI = {
  box: { x: 61, y: 24, w: 646, h: 168 },
  ribbon: { x: 78, y: 92, w: 612, h: 86 },
  playheadX: 164,
  pxPerSec: 145,
  replayBtn: { x: 472, y: 36, w: 102, h: 42 },
  skipBtn: { x: 586, y: 36, w: 102, h: 42 }
};
function insideRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function replayActionAt(x, y, playing) {
  if (playing && insideRect(x, y, REPLAY_UI.skipBtn)) return "skip";
  if (insideRect(x, y, REPLAY_UI.replayBtn)) return "replay";
  return null;
}
function drawReplayOverlay(ctx, scheduler, meta, musicEnabled) {
  var _a;
  const { box, ribbon, playheadX, pxPerSec, replayBtn, skipBtn } = REPLAY_UI;
  ctx.save();
  ctx.fillStyle = "rgba(255, 252, 245, 0.92)";
  ctx.strokeStyle = "#2b3566";
  ctx.lineWidth = 3;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = "#171c44";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(meta.title, box.x + 20, box.y + 34);
  if (meta.subtitle) {
    ctx.fillStyle = "#4d5c88";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(meta.subtitle, box.x + 20, box.y + 66);
  } else if (!musicEnabled) {
    ctx.fillStyle = "#6c7694";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("\u97F3\u4E50\u5DF2\u5173\u95ED", box.x + 20, box.y + 66);
  }
  const drawPill = (rect, label, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
  };
  drawPill(replayBtn, "\u91CD\u542C", "#ffe694");
  if (scheduler.playing) drawPill(skipBtn, "\u8DF3\u8FC7", "#e7eefc");
  ctx.fillStyle = "rgba(186, 224, 255, 0.38)";
  ctx.fillRect(ribbon.x, ribbon.y, ribbon.w, ribbon.h);
  ctx.strokeStyle = "rgba(63, 108, 214, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playheadX, ribbon.y + 4);
  ctx.lineTo(playheadX, ribbon.y + ribbon.h - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(ribbon.x, ribbon.y, ribbon.w, ribbon.h);
  ctx.clip();
  const elapsed = scheduler.elapsedSec;
  for (const note of scheduler.notes) {
    const nx = playheadX + (note.timeSec - elapsed) * pxPerSec;
    if (nx < ribbon.x - 24 || nx > ribbon.x + ribbon.w + 24) continue;
    const norm = Math.max(0, Math.min(1, (note.midi - 60) / 24));
    const ny = ribbon.y + ribbon.h - 14 - norm * (ribbon.h - 28);
    const active = Math.abs(note.timeSec - elapsed) < 0.14 && scheduler.playing;
    const radius = active ? 11 : 7;
    ctx.globalAlpha = note.hit === false ? 0.35 : active ? 1 : 0.85;
    ctx.fillStyle = (_a = note.color) != null ? _a : active ? "#ff9f43" : "#4b7bec";
    ctx.beginPath();
    ctx.arc(nx, ny, radius, 0, Math.PI * 2);
    ctx.fill();
    if (note.label && active) {
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(note.label, nx, ny - 16);
    }
  }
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
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] },
  // cyan
  la: { low: [59, 98, 196], mid: [108, 156, 242], high: [164, 198, 255] }
  // blue
};
var NEUTRAL_CLOUD_COLOR = rgbToColor(204, 212, 228);
function colorForSongNote(solfege, midi) {
  const entry = PENTATONIC_BASE_RGB[solfege];
  const [r, g, b] = midi < 65 ? entry.low : midi >= 72 ? entry.high : entry.mid;
  return rgbToColor(r, g, b);
}
function pickAvoidanceChordTone(chordName, melodyMidi, stepIndex = 0) {
  var _a;
  const chord = (_a = SONG_CHORDS[chordName]) != null ? _a : SONG_CHORDS.F;
  const inOctave = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes((midi % 12 + 12) % 12)) inOctave.push(midi);
  }
  const safe = inOctave.filter((midi) => Math.abs(midi - melodyMidi) > 2);
  const pool = safe.length > 0 ? safe : inOctave;
  return pool[(stepIndex % pool.length + pool.length) % pool.length];
}
function pickRepeatChordTone(chordName, stepIndex = 0) {
  var _a;
  const chord = (_a = SONG_CHORDS[chordName]) != null ? _a : SONG_CHORDS.F;
  const inOctave = [];
  for (let midi = 60; midi <= 72; midi++) {
    if (chord.pcs.includes((midi % 12 + 12) % 12)) inOctave.push(midi);
  }
  return inOctave[(stepIndex % inOctave.length + inOctave.length) % inOctave.length];
}
var SONG_SKIP_THRESHOLD = 0.4;
function buildSongReplay(score, hitIndices) {
  var _a, _b;
  const beatSec = 60 / score.bpm || REPLAY_BEAT_SEC;
  const notes = [];
  let prevBarHalf = "";
  for (const spec of score.notes) {
    const hit = hitIndices.has(spec.index);
    const halfKey = `${spec.bar}:${spec.beatInBar < 2 ? 0 : 1}`;
    const chord = halfKey !== prevBarHalf ? (_b = (_a = SONG_CHORDS[spec.chord]) == null ? void 0 : _a.voicing) != null ? _b : SONG_CHORDS.F.voicing : void 0;
    prevBarHalf = halfKey;
    const color = colorForSongNote(spec.solfege, spec.midi).hex;
    notes.push({
      timeSec: spec.beatOffset * beatSec,
      durationSec: spec.beats * beatSec,
      midi: spec.midi,
      db: hit ? 0 : SKIPPED_REPLAY_DB,
      reverb: hit,
      label: spec.solfege,
      color,
      hit,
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
    subtitle: highSkip ? `\u4F60\u8E29\u4E86 ${hitCount}/${totalNotes} \u4E2A\u97F3` : void 0,
    hitCount,
    totalNotes,
    skipRate
  };
}
function songNoteGain(thickened, midi) {
  if (!thickened) return { melodyDb: 0, octaveDouble: null };
  return { melodyDb: ACCENT_DB, octaveDouble: { midi: midi + 12, db: OCTAVE_DOUBLE_DB } };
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
function isPlatformType(type) {
  return type === OBJECT.platform || type === OBJECT.vanish || type === OBJECT.spike || type === OBJECT.spring || type === OBJECT.flipCloud;
}
function extractCloudPoints(rows) {
  let startY = 0;
  let goalY = Infinity;
  const clouds = [];
  for (let i = 0; i < rows.length; i++) {
    const [x, y, type, param] = rows[i];
    if (!isPlatformType(type)) continue;
    if (type === OBJECT.platform && param === MARKER.start) startY = y;
    const isGoal = param === MARKER.goal;
    if (isGoal && y < goalY) goalY = y;
    clouds.push({ index: i, x, y, isGoal });
  }
  if (!Number.isFinite(goalY)) goalY = Math.min(...clouds.map((c) => c.y));
  return { clouds, startY, goalY };
}
function createFreePlayMod(world, level, player, isMusicEnabled) {
  const { clouds, startY, goalY } = extractCloudPoints(level.rows);
  const assignments = assignFreeCloudPitches(clouds, startY, goalY, level.id);
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  const recorded = [];
  const checkpointRecordLen = /* @__PURE__ */ new Map();
  const scheduler = new ReplayScheduler(player);
  let builtReplay = null;
  let currentBand = null;
  let lastCloud = null;
  let repeatStep = 0;
  let lastPitchMidi = 72;
  const mod = {
    assignments,
    recorded,
    scheduler,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointRecordLen.has(obj.param)) checkpointRecordLen.set(obj.param, recorded.length);
      }
      const rowIndex = objectToRowIndex.get(obj);
      const info = rowIndex !== void 0 ? assignments.get(rowIndex) : void 0;
      if (!info) return;
      const enabled = isMusicEnabled();
      if (!enabled) return;
      replaceLandingJump(w.sounds, true);
      let baseMidi = info.midi;
      if (lastCloud === obj) {
        const arp = cloudArpeggio(info);
        repeatStep = (repeatStep + 1) % arp.length;
        baseMidi = arp[repeatStep];
      } else {
        lastCloud = obj;
        repeatStep = 0;
      }
      let bandChord;
      if (currentBand !== info.bandIndex) {
        currentBand = info.bandIndex;
        bandChord = info.chord.voicing;
        player.playChord(bandChord, ACCOMP_DB);
      }
      const layer = thickeningLayer(info.thickened, baseMidi);
      const isSpring = obj.type === OBJECT.spring;
      const playMidi = isSpring ? baseMidi + 12 : baseMidi;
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
      recorded.push({ tick: w.tick, midi: playMidi, db: layer.melodyDb, chord: bandChord });
    },
    stepAfter(w) {
      if (!isMusicEnabled()) return;
      if (w.sounds.includes("double_jump")) {
        const chord = chordForBand(currentBand != null ? currentBand : 0);
        const graceMidi = ornamentMidiForChord(chord, lastPitchMidi);
        player.playNote({ midi: graceMidi, db: -6 });
      }
    },
    onReset(w) {
      var _a;
      syncObjectMap(w);
      currentBand = null;
      lastCloud = null;
      repeatStep = 0;
      const keep = w.checkpoint === MARKER.start ? 0 : (_a = checkpointRecordLen.get(w.checkpoint)) != null ? _a : 0;
      if (recorded.length > keep) recorded.length = keep;
      player.stopAll();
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
    drawClear(ctx) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled());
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

// minigame/subpkg_side4/song_moli.json
var song_moli_default = {
  title: "\u8309\u8389\u82B1",
  key: "F",
  timeSignature: "4/4",
  bpm: 100,
  bars: [
    {
      bar: 1,
      chords: [
        "F",
        "Dm"
      ],
      thickened: false
    },
    {
      bar: 2,
      chords: [
        "Bbadd9",
        "C"
      ],
      thickened: true
    },
    {
      bar: 3,
      chords: [
        "F",
        "Dm"
      ],
      thickened: false
    },
    {
      bar: 4,
      chords: [
        "Bbadd9",
        "F"
      ],
      thickened: false
    },
    {
      bar: 5,
      chords: [
        "Bbadd9",
        "F"
      ],
      thickened: false
    },
    {
      bar: 6,
      chords: [
        "Dm7",
        "C"
      ],
      thickened: false
    },
    {
      bar: 7,
      chords: [
        "Fadd9",
        "Am7"
      ],
      thickened: false
    },
    {
      bar: 8,
      chords: [
        "C7sus4",
        "F"
      ],
      thickened: false
    },
    {
      bar: 9,
      chords: [
        "Fadd9",
        "Gm7"
      ],
      thickened: false
    },
    {
      bar: 10,
      chords: [
        "Dm7",
        "Bbadd9"
      ],
      thickened: true
    },
    {
      bar: 11,
      chords: [
        "Gm7",
        "Dm7"
      ],
      thickened: false
    },
    {
      bar: 12,
      chords: [
        "Bbadd9",
        "Dm7"
      ],
      thickened: false
    },
    {
      bar: 13,
      chords: [
        "Gm7",
        "C7sus4"
      ],
      thickened: true
    },
    {
      bar: 14,
      chords: [
        "F"
      ],
      thickened: true
    }
  ],
  notes: [
    {
      index: 0,
      bar: 1,
      beatInBar: 0,
      beatOffset: 0,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 1,
      chord: "F",
      thickened: false
    },
    {
      index: 1,
      bar: 1,
      beatInBar: 1,
      beatOffset: 1,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 2,
      bar: 1,
      beatInBar: 1.5,
      beatOffset: 1.5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 3,
      bar: 1,
      beatInBar: 2,
      beatOffset: 2,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 4,
      bar: 1,
      beatInBar: 2.5,
      beatOffset: 2.5,
      degree: "1'",
      solfege: "do",
      pitch: "F5",
      midi: 77,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 5,
      bar: 1,
      beatInBar: 3,
      beatOffset: 3,
      degree: "1'",
      solfege: "do",
      pitch: "F5",
      midi: 77,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 6,
      bar: 1,
      beatInBar: 3.5,
      beatOffset: 3.5,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 7,
      bar: 2,
      beatInBar: 0,
      beatOffset: 4,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Bbadd9",
      thickened: true
    },
    {
      index: 8,
      bar: 2,
      beatInBar: 1,
      beatOffset: 5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "Bbadd9",
      thickened: true
    },
    {
      index: 9,
      bar: 2,
      beatInBar: 1.5,
      beatOffset: 5.5,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Bbadd9",
      thickened: true
    },
    {
      index: 10,
      bar: 2,
      beatInBar: 2,
      beatOffset: 6,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 2,
      chord: "C",
      thickened: true
    },
    {
      index: 11,
      bar: 3,
      beatInBar: 0,
      beatOffset: 8,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 1,
      chord: "F",
      thickened: false
    },
    {
      index: 12,
      bar: 3,
      beatInBar: 1,
      beatOffset: 9,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 13,
      bar: 3,
      beatInBar: 1.5,
      beatOffset: 9.5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 14,
      bar: 3,
      beatInBar: 2,
      beatOffset: 10,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 15,
      bar: 3,
      beatInBar: 2.5,
      beatOffset: 10.5,
      degree: "1'",
      solfege: "do",
      pitch: "F5",
      midi: 77,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 16,
      bar: 3,
      beatInBar: 3,
      beatOffset: 11,
      degree: "1'",
      solfege: "do",
      pitch: "F5",
      midi: 77,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 17,
      bar: 3,
      beatInBar: 3.5,
      beatOffset: 11.5,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm",
      thickened: false
    },
    {
      index: 18,
      bar: 4,
      beatInBar: 0,
      beatOffset: 12,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 19,
      bar: 4,
      beatInBar: 1,
      beatOffset: 13,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 20,
      bar: 4,
      beatInBar: 1.5,
      beatOffset: 13.5,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 21,
      bar: 4,
      beatInBar: 2,
      beatOffset: 14,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 2,
      chord: "F",
      thickened: false
    },
    {
      index: 22,
      bar: 5,
      beatInBar: 0,
      beatOffset: 16,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 23,
      bar: 5,
      beatInBar: 1,
      beatOffset: 17,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 24,
      bar: 5,
      beatInBar: 2,
      beatOffset: 18,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "F",
      thickened: false
    },
    {
      index: 25,
      bar: 5,
      beatInBar: 3,
      beatOffset: 19,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 26,
      bar: 5,
      beatInBar: 3.5,
      beatOffset: 19.5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "F",
      thickened: false
    },
    {
      index: 27,
      bar: 6,
      beatInBar: 0,
      beatOffset: 20,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 1,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 28,
      bar: 6,
      beatInBar: 1,
      beatOffset: 21,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 29,
      bar: 6,
      beatInBar: 1.5,
      beatOffset: 21.5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 30,
      bar: 6,
      beatInBar: 2,
      beatOffset: 22,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 2,
      chord: "C",
      thickened: false
    },
    {
      index: 31,
      bar: 7,
      beatInBar: 0,
      beatOffset: 24,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 1,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 32,
      bar: 7,
      beatInBar: 1,
      beatOffset: 25,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 33,
      bar: 7,
      beatInBar: 1.5,
      beatOffset: 25.5,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 34,
      bar: 7,
      beatInBar: 2,
      beatOffset: 26,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Am7",
      thickened: false
    },
    {
      index: 35,
      bar: 7,
      beatInBar: 3,
      beatOffset: 27,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Am7",
      thickened: false
    },
    {
      index: 36,
      bar: 7,
      beatInBar: 3.5,
      beatOffset: 27.5,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "Am7",
      thickened: false
    },
    {
      index: 37,
      bar: 8,
      beatInBar: 0,
      beatOffset: 28,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 1,
      chord: "C7sus4",
      thickened: false
    },
    {
      index: 38,
      bar: 8,
      beatInBar: 1,
      beatOffset: 29,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "C7sus4",
      thickened: false
    },
    {
      index: 39,
      bar: 8,
      beatInBar: 1.5,
      beatOffset: 29.5,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "C7sus4",
      thickened: false
    },
    {
      index: 40,
      bar: 8,
      beatInBar: 2,
      beatOffset: 30,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 2,
      chord: "F",
      thickened: false
    },
    {
      index: 41,
      bar: 9,
      beatInBar: 0,
      beatOffset: 32,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 42,
      bar: 9,
      beatInBar: 0.5,
      beatOffset: 32.5,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 43,
      bar: 9,
      beatInBar: 1,
      beatOffset: 33,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 44,
      bar: 9,
      beatInBar: 1.5,
      beatOffset: 33.5,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Fadd9",
      thickened: false
    },
    {
      index: 45,
      bar: 9,
      beatInBar: 2,
      beatOffset: 34,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 1.5,
      chord: "Gm7",
      thickened: false
    },
    {
      index: 46,
      bar: 9,
      beatInBar: 3.5,
      beatOffset: 35.5,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Gm7",
      thickened: false
    },
    {
      index: 47,
      bar: 10,
      beatInBar: 0,
      beatOffset: 36,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 1,
      chord: "Dm7",
      thickened: true
    },
    {
      index: 48,
      bar: 10,
      beatInBar: 1,
      beatOffset: 37,
      degree: "6",
      solfege: "la",
      pitch: "D5",
      midi: 74,
      beats: 0.5,
      chord: "Dm7",
      thickened: true
    },
    {
      index: 49,
      bar: 10,
      beatInBar: 1.5,
      beatOffset: 37.5,
      degree: "1'",
      solfege: "do",
      pitch: "F5",
      midi: 77,
      beats: 0.5,
      chord: "Dm7",
      thickened: true
    },
    {
      index: 50,
      bar: 10,
      beatInBar: 2,
      beatOffset: 38,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 2,
      chord: "Bbadd9",
      thickened: true
    },
    {
      index: 51,
      bar: 11,
      beatInBar: 0,
      beatOffset: 40,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 1,
      chord: "Gm7",
      thickened: false
    },
    {
      index: 52,
      bar: 11,
      beatInBar: 1,
      beatOffset: 41,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Gm7",
      thickened: false
    },
    {
      index: 53,
      bar: 11,
      beatInBar: 1.5,
      beatOffset: 41.5,
      degree: "5",
      solfege: "sol",
      pitch: "C5",
      midi: 72,
      beats: 0.5,
      chord: "Gm7",
      thickened: false
    },
    {
      index: 54,
      bar: 11,
      beatInBar: 2,
      beatOffset: 42,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 55,
      bar: 11,
      beatInBar: 2.5,
      beatOffset: 42.5,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 56,
      bar: 11,
      beatInBar: 3,
      beatOffset: 43,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 57,
      bar: 11,
      beatInBar: 3.5,
      beatOffset: 43.5,
      degree: "6,",
      solfege: "la",
      pitch: "D4",
      midi: 62,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 58,
      bar: 12,
      beatInBar: 0,
      beatOffset: 44,
      degree: "5,",
      solfege: "sol",
      pitch: "C4",
      midi: 60,
      beats: 2,
      chord: "Bbadd9",
      thickened: false
    },
    {
      index: 59,
      bar: 12,
      beatInBar: 2,
      beatOffset: 46,
      degree: "6,",
      solfege: "la",
      pitch: "D4",
      midi: 62,
      beats: 1,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 60,
      bar: 12,
      beatInBar: 3,
      beatOffset: 47,
      degree: "6,",
      solfege: "la",
      pitch: "D4",
      midi: 62,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 61,
      bar: 12,
      beatInBar: 3.5,
      beatOffset: 47.5,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "Dm7",
      thickened: false
    },
    {
      index: 62,
      bar: 13,
      beatInBar: 0,
      beatOffset: 48,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 1.5,
      chord: "Gm7",
      thickened: true
    },
    {
      index: 63,
      bar: 13,
      beatInBar: 1.5,
      beatOffset: 49.5,
      degree: "3",
      solfege: "mi",
      pitch: "A4",
      midi: 69,
      beats: 0.5,
      chord: "Gm7",
      thickened: true
    },
    {
      index: 64,
      bar: 13,
      beatInBar: 2,
      beatOffset: 50,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "C7sus4",
      thickened: true
    },
    {
      index: 65,
      bar: 13,
      beatInBar: 2.5,
      beatOffset: 50.5,
      degree: "2",
      solfege: "re",
      pitch: "G4",
      midi: 67,
      beats: 0.5,
      chord: "C7sus4",
      thickened: true
    },
    {
      index: 66,
      bar: 13,
      beatInBar: 3,
      beatOffset: 51,
      degree: "1",
      solfege: "do",
      pitch: "F4",
      midi: 65,
      beats: 0.5,
      chord: "C7sus4",
      thickened: true
    },
    {
      index: 67,
      bar: 13,
      beatInBar: 3.5,
      beatOffset: 51.5,
      degree: "6,",
      solfege: "la",
      pitch: "D4",
      midi: 62,
      beats: 0.5,
      chord: "C7sus4",
      thickened: true
    },
    {
      index: 68,
      bar: 14,
      beatInBar: 0,
      beatOffset: 52,
      degree: "5,",
      solfege: "sol",
      pitch: "C4",
      midi: 60,
      beats: 4,
      chord: "F",
      thickened: true
    }
  ]
};

// minigame/src/side4/songPlay.ts
var SONG_MOLI = song_moli_default;
var DESIGN_WIDTH = 768;
var DESIGN_HEIGHT = 1024;
var SX = DESIGN_WIDTH / VIEW;
var SY = DESIGN_HEIGHT / VIEW;
var POPUP_LIFE_TICKS = 22;
function createSongPlayMod(world, level, player, isMusicEnabled, score = SONG_MOLI) {
  var _a, _b, _c, _d;
  const meta = (_a = level.side4) != null ? _a : {};
  const mainRowToNote = /* @__PURE__ */ new Map();
  const nonMainRows = new Set((_b = meta.nonMainRows) != null ? _b : []);
  for (let i = 0; i < ((_d = (_c = meta.mainPathRows) == null ? void 0 : _c.length) != null ? _d : 0); i++) {
    mainRowToNote.set(meta.mainPathRows[i], i);
  }
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  let progress = -1;
  const hitIndices = /* @__PURE__ */ new Set();
  const skippedIndices = /* @__PURE__ */ new Set();
  const checkpointSnapshots = /* @__PURE__ */ new Map();
  const popups = [];
  const scheduler = new ReplayScheduler(player);
  let builtReplay = null;
  let repeatStep = 0;
  let nonMainStep = 0;
  const currentNote = () => score.notes[Math.max(0, Math.min(score.notes.length - 1, progress >= 0 ? progress : 0))];
  const mod = {
    score,
    scheduler,
    popups,
    getProgress: () => progress,
    getHitIndices: () => hitIndices,
    getSkippedIndices: () => skippedIndices,
    getBuiltReplay: () => builtReplay,
    onLand(w, obj) {
      var _a2;
      const rowIndex = objectToRowIndex.get(obj);
      if (rowIndex === void 0) return;
      const enabled = isMusicEnabled();
      if (obj.param === MARKER.goal) {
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
        const visual = colorForSongNote(spec.solfege, spec.midi);
        popups.push({ text: spec.solfege, x: obj.x + 12, y: obj.y - 4, color: visual.hex, age: 0 });
        if (noteIdx > progress) {
          for (let k = progress + 1; k < noteIdx; k++) {
            if (!hitIndices.has(k)) skippedIndices.add(k);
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
            const chord = (_a2 = SONG_CHORDS[spec.chord]) != null ? _a2 : SONG_CHORDS.F;
            player.playChord(chord.voicing, ACCOMP_DB);
          }
        } else if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickRepeatChordTone(cur.chord, repeatStep++);
          player.playNote({ midi, db: 0 });
        }
        if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
          if (!checkpointSnapshots.has(obj.param)) {
            checkpointSnapshots.set(obj.param, {
              progress,
              hit: [...hitIndices],
              skipped: [...skippedIndices]
            });
          }
        }
        return;
      }
      if (nonMainRows.has(rowIndex)) {
        if (enabled) {
          replaceLandingJump(w.sounds, true);
          const cur = currentNote();
          const midi = pickAvoidanceChordTone(cur.chord, cur.midi, nonMainStep++);
          player.playNote({ midi, db: ACCOMP_DB });
        }
      }
    },
    stepAfter() {
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].age++;
        if (popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
    },
    onReset(w) {
      syncObjectMap(w);
      popups.length = 0;
      repeatStep = 0;
      nonMainStep = 0;
      hitIndices.clear();
      skippedIndices.clear();
      const snap = w.checkpoint === MARKER.start ? void 0 : checkpointSnapshots.get(w.checkpoint);
      if (snap) {
        progress = snap.progress;
        for (const h of snap.hit) hitIndices.add(h);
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
      builtReplay = buildSongReplay(score, hitIndices);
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
    drawClear(ctx) {
      if (!builtReplay) return;
      drawReplayOverlay(ctx, scheduler, builtReplay, isMusicEnabled());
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
var musicEnabledFn = () => true;
function getPlayer(host) {
  if (!sharedPlayer) {
    sharedPlayer = new CloudMusicPlayer(host != null ? host : createWxMusicHost(), {
      sampleDir: SAMPLE_DIR,
      isMusicEnabled: () => musicEnabledFn()
    });
    void sharedPlayer.preload();
  }
  return sharedPlayer;
}
function bossClass(_level) {
  return null;
}
function attach(world, level, context, host) {
  var _a;
  musicEnabledFn = (_a = context == null ? void 0 : context.isMusicEnabled) != null ? _a : (() => true);
  const player = getPlayer(host);
  const meta = level.side4;
  if ((meta == null ? void 0 : meta.song) === "song_moli" && Array.isArray(meta.mainPathRows)) {
    world.sideMod = createSongPlayMod(world, level, player, () => musicEnabledFn(), SONG_MOLI);
  } else {
    world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
  }
}
function dispose() {
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
}
