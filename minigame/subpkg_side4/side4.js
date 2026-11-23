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
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SECTION_RANGES: () => SECTION_RANGES,
  SKIPPED_REPLAY_DB: () => SKIPPED_REPLAY_DB,
  assignFreeCloudPitches: () => assignFreeCloudPitches,
  attach: () => attach,
  bossClass: () => bossClass,
  buildFreeReplay: () => buildFreeReplay,
  cloudArpeggio: () => cloudArpeggio,
  createFreePlayMod: () => createFreePlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  dispose: () => dispose,
  extractCloudPoints: () => extractCloudPoints,
  isThickenedBand: () => isThickenedBand,
  midiToName: () => midiToName,
  nameToMidi: () => nameToMidi,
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
  world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
}
function dispose() {
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
}
