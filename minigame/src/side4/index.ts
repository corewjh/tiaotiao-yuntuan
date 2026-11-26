// M3.5 + M3.6e: Cloud Song (云之歌) gameplay module, bundled into minigame/subpkg_side4/side4.js.
// All 3 stages (401 八音盒, 402 马林巴, 403 竖琴) run the Muse music engine with per-stage instrument samples.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, assignMuseCloudDegrees, BEAT_BPM,
  BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildMusicBoxSong, buildPhraseCardPreviewSong,
  buildRecordedReplay, buildSongFromPhraseCards, capturePhraseCard, CHORD_VOICINGS, CLICK_DB,
  CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CLOUD_SONG_INSTRUMENTS, CLOUD_SONG_MOOD_ORDER,
  CLOUD_SONG_STAGE_NAMES, CloudMusicPlayer, cMajorSolfege,
  colorForMusicBoxRow, colorForSongNote, computeMusicBoxSnap, createDefaultMusicBoxSettings,
  createWxMusicHost, CUSTOM_BGM_MAX_BYTES, dbToGain, DEFAULT_CLOUD_SONG_MOOD,
  degreeForMidiInProfile, describeMusicBoxPitch, deserializeCustomBgmCards,
  deserializeCustomBgmNotes, F_BASS_ALL_PENTATONIC, FALLBACK_POOL_SIZE, FIXED_REGISTER_OCTAVE_LAYER,
  getLevelMusicProfile, getMoodMusicProfile, GRID_SNAP_TOLERANCE_SEC, HALF_BEAT_SEC,
  handleAudioResume, hashRowToPentatonicDegree, instrumentForLevel, isCloudSongMoodId, isInProfileScale,
  isMusicBoxOnBeat, isPentatonicInRange, isPentatonicPc, LEVEL_MUSIC_PROFILE, MAX_DEFER_SLOTS,
  midiForDegreeInMood, midiToName, MOOD_MUSIC_PROFILE, moodIdForLegacyLevel, MUSE_DEGREE_COLORS, MUSE_MAX_MIDI_A6,
  MUSE_MAX_MIDI_C6, MUSE_OCTAVE_SEGMENTS, MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC, MUSIC_BOX_BANDS,
  MUSIC_BOX_BEAT_SEC, MUSIC_BOX_BGM_ATTEN_DB, MUSIC_BOX_BPM, MUSIC_BOX_DELAY_FEEDBACK,
  MUSIC_BOX_DELAY_SEC, MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_DRONE_MIDIS,
  MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_ARP_STAGGER_SEC, MUSIC_BOX_ENDING_CHORD,
  MUSIC_BOX_LAST_NOTE_SLOTS, MUSIC_BOX_LAYER_ROOT_DB, MUSIC_BOX_LAYER_ROOT_MIDI,
  MUSIC_BOX_LIVE_MASTER_DB, MUSIC_BOX_MAX_DURATION_SLOTS, MUSIC_BOX_MIN_DURATION_SLOTS,
  MUSIC_BOX_ON_BEAT_TOLERANCE_SEC, MUSIC_BOX_PAD_VOICING, MUSIC_BOX_PENTATONIC,
  MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_REPEAT_MIN_DB, MUSIC_BOX_REPEAT_STEP_DB,
  MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB, MUSIC_BOX_SONG_MAX_BARS_PER_PASS,
  MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC, MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS,
  MUSIC_BOX_SONG_PAD_DB, MUSIC_BOX_SONG_PASS_GAP_SLOTS, MUSIC_BOX_SONG_SLOTS_PER_BAR,
  MUSIC_BOX_SONG_VANISH_DB, MUSIC_BOX_SONG_VANISH_DURATION_SEC, MUSIC_BOX_SPRING_ARP_COUNT,
  MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB,
  MUSIC_BOX_VANISH_DURATION_SEC, MUSIC_ENGINE_VERSION, museColorForDegree, museColorForMidi,
  nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB, PENTATONIC_PCS, PHRASE_CAPTURE_CHIME_DB,
  PHRASE_CAPTURE_CHIME_DURATION_SEC, PHRASE_CAPTURE_CHIME_FADE_SEC, PHRASE_CARD_MAX_NOTES,
  PHRASE_PREVIEW_TAIL_SEC, profileSolfegeForMidi, projectMidiToMoodRegister,
  quantizeLandingDurations, reorderPhraseCards,
  replaceLandingJump, ReplayScheduler, resolveMusicBoxPitch, resolveMusicBoxRepeat,
  resolvePentatonicThird, resolveProfileHarmony, resolveSample, resolveSpringArpeggio,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, sampleDirForLevel, serializeCustomBgm,
  serializeCustomBgmFromCards, stageNameForLevel,
} from "../music/index.ts";
import type { MusicHost } from "../music/index.ts";
import {
  CUSTOM_BGM_BAR_SEC, CUSTOM_BGM_LOOP_GAP_BARS, CUSTOM_BGM_MASTER_DB, CustomBgmController,
  getCustomBgmFallbackCount, resetCustomBgmFallbackCount,
} from "./customBgm.ts";
import type { CustomBgmSnapshot, CustomBgmSyncState } from "./customBgm.ts";
import {
  loadLastCloudSongMood, MOOD_PICKER_UI, moodCardRect, MoodPickerUi, resetLastCloudSongMood,
  saveLastCloudSongMood,
} from "./moodPicker.ts";
import {
  MUSIC_BOX_CLEAR_UI, MusicBoxClearUi, PHRASE_CARD_DRAG_THRESHOLD_PX, phraseCardRect,
  pitchBarHeightPx, resolveMusicBoxPlaybackCursor, SET_BGM_NOTICE_MS,
} from "./musicBoxClearUi.ts";
import { DEBUG_PANEL_UI, debugSwitchOptionRect, MusicBoxDebugPanel } from "./musicBoxPanel.ts";
import {
  CLOUD_SONG_HUD_UI, CLOUD_SONG_RESPAWN_BLINK_TICKS, CLOUD_SONG_RESPAWN_CAMERA_LINE,
  CLOUD_SONG_RESPAWN_DELAY_TICKS, CLOUD_SONG_UNITS_PER_METER, createMusicBoxPlayMod,
  extractLevelVerticalBounds, resetMusicBoxSessionSettings,
} from "./musicBoxPlay.ts";
import {
  buildSummitTransitionSchedule, computeSummitTransitionTiming, SUMMIT_FALLBACK_MAX_NOTES,
  SUMMIT_INTRO_TAIL_SEC, SUMMIT_SKIP_HINT_TEXT, SUMMIT_SKIP_HINT_Y, SUMMIT_ZOOM_IN_SEC,
  SummitTransitionController,
} from "./summitTransition.ts";
import {
  CLOUD_SONG_TOAST_FADE_MS, CLOUD_SONG_TOAST_MS, CLOUD_SONG_TOAST_TEXT, dismissToast, drawToast,
  getToastRemainingMs, showToast, stepToast,
} from "./toast.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = CLOUD_SONG_INSTRUMENTS.music_box.sampleDir;

