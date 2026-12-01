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
  BEAT_BPM: () => BEAT_BPM,
  BEAT_LOOKAHEAD_SEC: () => BEAT_LOOKAHEAD_SEC,
  BEAT_SEC: () => BEAT_SEC,
  BeatGridClock: () => BeatGridClock,
  CHORD_VOICINGS: () => CHORD_VOICINGS,
  CLICK_DB: () => CLICK_DB,
  CLICK_DURATION_SEC: () => CLICK_DURATION_SEC,
  CLICK_HIGHPASS_HZ: () => CLICK_HIGHPASS_HZ,
  CLOUD_SONG_HUD_UI: () => CLOUD_SONG_HUD_UI,
  CLOUD_SONG_INSTRUMENTS: () => CLOUD_SONG_INSTRUMENTS,
  CLOUD_SONG_MOOD_ORDER: () => CLOUD_SONG_MOOD_ORDER,
  CLOUD_SONG_RESPAWN_BLINK_TICKS: () => CLOUD_SONG_RESPAWN_BLINK_TICKS,
  CLOUD_SONG_RESPAWN_CAMERA_LINE: () => CLOUD_SONG_RESPAWN_CAMERA_LINE,
  CLOUD_SONG_RESPAWN_DELAY_TICKS: () => CLOUD_SONG_RESPAWN_DELAY_TICKS,
  CLOUD_SONG_STAGE_NAMES: () => CLOUD_SONG_STAGE_NAMES,
  CLOUD_SONG_TOAST_FADE_MS: () => CLOUD_SONG_TOAST_FADE_MS,
  CLOUD_SONG_TOAST_MS: () => CLOUD_SONG_TOAST_MS,
  CLOUD_SONG_TOAST_TEXT: () => CLOUD_SONG_TOAST_TEXT,
  CLOUD_SONG_UNITS_PER_METER: () => CLOUD_SONG_UNITS_PER_METER,
  CUSTOM_BGM_BAR_SEC: () => CUSTOM_BGM_BAR_SEC,
  CUSTOM_BGM_LOOP_GAP_BARS: () => CUSTOM_BGM_LOOP_GAP_BARS,
  CUSTOM_BGM_MASTER_DB: () => CUSTOM_BGM_MASTER_DB,
  CUSTOM_BGM_MAX_BYTES: () => CUSTOM_BGM_MAX_BYTES,
  CloudMusicPlayer: () => CloudMusicPlayer,
  CustomBgmController: () => CustomBgmController,
  DEBUG_PANEL_UI: () => DEBUG_PANEL_UI,
  DEFAULT_CLOUD_SONG_MOOD: () => DEFAULT_CLOUD_SONG_MOOD,
  FALLBACK_POOL_SIZE: () => FALLBACK_POOL_SIZE,
  FIXED_REGISTER_OCTAVE_LAYER: () => FIXED_REGISTER_OCTAVE_LAYER,
  F_BASS_ALL_PENTATONIC: () => F_BASS_ALL_PENTATONIC,
  GRID_SNAP_TOLERANCE_SEC: () => GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC: () => HALF_BEAT_SEC,
  LEVEL_MUSIC_PROFILE: () => LEVEL_MUSIC_PROFILE,
  MAX_DEFER_SLOTS: () => MAX_DEFER_SLOTS,
  MOOD_MUSIC_PROFILE: () => MOOD_MUSIC_PROFILE,
  MOOD_PICKER_UI: () => MOOD_PICKER_UI,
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
  MUSIC_BOX_ENDING_ARP_STAGGER_SEC: () => MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
  MUSIC_BOX_ENDING_CHORD: () => MUSIC_BOX_ENDING_CHORD,
  MUSIC_BOX_LAST_NOTE_SLOTS: () => MUSIC_BOX_LAST_NOTE_SLOTS,
  MUSIC_BOX_LAYER_ROOT_DB: () => MUSIC_BOX_LAYER_ROOT_DB,
  MUSIC_BOX_LAYER_ROOT_MIDI: () => MUSIC_BOX_LAYER_ROOT_MIDI,
  MUSIC_BOX_LIVE_MASTER_DB: () => MUSIC_BOX_LIVE_MASTER_DB,
  MUSIC_BOX_MAX_DURATION_SLOTS: () => MUSIC_BOX_MAX_DURATION_SLOTS,
  MUSIC_BOX_MIN_DURATION_SLOTS: () => MUSIC_BOX_MIN_DURATION_SLOTS,
  MUSIC_BOX_ON_BEAT_TOLERANCE_SEC: () => MUSIC_BOX_ON_BEAT_TOLERANCE_SEC,
  MUSIC_BOX_PAD_VOICING: () => MUSIC_BOX_PAD_VOICING,
  MUSIC_BOX_PENTATONIC: () => MUSIC_BOX_PENTATONIC,
  MUSIC_BOX_PENTATONIC_MUSE: () => MUSIC_BOX_PENTATONIC_MUSE,
  MUSIC_BOX_REPEAT_MIN_DB: () => MUSIC_BOX_REPEAT_MIN_DB,
  MUSIC_BOX_REPEAT_STEP_DB: () => MUSIC_BOX_REPEAT_STEP_DB,
  MUSIC_BOX_SONG_CHORDS: () => MUSIC_BOX_SONG_CHORDS,
  MUSIC_BOX_SONG_MASTER_DB: () => MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_BARS_PER_PASS: () => MUSIC_BOX_SONG_MAX_BARS_PER_PASS,
  MUSIC_BOX_SONG_MAX_NOTES: () => MUSIC_BOX_SONG_MAX_NOTES,
  MUSIC_BOX_SONG_MAX_SEC: () => MUSIC_BOX_SONG_MAX_SEC,
  MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS: () => MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS,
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
  MoodPickerUi: () => MoodPickerUi,
  MusicBoxClearUi: () => MusicBoxClearUi,
  MusicBoxDebugPanel: () => MusicBoxDebugPanel,
  NEUTRAL_CLOUD_COLOR: () => NEUTRAL_CLOUD_COLOR,
  OCTAVE_DOUBLE_DB: () => OCTAVE_DOUBLE_DB,
  PENTATONIC_PCS: () => PENTATONIC_PCS,
  PHRASE_CAPTURE_CHIME_DB: () => PHRASE_CAPTURE_CHIME_DB,
  PHRASE_CAPTURE_CHIME_DURATION_SEC: () => PHRASE_CAPTURE_CHIME_DURATION_SEC,
  PHRASE_CAPTURE_CHIME_FADE_SEC: () => PHRASE_CAPTURE_CHIME_FADE_SEC,
  PHRASE_CARD_DRAG_THRESHOLD_PX: () => PHRASE_CARD_DRAG_THRESHOLD_PX,
  PHRASE_CARD_MAX_NOTES: () => PHRASE_CARD_MAX_NOTES,
  PHRASE_PREVIEW_TAIL_SEC: () => PHRASE_PREVIEW_TAIL_SEC,
  ReplayScheduler: () => ReplayScheduler,
  SAMPLE_DIR: () => SAMPLE_DIR,
  SAMPLE_MAX_MIDI: () => SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI: () => SAMPLE_MIN_MIDI,
  SET_BGM_NOTICE_MS: () => SET_BGM_NOTICE_MS,
  SUMMIT_FALLBACK_MAX_NOTES: () => SUMMIT_FALLBACK_MAX_NOTES,
  SUMMIT_INTRO_TAIL_SEC: () => SUMMIT_INTRO_TAIL_SEC,
  SUMMIT_SKIP_HINT_TEXT: () => SUMMIT_SKIP_HINT_TEXT,
  SUMMIT_SKIP_HINT_Y: () => SUMMIT_SKIP_HINT_Y,
  SUMMIT_ZOOM_IN_SEC: () => SUMMIT_ZOOM_IN_SEC,
  SummitTransitionController: () => SummitTransitionController,
  assignMuseCloudDegrees: () => assignMuseCloudDegrees,
  attach: () => attach,
  bossClass: () => bossClass,
  buildMusicBoxSong: () => buildMusicBoxSong,
  buildPhraseCardPreviewSong: () => buildPhraseCardPreviewSong,
  buildRecordedReplay: () => buildRecordedReplay,
  buildSongFromPhraseCards: () => buildSongFromPhraseCards,
  buildSummitTransitionSchedule: () => buildSummitTransitionSchedule,
  cMajorSolfege: () => cMajorSolfege,
  capturePhraseCard: () => capturePhraseCard,
  colorForMusicBoxRow: () => colorForMusicBoxRow,
  colorForSongNote: () => colorForSongNote,
  computeMusicBoxSnap: () => computeMusicBoxSnap,
  computeSummitTransitionTiming: () => computeSummitTransitionTiming,
  createDefaultMusicBoxSettings: () => createDefaultMusicBoxSettings,
  createMusicBoxPlayMod: () => createMusicBoxPlayMod,
  createWxMusicHost: () => createWxMusicHost,
  dbToGain: () => dbToGain,
  debugSwitchOptionRect: () => debugSwitchOptionRect,
  degreeForMidiInProfile: () => degreeForMidiInProfile,
  describeMusicBoxPitch: () => describeMusicBoxPitch,
  deserializeCustomBgmCards: () => deserializeCustomBgmCards,
  deserializeCustomBgmNotes: () => deserializeCustomBgmNotes,
  dismissToast: () => dismissToast,
  dispose: () => dispose,
  drawToast: () => drawToast,
  extractLevelVerticalBounds: () => extractLevelVerticalBounds,
  getCustomBgmFallbackCount: () => getCustomBgmFallbackCount,
  getCustomBgmSnapshot: () => getCustomBgmSnapshot,
  getLevelMusicProfile: () => getLevelMusicProfile,
  getMoodMusicProfile: () => getMoodMusicProfile,
  getToastRemainingMs: () => getToastRemainingMs,
  handleAudioResume: () => handleAudioResume,
  hashRowToPentatonicDegree: () => hashRowToPentatonicDegree,
  instrumentForLevel: () => instrumentForLevel,
  isCloudSongMoodId: () => isCloudSongMoodId,
  isInProfileScale: () => isInProfileScale,
  isMusicBoxOnBeat: () => isMusicBoxOnBeat,
  isPentatonicInRange: () => isPentatonicInRange,
  isPentatonicPc: () => isPentatonicPc,
  loadLastCloudSongMood: () => loadLastCloudSongMood,
  midiForDegreeInMood: () => midiForDegreeInMood,
  midiToName: () => midiToName,
  moodCardRect: () => moodCardRect,
  moodIdForLegacyLevel: () => moodIdForLegacyLevel,
  museColorForDegree: () => museColorForDegree,
  museColorForMidi: () => museColorForMidi,
  nameToMidi: () => nameToMidi,
  onCustomBgmHide: () => onCustomBgmHide,
  onCustomBgmShow: () => onCustomBgmShow,
  phraseCardRect: () => phraseCardRect,
  pitchBarHeightPx: () => pitchBarHeightPx,
  profileSolfegeForMidi: () => profileSolfegeForMidi,
  projectMidiToMoodRegister: () => projectMidiToMoodRegister,
  quantizeLandingDurations: () => quantizeLandingDurations,
  reorderPhraseCards: () => reorderPhraseCards,
  replaceLandingJump: () => replaceLandingJump,
  resetCustomBgmFallbackCount: () => resetCustomBgmFallbackCount,
  resetLastCloudSongMood: () => resetLastCloudSongMood,
  resetMusicBoxSessionSettings: () => resetMusicBoxSessionSettings,
  resolveMusicBoxPitch: () => resolveMusicBoxPitch,
  resolveMusicBoxPlaybackCursor: () => resolveMusicBoxPlaybackCursor,
  resolveMusicBoxRepeat: () => resolveMusicBoxRepeat,
  resolvePentatonicThird: () => resolvePentatonicThird,
  resolveProfileHarmony: () => resolveProfileHarmony,
  resolveSample: () => resolveSample,
  resolveSpringArpeggio: () => resolveSpringArpeggio,
  sampleDirForLevel: () => sampleDirForLevel,
  saveLastCloudSongMood: () => saveLastCloudSongMood,
  serializeCustomBgm: () => serializeCustomBgm,
  serializeCustomBgmFromCards: () => serializeCustomBgmFromCards,
  showToast: () => showToast,
  stageNameForLevel: () => stageNameForLevel,
  stepCustomBgm: () => stepCustomBgm,
  stepToast: () => stepToast,
  syncCustomBgm: () => syncCustomBgm,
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
function rgbToColor(r, g, b) {
  const hex = `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { rgb: [r, g, b], hex, luminance };
}
var PENTATONIC_BASE_RGB = {
  do: { low: [178, 52, 66], mid: [228, 86, 98], high: [255, 148, 156] },
  re: { low: [190, 96, 30], mid: [242, 147, 57], high: [255, 192, 118] },
  mi: { low: [192, 154, 28], mid: [245, 207, 66], high: [255, 232, 134] },
  fa: { low: [50, 148, 86], mid: [90, 196, 126], high: [152, 234, 178] },
  sol: { low: [34, 139, 153], mid: [72, 198, 208], high: [136, 236, 240] },
  la: { low: [59, 98, 196], mid: [108, 156, 242], high: [164, 198, 255] },
  si: { low: [122, 74, 186], mid: [166, 118, 226], high: [208, 174, 252] }
};
var NEUTRAL_CLOUD_COLOR = rgbToColor(204, 212, 228);
function colorForSongNote(solfege, midi) {
  const entry = PENTATONIC_BASE_RGB[solfege];
  const [r, g, b] = midi < 65 ? entry.low : midi >= 72 ? entry.high : entry.mid;
  return rgbToColor(r, g, b);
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
var CloudMusicPlayer = class {
  constructor(host, options) {
    this.lastFailureReason = null;
    this.fallbackStolenCount = 0;
    this.buffersByDir = /* @__PURE__ */ new Map();
    this.preloadPromisesByDir = /* @__PURE__ */ new Map();
    this.activeSources = /* @__PURE__ */ new Map();
    this.droneSources = [];
    this.voices = [];
    this.clickBuffer = null;
    this.delayBus = null;
    this.delayEnabled = false;
    this.droneDesired = null;
    this.recorder = null;
    this.cancelRecorder = null;
    this.serial = 0;
    this.disposed = false;
    var _a, _b, _c;
    this.host = host;
    this.currentSampleDir = options.sampleDir;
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
  getBuffersForDir(dir) {
    let map = this.buffersByDir.get(dir);
    if (!map) {
      map = /* @__PURE__ */ new Map();
      this.buffersByDir.set(dir, map);
    }
    return map;
  }
  get sampleDir() {
    return this.currentSampleDir;
  }
  get decodedCount() {
    var _a, _b;
    return (_b = (_a = this.buffersByDir.get(this.currentSampleDir)) == null ? void 0 : _a.size) != null ? _b : 0;
  }
  /** M3.6e Chunk 66: Switches active instrument sample directory (sharing one WebAudioContext & per-dir decoded cache). */
  setSampleDir(sampleDir) {
    const changed = sampleDir !== this.currentSampleDir;
    this.currentSampleDir = sampleDir;
    const ready = this.preload();
    if (changed && this.droneDesired && !this.disposed && this.decodedCount > 0) {
      this.startDroneVoices(this.droneDesired.midis, this.droneDesired.db);
    }
    return ready;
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
  /** Pre-reads and decodes all C4-C6 semitone samples for the current sampleDir into RAM for <= 50 ms landing latency. */
  preload() {
    if (this.mode !== "webaudio" || !this.webCtx || this.disposed) return Promise.resolve(0);
    const targetDir = this.currentSampleDir;
    const existing = this.preloadPromisesByDir.get(targetDir);
    if (existing) return existing;
    const ctx = this.webCtx;
    const dirBuffers = this.getBuffersForDir(targetDir);
    const jobs = [];
    for (let midi = SAMPLE_MIN_MIDI; midi <= SAMPLE_MAX_MIDI; midi++) {
      const { path } = resolveSample(targetDir, midi);
      const raw = this.host.readSampleBinary(path);
      if (!raw) continue;
      jobs.push(new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        const ok = (decoded) => {
          if (!this.disposed && decoded) dirBuffers.set(midi, decoded);
          done();
        };
        try {
          const maybePromise = ctx.decodeAudioData(raw, ok, done);
          if (maybePromise && typeof maybePromise.then === "function") {
            maybePromise.then(ok, done);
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
  pickBuffer(targetMidi) {
    const dirBuffers = this.buffersByDir.get(this.currentSampleDir);
    if (!dirBuffers || dirBuffers.size === 0) return null;
    const exact = resolveSample(this.currentSampleDir, targetMidi).sampleMidi;
    const direct = dirBuffers.get(exact);
    if (direct !== void 0) return { buffer: direct, sampleMidi: exact };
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
    this.buffersByDir.clear();
    this.preloadPromisesByDir.clear();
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
    this.paused = false;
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
    this.paused = false;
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
  /**
   * M3.4h Chunk 37: pauses scheduling and silences already-scheduled voices without calling AudioContext.suspend()
   * (so global SFX remain unaffected). Rewinds cursors to elapsedSec so lookahead notes are cleanly re-scheduled on resume.
   * TODO(verify)
   */
  pause() {
    if (!this.playing) return;
    this.player.stopAll();
    this.playing = false;
    this.paused = true;
    const t = this.elapsedSec - 1e-6;
    while (this.cursor > 0 && this.notes[this.cursor - 1].timeSec >= t) this.cursor--;
    while (this.bassCursor > 0 && this.bassEvents[this.bassCursor - 1].timeSec >= t) this.bassCursor--;
    while (this.padCursor > 0 && this.padEvents[this.padCursor - 1].timeSec >= t) this.padCursor--;
  }
  /** Resumes from the paused timestamp by re-scheduling all remaining notes and any spanning sustained pad. TODO(verify) */
  resume() {
    if (!this.paused || this.finished) return;
    this.paused = false;
    this.playing = true;
    for (let i = this.padCursor - 1; i >= 0; i--) {
      const pad = this.padEvents[i];
      const remaining = pad.timeSec + pad.durationSec - this.elapsedSec;
      if (pad.timeSec < this.elapsedSec && remaining > 0.15) {
        const fadeDb = this.fadeInSec > 0 && this.elapsedSec < this.fadeInSec ? -9 * (1 - this.elapsedSec / this.fadeInSec) : 0;
        for (const midi of pad.midis) {
          this.reportIfDropped(this.player.playNote({
            midi,
            db: pad.db + fadeDb,
            delaySec: 0,
            accompaniment: true,
            durationSec: remaining,
            fadeOutSec: 0.25,
            sustain: true,
            sendToDelay: false
          }));
        }
        break;
      }
    }
    this.flush();
  }
  /** Moves elapsedSec and all event cursors to timeSec (used for next-bar foreground resume). TODO(verify) */
  seekTo(timeSec) {
    this.elapsedSec = Math.max(0, Math.min(this.totalSec, timeSec));
    const t = this.elapsedSec - 1e-6;
    this.cursor = 0;
    while (this.cursor < this.notes.length && this.notes[this.cursor].timeSec < t) this.cursor++;
    this.bassCursor = 0;
    while (this.bassCursor < this.bassEvents.length && this.bassEvents[this.bassCursor].timeSec < t) this.bassCursor++;
    this.padCursor = 0;
    while (this.padCursor < this.padEvents.length && this.padEvents[this.padCursor].timeSec < t) this.padCursor++;
    this.finished = this.elapsedSec >= this.totalSec && this.cursor >= this.notes.length && this.bassCursor >= this.bassEvents.length && this.padCursor >= this.padEvents.length;
  }
  skip() {
    this.player.stopAll();
    this.playing = false;
    this.paused = false;
    this.finished = true;
    this.elapsedSec = this.totalSec;
    this.cursor = this.notes.length;
    this.bassCursor = this.bassEvents.length;
    this.padCursor = this.padEvents.length;
  }
  stop() {
    if (!this.playing && !this.paused) return;
    this.player.stopAll();
    this.playing = false;
    this.paused = false;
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

// minigame/src/music/profiles.ts
var CLOUD_SONG_INSTRUMENTS = {
  music_box: { id: "music_box", name: "\u516B\u97F3\u76D2", sampleDir: "subpkg_side4/samples" },
  marimba: { id: "marimba", name: "\u9A6C\u6797\u5DF4", sampleDir: "subpkg_side4/samples_marimba" },
  harp: { id: "harp", name: "\u7AD6\u7434", sampleDir: "subpkg_side4/samples_harp" }
};
var CLOUD_SONG_STAGE_NAMES = {
  401: "B \xB7 \u767D\u4E91\u8D77\u97F3\uFF08\u516B\u97F3\u76D2\uFF09",
  402: "G \xB7 \u9AD8\u4E91\u9010\u54CD\uFF08\u9A6C\u6797\u5DF4\uFF09",
  403: "M \xB7 \u6F2B\u4E91\u6210\u66F2\uFF08\u7AD6\u7434\uFF09"
};
function instrumentForLevel(levelId) {
  if (levelId === 402) return CLOUD_SONG_INSTRUMENTS.marimba;
  if (levelId === 403) return CLOUD_SONG_INSTRUMENTS.harp;
  return CLOUD_SONG_INSTRUMENTS.music_box;
}
function sampleDirForLevel(levelId) {
  return instrumentForLevel(levelId).sampleDir;
}
function stageNameForLevel(levelId) {
  if (levelId === 402) return CLOUD_SONG_STAGE_NAMES[402];
  if (levelId === 403) return CLOUD_SONG_STAGE_NAMES[403];
  return CLOUD_SONG_STAGE_NAMES[401];
}
var CLOUD_SONG_MOOD_ORDER = ["morning", "rainy", "starry"];
var DEFAULT_CLOUD_SONG_MOOD = "morning";
var CHORD_VOICINGS = {
  C: { name: "C", pcs: [0, 4, 7], bassRoot: 48, bassFifth: 55, padMidis: [48, 55] },
  // C3, G3
  Am: { name: "Am", pcs: [9, 0, 4], bassRoot: 57, bassFifth: 52, padMidis: [45, 52] },
  // A3/E3 bass, A2+E3 pad
  F: { name: "F", pcs: [5, 9, 0], bassRoot: 53, bassFifth: 48, padMidis: [45, 52] },
  // F3/C3 bass, A2+E3 pentatonic pad
  G: { name: "G", pcs: [7, 11, 2], bassRoot: 55, bassFifth: 50, padMidis: [43, 50] },
  // G3/D3 bass, G2+D3 pad
  Em: { name: "Em", pcs: [4, 7, 11], bassRoot: 52, bassFifth: 59, padMidis: [52, 59] },
  // E3, B3
  D: { name: "D", pcs: [2, 6, 9], bassRoot: 50, bassFifth: 57, padMidis: [50, 57] }
  // D3, A3 (no F# in pad)
};
var F_BASS_ALL_PENTATONIC = { root: 57, fifth: 52 };
function buildScalePool(pcs, minMidi, maxMidi) {
  const out = [];
  for (let m = minMidi; m <= maxMidi; m++) {
    if (pcs.includes((m % 12 + 12) % 12)) out.push(m);
  }
  return out;
}
function makeProfile(spec) {
  const beatSec = 60 / spec.bpm;
  return {
    ...spec,
    layerMidis: [spec.registerMidis, spec.registerMidis, spec.registerMidis],
    beatSec,
    eighthSec: beatSec / 2,
    sixteenthSec: beatSec / 4,
    thirtySecondSec: beatSec / 8,
    delaySec: beatSec * 0.75,
    hasFChord: spec.chords.includes("F"),
    scalePoolA6: buildScalePool(spec.scalePcs, SAMPLE_MIN_MIDI, 93),
    scalePoolC6: buildScalePool(spec.scalePcs, SAMPLE_MIN_MIDI, SAMPLE_MAX_MIDI)
  };
}
var LEVEL_MUSIC_PROFILE = {
  401: makeProfile({
    levelId: 401,
    moodId: "morning",
    moodName: "\u6E05\u6668",
    moodDescription: "\u660E\u4EAE\u8F7B\u5FEB \xB7 \u9633\u5149\u7A7F\u8FC7\u8584\u4E91",
    // TODO(verify)
    moodColor: "#4daef2",
    // TODO(verify)
    moodBg: "rgba(94, 184, 248, 0.20)",
    // TODO(verify)
    name: "B \xB7 \u767D\u4E91\u8D77\u97F3\uFF08\u516B\u97F3\u76D2\uFF09",
    modeName: "C \u5927\u8C03\u4E94\u58F0",
    scalePcs: [0, 2, 4, 7, 9],
    // C D E G A (0 蓝..4 粉)
    tonicPc: 0,
    doPc: 0,
    // C = do
    bpm: 116,
    chords: ["C", "Am", "F", "G"],
    registerMidis: [72, 74, 76, 79, 81],
    // C5 D5 E5 G5 A5 (Hark 补, TODO(verify))
    droneMidis: [48, 55],
    // C3 + G3 (TODO(verify))
    layerRootMidi: 48,
    // C3 (TODO(verify))
    endingChord: [60, 64, 67, 72],
    // C4 E4 G4 C5 (TODO(verify))
    introMotif: [72, 76, 79, 81]
    // C5 E5 G5 A5 (TODO(verify))
  }),
  402: makeProfile({
    levelId: 402,
    moodId: "starry",
    moodName: "\u661F\u7A7A",
    moodDescription: "\u6E05\u6F88\u7075\u52A8 \xB7 \u661F\u5149\u5728\u4E91\u7AEF\u95EA\u70C1",
    // TODO(verify)
    moodColor: "#8b66d9",
    // TODO(verify)
    moodBg: "rgba(139, 102, 217, 0.20)",
    // TODO(verify)
    name: "G \xB7 \u9AD8\u4E91\u9010\u54CD\uFF08\u9A6C\u6797\u5DF4\uFF09",
    modeName: "G \u5927\u8C03\u4E94\u58F0",
    scalePcs: [7, 9, 11, 2, 4],
    // G A B D E (0 蓝..4 粉)
    tonicPc: 7,
    doPc: 7,
    // G = do
    bpm: 126,
    chords: ["G", "Em", "C", "D"],
    registerMidis: [79, 81, 83, 86, 88],
    // G5 A5 B5 D6 E6 (Hark 补, TODO(verify))
    droneMidis: [55, 62],
    // G3 + D4 (TODO(verify))
    layerRootMidi: 55,
    // G3 (TODO(verify))
    endingChord: [67, 71, 74, 79],
    // G4 B4 D5 G5 (TODO(verify))
    introMotif: [67, 71, 74, 76]
    // G4 B4 D5 E5 (TODO(verify))
  }),
  403: makeProfile({
    levelId: 403,
    moodId: "rainy",
    moodName: "\u96E8\u5929",
    moodDescription: "\u6E29\u67D4\u5FAE\u51C9 \xB7 \u7EC6\u96E8\u8F7B\u6572\u4E91\u5C42",
    // TODO(verify)
    moodColor: "#5c7bc9",
    // TODO(verify)
    moodBg: "rgba(92, 123, 201, 0.20)",
    // TODO(verify)
    name: "M \xB7 \u6F2B\u4E91\u6210\u66F2\uFF08\u7AD6\u7434\uFF09",
    modeName: "A \u5C0F\u8C03\u4E94\u58F0",
    scalePcs: [0, 2, 4, 7, 9],
    // C D E G A (A minor pentatonic ordered low->high: 0 蓝 C4 .. 4 粉 A4)
    tonicPc: 9,
    doPc: 0,
    // C = do -> A displays as "la" (Hark 补, TODO(verify))
    bpm: 104,
    chords: ["Am", "F", "C", "G"],
    registerMidis: [60, 62, 64, 67, 69],
    // C4 D4 E4 G4 A4 (Hark 补, TODO(verify))
    droneMidis: [45, 52],
    // A2 + E3 (TODO(verify))
    layerRootMidi: 57,
    // A3 (TODO(verify))
    endingChord: [69, 72, 76, 81],
    // A4 C5 E5 A5 (TODO(verify))
    introMotif: [69, 72, 76, 79]
    // A4 C5 E5 G5 (TODO(verify))
  })
};
var MOOD_MUSIC_PROFILE = {
  morning: LEVEL_MUSIC_PROFILE[401],
  rainy: LEVEL_MUSIC_PROFILE[403],
  starry: LEVEL_MUSIC_PROFILE[402]
};
function isCloudSongMoodId(value) {
  return value === "morning" || value === "rainy" || value === "starry";
}
function moodIdForLegacyLevel(levelId) {
  if (levelId === 402) return "starry";
  if (levelId === 403) return "rainy";
  return "morning";
}
function getMoodMusicProfile(moodId, legacyLevelId) {
  if (isCloudSongMoodId(moodId)) return MOOD_MUSIC_PROFILE[moodId];
  return MOOD_MUSIC_PROFILE[moodIdForLegacyLevel(legacyLevelId)];
}
function getLevelMusicProfile(levelId) {
  return MOOD_MUSIC_PROFILE[moodIdForLegacyLevel(levelId)];
}
function degreeForMidiInProfile(midi, profile) {
  const pc = (Math.round(midi) % 12 + 12) % 12;
  const idx = profile.scalePcs.indexOf(pc);
  return idx >= 0 ? idx : 0;
}
function profileSolfegeForMidi(midi, profile) {
  const rel = ((Math.round(midi) - profile.doPc) % 12 + 12) % 12;
  switch (rel) {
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
function isInProfileScale(midi, profile, maxMidi = 93) {
  const rounded = Math.round(midi);
  if (rounded < SAMPLE_MIN_MIDI || rounded > maxMidi) return false;
  const pc = (rounded % 12 + 12) % 12;
  return profile.scalePcs.includes(pc);
}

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

// minigame/src/music/musicBox.ts
var ACCOMP_ROOT_DB = -9;
var ACCOMP_ARP_DB = -12;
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
var MUSIC_BOX_REPEAT_STEP_DB = -3;
var MUSIC_BOX_REPEAT_MIN_DB = -12;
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
function pentatonicPoolForCap(cap, profile) {
  if (profile) return cap === "C6" ? profile.scalePoolC6 : profile.scalePoolA6;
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
function museColorForMidi(midi, profile) {
  const deg = profile ? degreeForMidiInProfile(midi, profile) : pentatonicDegreeForMidi(midi);
  return museColorForDegree(deg);
}
function resolveProfileHarmony(midi, profile, chordName, cap = "A6") {
  const pool = pentatonicPoolForCap(cap, profile);
  const chord = CHORD_VOICINGS[chordName != null ? chordName : profile.chords[0]];
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[i];
    if (candidate > midi && chord.pcs.includes((candidate % 12 + 12) % 12)) {
      return candidate;
    }
  }
  let idx = pool.findIndex((m) => m >= midi);
  if (idx < 0) idx = pool.length - 1;
  if (idx + 2 < pool.length) return pool[idx + 2];
  for (let i = pool.length - 1; i >= 0; i--) {
    const candidate = pool[i];
    if (candidate < midi && chord.pcs.includes((candidate % 12 + 12) % 12)) {
      return candidate;
    }
  }
  return pool[Math.max(0, idx - 3)];
}
function resolvePentatonicThird(midi, cap = "A6", profile, chordName) {
  if (profile) return resolveProfileHarmony(midi, profile, chordName, cap);
  const pc = (Math.round(midi) % 12 + 12) % 12;
  const delta = pc === 0 ? 4 : pc === 2 ? 5 : pc === 4 ? 3 : pc === 7 ? 5 : pc === 9 ? 3 : 4;
  let third = midi + delta;
  const maxMidi = maxMidiForCap(cap);
  while (third > maxMidi) third -= 12;
  while (third < SAMPLE_MIN_MIDI) third += 12;
  return third;
}
var FIXED_REGISTER_OCTAVE_LAYER = 1;
function midiForDegreeInMood(degree, profile, cap = "A6") {
  const deg = (Math.round(degree) % 5 + 5) % 5;
  let midi = profile.registerMidis[deg];
  const maxMidi = maxMidiForCap(cap);
  while (midi > maxMidi) midi -= 12;
  while (midi < SAMPLE_MIN_MIDI) midi += 12;
  return midi;
}
function projectMidiToMoodRegister(midi, profile, cap = "A6") {
  const deg = degreeForMidiInProfile(midi, profile);
  return midiForDegreeInMood(deg, profile, cap);
}
function resolveMusicBoxPitch(params) {
  var _a, _b, _c;
  const viewWidth = (_a = params.viewWidth) != null ? _a : 128;
  const cap = (_b = params.octaveCap) != null ? _b : "A6";
  const profile = (_c = params.profile) != null ? _c : getLevelMusicProfile(401);
  if (params.mode === "M") {
    const deg = ((params.fixedDegree !== void 0 ? params.fixedDegree : hashRowToPentatonicDegree(params.rowIndex)) % 5 + 5) % 5;
    return midiForDegreeInMood(deg, profile, cap);
  }
  const progress = resolveMusicBoxProgress(params.y, params.startY, params.goalY);
  const seg = resolveMusicBoxSegment(progress);
  if (params.mode === "B") {
    const pool = profile.scalePoolC6;
    const idx = Math.min(pool.length - 1, Math.floor(progress * pool.length));
    return pool[idx];
  }
  if (params.mode === "C") {
    const deg = hashRowToPentatonicDegree(params.rowIndex);
    return MODE_C_BANDS[seg][deg];
  }
  const rawBand = params.profile ? [...profile.registerMidis].map((m) => m > SAMPLE_MAX_MIDI ? m - 12 : m).sort((a, b) => a - b) : MUSIC_BOX_BANDS[seg];
  const xNorm = Math.max(0, Math.min(1, params.x / Math.max(1, viewWidth)));
  const bin = Math.min(rawBand.length - 1, Math.floor(xNorm * rawBand.length));
  return rawBand[bin];
}
function colorForMusicBoxRow(rowIndex, y, startY, goalY) {
  const progress = resolveMusicBoxProgress(y, startY, goalY);
  const seg = resolveMusicBoxSegment(progress);
  const deg = hashRowToPentatonicDegree(rowIndex);
  const midi = MODE_C_BANDS[seg][deg];
  return colorForSongNote(PENTATONIC_SOLFEGE[deg], midi);
}
function resolveMusicBoxRepeat(baseMidi, repeatStreak, cap = "C6", profile) {
  if (repeatStreak <= 0) return { midi: baseMidi, dbDelta: 0 };
  const dbDelta = Math.max(MUSIC_BOX_REPEAT_MIN_DB, MUSIC_BOX_REPEAT_STEP_DB * repeatStreak);
  if (repeatStreak % 2 === 0) return { midi: baseMidi, dbDelta };
  const maxMidi = maxMidiForCap(cap);
  const pool = pentatonicPoolForCap(cap, profile);
  const exactFifth = baseMidi + 7;
  const fifthInScale = profile ? isInProfileScale(exactFifth, profile, maxMidi) : isPentatonicInRange(exactFifth, maxMidi);
  if (fifthInScale) return { midi: exactFifth, dbDelta };
  const idx = pool.indexOf(baseMidi);
  if (idx >= 0 && idx + 3 < pool.length) {
    return { midi: pool[idx + 3], dbDelta };
  }
  const lowerIdx = Math.max(0, (idx >= 0 ? idx : 0) - 2);
  return { midi: pool[lowerIdx], dbDelta };
}
function resolveSpringArpeggio(baseMidi, cap = "C6", apexOctave, profile) {
  const pool = pentatonicPoolForCap(cap, profile);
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
function computeMusicBoxSnap(nowSec, anchorSec, snapMode, bpm = MUSIC_BOX_BPM) {
  if (snapMode === "off") return { whenSec: nowSec, delaySec: 0, gridSec: 0 };
  const beatSec = 60 / bpm;
  const gridSec = snapMode === "32nd" ? beatSec / 8 : beatSec / 4;
  const steps = Math.ceil((nowSec - anchorSec - 1e-9) / gridSec);
  const whenSec = Math.max(nowSec, anchorSec + Math.max(0, steps) * gridSec);
  return { whenSec, delaySec: Math.max(0, whenSec - nowSec), gridSec };
}
function isMusicBoxOnBeat(nowSec, anchorSec, bpm = MUSIC_BOX_BPM) {
  const sixteenthSec = 60 / bpm / 4;
  const nearestStep = Math.round((nowSec - anchorSec) / sixteenthSec);
  const nearestGrid = anchorSec + nearestStep * sixteenthSec;
  return Math.abs(nowSec - nearestGrid) <= MUSIC_BOX_ON_BEAT_TOLERANCE_SEC + 1e-9;
}
var MUSIC_BOX_MIN_DURATION_SLOTS = 1;
var MUSIC_BOX_MAX_DURATION_SLOTS = 4;
var MUSIC_BOX_LAST_NOTE_SLOTS = 2;
function clampMusicBoxDurationSlots(raw) {
  const n = Math.max(MUSIC_BOX_MIN_DURATION_SLOTS, Math.min(MUSIC_BOX_MAX_DURATION_SLOTS, Math.round(raw)));
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : 1;
}
function quantizeLandingDurations(recorded, eighthSec) {
  const out = [];
  for (let i = 0; i < recorded.length; i++) {
    const rec = recorded[i];
    if (rec.durationSlots !== void 0) {
      out.push(clampMusicBoxDurationSlots(rec.durationSlots));
      continue;
    }
    if (i === recorded.length - 1) {
      out.push(MUSIC_BOX_LAST_NOTE_SLOTS);
      continue;
    }
    const dtSec = Math.max(0, recorded[i + 1].landTimeSec - rec.landTimeSec);
    const rawSlots = eighthSec > 0 ? Math.round(dtSec / eighthSec) : 1;
    out.push(clampMusicBoxDurationSlots(rawSlots));
  }
  return out;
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
var MUSIC_BOX_SONG_MAX_BARS_PER_PASS = 32;
var MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS = MUSIC_BOX_SONG_MAX_BARS_PER_PASS * MUSIC_BOX_SONG_SLOTS_PER_BAR;
var MUSIC_BOX_SONG_MAX_SEC = 60;
var MUSIC_BOX_SONG_PASS_GAP_SLOTS = 0;
var CARD_MOOD_GAP_BEATS = 0;
var MUSIC_BOX_SONG_PAD_DB = -18;
var MUSIC_BOX_SONG_CHORDS = ["C", "Am", "F", "G"];
var MUSIC_BOX_ENDING_CHORD = [60, 64, 67, 72];
var MUSIC_BOX_ENDING_ARP_STAGGER_SEC = 0.08;
var MUSIC_BOX_ENDING_TAIL_SLOTS = 8;
var MUSIC_BOX_ENDING_FADE_DURATION_SEC = 1.6;
var MUSIC_BOX_ENDING_FADE_TAIL_SEC = 0.9;
var MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK = 0.42;
var MUSIC_BOX_SONG_ENDING_DELAY_WET_DB = -9;
var MUSIC_BOX_LIVE_MASTER_DB = -3.5;
var MUSIC_BOX_SONG_MASTER_DB = -6;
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
var PHRASE_CARD_MAX_NOTES = 8;
var PHRASE_CAPTURE_CHIME_DB = -2;
var PHRASE_CAPTURE_CHIME_DURATION_SEC = 0.28;
var PHRASE_CAPTURE_CHIME_FADE_SEC = 0.12;
var PHRASE_PREVIEW_TAIL_SEC = 0.35;
function buildMusicBoxSong(recorded, options = {}) {
  var _a, _b, _c;
  const profile = (_a = options.profile) != null ? _a : getMoodMusicProfile(options.moodId, options.levelId);
  const ivBassMode = (_b = options.ivBassMode) != null ? _b : "F";
  const octaveCap = (_c = options.octaveCap) != null ? _c : "A6";
  const eighthSec = profile.eighthSec;
  const sourceNoteCount = recorded.length;
  const truncated = sourceNoteCount > MUSIC_BOX_SONG_MAX_NOTES;
  const slice = truncated ? recorded.slice(sourceNoteCount - MUSIC_BOX_SONG_MAX_NOTES) : recorded;
  const totalMelodySlots = slice.length;
  const passCount = slice.length > 0 ? 1 : 0;
  const introDurationSec = slice.length > 0 ? MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec : 0;
  const introNoteCount = slice.length > 0 ? profile.introMotif.length : 0;
  const pass1DurationSec = totalMelodySlots * eighthSec;
  const passGapSec = 0;
  const endingTimeSec = passCount > 0 ? introDurationSec + pass1DurationSec : 0;
  const pass2StartSec = endingTimeSec;
  const barCount = totalMelodySlots > 0 ? Math.ceil(totalMelodySlots / MUSIC_BOX_SONG_SLOTS_PER_BAR) : 0;
  const notes = [];
  const bassEvents = [];
  const padEvents = [];
  const barChords = [];
  const pass1Notes = [];
  if (slice.length > 0) {
    const introChord = profile.chords[0];
    const introVoicing = CHORD_VOICINGS[introChord];
    const introBassRoot = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : introVoicing.bassRoot;
    const introBassFifth = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : introVoicing.bassFifth;
    bassEvents.push(
      {
        timeSec: 0,
        midi: introBassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: introChord,
        pass: 1
      },
      {
        timeSec: 4 * eighthSec,
        midi: introBassFifth,
        db: ACCOMP_ARP_DB,
        role: "fifth",
        chord: introChord,
        pass: 1
      }
    );
    padEvents.push({
      timeSec: 0,
      durationSec: introDurationSec,
      midis: introVoicing.padMidis,
      db: MUSIC_BOX_SONG_PAD_DB,
      chord: introChord,
      pass: 1
    });
    const quarterSec = 2 * eighthSec;
    for (let k = 0; k < profile.introMotif.length; k++) {
      const introMidi = profile.introMotif[k];
      notes.push({
        timeSec: k * quarterSec,
        durationSec: quarterSec,
        midi: introMidi,
        db: k === 0 ? ACCENT_DB : 0,
        // beat-1 accent +3 dB, TODO(verify)
        reverb: true,
        label: profileSolfegeForMidi(introMidi, profile),
        color: museColorForMidi(introMidi, profile).hex,
        hit: true,
        harmony: null,
        pass: 1
      });
    }
  }
  if (passCount > 0) {
    const passNum = 1;
    const passOffsetSec = introDurationSec;
    const passEndSec = passOffsetSec + pass1DurationSec;
    for (let b = 0; b < barCount; b++) {
      const barStartSlot = b * MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const barTimeSec = passOffsetSec + barStartSlot * eighthSec;
      const chordName = profile.chords[b % profile.chords.length];
      const voicing = CHORD_VOICINGS[chordName];
      const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
      const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;
      barChords.push(chordName);
      bassEvents.push({
        timeSec: barTimeSec,
        midi: bassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: chordName,
        pass: passNum
      });
      const remainingInPass = Math.max(eighthSec, passEndSec - barTimeSec);
      const padDurationSec = Math.min(MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec, remainingInPass);
      padEvents.push({
        timeSec: barTimeSec,
        durationSec: padDurationSec,
        midis: voicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: chordName,
        pass: passNum
      });
      if (barStartSlot + 4 < totalMelodySlots) {
        bassEvents.push({
          timeSec: passOffsetSec + (barStartSlot + 4) * eighthSec,
          midi: bassFifth,
          db: ACCOMP_ARP_DB,
          role: "fifth",
          chord: chordName,
          pass: passNum
        });
      }
    }
    for (let i = 0; i < slice.length; i++) {
      const rec = slice[i];
      const slotOffset = i;
      const durationSlots = 1;
      const durationSec = eighthSec;
      const barIndex = Math.floor(slotOffset / MUSIC_BOX_SONG_SLOTS_PER_BAR);
      const slotInBar = slotOffset % MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const chordName = profile.chords[barIndex % profile.chords.length];
      const timeSec = passOffsetSec + slotOffset * eighthSec;
      const midi = rec.degree !== void 0 ? midiForDegreeInMood(rec.degree, profile, octaveCap) : projectMidiToMoodRegister(rec.midi, profile, octaveCap);
      const desc = describeMusicBoxPitch(midi);
      const solfege = profileSolfegeForMidi(midi, profile);
      const color = museColorForMidi(midi, profile).hex;
      const isDownbeat = slotInBar === 0;
      const db = isDownbeat ? ACCENT_DB : rec.short ? MUSIC_BOX_SONG_VANISH_DB : 0;
      const harmony = isDownbeat ? { midi: resolveProfileHarmony(midi, profile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB } : null;
      notes.push({
        timeSec,
        durationSec,
        midi,
        db,
        reverb: true,
        label: solfege,
        color,
        hit: true,
        short: rec.short,
        shortDurationSec: rec.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : void 0,
        fadeOutSec: rec.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : void 0,
        harmony,
        pass: passNum,
        sourceIndex: i
      });
      pass1Notes.push({
        index: i,
        midi,
        noteName: desc.noteName,
        octave: desc.octave,
        color,
        cloudKind: rec.cloudKind,
        short: rec.short,
        onBeat: Boolean(rec.onBeat),
        heightUnits: rec.heightUnits,
        slotOffset,
        durationSlots,
        durationSec,
        timeSec,
        pass2TimeSec: endingTimeSec
      });
    }
  }
  for (let k = 0; k < profile.endingChord.length; k++) {
    const endMidi = profile.endingChord[k];
    const isTop = k === profile.endingChord.length - 1;
    notes.push({
      timeSec: endingTimeSec + k * MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
      durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec,
      midi: endMidi,
      db: isTop ? 0 : -3,
      reverb: true,
      label: profileSolfegeForMidi(endMidi, profile),
      color: museColorForMidi(endMidi, profile).hex,
      hit: true,
      short: true,
      shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
      fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
      sendToDelay: true
    });
  }
  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * eighthSec;
  const fadeInSec = truncated ? 1 : 0;
  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount,
    introDurationSec,
    introNoteCount,
    totalMelodySlots,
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
    bpm: profile.bpm,
    eighthSec,
    barChords,
    endingChord: profile.endingChord,
    endingTimeSec,
    truncated,
    sourceNoteCount,
    melodyNoteCount: slice.length
  };
}
var CUSTOM_BGM_MAX_BYTES = 2048;
function encodeCloudKind(kind) {
  return kind === "vanish" ? 1 : kind === "spring" ? 2 : 0;
}
function decodeCloudKind(code) {
  return code === 1 ? "vanish" : code === 2 ? "spring" : "normal";
}
function capturePhraseCard(recorded, fromIndex, cardId, activeMoodId) {
  const start = Math.max(0, fromIndex);
  if (start >= recorded.length) return null;
  const fresh = recorded.slice(start);
  const picked = fresh.length > PHRASE_CARD_MAX_NOTES ? fresh.slice(fresh.length - PHRASE_CARD_MAX_NOTES) : fresh;
  const notes = picked.map((rec) => {
    var _a;
    const noteMood = (_a = rec.moodId) != null ? _a : activeMoodId;
    const noteProfile = MOOD_MUSIC_PROFILE[noteMood];
    const degree = rec.degree !== void 0 ? (rec.degree % 5 + 5) % 5 : degreeForMidiInProfile(rec.midi, noteProfile);
    const midi = midiForDegreeInMood(degree, noteProfile);
    const desc = describeMusicBoxPitch(midi);
    return {
      midi,
      degree,
      octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
      moodId: noteMood,
      cloudKind: rec.cloudKind,
      short: rec.short,
      onBeat: Boolean(rec.onBeat),
      noteName: desc.noteName,
      octave: desc.octave,
      ...rec.cloudX !== void 0 && rec.cloudY !== void 0 ? { cloudX: rec.cloudX, cloudY: rec.cloudY } : {}
    };
  });
  return { id: cardId, moodId: activeMoodId, notes };
}
function reorderPhraseCards(cards, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= cards.length || toIndex < 0 || toIndex >= cards.length) {
    return [...cards];
  }
  const next = [...cards];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}
function resolveCardNoteMidi(note, cardProfile, octaveCap) {
  return midiForDegreeInMood(note.degree, cardProfile, octaveCap);
}
function buildPhraseCardPreviewSong(card, options = {}) {
  var _a, _b;
  const profile = MOOD_MUSIC_PROFILE[card.moodId];
  const ivBassMode = (_a = options.ivBassMode) != null ? _a : "F";
  const octaveCap = (_b = options.octaveCap) != null ? _b : "A6";
  const eighthSec = profile.eighthSec;
  const chordName = profile.chords[0];
  const voicing = CHORD_VOICINGS[chordName];
  const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
  const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;
  const notes = [];
  const bassEvents = [];
  const padEvents = [];
  const pass1Notes = [];
  const n = card.notes.length;
  const pass1DurationSec = n * eighthSec;
  if (n > 0) {
    bassEvents.push({
      timeSec: 0,
      midi: bassRoot,
      db: ACCOMP_ROOT_DB,
      role: "root",
      chord: chordName,
      pass: 1
    });
    if (n > 4) {
      bassEvents.push({
        timeSec: 4 * eighthSec,
        midi: bassFifth,
        db: ACCOMP_ARP_DB,
        role: "fifth",
        chord: chordName,
        pass: 1
      });
    }
    padEvents.push({
      timeSec: 0,
      durationSec: pass1DurationSec,
      midis: voicing.padMidis,
      db: MUSIC_BOX_SONG_PAD_DB,
      chord: chordName,
      pass: 1
    });
  }
  for (let i = 0; i < n; i++) {
    const item = card.notes[i];
    const midi = resolveCardNoteMidi(item, profile, octaveCap);
    const desc = describeMusicBoxPitch(midi);
    const timeSec = i * eighthSec;
    const isDownbeat = i === 0;
    const db = isDownbeat ? ACCENT_DB : item.short ? MUSIC_BOX_SONG_VANISH_DB : 0;
    const color = museColorForMidi(midi, profile).hex;
    const harmony = isDownbeat ? { midi: resolveProfileHarmony(midi, profile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB } : null;
    notes.push({
      timeSec,
      durationSec: eighthSec,
      midi,
      db,
      reverb: true,
      label: profileSolfegeForMidi(midi, profile),
      color,
      hit: true,
      short: item.short,
      shortDurationSec: item.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : void 0,
      fadeOutSec: item.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : void 0,
      harmony,
      pass: 1,
      sourceIndex: i
    });
    pass1Notes.push({
      index: i,
      midi,
      noteName: desc.noteName,
      octave: desc.octave,
      color,
      cloudKind: item.cloudKind,
      short: item.short,
      onBeat: item.onBeat,
      heightUnits: 0,
      slotOffset: i,
      durationSlots: 1,
      durationSec: eighthSec,
      timeSec,
      pass2TimeSec: timeSec,
      cardIndex: 0,
      moodId: card.moodId
    });
  }
  const totalSec = n > 0 ? pass1DurationSec + PHRASE_PREVIEW_TAIL_SEC : 0;
  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount: n > 0 ? 1 : 0,
    introDurationSec: 0,
    introNoteCount: 0,
    totalMelodySlots: n,
    pass1DurationSec,
    passGapSec: 0,
    pass2StartSec: totalSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec: 0,
    title: "\u4E50\u53E5\u8BD5\u542C",
    subtitle: `${profile.moodName} \xB7 ${n} \u97F3`,
    replayLabel: "\u8BD5\u542C",
    bpm: profile.bpm,
    eighthSec,
    barChords: n > 0 ? [chordName] : [],
    endingChord: profile.endingChord,
    endingTimeSec: totalSec,
    truncated: false,
    sourceNoteCount: n,
    melodyNoteCount: n
  };
}
function buildSongFromPhraseCards(cards, options = {}) {
  var _a, _b;
  const nonEmpty = cards.filter((c) => c.notes.length > 0);
  if (nonEmpty.length === 0) {
    return buildMusicBoxSong([], options);
  }
  const ivBassMode = (_a = options.ivBassMode) != null ? _a : "F";
  const octaveCap = (_b = options.octaveCap) != null ? _b : "A6";
  const firstProfile = MOOD_MUSIC_PROFILE[nonEmpty[0].moodId];
  const lastProfile = MOOD_MUSIC_PROFILE[nonEmpty[nonEmpty.length - 1].moodId];
  const introDurationSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * firstProfile.eighthSec;
  const introNoteCount = firstProfile.introMotif.length;
  const passGapSec = 0;
  const notes = [];
  const bassEvents = [];
  const padEvents = [];
  const barChords = [];
  const pass1Items = [];
  const cardTimingDraft = nonEmpty.map((c, idx) => ({
    cardIndex: idx,
    cardId: c.id,
    moodId: c.moodId,
    pass1StartSec: 0,
    pass1EndSec: 0,
    pass2StartSec: 0,
    pass2EndSec: 0
  }));
  const introChord = firstProfile.chords[0];
  const introVoicing = CHORD_VOICINGS[introChord];
  const introBassRoot = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : introVoicing.bassRoot;
  const introBassFifth = introChord === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : introVoicing.bassFifth;
  bassEvents.push(
    { timeSec: 0, midi: introBassRoot, db: ACCOMP_ROOT_DB, role: "root", chord: introChord, pass: 1 },
    { timeSec: 4 * firstProfile.eighthSec, midi: introBassFifth, db: ACCOMP_ARP_DB, role: "fifth", chord: introChord, pass: 1 }
  );
  padEvents.push({
    timeSec: 0,
    durationSec: introDurationSec,
    midis: introVoicing.padMidis,
    db: MUSIC_BOX_SONG_PAD_DB,
    chord: introChord,
    pass: 1
  });
  const introQuarterSec = 2 * firstProfile.eighthSec;
  for (let k = 0; k < firstProfile.introMotif.length; k++) {
    const introMidi = firstProfile.introMotif[k];
    notes.push({
      timeSec: k * introQuarterSec,
      durationSec: introQuarterSec,
      midi: introMidi,
      db: k === 0 ? ACCENT_DB : 0,
      reverb: true,
      label: profileSolfegeForMidi(introMidi, firstProfile),
      color: museColorForMidi(introMidi, firstProfile).hex,
      hit: true,
      harmony: null,
      pass: 1
    });
  }
  let cursorSec = introDurationSec;
  let transitionPadCount = 0;
  const passNum = 1;
  const passStart = cursorSec;
  let noteCursor = 0;
  let moodBarIndex = 0;
  let prevMoodId = null;
  for (let c = 0; c < nonEmpty.length; c++) {
    const card = nonEmpty[c];
    const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
    const eighthSec = cardProfile.eighthSec;
    if (CARD_MOOD_GAP_BEATS > 0 && prevMoodId !== null && prevMoodId !== card.moodId) {
      const transChord = cardProfile.chords[0];
      const transVoicing = CHORD_VOICINGS[transChord];
      const transDur = cardProfile.beatSec * CARD_MOOD_GAP_BEATS;
      padEvents.push({
        timeSec: cursorSec,
        durationSec: transDur,
        midis: transVoicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: transChord,
        pass: passNum
      });
      cardTimingDraft[c].transitionPadSec = cursorSec;
      transitionPadCount++;
      cursorSec += transDur;
      moodBarIndex = 0;
    } else if (prevMoodId === null || prevMoodId !== card.moodId) {
      moodBarIndex = 0;
    }
    prevMoodId = card.moodId;
    const cardStartSec = cursorSec;
    const cardBars = Math.ceil(card.notes.length / MUSIC_BOX_SONG_SLOTS_PER_BAR);
    const cardDurSec = card.notes.length * eighthSec;
    for (let b = 0; b < cardBars; b++) {
      const barStartIdx = b * MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const barTimeSec = cardStartSec + barStartIdx * eighthSec;
      const chordName = cardProfile.chords[(moodBarIndex + b) % cardProfile.chords.length];
      const voicing = CHORD_VOICINGS[chordName];
      const bassRoot = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.root : voicing.bassRoot;
      const bassFifth = chordName === "F" && ivBassMode === "A" ? F_BASS_ALL_PENTATONIC.fifth : voicing.bassFifth;
      barChords.push(chordName);
      bassEvents.push({
        timeSec: barTimeSec,
        midi: bassRoot,
        db: ACCOMP_ROOT_DB,
        role: "root",
        chord: chordName,
        pass: passNum
      });
      const remainingInCard = Math.max(eighthSec, cardStartSec + cardDurSec - barTimeSec);
      padEvents.push({
        timeSec: barTimeSec,
        durationSec: Math.min(MUSIC_BOX_SONG_SLOTS_PER_BAR * eighthSec, remainingInCard),
        midis: voicing.padMidis,
        db: MUSIC_BOX_SONG_PAD_DB,
        chord: chordName,
        pass: passNum
      });
      if (barStartIdx + 4 < card.notes.length) {
        bassEvents.push({
          timeSec: cardStartSec + (barStartIdx + 4) * eighthSec,
          midi: bassFifth,
          db: ACCOMP_ARP_DB,
          role: "fifth",
          chord: chordName,
          pass: passNum
        });
      }
    }
    for (let j = 0; j < card.notes.length; j++) {
      const item = card.notes[j];
      const midi = resolveCardNoteMidi(item, cardProfile, octaveCap);
      const desc = describeMusicBoxPitch(midi);
      const localBar = Math.floor(j / MUSIC_BOX_SONG_SLOTS_PER_BAR);
      const slotInBar = j % MUSIC_BOX_SONG_SLOTS_PER_BAR;
      const chordName = cardProfile.chords[(moodBarIndex + localBar) % cardProfile.chords.length];
      const timeSec = cardStartSec + j * eighthSec;
      const color = museColorForMidi(midi, cardProfile).hex;
      const isDownbeat = slotInBar === 0;
      const db = isDownbeat ? ACCENT_DB : item.short ? MUSIC_BOX_SONG_VANISH_DB : 0;
      const harmony = isDownbeat ? { midi: resolveProfileHarmony(midi, cardProfile, chordName, octaveCap), db: MUSIC_BOX_THIRD_DB } : null;
      notes.push({
        timeSec,
        durationSec: eighthSec,
        midi,
        db,
        reverb: true,
        label: profileSolfegeForMidi(midi, cardProfile),
        color,
        hit: true,
        short: item.short,
        shortDurationSec: item.short ? MUSIC_BOX_SONG_VANISH_DURATION_SEC : void 0,
        fadeOutSec: item.short ? MUSIC_BOX_SONG_VANISH_FADE_SEC : void 0,
        harmony,
        pass: passNum,
        sourceIndex: noteCursor
      });
      pass1Items.push({
        index: noteCursor,
        midi,
        noteName: desc.noteName,
        octave: desc.octave,
        color,
        cloudKind: item.cloudKind,
        short: item.short,
        onBeat: item.onBeat,
        slotOffset: noteCursor,
        durationSec: eighthSec,
        timeSec,
        pass2TimeSec: 0,
        cardIndex: c,
        moodId: card.moodId
      });
      noteCursor++;
    }
    moodBarIndex += cardBars;
    cursorSec = cardStartSec + cardDurSec;
    cardTimingDraft[c].pass1StartSec = cardStartSec;
    cardTimingDraft[c].pass1EndSec = cursorSec;
  }
  const pass1DurationSec = cursorSec - passStart;
  const endingTimeSec = cursorSec;
  const pass2StartSec = endingTimeSec;
  for (const timing of cardTimingDraft) {
    timing.pass2StartSec = endingTimeSec;
    timing.pass2EndSec = endingTimeSec;
  }
  for (let k = 0; k < lastProfile.endingChord.length; k++) {
    const endMidi = lastProfile.endingChord[k];
    const isTop = k === lastProfile.endingChord.length - 1;
    notes.push({
      timeSec: endingTimeSec + k * MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
      durationSec: MUSIC_BOX_ENDING_TAIL_SLOTS * lastProfile.eighthSec,
      midi: endMidi,
      db: isTop ? 0 : -3,
      reverb: true,
      label: profileSolfegeForMidi(endMidi, lastProfile),
      color: museColorForMidi(endMidi, lastProfile).hex,
      hit: true,
      short: true,
      shortDurationSec: MUSIC_BOX_ENDING_FADE_DURATION_SEC,
      fadeOutSec: MUSIC_BOX_ENDING_FADE_TAIL_SEC,
      sendToDelay: true
    });
  }
  const totalSec = endingTimeSec + MUSIC_BOX_ENDING_TAIL_SLOTS * lastProfile.eighthSec;
  const pass1Notes = pass1Items.map((item) => ({
    index: item.index,
    midi: item.midi,
    noteName: item.noteName,
    octave: item.octave,
    color: item.color,
    cloudKind: item.cloudKind,
    short: item.short,
    onBeat: item.onBeat,
    heightUnits: 0,
    slotOffset: item.slotOffset,
    durationSlots: 1,
    durationSec: item.durationSec,
    timeSec: item.timeSec,
    pass2TimeSec: endingTimeSec,
    cardIndex: item.cardIndex,
    moodId: item.moodId
  }));
  return {
    notes,
    bassEvents,
    padEvents,
    pass1Notes,
    passCount: 1,
    introDurationSec,
    introNoteCount,
    totalMelodySlots: pass1Notes.length,
    pass1DurationSec,
    passGapSec,
    pass2StartSec,
    ivBassMode,
    masterDb: MUSIC_BOX_SONG_MASTER_DB,
    totalSec,
    fadeInSec: 0,
    title: "\u97F3\u4E50\u76D2\u6210\u66F2",
    subtitle: `${nonEmpty.length} \u5F20\u4E50\u53E5\u5361 \xB7 ${pass1Notes.length} \u97F3`,
    replayLabel: "\u91CD\u64AD\u8FD9\u9996",
    bpm: firstProfile.bpm,
    eighthSec: firstProfile.eighthSec,
    barChords,
    endingChord: lastProfile.endingChord,
    endingTimeSec,
    truncated: false,
    sourceNoteCount: pass1Notes.length,
    melodyNoteCount: pass1Notes.length,
    cardTimings: cardTimingDraft,
    transitionPadCount
  };
}
function serializeCustomBgmFromCards(cards, levelId, savedAt = Date.now(), maxBytes = CUSTOM_BGM_MAX_BYTES) {
  const nonEmpty = cards.filter((c) => c.notes.length > 0);
  if (nonEmpty.length === 0) {
    return { levelId, moodId: moodIdForLegacyLevel(levelId), savedAt, notes: [] };
  }
  const moodId = nonEmpty[0].moodId;
  const tuples = [];
  const cardMetas = [];
  for (const card of nonEmpty) {
    const startLen = tuples.length;
    for (const note of card.notes) {
      if (tuples.length >= MUSIC_BOX_SONG_MAX_NOTES) break;
      tuples.push([
        Math.round(note.midi),
        encodeCloudKind(note.cloudKind),
        note.onBeat ? 1 : 0,
        1
      ]);
    }
    const added = tuples.length - startLen;
    if (added > 0) cardMetas.push({ moodId: card.moodId, count: added });
  }
  while (tuples.length > 1 && JSON.stringify({ enabled: true, levelId, moodId, savedAt, notes: tuples, cards: cardMetas }).length > maxBytes) {
    tuples.pop();
    const lastMeta = cardMetas[cardMetas.length - 1];
    if (lastMeta) {
      lastMeta.count--;
      if (lastMeta.count <= 0) cardMetas.pop();
    }
  }
  return { levelId, moodId, savedAt, notes: tuples, cards: cardMetas };
}
function deserializeCustomBgmCards(record) {
  if (!Array.isArray(record.cards) || record.cards.length === 0) return null;
  const fallbackMood = getMoodMusicProfile(record.moodId, record.levelId).moodId;
  const out = [];
  let cursor = 0;
  for (let c = 0; c < record.cards.length; c++) {
    const meta = record.cards[c];
    if (!meta || typeof meta.count !== "number" || meta.count <= 0) continue;
    const cardMood = isCloudSongMoodId(meta.moodId) ? meta.moodId : fallbackMood;
    const cardProfile = MOOD_MUSIC_PROFILE[cardMood];
    const cardNotes = [];
    const end = Math.min(record.notes.length, cursor + Math.floor(meta.count));
    for (; cursor < end; cursor++) {
      const entry = record.notes[cursor];
      if (!Array.isArray(entry) || typeof entry[0] !== "number" || !Number.isFinite(entry[0])) continue;
      const rawMidi = Math.round(entry[0]);
      const degree = degreeForMidiInProfile(rawMidi, cardProfile);
      const midi = midiForDegreeInMood(degree, cardProfile);
      const cloudKind = decodeCloudKind(entry[1]);
      const onBeat = entry[2] === 1;
      const desc = describeMusicBoxPitch(midi);
      cardNotes.push({
        midi,
        degree,
        octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
        moodId: cardMood,
        cloudKind,
        short: cloudKind === "vanish",
        onBeat,
        noteName: desc.noteName,
        octave: desc.octave
      });
    }
    if (cardNotes.length > 0) {
      out.push({ id: out.length + 1, moodId: cardMood, notes: cardNotes });
    }
  }
  return out.length > 0 ? out : null;
}
function serializeCustomBgm(recorded, levelId, savedAt = Date.now(), maxBytes = CUSTOM_BGM_MAX_BYTES, moodId) {
  const resolvedMood = isCloudSongMoodId(moodId) ? moodId : moodIdForLegacyLevel(levelId);
  const slice = recorded.length > MUSIC_BOX_SONG_MAX_NOTES ? recorded.slice(recorded.length - MUSIC_BOX_SONG_MAX_NOTES) : recorded;
  const tuples = slice.map((rec) => [
    Math.round(rec.midi),
    encodeCloudKind(rec.cloudKind),
    rec.onBeat ? 1 : 0,
    1
  ]);
  while (tuples.length > 1 && JSON.stringify({ enabled: true, levelId, moodId: resolvedMood, savedAt, notes: tuples }).length > maxBytes) {
    tuples.shift();
  }
  return { levelId, moodId: resolvedMood, savedAt, notes: tuples };
}
function deserializeCustomBgmNotes(tuples, levelId, moodId) {
  const profile = getMoodMusicProfile(moodId, levelId);
  const out = [];
  for (let i = 0; i < tuples.length; i++) {
    const entry = tuples[i];
    if (!Array.isArray(entry) || typeof entry[0] !== "number" || !Number.isFinite(entry[0])) continue;
    const rawMidi = Math.round(entry[0]);
    const degree = degreeForMidiInProfile(rawMidi, profile);
    const midi = midiForDegreeInMood(degree, profile);
    const cloudKind = decodeCloudKind(entry[1]);
    const onBeat = entry[2] === 1;
    const desc = describeMusicBoxPitch(midi);
    const tSec = out.length * profile.eighthSec;
    out.push({
      midi,
      noteName: desc.noteName,
      octave: desc.octave,
      cloudKind,
      landTimeSec: tSec,
      startTimeSec: tSec,
      delayMs: 0,
      heightUnits: 0,
      short: cloudKind === "vanish",
      onBeat,
      durationSlots: 1,
      degree,
      octaveLayer: FIXED_REGISTER_OCTAVE_LAYER,
      moodId: profile.moodId
    });
  }
  return out;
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

// minigame/src/side4/customBgm.ts
var CUSTOM_BGM_MASTER_DB = -12;
var CUSTOM_BGM_LOOP_GAP_BARS = 1;
var CUSTOM_BGM_BAR_SEC = MUSIC_BOX_SONG_SLOTS_PER_BAR * MUSIC_BOX_EIGHTH_SEC;
var moduleFallbackCount = 0;
function getCustomBgmFallbackCount() {
  return moduleFallbackCount;
}
function resetCustomBgmFallbackCount() {
  moduleFallbackCount = 0;
}
function makeRecordKey(record) {
  var _a, _b, _c, _d, _e;
  if (!record || !Array.isArray(record.notes) || record.notes.length === 0) return null;
  const first = record.notes[0];
  const last = record.notes[record.notes.length - 1];
  const cardsSig = Array.isArray(record.cards) ? record.cards.map((c) => `${c.moodId}:${c.count}`).join(",") : "";
  return `${record.savedAt}:${record.levelId}:${(_a = record.moodId) != null ? _a : ""}:${cardsSig}:${record.notes.length}:${(_b = first == null ? void 0 : first[0]) != null ? _b : 0}:${(_c = first == null ? void 0 : first[3]) != null ? _c : 1}:${(_d = last == null ? void 0 : last[0]) != null ? _d : 0}:${(_e = last == null ? void 0 : last[3]) != null ? _e : 1}`;
}
var CustomBgmController = class {
  constructor(player) {
    this.song = null;
    this.profileDelaySec = MUSIC_BOX_DELAY_SEC;
    this.recordKey = null;
    this.lastRecord = null;
    this.loopTotalSec = 0;
    this.loopCount = 0;
    this.pausedState = false;
    this.desiredActive = false;
    this.waitingPreload = false;
    this.fallbackCount = 0;
    this.fallbackRecorded = false;
    this.player = player;
    this.scheduler = new ReplayScheduler(player);
  }
  get isActive() {
    return this.scheduler.playing;
  }
  get isPaused() {
    return this.pausedState;
  }
  get builtSong() {
    return this.song;
  }
  get sampleDir() {
    return this.player.sampleDir;
  }
  snapshot() {
    return {
      playing: this.scheduler.playing,
      paused: this.pausedState,
      loopCount: this.loopCount,
      elapsedSec: this.scheduler.elapsedSec,
      loopTotalSec: this.loopTotalSec,
      fallbackCount: this.fallbackCount,
      mode: this.player.mode,
      recordKey: this.recordKey,
      sampleDir: this.player.sampleDir
    };
  }
  rebuild(record, key) {
    this.scheduler.stop();
    void this.player.setSampleDir(sampleDirForLevel(record.levelId));
    this.pausedState = false;
    this.waitingPreload = false;
    this.fallbackRecorded = false;
    this.loopCount = 0;
    const cards = deserializeCustomBgmCards(record);
    if (cards && cards.length > 0) {
      this.song = buildSongFromPhraseCards(cards, { ivBassMode: "F", octaveCap: "A6" });
      const firstProf = MOOD_MUSIC_PROFILE[cards[0].moodId];
      const lastProf = MOOD_MUSIC_PROFILE[cards[cards.length - 1].moodId];
      this.profileDelaySec = firstProf.delaySec;
      const barSec2 = MUSIC_BOX_SONG_SLOTS_PER_BAR * lastProf.eighthSec;
      this.loopTotalSec = this.song.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * barSec2;
      this.recordKey = key;
      this.lastRecord = record;
      return;
    }
    const profile = getMoodMusicProfile(record.moodId, record.levelId);
    const notes = deserializeCustomBgmNotes(record.notes, record.levelId, record.moodId);
    if (notes.length === 0) {
      this.song = null;
      this.profileDelaySec = MUSIC_BOX_DELAY_SEC;
      this.recordKey = null;
      this.lastRecord = null;
      this.loopTotalSec = 0;
      return;
    }
    this.song = buildMusicBoxSong(notes, { ivBassMode: "F", octaveCap: "A6", profile });
    this.profileDelaySec = profile.delaySec;
    const barSec = MUSIC_BOX_SONG_SLOTS_PER_BAR * profile.eighthSec;
    this.loopTotalSec = this.song.totalSec + CUSTOM_BGM_LOOP_GAP_BARS * barSec;
    this.recordKey = key;
    this.lastRecord = record;
  }
  applyAudioBus() {
    this.player.resumeContext();
    this.player.setDronePad(false);
    this.player.setMasterDb(CUSTOM_BGM_MASTER_DB);
    this.player.setDelayEffect({
      enabled: true,
      delaySec: this.profileDelaySec,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB
    });
  }
  startLoopFromZero() {
    if (!this.song) return;
    this.scheduler.start(this.song.notes, this.loopTotalSec, {
      fadeInSec: this.song.fadeInSec,
      bassEvents: this.song.bassEvents,
      padEvents: this.song.padEvents
    });
  }
  /** Finds the exact timestamp of the next musical bar downbeat strictly after elapsedSec, or 0 to wrap to bar 1. */
  findNextBarSec(elapsedSec) {
    if (!this.song) return 0;
    for (const pad of this.song.padEvents) {
      if (pad.timeSec > elapsedSec + 1e-6) return pad.timeSec;
    }
    return 0;
  }
  beginOrResume() {
    if (!this.song || this.player.mode !== "webaudio") return;
    this.applyAudioBus();
    if (this.pausedState && this.scheduler.paused) {
      const nextBar = this.findNextBarSec(this.scheduler.elapsedSec);
      this.pausedState = false;
      if (nextBar > 0) {
        this.scheduler.seekTo(nextBar);
        this.scheduler.resume();
      } else {
        this.loopCount++;
        this.startLoopFromZero();
      }
      return;
    }
    this.pausedState = false;
    this.startLoopFromZero();
  }
  sync(state) {
    const key = makeRecordKey(state.record);
    if (!state.record || !key) {
      this.stop();
      this.song = null;
      this.recordKey = null;
      this.lastRecord = null;
      this.loopTotalSec = 0;
      return;
    }
    if (key !== this.recordKey) {
      this.rebuild(state.record, key);
    } else {
      this.lastRecord = state.record;
      if (state.active) {
        const expectedDir = sampleDirForLevel(state.record.levelId);
        if (this.player.sampleDir !== expectedDir) {
          void this.player.setSampleDir(expectedDir);
        }
      }
    }
    if (!this.song) {
      this.stop();
      return;
    }
    if (!state.active) {
      this.desiredActive = false;
      this.waitingPreload = false;
      if (state.paused) {
        if (this.scheduler.playing) {
          this.scheduler.pause();
          this.pausedState = true;
        }
      } else {
        this.stop();
      }
      return;
    }
    this.desiredActive = true;
    if (this.player.mode !== "webaudio") {
      if (!this.fallbackRecorded) {
        this.fallbackRecorded = true;
        this.fallbackCount++;
        moduleFallbackCount++;
      }
      return;
    }
    if (this.scheduler.playing) return;
    if (this.player.decodedCount === 0) {
      if (!this.waitingPreload) {
        this.waitingPreload = true;
        void this.player.preload().then((count) => {
          this.waitingPreload = false;
          if (count > 0 && this.desiredActive && this.song && !this.scheduler.playing) {
            this.beginOrResume();
          }
        });
      }
      return;
    }
    this.beginOrResume();
  }
  step(elapsedMs) {
    if (!this.scheduler.playing || !this.song || this.loopTotalSec <= 0 || this.player.mode !== "webaudio") return;
    let remainingMs2 = Math.max(0, elapsedMs);
    for (let guard = 0; guard < 8 && remainingMs2 > 0; guard++) {
      const leftSec = Math.max(0, this.loopTotalSec - this.scheduler.elapsedSec);
      const dtSec = remainingMs2 / 1e3;
      if (dtSec < leftSec - 1e-9) {
        this.scheduler.step(remainingMs2);
        break;
      }
      if (leftSec > 0) {
        this.scheduler.step(leftSec * 1e3);
      }
      remainingMs2 = Math.max(0, remainingMs2 - leftSec * 1e3);
      this.loopCount++;
      this.startLoopFromZero();
      if (remainingMs2 <= 1e-6) break;
    }
  }
  onHide() {
    this.desiredActive = false;
    this.waitingPreload = false;
    if (this.scheduler.playing) {
      this.scheduler.pause();
      this.pausedState = true;
    }
  }
  onShow(active) {
    if (active && this.lastRecord) {
      this.sync({ active: true, paused: false, record: this.lastRecord });
    } else if (!active) {
      this.desiredActive = false;
    }
  }
  stop() {
    this.desiredActive = false;
    this.pausedState = false;
    this.waitingPreload = false;
    this.fallbackRecorded = false;
    if (this.scheduler.playing || this.scheduler.paused) {
      this.scheduler.stop();
    }
  }
};

// minigame/src/side4/moodPicker.ts
var SIDE_PROGRESS_STORAGE_KEY = "sideProgress.v1";
var sessionLastMood = null;
function getWxStorage() {
  const g = globalThis.wx;
  return g && typeof g === "object" ? g : null;
}
function loadLastCloudSongMood() {
  var _a, _b;
  try {
    const raw = (_b = (_a = getWxStorage()) == null ? void 0 : _a.getStorageSync) == null ? void 0 : _b.call(_a, SIDE_PROGRESS_STORAGE_KEY);
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const saved = raw.side4Mood;
      if (isCloudSongMoodId(saved)) {
        sessionLastMood = saved;
        return saved;
      }
    }
  } catch {
  }
  return sessionLastMood != null ? sessionLastMood : DEFAULT_CLOUD_SONG_MOOD;
}
function saveLastCloudSongMood(moodId) {
  var _a;
  sessionLastMood = moodId;
  try {
    const wx = getWxStorage();
    if (!(wx == null ? void 0 : wx.setStorageSync)) return;
    const raw = (_a = wx.getStorageSync) == null ? void 0 : _a.call(wx, SIDE_PROGRESS_STORAGE_KEY);
    const prev = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    wx.setStorageSync(SIDE_PROGRESS_STORAGE_KEY, { ...prev, side4Mood: moodId });
  } catch {
  }
}
function resetLastCloudSongMood() {
  sessionLastMood = null;
}
var MOOD_PICKER_UI = {
  panel: { x: 64, y: 146, w: 640, h: 732 },
  titleY: 206,
  cardX: 108,
  cardW: 552,
  cardH: 140,
  cardStartY: 256,
  cardGap: 20,
  backBtn: { x: 244, y: 762, w: 280, h: 76 }
};
function moodCardRect(index) {
  return {
    x: MOOD_PICKER_UI.cardX,
    y: MOOD_PICKER_UI.cardStartY + index * (MOOD_PICKER_UI.cardH + MOOD_PICKER_UI.cardGap),
    w: MOOD_PICKER_UI.cardW,
    h: MOOD_PICKER_UI.cardH
  };
}
function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
function roundRect(ctx, r, radius) {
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
var MoodPickerUi = class {
  constructor(open, highlighted, mode = "start") {
    this.open = open;
    this.highlighted = highlighted;
    this.mode = mode;
  }
  /** M3.6b Chunk 63: opens the same mood card picker mid-run when landing on a mood cloud. */
  openMidRun(currentMood) {
    this.highlighted = currentMood;
    this.mode = "midrun";
    this.open = true;
  }
  touch(x, y) {
    if (!this.open) return null;
    for (let i = 0; i < CLOUD_SONG_MOOD_ORDER.length; i++) {
      if (inside(x, y, moodCardRect(i))) {
        const moodId = CLOUD_SONG_MOOD_ORDER[i];
        this.highlighted = moodId;
        return { type: "select", moodId };
      }
    }
    if (inside(x, y, MOOD_PICKER_UI.backBtn)) {
      return this.mode === "midrun" ? { type: "keep" } : { type: "back" };
    }
    return { type: "consume" };
  }
  draw(ctx, art) {
    if (!this.open) return;
    const { panel, titleY, backBtn } = MOOD_PICKER_UI;
    ctx.save();
    ctx.fillStyle = "rgba(23, 28, 68, 0.56)";
    ctx.fillRect(-1e3, -1e3, 2768, 3024);
    if (art) {
      art.panel(ctx, panel.x, panel.y, panel.w, panel.h, "ui_panel");
    } else {
      roundRect(ctx, panel, 24);
      ctx.fillStyle = "rgba(255, 252, 246, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.mode === "midrun" ? "\u5207\u6362\u6B64\u523B\u7684\u5FC3\u60C5" : "\u9009\u62E9\u6B64\u523B\u7684\u5FC3\u60C5", panel.x + panel.w / 2, titleY);
    for (let i = 0; i < CLOUD_SONG_MOOD_ORDER.length; i++) {
      const moodId = CLOUD_SONG_MOOD_ORDER[i];
      const p = MOOD_MUSIC_PROFILE[moodId];
      const rect = moodCardRect(i);
      const isHighlighted = moodId === this.highlighted;
      ctx.save();
      roundRect(ctx, rect, 18);
      ctx.fillStyle = p.moodBg;
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? "#f5a623" : p.moodColor;
      ctx.lineWidth = isHighlighted ? 5 : 2.5;
      ctx.stroke();
      roundRect(ctx, { x: rect.x + 12, y: rect.y + 18, w: 12, h: rect.h - 36 }, 6);
      ctx.fillStyle = p.moodColor;
      ctx.fill();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText(p.moodName, rect.x + 42, rect.y + 44);
      ctx.fillStyle = "#364470";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(p.moodDescription, rect.x + 42, rect.y + 84);
      ctx.fillStyle = "#5c6c99";
      ctx.font = "17px sans-serif";
      ctx.fillText(`${p.modeName} \xB7 ${p.bpm} BPM`, rect.x + 42, rect.y + 116);
      if (isHighlighted) {
        const badge = { x: rect.x + rect.w - 102, y: rect.y + 22, w: 84, h: 34 };
        roundRect(ctx, badge, 12);
        ctx.fillStyle = "#f5a623";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("\u5DF2\u9009", badge.x + badge.w / 2, badge.y + badge.h / 2);
      }
      ctx.restore();
    }
    if (art) {
      art.panel(ctx, backBtn.x, backBtn.y, backBtn.w, backBtn.h, "ui_btn_secondary");
    } else {
      roundRect(ctx, backBtn, 18);
      ctx.fillStyle = "#e7eefc";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.mode === "midrun" ? "\u4FDD\u6301" : "\u8FD4\u56DE", backBtn.x + backBtn.w / 2, backBtn.y + backBtn.h / 2);
    ctx.restore();
  }
};

// minigame/src/side4/musicBoxClearUi.ts
var SET_BGM_NOTICE_MS = 2e3;
var PHRASE_CARD_DRAG_THRESHOLD_PX = 14;
var MUSIC_BOX_CLEAR_UI = {
  box: { x: 48, y: 112, w: 672, h: 708 },
  titleY: 158,
  pitchStrip: { x: 74, y: 192, w: 620, h: 112 },
  visibleBarsPerScreen: 9,
  pitchBarAvailH: 76,
  pitchBarMinRatio: 0.25,
  // C4 = 25% of available height, TODO(verify)
  pitchBarMinH: 19,
  // 76 * 0.25
  pitchBarMaxH: 76,
  // A6 = 100% of available height, TODO(verify)
  playBar: { x: 204, y: 324, w: 360, h: 9 },
  progressRowY: 328,
  cardHintY: 364,
  cardArea: { x: 74, y: 386, w: 620, h: 184 },
  cardGap: 14,
  cardMaxW: 180,
  cardH: 168,
  playSongBtn: { x: 74, y: 604, w: 296, h: 80 },
  setBgmBtn: { x: 398, y: 604, w: 296, h: 80 },
  retryBtn: { x: 74, y: 706, w: 296, h: 80 },
  backBtn: { x: 398, y: 706, w: 296, h: 80 },
  confirmYesBtn: { x: 120, y: 452, w: 244, h: 80 },
  confirmNoBtn: { x: 404, y: 452, w: 244, h: 80 }
};
var REPLAY_INK = "#171c44";
var INK_MUTED = "#4d5c88";
var PINK_ACTIVE = "#FF4F9A";
function phraseCardRect(index, count) {
  const n = Math.max(1, count);
  const { cardArea, cardGap, cardMaxW, cardH } = MUSIC_BOX_CLEAR_UI;
  const cardW = Math.min(cardMaxW, Math.floor((cardArea.w - cardGap * (n - 1)) / n));
  const totalW = n * cardW + (n - 1) * cardGap;
  const startX = cardArea.x + Math.floor((cardArea.w - totalW) / 2);
  const y = cardArea.y + Math.floor((cardArea.h - cardH) / 2);
  return {
    x: startX + index * (cardW + cardGap),
    y,
    w: cardW,
    h: cardH
  };
}
function pitchBarHeightPx(midi) {
  const span = Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI);
  const clamped = Math.max(SAMPLE_MIN_MIDI, Math.min(MUSE_MAX_MIDI_A6, midi));
  const t = (clamped - SAMPLE_MIN_MIDI) / span;
  return MUSIC_BOX_CLEAR_UI.pitchBarMinH + t * (MUSIC_BOX_CLEAR_UI.pitchBarMaxH - MUSIC_BOX_CLEAR_UI.pitchBarMinH);
}
function resolvePassCursorPosition(song, pass, elapsedSec) {
  const items = song.pass1Notes;
  const n = items.length;
  const totalSlots = Math.max(1, song.totalMelodySlots);
  const t = Math.max(0, elapsedSec);
  let activeIndex = n - 1;
  for (let i = 0; i < n; i++) {
    const startSec2 = pass === 1 ? items[i].timeSec : items[i].pass2TimeSec;
    const endSec = startSec2 + items[i].durationSec;
    if (t < endSec - 1e-9) {
      activeIndex = i;
      break;
    }
  }
  const active = items[activeIndex];
  const startSec = pass === 1 ? active.timeSec : active.pass2TimeSec;
  const frac = Math.max(0, Math.min(1, (t - startSec) / Math.max(1e-6, active.durationSec)));
  return {
    pass,
    activeIndex,
    playedCount: activeIndex + 1,
    continuousIndex: Math.min(n - 1, activeIndex + frac),
    continuousSlot: Math.min(totalSlots, active.slotOffset + frac * active.durationSlots),
    inIntro: false,
    inGap: false,
    inEnding: false
  };
}
function resolveMusicBoxPlaybackCursor(song, elapsedSec, finished) {
  const n = song.melodyNoteCount;
  const endSlot = Math.max(0, song.totalMelodySlots - 1);
  if (n <= 0) {
    return { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: false, inGap: false, inEnding: true };
  }
  const t = Math.max(0, elapsedSec);
  if (finished || t >= song.endingTimeSec - 1e-9) {
    const endPass = song.passCount >= 2 ? 2 : 1;
    return { pass: endPass, activeIndex: -1, playedCount: n, continuousIndex: n - 1, continuousSlot: endSlot, inIntro: false, inGap: false, inEnding: true };
  }
  if (song.introDurationSec > 0 && t < song.introDurationSec - 1e-9) {
    return { pass: 1, activeIndex: 0, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: true, inGap: false, inEnding: false };
  }
  const pass1End = song.introDurationSec + song.pass1DurationSec;
  if (t < pass1End - 1e-9) {
    return resolvePassCursorPosition(song, 1, t);
  }
  if (song.passCount < 2 || t < song.pass2StartSec - 1e-9) {
    return { pass: 1, activeIndex: -1, playedCount: n, continuousIndex: n - 1, continuousSlot: endSlot, inIntro: false, inGap: true, inEnding: false };
  }
  return resolvePassCursorPosition(song, 2, t);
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
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  const turns = 2;
  const steps = 16;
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
function drawPlayIcon(ctx, cx, cy) {
  ctx.save();
  ctx.fillStyle = REPLAY_INK;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 9);
  ctx.lineTo(cx + 9, cy);
  ctx.lineTo(cx - 5, cy + 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function drawStyledButton(ctx, art, rect, label, primary, withPlayIcon = false, dimmed = false) {
  var _a;
  ctx.save();
  if (dimmed) ctx.globalAlpha *= 0.55;
  if (art) {
    art.panel(ctx, rect.x, rect.y, rect.w, rect.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  } else {
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 18);
    ctx.fillStyle = primary ? "#ffe694" : "#e7eefc";
    ctx.fill();
    ctx.strokeStyle = "#2b3566";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const textX = withPlayIcon ? cx + 14 : cx;
  if (withPlayIcon) drawPlayIcon(ctx, cx - 64, cy);
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  (_a = ctx.strokeText) == null ? void 0 : _a.call(ctx, label, textX, cy);
  ctx.fillStyle = REPLAY_INK;
  ctx.fillText(label, textX, cy);
  ctx.restore();
}
var MusicBoxClearUi = class {
  constructor() {
    this.bgmSaved = false;
    this.confirmingReplace = false;
    this.noticeMs = 0;
    this.auditioningCardIndex = null;
    this.drag = null;
  }
  reset() {
    this.bgmSaved = false;
    this.confirmingReplace = false;
    this.noticeMs = 0;
    this.auditioningCardIndex = null;
    this.drag = null;
  }
  step(elapsedMs) {
    if (this.noticeMs > 0) this.noticeMs = Math.max(0, this.noticeMs - Math.max(0, elapsedMs));
  }
  snapshot(song, scheduler) {
    var _a;
    const cursor = song ? resolveMusicBoxPlaybackCursor(song, scheduler.elapsedSec, scheduler.finished) : { pass: 1, activeIndex: -1, playedCount: 0, continuousIndex: 0, continuousSlot: 0, inIntro: false, inGap: false, inEnding: false };
    return {
      playing: scheduler.playing,
      paused: scheduler.paused,
      finished: scheduler.finished,
      bgmSaved: this.bgmSaved,
      confirmingReplace: this.confirmingReplace,
      noticeMs: this.noticeMs,
      auditioningCardIndex: this.auditioningCardIndex,
      draggingCardIndex: ((_a = this.drag) == null ? void 0 : _a.moved) ? this.drag.cardIndex : null,
      cursor,
      box: MUSIC_BOX_CLEAR_UI.box
    };
  }
  resolveTargetSlot(x, count) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i++) {
      const r = phraseCardRect(i, count);
      const dist = Math.abs(x - (r.x + r.w / 2));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }
  touch(x, y, song, _scheduler, actions, cards = []) {
    if (!song) return false;
    if (this.confirmingReplace) {
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.confirmYesBtn)) {
        this.confirmingReplace = false;
        if (actions.saveAsBgm()) {
          this.bgmSaved = true;
          this.noticeMs = SET_BGM_NOTICE_MS;
        }
        return true;
      }
      if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.confirmNoBtn)) {
        this.confirmingReplace = false;
        return true;
      }
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.playSongBtn)) {
      this.drag = null;
      this.auditioningCardIndex = null;
      actions.playSong();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.setBgmBtn)) {
      this.drag = null;
      if (!this.bgmSaved && song.melodyNoteCount > 0) {
        if (actions.hasCustomBgm()) {
          this.confirmingReplace = true;
        } else if (actions.saveAsBgm()) {
          this.bgmSaved = true;
          this.noticeMs = SET_BGM_NOTICE_MS;
        }
      }
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.retryBtn)) {
      this.drag = null;
      actions.retryStage();
      return true;
    }
    if (hitRect(x, y, MUSIC_BOX_CLEAR_UI.backBtn)) {
      this.drag = null;
      actions.goBack();
      return true;
    }
    if (cards.length > 0) {
      for (let i = 0; i < cards.length; i++) {
        if (hitRect(x, y, phraseCardRect(i, cards.length))) {
          this.drag = { cardIndex: i, startX: x, currentX: x, moved: false };
          return true;
        }
      }
    }
    return false;
  }
  touchMove(x, _y, cards, actions) {
    var _a;
    if (!this.drag || cards.length === 0) return;
    this.drag.currentX = x;
    if (!this.drag.moved && Math.abs(x - this.drag.startX) >= PHRASE_CARD_DRAG_THRESHOLD_PX) {
      this.drag.moved = true;
    }
    if (!this.drag.moved || cards.length < 2) return;
    const target = this.resolveTargetSlot(x, cards.length);
    if (target !== this.drag.cardIndex) {
      const from = this.drag.cardIndex;
      (_a = actions.reorderCard) == null ? void 0 : _a.call(actions, from, target);
      if (this.auditioningCardIndex === from) this.auditioningCardIndex = target;
      else if (this.auditioningCardIndex !== null) this.auditioningCardIndex = null;
      const newRect = phraseCardRect(target, cards.length);
      this.drag.cardIndex = target;
      this.drag.startX = newRect.x + newRect.w / 2;
      this.bgmSaved = false;
    }
  }
  touchEnd(x, _y, cards, actions) {
    var _a, _b;
    if (!this.drag) return false;
    const state = this.drag;
    if (x >= 0 && cards.length > 0) {
      this.touchMove(x, _y, cards, actions);
    }
    this.drag = null;
    if (state.moved) {
      (_a = actions.onCardsReordered) == null ? void 0 : _a.call(actions);
      return true;
    }
    if (x >= 0 && state.cardIndex >= 0 && state.cardIndex < cards.length) {
      this.auditioningCardIndex = state.cardIndex;
      (_b = actions.auditionCard) == null ? void 0 : _b.call(actions, state.cardIndex);
      return true;
    }
    return false;
  }
  draw(ctx, art, song, scheduler, musicEnabled, hasCustomBgm = false, header, cards = []) {
    var _a, _b, _c;
    const { box, titleY, playBar, progressRowY } = MUSIC_BOX_CLEAR_UI;
    const snap = this.snapshot(song, scheduler);
    const totalCount = song.melodyNoteCount;
    const recordedCount = (_a = header == null ? void 0 : header.recordedCount) != null ? _a : song.sourceNoteCount;
    const moodName = (_b = header == null ? void 0 : header.moodName) != null ? _b : "\u6E05\u6668";
    const moodColor = (_c = header == null ? void 0 : header.moodColor) != null ? _c : "#56CCF2";
    ctx.save();
    if (art) {
      art.panel(ctx, box.x, box.y, box.w, box.h, "ui_panel");
    } else {
      roundRectPath(ctx, box.x, box.y, box.w, box.h, 24);
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (header == null ? void 0 : header.stageName) {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(header.stageName, box.x + box.w / 2, titleY - 14);
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`${moodName} \xB7 \u5DF2\u5F55 ${recordedCount} \u97F3`, box.x + box.w / 2, titleY + 15);
    } else {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(`${moodName} \xB7 \u5DF2\u5F55 ${recordedCount} \u97F3`, box.x + box.w / 2, titleY);
    }
    if (this.confirmingReplace) {
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("\u66FF\u6362\u5F53\u524D BGM\uFF1F", box.x + box.w / 2, box.y + 240);
      drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.confirmYesBtn, "\u786E\u8BA4\u66FF\u6362", true);
      drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.confirmNoBtn, "\u53D6\u6D88", false);
      ctx.restore();
      return;
    }
    this.drawPitchStrip(ctx, song, snap.cursor);
    const playedCount = snap.cursor.playedCount;
    const auditioning = this.auditioningCardIndex !== null && cards[this.auditioningCardIndex];
    const passLabel = this.noticeMs > 0 ? "\u5DF2\u8BBE\u4E3A\u6E38\u620F BGM" : !musicEnabled ? "\u97F3\u4E50\u5DF2\u5173" : auditioning ? `\u8BD5\u542C\u4E50\u53E5 #${auditioning.id}` : snap.cursor.inIntro ? "\u524D\u594F" : scheduler.finished || snap.cursor.inEnding ? "\u64AD\u653E\u5B8C\u6BD5" : "\u6210\u66F2\u64AD\u653E";
    ctx.fillStyle = this.noticeMs > 0 ? "#239d78" : INK_MUTED;
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(passLabel, MUSIC_BOX_CLEAR_UI.pitchStrip.x, progressRowY);
    ctx.fillStyle = REPLAY_INK;
    ctx.textAlign = "right";
    ctx.fillText(
      `${playedCount} / ${totalCount}`,
      MUSIC_BOX_CLEAR_UI.pitchStrip.x + MUSIC_BOX_CLEAR_UI.pitchStrip.w,
      progressRowY
    );
    roundRectPath(ctx, playBar.x, playBar.y, playBar.w, playBar.h, 4.5);
    ctx.fillStyle = "rgba(43, 53, 102, 0.16)";
    ctx.fill();
    const playRatio = scheduler.finished || snap.cursor.inEnding ? 1 : totalCount > 0 ? playedCount / totalCount : 1;
    if (playRatio > 0) {
      roundRectPath(ctx, playBar.x, playBar.y, Math.max(playBar.h, Math.round(playBar.w * playRatio)), playBar.h, 4.5);
      ctx.fillStyle = snap.cursor.pass === 2 ? PINK_ACTIVE : moodColor;
      ctx.fill();
    }
    this.drawPhraseCards(ctx, cards, snap.cursor, scheduler.playing);
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.playSongBtn, "\u64AD\u653E\u6210\u66F2", true, true, !musicEnabled || totalCount === 0);
    const bgmLabel = this.bgmSaved ? "\u5DF2\u8BBE\u4E3A BGM" : hasCustomBgm ? "\u66FF\u6362 BGM" : "\u8BBE\u4E3A BGM";
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.setBgmBtn, bgmLabel, false, false, this.bgmSaved || totalCount === 0);
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.retryBtn, "\u518D\u6765\u4E00\u6B21", false);
    drawStyledButton(ctx, art, MUSIC_BOX_CLEAR_UI.backBtn, "\u8FD4\u56DE", false);
    ctx.restore();
  }
  drawPhraseCards(ctx, cards, cursor, playing) {
    var _a;
    const { box, cardHintY, cardArea } = MUSIC_BOX_CLEAR_UI;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (cards.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("\u672A\u6536\u96C6\u4E50\u53E5\u5361 \xB7 \u6309\u6574\u6BB5\u5F55\u97F3\u6210\u66F2", box.x + box.w / 2, cardArea.y + cardArea.h / 2);
      ctx.restore();
      return;
    }
    ctx.fillStyle = INK_MUTED;
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("\u70B9\u5361\u7247\u8BD5\u542C \xB7 \u5DE6\u53F3\u62D6\u52A8\u6362\u987A\u5E8F", box.x + box.w / 2, cardHintY);
    const draggedIdx = ((_a = this.drag) == null ? void 0 : _a.moved) ? this.drag.cardIndex : -1;
    const drawSingleCard = (index, lifted) => {
      const card = cards[index];
      const profile = MOOD_MUSIC_PROFILE[card.moodId];
      const baseRect = phraseCardRect(index, cards.length);
      const dx = lifted && this.drag ? this.drag.currentX - this.drag.startX : 0;
      const rect = {
        x: Math.max(cardArea.x - 10, Math.min(cardArea.x + cardArea.w - baseRect.w + 10, baseRect.x + dx)),
        y: baseRect.y - (lifted ? 8 : 0),
        w: baseRect.w,
        h: baseRect.h
      };
      const isAuditioning = this.auditioningCardIndex === index && playing;
      const isHighlighted = lifted || isAuditioning;
      ctx.save();
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 16);
      ctx.fillStyle = profile.moodBg;
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? PINK_ACTIVE : profile.moodColor;
      ctx.lineWidth = isHighlighted ? 4 : 2.5;
      ctx.stroke();
      ctx.fillStyle = REPLAY_INK;
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`\u4E50\u53E5 ${card.id}`, rect.x + rect.w / 2, rect.y + 24);
      ctx.fillStyle = profile.moodColor;
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(profile.moodName, rect.x + rect.w / 2, rect.y + 47);
      const innerPad = 12;
      const barsX = rect.x + innerPad;
      const barsW = rect.w - innerPad * 2;
      const barsBottom = rect.y + rect.h - 42;
      const maxBarH = 54;
      const noteCount = Math.max(1, card.notes.length);
      const stepW = barsW / noteCount;
      const barW = Math.max(5, Math.min(14, stepW - 3));
      for (let k = 0; k < card.notes.length; k++) {
        const note = card.notes[k];
        const norm = Math.max(0.2, Math.min(1, (note.midi - SAMPLE_MIN_MIDI) / Math.max(1, MUSE_MAX_MIDI_A6 - SAMPLE_MIN_MIDI)));
        const h = Math.round(maxBarH * norm);
        const bx = barsX + k * stepW + (stepW - barW) / 2;
        const by = barsBottom - h;
        const noteActive = isAuditioning && cursor.activeIndex === k;
        roundRectPath(ctx, bx, by, barW, h, 3);
        ctx.fillStyle = noteActive ? PINK_ACTIVE : museColorForDegree(note.degree).hex;
        ctx.fill();
      }
      ctx.fillStyle = isAuditioning ? PINK_ACTIVE : INK_MUTED;
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(
        isAuditioning ? "\u8BD5\u542C\u4E2D" : `${card.notes.length} \u97F3 \xB7 \u8BD5\u542C`,
        rect.x + rect.w / 2,
        rect.y + rect.h - 18
      );
      ctx.restore();
    };
    for (let i = 0; i < cards.length; i++) {
      if (i === draggedIdx) continue;
      drawSingleCard(i, false);
    }
    if (draggedIdx >= 0 && draggedIdx < cards.length) {
      drawSingleCard(draggedIdx, true);
    }
    ctx.restore();
  }
  drawPitchStrip(ctx, song, cursor) {
    var _a, _b;
    const strip = MUSIC_BOX_CLEAR_UI.pitchStrip;
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 14);
    ctx.fillStyle = "rgba(186, 224, 255, 0.35)";
    ctx.fill();
    ctx.strokeStyle = "rgba(63, 108, 214, 0.30)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const items = song.pass1Notes;
    if (items.length === 0) {
      ctx.fillStyle = INK_MUTED;
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u6682\u65E0\u97F3\u7B26", strip.x + strip.w / 2, strip.y + strip.h / 2);
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(strip.x + 3, strip.y + 3, strip.w - 6, strip.h - 6);
    ctx.clip();
    const barStep = strip.w / MUSIC_BOX_CLEAR_UI.visibleBarsPerScreen;
    const baseBarW = 40;
    const anchorX = strip.x + strip.w * (2 / 3);
    const baselineY = strip.y + strip.h - 26;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const cx = anchorX + (i - cursor.continuousIndex) * barStep;
      if (cx < strip.x - barStep || cx > strip.x + strip.w + barStep) continue;
      const isActive = !cursor.inIntro && i === cursor.activeIndex;
      const isPlayed = !cursor.inIntro && (cursor.inGap || cursor.inEnding || cursor.activeIndex >= 0 && i < cursor.activeIndex);
      const scale = isActive ? 1.07 : 1;
      const w = baseBarW * scale;
      const h = Math.min(MUSIC_BOX_CLEAR_UI.pitchBarMaxH + 4, pitchBarHeightPx(item.midi) * scale);
      const x = cx - w / 2;
      const y = baselineY - h;
      ctx.save();
      ctx.globalAlpha = isActive ? 1 : isPlayed ? 0.94 : 0.36;
      roundRectPath(ctx, x, y, w, h, 8);
      ctx.fillStyle = item.color;
      ctx.fill();
      if (item.cloudKind === "vanish") {
        ctx.strokeStyle = isActive ? PINK_ACTIVE : REPLAY_INK;
        ctx.lineWidth = isActive ? 3.5 : 2;
        (_a = ctx.setLineDash) == null ? void 0 : _a.call(ctx, [5, 4]);
        ctx.stroke();
        (_b = ctx.setLineDash) == null ? void 0 : _b.call(ctx, []);
      } else if (isActive) {
        ctx.strokeStyle = PINK_ACTIVE;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      ctx.fillStyle = isActive ? PINK_ACTIVE : REPLAY_INK;
      ctx.font = isActive ? "bold 14px sans-serif" : "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.noteName, cx, baselineY + 10);
      if (item.cloudKind === "spring") {
        drawSpiralIcon(ctx, cx, baselineY + 21, 4.5, isActive ? PINK_ACTIVE : "#2b8cb0");
      }
      ctx.restore();
    }
    ctx.restore();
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
function inside2(x, y, r) {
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
  snapshot(settings, stats, recentNotes, liveDrops, songDrops, customBgmFallbackCount = 0) {
    return {
      visible: this.visible,
      expanded: this.visible && this.expanded,
      settings: { ...settings },
      stats: { ...stats },
      liveDrops: { ...liveDrops },
      songDrops: { ...songDrops },
      customBgmFallbackCount,
      recentNotes: recentNotes.slice(-8)
    };
  }
  touch(x, y, handlers, hasFChord = true) {
    if (!this.visible) return false;
    if (inside2(x, y, DEBUG_PANEL_UI.toggleBtn)) {
      this.expanded = !this.expanded;
      return true;
    }
    if (!this.expanded) return false;
    if (!inside2(x, y, DEBUG_PANEL_UI.panelBox)) return false;
    for (let r = 0; r < SWITCH_ROWS.length; r++) {
      if (r === 6 && !hasFChord) continue;
      const row = SWITCH_ROWS[r];
      for (let o = 0; o < row.options.length; o++) {
        if (inside2(x, y, debugSwitchOptionRect(r, o))) {
          row.options[o].apply(handlers);
          return true;
        }
      }
    }
    return true;
  }
  draw(ctx, settings, stats, recentNotes, liveDrops, songDrops, customBgmFallbackCount = 0, hasFChord = true) {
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
      const disabled = r === 6 && !hasFChord;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = disabled ? "#7c8bb0" : "#dce8ff";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(row.label, box.x + 14, ry + DEBUG_PANEL_UI.rowHeight / 2);
      if (disabled) {
        ctx.fillStyle = "#8a99bd";
        ctx.font = "15px sans-serif";
        ctx.fillText("\u672C\u5173\u65E0 F \u548C\u5F26\uFF08\u4E0D\u9002\u7528\uFF09", DEBUG_PANEL_UI.optStartX + 6, ry + DEBUG_PANEL_UI.rowHeight / 2);
        continue;
      }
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
    ctx.fillStyle = liveDrops.total + songDrops.total + customBgmFallbackCount > 0 ? "#ff9e9e" : "#98e6b8";
    ctx.font = "bold 14px sans-serif";
    const bgmFbText = customBgmFallbackCount > 0 ? ` BGM\u9000:${customBgmFallbackCount}` : "";
    ctx.fillText(
      `\u4E22\u97F3 \u5B9E:${liveDrops.total}(\u6837${liveDrops.noSample}/\u5173${liveDrops.musicOff}/\u9000${liveDrops.fallback}/\u4ED6${liveDrops.other}) \u66F2:${songDrops.total}${bgmFbText}`,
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

// minigame/src/core/constants.ts
var VIEW = 128;
var ORIGINAL_WIDTH = 240;
var SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  magePortalCooldown: 10,
  mageMaxExtraJumps: 3,
  mageBlastRx: 22,
  mageBlastRy: 20,
  grapeMoveRiseSpeed: -9.8,
  shockwaveRiseSpeed: -10,
  shockwaveHalfW: 1.8,
  shockwaveHalfH: 1.25,
  ninjaTurnTicks: 6,
  ninjaMoveScale: 1.22,
  ninjaDashSpeed: 7,
  ninjaDashVy: -2,
  ninjaDashTicks: 6,
  ninjaDashRadius: 18,
  mintPassiveMagnetRadius: 24,
  mintPassiveMagnetStep: 3,
  sleepShieldBlinkTicks: 50,
  milkSpringHangTicks: 2,
  milkSlowRatio: 0.6,
  milkStarExtendTicks: 4,
  milkMaxExtendTicks: 40,
  scatterInterval: 20,
  scatterSpeed: 6,
  scatterMaxShots: 12,
  scatterAngles: [-Math.PI / 4, 0, Math.PI / 4],
  mechaAuraRadius: 20,
  mechaOrbitRadius: 22,
  mechaOrbitSpeed: 0.32,
  mechaOrbHitRadius: 8
};
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var TAKEOFF_SPEED_FRAMES = 2;
var RUN = 4;
var LAND_BASE = 2;
var PLATFORM_OFFSET = 3;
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
var VANISH_TICKS = 49;
var SPRING_PRESSED_TICKS = 3;
var INVINCIBLE_TICKS = 160;
var BLINK_TICKS = 50;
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

// minigame/src/side4/summitTransition.ts
var DESIGN_WIDTH = 768;
var DESIGN_HEIGHT = 1024;
var SUMMIT_ZOOM_IN_SEC = 0.3;
var SUMMIT_INTRO_TAIL_SEC = 0.3;
var SUMMIT_FALLBACK_MAX_NOTES = 16;
var SUMMIT_SKIP_HINT_TEXT = "\u70B9\u51FB\u8DF3\u8FC7";
var SUMMIT_SKIP_HINT_Y = DESIGN_HEIGHT - 44;
function computeSummitTransitionTiming(nodeCount, profile) {
  const n = Math.max(0, Math.floor(nodeCount));
  const stepSec = profile.eighthSec;
  const introStepSec = profile.eighthSec;
  const introCount = profile.introMotif.length;
  const introTotalSec = Math.max(0, introCount - 1) * introStepSec + SUMMIT_INTRO_TAIL_SEC;
  const notesDurationSec = n * stepSec;
  const introStartSec = SUMMIT_ZOOM_IN_SEC + notesDurationSec;
  const totalSec = introStartSec + introTotalSec;
  return {
    nodeCount: n,
    zoomInSec: SUMMIT_ZOOM_IN_SEC,
    stepSec,
    notesDurationSec,
    introStartSec,
    introStepSec,
    introTotalSec,
    totalSec
  };
}
function buildSummitTransitionSchedule(cards, recordedNotes, activeProfile, startY = 2287, goalY = 0) {
  var _a, _b, _c, _d;
  const nonEmptyCards = cards.filter((c) => c.notes.length > 0);
  const nodes = [];
  let cursorSec = SUMMIT_ZOOM_IN_SEC;
  let moodGapCount = 0;
  let endingProfile = activeProfile;
  const usedFallback = nonEmptyCards.length === 0;
  if (!usedFallback) {
    const totalCount = nonEmptyCards.reduce((sum, c) => sum + c.notes.length, 0);
    let noteCursor = 0;
    for (let c = 0; c < nonEmptyCards.length; c++) {
      const card = nonEmptyCards[c];
      const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
      if (CARD_MOOD_GAP_BEATS > 0 && c > 0 && card.moodId !== nonEmptyCards[c - 1].moodId) {
        cursorSec += cardProfile.beatSec * CARD_MOOD_GAP_BEATS;
        moodGapCount++;
      }
      for (const note of card.notes) {
        const midi = midiForDegreeInMood(note.degree, cardProfile);
        const color = museColorForMidi(midi, cardProfile).hex;
        const frac = totalCount > 1 ? noteCursor / (totalCount - 1) : 0.5;
        const fallbackY = startY - frac * (startY - goalY);
        nodes.push({
          x: (_a = note.cloudX) != null ? _a : VIEW / 2,
          y: (_b = note.cloudY) != null ? _b : fallbackY,
          midi,
          color,
          cloudKind: note.cloudKind,
          moodId: card.moodId,
          timeSec: cursorSec,
          cardIndex: c
        });
        cursorSec += cardProfile.eighthSec;
        noteCursor++;
      }
    }
    endingProfile = MOOD_MUSIC_PROFILE[nonEmptyCards[nonEmptyCards.length - 1].moodId];
  } else {
    const slice = recordedNotes.length > SUMMIT_FALLBACK_MAX_NOTES ? recordedNotes.slice(recordedNotes.length - SUMMIT_FALLBACK_MAX_NOTES) : recordedNotes;
    const totalCount = slice.length;
    for (let i = 0; i < totalCount; i++) {
      const rec = slice[i];
      const color = museColorForMidi(rec.midi, activeProfile).hex;
      const frac = totalCount > 1 ? i / (totalCount - 1) : 0.5;
      const fallbackY = startY - frac * (startY - goalY);
      nodes.push({
        x: (_c = rec.cloudX) != null ? _c : VIEW / 2,
        y: (_d = rec.cloudY) != null ? _d : fallbackY,
        midi: rec.midi,
        color,
        cloudKind: rec.cloudKind,
        moodId: activeProfile.moodId,
        timeSec: cursorSec,
        cardIndex: -1
      });
      cursorSec += activeProfile.eighthSec;
    }
  }
  const introStartSec = cursorSec;
  const introStepSec = endingProfile.eighthSec;
  const introCount = endingProfile.introMotif.length;
  const introTotalSec = Math.max(0, introCount - 1) * introStepSec + SUMMIT_INTRO_TAIL_SEC;
  const totalSec = introStartSec + introTotalSec;
  return {
    nodes,
    endingMoodId: endingProfile.moodId,
    moodGapCount,
    usedFallback,
    zoomInSec: SUMMIT_ZOOM_IN_SEC,
    introStartSec,
    introStepSec,
    introTotalSec,
    totalSec
  };
}
function emptyCreativeSettlement() {
  return {
    processScore: 0,
    medals: 0,
    timeBonus: 0,
    total: 0,
    collectionComplete: false,
    crowns: 0,
    crownTimeSeconds: 0,
    crownRevealTicks: 0,
    shownMedals: 0,
    shownTimeBonus: 0
  };
}
var SummitTransitionController = class {
  constructor() {
    this.active = false;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;
    this.schedule = null;
    this.endingProfile = null;
    this.startY = 0;
    this.goalY = 0;
  }
  reset() {
    this.active = false;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;
    this.schedule = null;
    this.endingProfile = null;
  }
  start(cards, recordedNotes, activeProfile, startY, goalY, player) {
    this.startY = startY;
    this.goalY = goalY;
    this.schedule = buildSummitTransitionSchedule(cards, recordedNotes, activeProfile, startY, goalY);
    this.endingProfile = MOOD_MUSIC_PROFILE[this.schedule.endingMoodId];
    this.active = true;
    this.finished = false;
    this.skipped = false;
    this.elapsedSec = 0;
    this.litCount = 0;
    this.introPlayedCount = 0;
    player.setDronePad(false);
    player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  }
  snapshot() {
    var _a, _b, _c, _d, _e, _f;
    const sched = this.schedule;
    return {
      active: this.active,
      finished: this.finished,
      skipped: this.skipped,
      elapsedSec: this.elapsedSec,
      totalSec: (_a = sched == null ? void 0 : sched.totalSec) != null ? _a : 0,
      litCount: this.litCount,
      introPlayedCount: this.introPlayedCount,
      nodeCount: (_b = sched == null ? void 0 : sched.nodes.length) != null ? _b : 0,
      stepSec: (_c = sched == null ? void 0 : sched.introStepSec) != null ? _c : 0,
      moodGapCount: (_d = sched == null ? void 0 : sched.moodGapCount) != null ? _d : 0,
      usedFallback: (_e = sched == null ? void 0 : sched.usedFallback) != null ? _e : false,
      endingMoodId: (_f = sched == null ? void 0 : sched.endingMoodId) != null ? _f : null
    };
  }
  completeWorld(world) {
    this.active = false;
    this.finished = true;
    world.result = "clear";
    world.settlement = emptyCreativeSettlement();
  }
  step(world, elapsedMs, player) {
    if (!this.active || !this.schedule || !this.endingProfile) return;
    if (world.paused) return;
    this.elapsedSec += Math.max(0, elapsedMs) / 1e3;
    const sched = this.schedule;
    const endingProfile = this.endingProfile;
    while (this.litCount < sched.nodes.length && this.elapsedSec >= sched.nodes[this.litCount].timeSec - 1e-9) {
      const node = sched.nodes[this.litCount];
      this.litCount++;
      player.playNote({
        midi: node.midi,
        db: node.cloudKind === "vanish" ? -3 : 0,
        reverb: true
      });
    }
    while (this.introPlayedCount < endingProfile.introMotif.length && this.elapsedSec >= sched.introStartSec + this.introPlayedCount * sched.introStepSec - 1e-9) {
      const midi = endingProfile.introMotif[this.introPlayedCount];
      const isFirst = this.introPlayedCount === 0;
      this.introPlayedCount++;
      player.playNote({
        midi,
        db: isFirst ? ACCENT_DB : 0,
        reverb: true
      });
    }
    if (this.elapsedSec >= sched.totalSec - 1e-9) {
      this.completeWorld(world);
    }
  }
  skip(world, player) {
    if (!this.active) return;
    this.skipped = true;
    player.stopAll();
    this.completeWorld(world);
  }
  draw(ctx, world) {
    if (!this.active || !this.schedule || !this.endingProfile) return;
    const sched = this.schedule;
    const nodes = sched.nodes;
    const lit = this.litCount;
    const displayProfile = this.introPlayedCount > 0 ? this.endingProfile : lit > 0 ? MOOD_MUSIC_PROFILE[nodes[lit - 1].moodId] : nodes.length > 0 ? MOOD_MUSIC_PROFILE[nodes[0].moodId] : this.endingProfile;
    const zoomT = Math.min(1, this.elapsedSec / Math.max(0.05, sched.zoomInSec));
    const ease = 1 - (1 - zoomT) * (1 - zoomT);
    ctx.save();
    ctx.fillStyle = `rgba(19, 25, 62, ${(0.78 * ease).toFixed(3)})`;
    ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.16 * ease).toFixed(3)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const sy = 220 + i * 140;
      ctx.beginPath();
      ctx.moveTo(40, sy);
      ctx.lineTo(DESIGN_WIDTH - 40, sy);
      ctx.stroke();
    }
    const padX = 64;
    const padTop = 128;
    const padBottom = 136;
    const mapX = (wx) => padX + wx / VIEW * (DESIGN_WIDTH - padX * 2);
    const spanY = Math.max(120, this.startY - this.goalY + 24);
    const mapY = (wy) => padTop + (wy - (this.goalY - 12)) / spanY * (DESIGN_HEIGHT - padTop - padBottom);
    ctx.fillStyle = `rgba(220, 236, 255, ${(0.22 * ease).toFixed(3)})`;
    for (const obj of world.objects) {
      if (obj.type !== OBJECT.platform && obj.type !== OBJECT.vanish && obj.type !== OBJECT.spring) continue;
      const cx = mapX(obj.x + 12);
      const cy = mapY(obj.y + 4);
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (lit >= 2) {
      const introGlow = this.introPlayedCount > 0 ? 1 : 0;
      ctx.save();
      ctx.strokeStyle = introGlow ? "#ffe48f" : displayProfile.moodColor;
      ctx.globalAlpha = introGlow ? 0.58 : 0.42;
      ctx.lineWidth = introGlow ? 14 : 10;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < lit; i++) {
        const px = mapX(nodes[i].x);
        const py = mapY(nodes[i].y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < lit; i++) {
      const node = nodes[i];
      const px = mapX(node.x);
      const py = mapY(node.y);
      const isLatest = i === lit - 1;
      ctx.save();
      ctx.fillStyle = node.color;
      ctx.globalAlpha = isLatest ? 0.45 : 0.28;
      ctx.beginPath();
      ctx.arc(px, py, isLatest ? 20 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, py, isLatest ? 10 : 6.5, 0, Math.PI * 2);
      ctx.fill();
      if (isLatest) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      this.introPlayedCount > 0 ? `${displayProfile.moodName} \xB7 \u6210\u66F2\u5B8C\u6210` : `${displayProfile.moodName} \xB7 \u8FDE\u7F00\u4E50\u8C31`,
      DESIGN_WIDTH / 2,
      64
    );
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.font = "22px sans-serif";
    ctx.fillText(SUMMIT_SKIP_HINT_TEXT, DESIGN_WIDTH / 2, SUMMIT_SKIP_HINT_Y);
    ctx.restore();
  }
};

// minigame/src/side4/musicBoxPlay.ts
var RECENT_NOTES_MAX = 8;
var DESIGN_WIDTH2 = 768;
var DESIGN_HEIGHT2 = 1024;
var SX = DESIGN_WIDTH2 / VIEW;
var SY = DESIGN_HEIGHT2 / VIEW;
var POPUP_LIFE_TICKS = 22;
var POPUP_RISE_PX = 44;
var CLOUD_SONG_RESPAWN_DELAY_TICKS = 8;
var CLOUD_SONG_RESPAWN_BLINK_TICKS = BLINK_TICKS;
var CLOUD_SONG_RESPAWN_CAMERA_LINE = 0.78;
var CLOUD_SONG_UNITS_PER_METER = 10;
var CLOUD_SONG_HUD_UI = {
  barH: 76,
  heightX: 246,
  heightTextY: 34,
  progressBar: { x: 156, y: 56, w: 180, h: 7 },
  notesX: 468,
  notesTextY: 38
};
function stripCloudSfx(sounds) {
  for (let i = sounds.length - 1; i >= 0; i--) {
    const s = sounds[i];
    if (s === "jump" || s === "spring" || s === "double_jump" || s === "vanish") {
      sounds.splice(i, 1);
    }
  }
}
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
var sessionSettings = createDefaultMusicBoxSettings();
function resetMusicBoxSessionSettings() {
  Object.assign(sessionSettings, createDefaultMusicBoxSettings());
}
function createMusicBoxPlayMod(world, level, player, _isMusicEnabled, showDevTools = false, _host, bgmHooks) {
  var _a, _b, _c, _d, _e;
  const openPicker = Boolean(bgmHooks == null ? void 0 : bgmHooks.openMoodPicker);
  let activeMoodId = (_a = bgmHooks == null ? void 0 : bgmHooks.moodId) != null ? _a : openPicker ? loadLastCloudSongMood() : moodIdForLegacyLevel(level.id);
  let openingMoodId = activeMoodId;
  let activeProfile = getMoodMusicProfile(activeMoodId);
  const moodPicker = new MoodPickerUi(openPicker, activeMoodId);
  const meta = (_b = level.side4) != null ? _b : {};
  const fallbackBounds = extractLevelVerticalBounds(level.rows);
  const startY = (_c = meta.startY) != null ? _c : fallbackBounds.startY;
  const goalY = (_d = meta.goalY) != null ? _d : fallbackBounds.goalY;
  const cloudDegrees = /* @__PURE__ */ new Map();
  if (Array.isArray(meta.cloudDegrees) && meta.cloudDegrees.length === level.rows.length) {
    for (let i = 0; i < meta.cloudDegrees.length; i++) {
      const deg = meta.cloudDegrees[i];
      if (typeof deg === "number" && deg >= 0 && deg <= 4) cloudDegrees.set(i, deg);
    }
  } else {
    for (const [rowIdx, deg] of assignMuseCloudDegrees(level.rows)) {
      cloudDegrees.set(rowIdx, deg);
    }
  }
  const phraseCloudOrder = (_e = meta.phraseCloudRows) != null ? _e : [];
  const phraseCloudRows = new Set(phraseCloudOrder);
  const collectedPhraseRows = /* @__PURE__ */ new Set();
  const triggeredPhraseMoodRows = /* @__PURE__ */ new Set();
  let phraseCards = [];
  let lastCaptureNoteIndex = 0;
  const objectToRowIndex = /* @__PURE__ */ new WeakMap();
  const syncObjectMap = (w) => {
    for (let i = 0; i < w.objects.length; i++) objectToRowIndex.set(w.objects[i], i);
  };
  syncObjectMap(world);
  world.extraLifeAwarded = true;
  player.setRecorder(null);
  const settings = sessionSettings;
  const panel = new MusicBoxDebugPanel(showDevTools);
  const clearUi = new MusicBoxClearUi();
  const transition = new SummitTransitionController();
  const scheduler = new ReplayScheduler(player);
  const recordedNotes = [];
  const recordedPath = [];
  const recentNotes = [];
  const popups = [];
  const landedCloudHistory = [];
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
  let activePreviewSong = null;
  let snapAnchorSec = null;
  let lastCloudObj = null;
  let sameCloudStreak = 0;
  let highestLandedY = Infinity;
  let respawnTicks = 0;
  let respawnCount = 0;
  const findRespawnTarget = (w) => {
    var _a2, _b2;
    for (let i = landedCloudHistory.length - 1; i >= 0; i--) {
      const candidate = landedCloudHistory[i];
      if (candidate.type === OBJECT.vanish) {
        if (candidate.vanish === 0 && !candidate.consumed) return candidate;
        continue;
      }
      return candidate;
    }
    return (_b2 = (_a2 = w.objects.find((o) => o.type === OBJECT.platform && o.param === MARKER.start)) != null ? _a2 : w.objects.find((o) => o.type === OBJECT.platform)) != null ? _b2 : null;
  };
  const performCloudRespawn = (w) => {
    var _a2;
    const target = findRespawnTarget(w);
    if (!target) return;
    target.consumed = false;
    for (const o of w.objects) {
      if (o.consumed && o.y <= target.y + 40 && o.type !== OBJECT.vanish) {
        o.consumed = false;
      }
    }
    const boxPx = (_a2 = OBJECT_BOX_PIXELS[target.type]) != null ? _a2 : OBJECT_BOX_PIXELS[OBJECT.platform];
    const width = Math.trunc(boxPx[0] * VIEW / ORIGINAL_WIDTH);
    const p = w.player;
    p.x = p.px = target.x + Math.floor(width / 2);
    p.y = p.py = target.y + PLATFORM_OFFSET + LAND_BASE;
    p.vx = p.coast = 0;
    p.state = "rise";
    p.vy = JUMP.rise;
    p.age = 0;
    p.extraJumps = 0;
    p.jumpBuffer = null;
    p.heldGravity = TAKEOFF_SPEED_FRAMES - 1;
    p.landed = false;
    p.previouslyLanded = false;
    p.blink = CLOUD_SONG_RESPAWN_BLINK_TICKS;
    const desiredCam = Math.max(w.cameraTop, target.y - VIEW * CLOUD_SONG_RESPAWN_CAMERA_LINE);
    if (desiredCam > w.camera) {
      w.camera = w.previousCamera = desiredCam;
    }
    respawnCount++;
  };
  const applyBgm = () => {
  };
  const pauseBgm = () => {
  };
  const disposeBgm = () => {
  };
  const applyDelay = () => {
    player.setDelayEffect({
      enabled: settings.echoEnabled,
      delaySec: activeProfile.delaySec,
      feedback: MUSIC_BOX_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_DELAY_WET_DB
    });
  };
  const applyDrone = () => {
    if (moodPicker.open) {
      player.setDronePad(false);
      return;
    }
    player.setDronePad(settings.droneEnabled, activeProfile.droneMidis, MUSIC_BOX_DRONE_DB);
  };
  const pushRecordedNote = (entry) => {
    recordedNotes.push(entry);
    recentNotes.push(entry);
    if (recentNotes.length > RECENT_NOTES_MAX) recentNotes.shift();
    stats.totalNotes++;
  };
  const pushPopup = (midi, obj) => {
    popups.push({
      text: profileSolfegeForMidi(midi, activeProfile),
      x: obj.x + 12,
      y: obj.y - 4,
      color: museColorForMidi(midi, activeProfile).hex,
      age: 0
    });
  };
  player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  applyDelay();
  applyDrone();
  applyBgm();
  const applySelectedMood = (moodId, persist = true) => {
    activeMoodId = moodId;
    if (persist) openingMoodId = moodId;
    activeProfile = getMoodMusicProfile(moodId);
    moodPicker.highlighted = moodId;
    moodPicker.open = false;
    if (persist) saveLastCloudSongMood(moodId);
    snapAnchorSec = null;
    player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
    applyDelay();
    applyDrone();
  };
  const rebuildFinalSong = () => {
    const octaveCap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
    if (phraseCards.length > 0) {
      return buildSongFromPhraseCards(phraseCards, {
        ivBassMode: settings.ivBassMode,
        octaveCap
      });
    }
    return buildMusicBoxSong(recordedNotes, {
      ivBassMode: settings.ivBassMode,
      octaveCap,
      profile: activeProfile
    });
  };
  const startSongPlayback = (song, delaySec) => {
    player.setDelayEffect({
      enabled: true,
      delaySec,
      feedback: MUSIC_BOX_SONG_ENDING_DELAY_FEEDBACK,
      wetDb: MUSIC_BOX_SONG_ENDING_DELAY_WET_DB
    });
    scheduler.start(song.notes, song.totalSec, {
      fadeInSec: song.fadeInSec,
      bassEvents: song.bassEvents,
      padEvents: song.padEvents,
      onDrop: (reason) => recordPlayDrop(songDrops, reason)
    });
  };
  const auditionPhraseCard = (cardIndex) => {
    const card = phraseCards[cardIndex];
    if (!card || card.notes.length === 0) return false;
    const octaveCap = settings.pitchMode === "M" ? settings.octaveCap : "C6";
    const cardProfile = MOOD_MUSIC_PROFILE[card.moodId];
    activePreviewSong = buildPhraseCardPreviewSong(card, {
      ivBassMode: settings.ivBassMode,
      octaveCap
    });
    clearUi.auditioningCardIndex = cardIndex;
    startSongPlayback(activePreviewSong, cardProfile.delaySec);
    return true;
  };
  const reorderPhraseCards2 = (fromIndex, toIndex) => {
    phraseCards = reorderPhraseCards(phraseCards, fromIndex, toIndex);
    activePreviewSong = null;
    builtSong = rebuildFinalSong();
  };
  const makeClearUiActions = () => ({
    playSong: () => {
      activePreviewSong = null;
      clearUi.auditioningCardIndex = null;
      if (!builtSong) builtSong = rebuildFinalSong();
      const leadMood = phraseCards.length > 0 ? phraseCards[0].moodId : activeMoodId;
      startSongPlayback(builtSong, MOOD_MUSIC_PROFILE[leadMood].delaySec);
    },
    hasCustomBgm: () => {
      var _a2;
      return Boolean((_a2 = bgmHooks == null ? void 0 : bgmHooks.hasCustomBgm) == null ? void 0 : _a2.call(bgmHooks));
    },
    saveAsBgm: () => {
      if (!(bgmHooks == null ? void 0 : bgmHooks.onSaveCustomBgm)) return false;
      if (phraseCards.length > 0) {
        bgmHooks.onSaveCustomBgm(serializeCustomBgmFromCards(phraseCards, level.id, Date.now(), CUSTOM_BGM_MAX_BYTES));
        return true;
      }
      if (recordedNotes.length === 0) return false;
      bgmHooks.onSaveCustomBgm(serializeCustomBgm(recordedNotes, level.id, Date.now(), CUSTOM_BGM_MAX_BYTES, activeMoodId));
      return true;
    },
    retryStage: () => {
      var _a2, _b2;
      saveLastCloudSongMood(openingMoodId);
      (_a2 = mod.onAudioStop) == null ? void 0 : _a2.call(mod);
      (_b2 = bgmHooks == null ? void 0 : bgmHooks.onRetry) == null ? void 0 : _b2.call(bgmHooks);
    },
    goBack: () => {
      var _a2, _b2;
      (_a2 = mod.onAudioStop) == null ? void 0 : _a2.call(mod);
      (_b2 = bgmHooks == null ? void 0 : bgmHooks.onExit) == null ? void 0 : _b2.call(bgmHooks);
    },
    auditionCard: (cardIndex) => {
      auditionPhraseCard(cardIndex);
    },
    reorderCard: (fromIndex, toIndex) => {
      reorderPhraseCards2(fromIndex, toIndex);
    },
    onCardsReordered: () => {
      activePreviewSong = null;
      clearUi.auditioningCardIndex = null;
      builtSong = rebuildFinalSong();
    }
  });
  const stageInstrument = instrumentForLevel(level.id);
  const stageName = stageNameForLevel(level.id);
  const mod = {
    levelId: level.id,
    stageName,
    instrumentName: stageInstrument.name,
    sampleDir: player.sampleDir,
    get moodId() {
      return activeMoodId;
    },
    get profile() {
      return activeProfile;
    },
    moodPicker,
    transition,
    showDevTools,
    noTimer: true,
    noEconomy: true,
    customClear: true,
    customTransition: true,
    isFrozen: () => moodPicker.open,
    hidePause: () => moodPicker.open || transition.active,
    settings,
    panel,
    clearUi,
    scheduler,
    cloudDegrees,
    phraseCloudRows,
    get phraseCards() {
      return phraseCards;
    },
    recordedNotes,
    recordedPath,
    recentNotes,
    popups,
    stats,
    liveDrops,
    songDrops,
    getRespawnState: () => ({ pendingTicks: respawnTicks, respawnCount, historyLength: landedCloudHistory.length }),
    getTransitionSnapshot: () => transition.snapshot(),
    getBuiltSong: () => builtSong,
    getActiveDisplaySong: () => activePreviewSong != null ? activePreviewSong : builtSong,
    getDebugPanelSnapshot: () => panel.snapshot(settings, stats, recentNotes, liveDrops, songDrops, getCustomBgmFallbackCount()),
    getClearUiSnapshot: () => clearUi.snapshot(activePreviewSong != null ? activePreviewSong : builtSong, scheduler),
    auditionPhraseCard,
    reorderPhraseCards: reorderPhraseCards2,
    selectMood(moodId) {
      applySelectedMood(moodId);
    },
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
      const profile = activeProfile;
      const rowIndex = (_a2 = objectToRowIndex.get(obj)) != null ? _a2 : 0;
      if (phraseCloudRows.has(rowIndex)) {
        stripCloudSfx(w.sounds);
        if (landedCloudHistory[landedCloudHistory.length - 1] !== obj) {
          landedCloudHistory.push(obj);
        }
        if (!collectedPhraseRows.has(rowIndex)) {
          const captured = capturePhraseCard(recordedNotes, lastCaptureNoteIndex, phraseCards.length + 1, activeMoodId);
          if (captured) {
            phraseCards.push(captured);
            lastCaptureNoteIndex = recordedNotes.length;
            collectedPhraseRows.add(rowIndex);
            playLiveNote({
              midi: profile.endingChord[profile.endingChord.length - 1],
              db: PHRASE_CAPTURE_CHIME_DB,
              whenSec: player.mode === "webaudio" ? player.currentTime : void 0,
              durationSec: PHRASE_CAPTURE_CHIME_DURATION_SEC,
              fadeOutSec: PHRASE_CAPTURE_CHIME_FADE_SEC,
              reverb: true
            });
          }
        }
        const phraseIdx = phraseCloudOrder.indexOf(rowIndex);
        const isLastPhraseCloud = phraseIdx >= 0 && phraseIdx === phraseCloudOrder.length - 1;
        if (!isLastPhraseCloud && !triggeredPhraseMoodRows.has(rowIndex)) {
          triggeredPhraseMoodRows.add(rowIndex);
          moodPicker.openMidRun(activeMoodId);
          applyDrone();
        }
        return;
      }
      const cloudKind = obj.type === OBJECT.vanish ? "vanish" : obj.type === OBJECT.spring ? "spring" : "normal";
      if (obj.type === OBJECT.platform && (obj.param === MARKER.checkpoint || obj.param === MARKER.upperCheckpoint)) {
        if (!checkpointLengths.has(obj.param)) checkpointLengths.set(obj.param, recordedNotes.length);
      }
      if (landedCloudHistory[landedCloudHistory.length - 1] !== obj) {
        landedCloudHistory.push(obj);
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
        fixedDegree: cloudDegrees.get(rowIndex),
        profile
      });
      const repeat = resolveMusicBoxRepeat(baseMidi, sameCloudStreak, cap, profile);
      const heightUnits = Math.max(0, Math.round(startY - obj.y));
      const octaveLayer = FIXED_REGISTER_OCTAVE_LAYER;
      const now = player.currentTime;
      const wasAnchored = snapAnchorSec !== null;
      if (snapAnchorSec === null) snapAnchorSec = now;
      const onBeat = player.mode === "webaudio" && wasAnchored && isMusicBoxOnBeat(now, snapAnchorSec, profile.bpm);
      if (onBeat) stats.onBeatCount++;
      const snap = player.mode === "webaudio" ? computeMusicBoxSnap(now, snapAnchorSec, settings.snapMode, profile.bpm) : { whenSec: now, delaySec: 0, gridSec: 0 };
      stripCloudSfx(w.sounds);
      if (obj.y < highestLandedY - 1) {
        highestLandedY = obj.y;
        if (player.mode === "webaudio") {
          player.playNote({
            midi: profile.layerRootMidi,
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
        const arpMidis = resolveSpringArpeggio(repeat.midi, cap, void 0, profile);
        if (arpMidis.length > 0) {
          pushPopup(arpMidis[0], obj);
          recordedPath.push({
            x: obj.x + 12,
            y: obj.y + 4,
            midi: arpMidis[0],
            color: museColorForMidi(arpMidis[0], profile).hex,
            cloudKind: "spring"
          });
        }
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
          if (i === 0 && onBeat) {
            player.playNote({
              midi: resolveProfileHarmony(midi, profile, profile.chords[0], cap),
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
            onBeat: i === 0 ? onBeat : false,
            degree: degreeForMidiInProfile(midi, profile),
            octaveLayer,
            moodId: activeMoodId,
            cloudX: obj.x + 12,
            cloudY: obj.y + 4
          });
        }
        return;
      }
      if (cloudKind === "vanish") {
        pushPopup(repeat.midi, obj);
        recordedPath.push({
          x: obj.x + 12,
          y: obj.y + 4,
          midi: repeat.midi,
          color: museColorForMidi(repeat.midi, profile).hex,
          cloudKind: "vanish"
        });
        const db = MUSIC_BOX_VANISH_DB + repeat.dbDelta + onBeatBoost;
        playLiveNote({
          midi: repeat.midi,
          db,
          whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
          durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
          fadeOutSec: onBeat ? MUSIC_BOX_VANISH_ONBEAT_FADE_SEC : MUSIC_BOX_VANISH_FADE_SEC,
          reverb: useLongReverb
        });
        if (onBeat) {
          player.playNote({
            midi: resolveProfileHarmony(repeat.midi, profile, profile.chords[0], cap),
            db: MUSIC_BOX_VANISH_DB + repeat.dbDelta + MUSIC_BOX_THIRD_DB,
            whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
            durationSec: MUSIC_BOX_VANISH_DURATION_SEC,
            fadeOutSec: MUSIC_BOX_VANISH_ONBEAT_FADE_SEC,
            reverb: useLongReverb
          });
        }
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
          onBeat,
          degree: degreeForMidiInProfile(repeat.midi, profile),
          octaveLayer,
          moodId: activeMoodId,
          cloudX: obj.x + 12,
          cloudY: obj.y + 4
        });
        return;
      }
      pushPopup(repeat.midi, obj);
      recordedPath.push({
        x: obj.x + 12,
        y: obj.y + 4,
        midi: repeat.midi,
        color: museColorForMidi(repeat.midi, profile).hex,
        cloudKind: "normal"
      });
      playLiveNote({
        midi: repeat.midi,
        db: repeat.dbDelta + onBeatBoost,
        whenSec: player.mode === "webaudio" ? snap.whenSec : void 0,
        reverb: useLongReverb || onBeat
      });
      if (onBeat) {
        player.playNote({
          midi: resolveProfileHarmony(repeat.midi, profile, profile.chords[0], cap),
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
        onBeat,
        degree: degreeForMidiInProfile(repeat.midi, profile),
        octaveLayer,
        moodId: activeMoodId,
        cloudX: obj.x + 12,
        cloudY: obj.y + 4
      });
    },
    onFallOut(w) {
      if (respawnTicks === 0) {
        respawnTicks = CLOUD_SONG_RESPAWN_DELAY_TICKS;
        const p = w.player;
        p.state = "standing";
        p.vx = 0;
        p.vy = 0;
        p.coast = 0;
        p.jumpBuffer = null;
      }
      return true;
    },
    stepBefore(w) {
      for (let i = popups.length - 1; i >= 0; i--) {
        if (++popups[i].age >= POPUP_LIFE_TICKS) popups.splice(i, 1);
      }
      if (respawnTicks > 0) {
        const p = w.player;
        p.state = "standing";
        p.vx = 0;
        p.vy = 0;
        p.coast = 0;
        p.jumpBuffer = null;
        if (--respawnTicks === 0) {
          performCloudRespawn(w);
        }
      }
    },
    stepAfter(w) {
      stripCloudSfx(w.sounds);
      if (w.result === "finishing" && !transition.active && !transition.finished) {
        const clearIdx = w.sounds.indexOf("clear");
        if (clearIdx >= 0) w.sounds.splice(clearIdx, 1);
        transition.start(phraseCards, recordedNotes, activeProfile, startY, goalY, player);
      }
    },
    stepTransition(w, elapsedMs) {
      if (!transition.active && !transition.finished && w.result === "finishing") {
        transition.start(phraseCards, recordedNotes, activeProfile, startY, goalY, player);
      }
      transition.step(w, elapsedMs, player);
    },
    skipTransition(w) {
      if (!transition.active && !transition.finished && w.result === "finishing") {
        transition.start(phraseCards, recordedNotes, activeProfile, startY, goalY, player);
      }
      transition.skip(w, player);
    },
    drawOverlay(ctx, _art, w) {
      if (transition.active) {
        transition.draw(ctx, w);
      }
    },
    drawFront(ctx, _art, _w, camera) {
      if (transition.active || popups.length === 0) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px sans-serif";
      for (const p of popups) {
        const t = p.age / POPUP_LIFE_TICKS;
        const sx = p.x * SX;
        const sy = (p.y - camera) * SY - t * POPUP_RISE_PX;
        ctx.globalAlpha = Math.max(0, 1 - t * t);
        ctx.fillStyle = "#171c44";
        ctx.fillText(p.text, sx + 2, sy + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, sy);
      }
      ctx.restore();
    },
    drawCloud(ctx, art, obj, x, y) {
      var _a2, _b2, _c2, _d2;
      const spriteArt = art;
      const rowIndex = (_a2 = objectToRowIndex.get(obj)) != null ? _a2 : 0;
      if (phraseCloudRows.has(rowIndex)) {
        const collected = collectedPhraseRows.has(rowIndex);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, collected ? 44 : 56, 0, Math.PI * 2);
        ctx.fillStyle = collected ? "rgba(255, 224, 120, 0.18)" : "rgba(255, 214, 72, 0.34)";
        ctx.fill();
        ctx.restore();
        const tint = collected ? [255, 240, 178] : [255, 218, 92];
        spriteArt.sprite(ctx, "plat_normal", x, y, void 0, void 0, tint);
        ctx.save();
        ctx.fillStyle = collected ? "#8a7230" : "#5c3d00";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(collected ? "\u2713" : "\u266A", x, y - 2);
        ctx.restore();
        return true;
      }
      if (obj.type === OBJECT.vanish) {
        if (settings.pitchMode !== "M") return false;
        const deg = (_b2 = cloudDegrees.get(rowIndex)) != null ? _b2 : 0;
        const visual = museColorForDegree(deg);
        const frame = obj.vanish ? `plat_vanish_${VANISH_TICKS - obj.vanish}` : "plat_vanish";
        ctx.save();
        ctx.globalAlpha = obj.vanish > 0 ? 0.35 : 0.72;
        spriteArt.sprite(ctx, frame, x, y, void 0, void 0, visual.rgb);
        ctx.restore();
        return true;
      }
      if (obj.type === OBJECT.spring) {
        if (settings.pitchMode !== "M") return false;
        const deg = (_c2 = cloudDegrees.get(rowIndex)) != null ? _c2 : 0;
        const visual = museColorForDegree(deg);
        const frame = `plat_spring_${obj.pressed > 0 ? SPRING_PRESSED_TICKS - obj.pressed : 0}`;
        spriteArt.sprite(ctx, frame, x, y, void 0, void 0, visual.rgb);
        return true;
      }
      if (obj.type !== OBJECT.platform || obj.param === MARKER.goal) return false;
      if (settings.pitchMode === "M") {
        const deg = (_d2 = cloudDegrees.get(rowIndex)) != null ? _d2 : 0;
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
    drawCustomHud(ctx, _art, w) {
      if (moodPicker.open || transition.active) return true;
      const totalMeters = Math.max(1, Math.round((startY - goalY) / CLOUD_SONG_UNITS_PER_METER));
      const rawMeters = Math.round((startY - (w.player.y - LAND_BASE)) / CLOUD_SONG_UNITS_PER_METER);
      const currentMeters = Math.max(0, Math.min(totalMeters, rawMeters));
      const ratio = Math.max(0, Math.min(1, (startY - (w.player.y - LAND_BASE)) / Math.max(1, startY - goalY)));
      ctx.save();
      ctx.fillStyle = "rgba(255, 255, 255, 0.80)";
      ctx.fillRect(0, 0, DESIGN_WIDTH2, CLOUD_SONG_HUD_UI.barH);
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${currentMeters} / ${totalMeters} \u7C73`, CLOUD_SONG_HUD_UI.heightX, CLOUD_SONG_HUD_UI.heightTextY);
      const bar = CLOUD_SONG_HUD_UI.progressBar;
      ctx.fillStyle = "rgba(43, 53, 102, 0.16)";
      ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
      if (ratio > 0) {
        ctx.fillStyle = activeProfile.moodColor;
        ctx.fillRect(bar.x, bar.y, Math.max(bar.h, Math.round(bar.w * ratio)), bar.h);
      }
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(`\u5DF2\u5F55 ${recordedNotes.length} \u97F3`, CLOUD_SONG_HUD_UI.notesX, CLOUD_SONG_HUD_UI.notesTextY);
      ctx.restore();
      return true;
    },
    drawHud(ctx, art) {
      if (transition.active) return;
      if (moodPicker.open) {
        moodPicker.draw(ctx, art);
        return;
      }
      panel.draw(ctx, settings, stats, recentNotes, liveDrops, songDrops, getCustomBgmFallbackCount(), activeProfile.hasFChord);
    },
    touchPlay(x, y) {
      var _a2, _b2;
      if (moodPicker.open) {
        const res = moodPicker.touch(x, y);
        if (!res) return false;
        if (res.type === "select") {
          applySelectedMood(res.moodId, moodPicker.mode === "start");
          return true;
        }
        if (res.type === "keep") {
          moodPicker.open = false;
          applyDrone();
          return true;
        }
        if (res.type === "back") {
          moodPicker.open = false;
          (_a2 = mod.onAudioStop) == null ? void 0 : _a2.call(mod);
          (_b2 = bgmHooks == null ? void 0 : bgmHooks.onExit) == null ? void 0 : _b2.call(bgmHooks);
          return true;
        }
        return true;
      }
      return panel.touch(x, y, mod, activeProfile.hasFChord);
    },
    onReset(w) {
      syncObjectMap(w);
      w.extraLifeAwarded = true;
      popups.length = 0;
      landedCloudHistory.length = 0;
      recordedPath.length = 0;
      transition.reset();
      respawnTicks = 0;
      respawnCount = 0;
      snapAnchorSec = null;
      lastCloudObj = null;
      sameCloudStreak = 0;
      highestLandedY = Infinity;
      builtSong = null;
      activePreviewSong = null;
      phraseCards = [];
      collectedPhraseRows.clear();
      triggeredPhraseMoodRows.clear();
      lastCaptureNoteIndex = 0;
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
    onClear(_w) {
      pauseBgm();
      player.setDronePad(false);
      player.setMasterDb(MUSIC_BOX_SONG_MASTER_DB);
      clearUi.reset();
      activePreviewSong = null;
      Object.assign(songDrops, createPlayDropCounts());
      builtSong = rebuildFinalSong();
      const leadMood = phraseCards.length > 0 ? phraseCards[0].moodId : activeMoodId;
      startSongPlayback(builtSong, MOOD_MUSIC_PROFILE[leadMood].delaySec);
    },
    stepClear(elapsedMs) {
      clearUi.step(elapsedMs);
      scheduler.step(elapsedMs);
    },
    drawClear(ctx, art) {
      var _a2;
      const displaySong = activePreviewSong != null ? activePreviewSong : builtSong;
      if (!displaySong) return;
      clearUi.draw(
        ctx,
        art,
        displaySong,
        scheduler,
        true,
        Boolean((_a2 = bgmHooks == null ? void 0 : bgmHooks.hasCustomBgm) == null ? void 0 : _a2.call(bgmHooks)),
        {
          stageName: stageNameForLevel(level.id),
          moodName: activeProfile.moodName,
          moodColor: activeProfile.moodColor,
          recordedCount: recordedNotes.length
        },
        phraseCards
      );
    },
    touchClear(x, y) {
      const displaySong = activePreviewSong != null ? activePreviewSong : builtSong;
      if (!displaySong) return false;
      return clearUi.touch(x, y, displaySong, scheduler, makeClearUiActions(), phraseCards);
    },
    touchClearMove(x, y) {
      if (!builtSong || phraseCards.length === 0) return;
      clearUi.touchMove(x, y, phraseCards, makeClearUiActions());
    },
    touchClearEnd(x, y) {
      if (!builtSong) return false;
      return clearUi.touchEnd(x, y, phraseCards, makeClearUiActions());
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

// minigame/src/side4/toast.ts
var CLOUD_SONG_TOAST_MS = 3e3;
var CLOUD_SONG_TOAST_FADE_MS = 600;
var CLOUD_SONG_TOAST_TEXT = "\u81EA\u5DF1\u6765\u521B\u9020\u4E00\u9996 BGM \u5427";
var remainingMs = 0;
function showToast() {
  remainingMs = CLOUD_SONG_TOAST_MS;
}
function dismissToast() {
  remainingMs = 0;
}
function getToastRemainingMs() {
  return remainingMs;
}
function stepToast(elapsedMs) {
  if (remainingMs > 0) remainingMs = Math.max(0, remainingMs - Math.max(0, elapsedMs));
}
function drawToast(ctx, art) {
  if (remainingMs <= 0) return;
  const alpha = Math.min(1, remainingMs / CLOUD_SONG_TOAST_FADE_MS);
  ctx.save();
  ctx.globalAlpha *= alpha;
  const panelArt = art;
  if (panelArt && typeof panelArt.panel === "function") {
    panelArt.panel(ctx, 114, 96, 540, 62, "ui_btn_primary");
  } else {
    ctx.fillStyle = "#ffe694";
    ctx.fillRect(114, 96, 540, 62);
  }
  ctx.fillStyle = "#171c44";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(CLOUD_SONG_TOAST_TEXT, 384, 127);
  ctx.restore();
}

// minigame/src/side4/index.ts
var version = MUSIC_ENGINE_VERSION;
var SAMPLE_DIR = CLOUD_SONG_INSTRUMENTS.music_box.sampleDir;
var sharedPlayer = null;
var sharedHost = null;
var sharedCustomBgm = null;
var customBgmGate = false;
function getPlayer(host, sampleDir = SAMPLE_DIR) {
  var _a;
  const activeHost = (_a = host != null ? host : sharedHost) != null ? _a : createWxMusicHost();
  sharedHost = activeHost;
  if (!sharedPlayer) {
    sharedPlayer = new CloudMusicPlayer(activeHost, {
      sampleDir,
      isMusicEnabled: () => true
    });
    void sharedPlayer.preload();
  }
  return { player: sharedPlayer, host: activeHost };
}
function getCustomBgm(host) {
  if (!sharedCustomBgm) {
    const { player } = getPlayer(host);
    sharedCustomBgm = new CustomBgmController(player);
  }
  return sharedCustomBgm;
}
function syncCustomBgm(state, host) {
  customBgmGate = Boolean(state.active && state.record && state.record.notes.length > 0);
  if (!sharedCustomBgm && !customBgmGate) return;
  if (host) sharedHost = host;
  getCustomBgm(host).sync(state);
}
function stepCustomBgm(elapsedMs) {
  sharedCustomBgm == null ? void 0 : sharedCustomBgm.step(elapsedMs);
}
function onCustomBgmHide() {
  customBgmGate = false;
  sharedCustomBgm == null ? void 0 : sharedCustomBgm.onHide();
}
function onCustomBgmShow(active) {
  customBgmGate = active;
  sharedCustomBgm == null ? void 0 : sharedCustomBgm.onShow(active);
}
function getCustomBgmSnapshot() {
  return sharedCustomBgm ? sharedCustomBgm.snapshot() : null;
}
function bossClass(_level) {
  return null;
}
function attach(world, level, context, host) {
  var _a;
  customBgmGate = false;
  sharedCustomBgm == null ? void 0 : sharedCustomBgm.stop();
  const stageDir = sampleDirForLevel(level.id);
  const { player, host: activeHost } = getPlayer(host, stageDir);
  void player.setSampleDir(stageDir);
  player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  player.setDelayEffect({ enabled: false });
  player.setDronePad(false);
  world.sideMod = createMusicBoxPlayMod(
    world,
    level,
    player,
    () => true,
    Boolean(context == null ? void 0 : context.showDevTools),
    activeHost,
    {
      hasCustomBgm: context == null ? void 0 : context.hasCustomBgm,
      onSaveCustomBgm: context == null ? void 0 : context.onSaveCustomBgm,
      openMoodPicker: (_a = context == null ? void 0 : context.openMoodPicker) != null ? _a : Boolean(context == null ? void 0 : context.onExit),
      onRetry: context == null ? void 0 : context.onRetry,
      onExit: context == null ? void 0 : context.onExit
    }
  );
}
function dispose() {
  customBgmGate = false;
  sharedCustomBgm == null ? void 0 : sharedCustomBgm.stop();
  sharedCustomBgm = null;
  sharedPlayer == null ? void 0 : sharedPlayer.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
