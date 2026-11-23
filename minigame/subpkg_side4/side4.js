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
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SKIPPED_REPLAY_DB: () => SKIPPED_REPLAY_DB,
  attach: () => attach,
  bossClass: () => bossClass,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  dispose: () => dispose,
  midiToName: () => midiToName,
  nameToMidi: () => nameToMidi,
  replaceLandingJump: () => replaceLandingJump,
  resolveSample: () => resolveSample,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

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
function attach(world, _level, context, host) {
  var _a;
  musicEnabledFn = (_a = context == null ? void 0 : context.isMusicEnabled) != null ? _a : (() => true);
  const player = getPlayer(host);
  const mod = {
    onLand(w, obj) {
      const enabled = musicEnabledFn();
      if (!enabled) return;
      replaceLandingJump(w.sounds, true);
      if (obj.type === OBJECT.spring) {
        player.playNote({ midi: 84, db: 0, glissandoSemitones: -5, glissandoSec: 0.09 });
      } else {
        player.playNote({ midi: 72, db: 0 });
      }
    },
    onAudioStop() {
      player.stopAll();
    }
  };
  world.sideMod = mod;
}
function dispose() {
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
}