export {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, assignMuseCloudDegrees, BEAT_BPM,
  BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildMusicBoxSong, buildPhraseCardPreviewSong,
  buildRecordedReplay, buildSongFromPhraseCards, capturePhraseCard, CHORD_VOICINGS, CLICK_DB,
  CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CLOUD_SONG_HUD_UI, CLOUD_SONG_INSTRUMENTS,
  CLOUD_SONG_MOOD_ORDER, CLOUD_SONG_RESPAWN_BLINK_TICKS, CLOUD_SONG_RESPAWN_CAMERA_LINE,
  CLOUD_SONG_RESPAWN_DELAY_TICKS, CLOUD_SONG_STAGE_NAMES,
  CLOUD_SONG_TOAST_FADE_MS, CLOUD_SONG_TOAST_MS, CLOUD_SONG_TOAST_TEXT, CLOUD_SONG_UNITS_PER_METER,
  CloudMusicPlayer, cMajorSolfege, colorForMusicBoxRow, colorForSongNote, computeMusicBoxSnap,
  createDefaultMusicBoxSettings, createMusicBoxPlayMod, createWxMusicHost, CUSTOM_BGM_BAR_SEC,
  CUSTOM_BGM_LOOP_GAP_BARS, CUSTOM_BGM_MASTER_DB, CUSTOM_BGM_MAX_BYTES, CustomBgmController,
  dbToGain, DEBUG_PANEL_UI, debugSwitchOptionRect, DEFAULT_CLOUD_SONG_MOOD, degreeForMidiInProfile,
  describeMusicBoxPitch, deserializeCustomBgmCards, deserializeCustomBgmNotes, dismissToast,
  drawToast, extractLevelVerticalBounds, F_BASS_ALL_PENTATONIC, FALLBACK_POOL_SIZE,
  FIXED_REGISTER_OCTAVE_LAYER, getCustomBgmFallbackCount, getLevelMusicProfile,
  getMoodMusicProfile, getToastRemainingMs, GRID_SNAP_TOLERANCE_SEC, HALF_BEAT_SEC,
  handleAudioResume, hashRowToPentatonicDegree, instrumentForLevel, isCloudSongMoodId, isInProfileScale,
  isMusicBoxOnBeat, isPentatonicInRange, isPentatonicPc, LEVEL_MUSIC_PROFILE, loadLastCloudSongMood,
  MAX_DEFER_SLOTS, midiForDegreeInMood, midiToName, MOOD_MUSIC_PROFILE,
  MOOD_PICKER_UI, moodCardRect, moodIdForLegacyLevel, MoodPickerUi, MUSE_DEGREE_COLORS,
  MUSE_MAX_MIDI_A6, MUSE_MAX_MIDI_C6, MUSE_OCTAVE_SEGMENTS, MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC,
  MUSIC_BOX_BANDS, MUSIC_BOX_BEAT_SEC, MUSIC_BOX_BGM_ATTEN_DB, MUSIC_BOX_BPM, MUSIC_BOX_CLEAR_UI,
  MUSIC_BOX_DELAY_FEEDBACK, MUSIC_BOX_DELAY_SEC, MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB,
  MUSIC_BOX_DRONE_MIDIS, MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_ARP_STAGGER_SEC,
  MUSIC_BOX_ENDING_CHORD, MUSIC_BOX_LAST_NOTE_SLOTS, MUSIC_BOX_LAYER_ROOT_DB,
  MUSIC_BOX_LAYER_ROOT_MIDI, MUSIC_BOX_LIVE_MASTER_DB, MUSIC_BOX_MAX_DURATION_SLOTS,
  MUSIC_BOX_MIN_DURATION_SLOTS, MUSIC_BOX_ON_BEAT_TOLERANCE_SEC, MUSIC_BOX_PAD_VOICING,
  MUSIC_BOX_PENTATONIC, MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_REPEAT_MIN_DB,
  MUSIC_BOX_REPEAT_STEP_DB, MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_BARS_PER_PASS, MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC,
  MUSIC_BOX_SONG_MAX_SLOTS_PER_PASS, MUSIC_BOX_SONG_PAD_DB, MUSIC_BOX_SONG_PASS_GAP_SLOTS,
  MUSIC_BOX_SONG_SLOTS_PER_BAR, MUSIC_BOX_SONG_VANISH_DB, MUSIC_BOX_SONG_VANISH_DURATION_SEC,
  MUSIC_BOX_SPRING_ARP_COUNT, MUSIC_BOX_SPRING_STAGGER_SEC, MUSIC_BOX_THIRD_DB,
  MUSIC_BOX_VANISH_DB, MUSIC_BOX_VANISH_DURATION_SEC, MusicBoxClearUi, MusicBoxDebugPanel,
  museColorForDegree, museColorForMidi, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB,
  PENTATONIC_PCS, PHRASE_CAPTURE_CHIME_DB, PHRASE_CAPTURE_CHIME_DURATION_SEC,
  PHRASE_CAPTURE_CHIME_FADE_SEC, PHRASE_CARD_DRAG_THRESHOLD_PX, PHRASE_CARD_MAX_NOTES,
  PHRASE_PREVIEW_TAIL_SEC, phraseCardRect, pitchBarHeightPx, profileSolfegeForMidi,
  projectMidiToMoodRegister, quantizeLandingDurations, reorderPhraseCards, replaceLandingJump, ReplayScheduler,
  resetCustomBgmFallbackCount, resetLastCloudSongMood, resetMusicBoxSessionSettings,
  resolveMusicBoxPitch, resolveMusicBoxPlaybackCursor, resolveMusicBoxRepeat,
  resolvePentatonicThird, resolveProfileHarmony, resolveSample, resolveSpringArpeggio,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, sampleDirForLevel, saveLastCloudSongMood, serializeCustomBgm,
  serializeCustomBgmFromCards, SET_BGM_NOTICE_MS, showToast, stageNameForLevel, stepToast,
  buildSummitTransitionSchedule, computeSummitTransitionTiming, SUMMIT_FALLBACK_MAX_NOTES,
  SUMMIT_INTRO_TAIL_SEC, SUMMIT_SKIP_HINT_TEXT, SUMMIT_SKIP_HINT_Y, SUMMIT_ZOOM_IN_SEC,
  SummitTransitionController,
};

let sharedPlayer: CloudMusicPlayer | null = null;
let sharedHost: MusicHost | null = null;
let sharedCustomBgm: CustomBgmController | null = null;
let customBgmGate = false;

function getPlayer(host?: MusicHost, sampleDir = SAMPLE_DIR): { player: CloudMusicPlayer; host: MusicHost } {
  const activeHost = host ?? sharedHost ?? createWxMusicHost();
  sharedHost = activeHost;
  if (!sharedPlayer) {
    // M3.5b Chunk 46 + M3.6e Chunk 66: single shared WebAudio player with per-instrument decoded buffer cache.
    sharedPlayer = new CloudMusicPlayer(activeHost, {
      sampleDir,
      isMusicEnabled: () => true,
    });
    void sharedPlayer.preload();
  }
  return { player: sharedPlayer, host: activeHost };
}

function getCustomBgm(host?: MusicHost): CustomBgmController {
  if (!sharedCustomBgm) {
    const { player } = getPlayer(host);
    sharedCustomBgm = new CustomBgmController(player);
  }
  return sharedCustomBgm;
}

export function syncCustomBgm(state: CustomBgmSyncState, host?: MusicHost) {
  customBgmGate = Boolean(state.active && state.record && state.record.notes.length > 0);
  if (!sharedCustomBgm && !customBgmGate) return;
  if (host) sharedHost = host;
  getCustomBgm(host).sync(state);
}

export function stepCustomBgm(elapsedMs: number) {
  sharedCustomBgm?.step(elapsedMs);
}

export function onCustomBgmHide() {
  customBgmGate = false;
  sharedCustomBgm?.onHide();
}

export function onCustomBgmShow(active: boolean) {
  customBgmGate = active;
  sharedCustomBgm?.onShow(active);
}

export function getCustomBgmSnapshot(): CustomBgmSnapshot | null {
  return sharedCustomBgm ? sharedCustomBgm.snapshot() : null;
}

export function bossClass(_level: SideLevel): BossClass | null {
  return null;
}

export function attach(
  world: World,
  level: SideLevel,
  context?: SideAttachContext,
  host?: MusicHost,
) {
  // M3.5b Chunk 46 + M3.6e Chunk 66: stop custom BGM, switch sharedPlayer to this stage's instrument, and restore live master.
  customBgmGate = false;
  sharedCustomBgm?.stop();
  const stageDir = sampleDirForLevel(level.id);
  const { player, host: activeHost } = getPlayer(host, stageDir);
  void player.setSampleDir(stageDir);
  player.setMasterDb(MUSIC_BOX_LIVE_MASTER_DB);
  player.setDelayEffect({ enabled: false });
  player.setDronePad(false);
  world.sideMod = createMusicBoxPlayMod(
    world, level, player, () => true, Boolean(context?.showDevTools), activeHost,
    {
      hasCustomBgm: context?.hasCustomBgm,
      onSaveCustomBgm: context?.onSaveCustomBgm,
      openMoodPicker: context?.openMoodPicker ?? Boolean(context?.onExit),
      onRetry: context?.onRetry,
      onExit: context?.onExit,
    },
  );
}

export function dispose() {
  customBgmGate = false;
  sharedCustomBgm?.stop();
  sharedCustomBgm = null;
  sharedPlayer?.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
