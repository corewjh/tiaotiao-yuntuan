// M3.4 / M3.4d: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, assignMuseCloudDegrees, BAR_BEATS,
  barBeatVoice, BEAT_BPM, BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildMusicBoxSong,
  buildRecordedReplay, buildSongReplay, chordArpNotes, chordTonesInRange, CLICK_DB,
  CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CloudMusicPlayer, cMajorSolfege, colorForLadderNote,
  colorForMusicBoxRow, colorForSongNote, computeMusicBoxSnap, createDefaultMusicBoxSettings,
  createWxMusicHost, dbToGain, describeMusicBoxPitch, FALLBACK_POOL_SIZE, GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC, handleAudioResume, hashRowToPentatonicDegree, highestChordRootInRange,
  isMusicBoxOnBeat, isPentatonicInRange, isPentatonicPc, LADDER_LAYER_MERGE_Y, LiveAccompaniment,
  MAX_DEFER_SLOTS, midiToName, MUSE_DEGREE_COLORS, MUSE_MAX_MIDI_A6, MUSE_MAX_MIDI_C6,
  MUSE_OCTAVE_SEGMENTS, MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC, MUSIC_BOX_BANDS,
  MUSIC_BOX_BEAT_SEC, MUSIC_BOX_BGM_ATTEN_DB, MUSIC_BOX_BPM, MUSIC_BOX_DELAY_FEEDBACK,
  MUSIC_BOX_DELAY_SEC, MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_DRONE_MIDIS,
  MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_CHORD, MUSIC_BOX_LAYER_ROOT_DB, MUSIC_BOX_LAYER_ROOT_MIDI,
  MUSIC_BOX_LIVE_MASTER_DB, MUSIC_BOX_ON_BEAT_TOLERANCE_SEC, MUSIC_BOX_PAD_VOICING,
  MUSIC_BOX_PENTATONIC, MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_REPEAT_MIN_DB,
  MUSIC_BOX_REPEAT_STEP_DB, MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC, MUSIC_BOX_SONG_PAD_DB,
  MUSIC_BOX_SONG_PASS_GAP_SLOTS, MUSIC_BOX_SONG_SLOTS_PER_BAR, MUSIC_BOX_SONG_VANISH_DB,
  MUSIC_BOX_SONG_VANISH_DURATION_SEC, MUSIC_BOX_SPRING_ARP_COUNT, MUSIC_BOX_SPRING_STAGGER_SEC,
  MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB, MUSIC_BOX_VANISH_DURATION_SEC, MUSIC_ENGINE_VERSION,
  museColorForDegree, museColorForMidi, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB,
  ON_BEAT_TOLERANCE_SEC, parseChordVoicing, PENTATONIC_PCS, pickAvoidanceChordTone,
  pickRepeatChordTone, replaceLandingJump, ReplayScheduler, resolveChordVoicing,
  resolveGoalSlotNote, resolveMusicBoxPitch, resolveMusicBoxRepeat, resolvePentatonicThird,
  resolveSample, resolveSlotNote, resolveSpringArpeggio, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
  SKIPPED_NOTE_STROKE, SLOT_CRESCENDO_ARP_DB, SLOT_CRESCENDO_ROOT_DB, SLOT_CYCLE_LENGTH,
  SLOT_PROGRESSION, SLOT_SEQUENCE, slotAccompanimentLevels, SONG_CHORDS, SONG_SKIP_THRESHOLD,
} from "../music/index.ts";
import type { MusicHost, SongScoreData } from "../music/index.ts";
import {
  CLOUD_BREATH_AMPLITUDE, CLOUD_FLASH_SEC, CloudBeatVisuals, cloudBreathScale, onBeatOctaveDouble,
} from "./beatVisuals.ts";
import { createLadderPlayMod, extractLevelVerticalBounds } from "./ladderPlay.ts";
import type { LadderLevelMeta } from "./ladderPlay.ts";
import {
  MUSIC_BOX_CLEAR_UI, MusicBoxClearUi, pitchBarHeightPx, resolveMusicBoxPlaybackCursor,
} from "./musicBoxClearUi.ts";
import { DEBUG_PANEL_UI, debugSwitchOptionRect, MusicBoxDebugPanel } from "./musicBoxPanel.ts";
import { createMusicBoxPlayMod, resetMusicBoxSessionSettings } from "./musicBoxPlay.ts";
import type { MusicBoxLevelMeta } from "./musicBoxPlay.ts";
import { createSongPlayMod, loadSongScore, SPRING_FLYOVER_STAGGER_SEC } from "./songPlay.ts";
import type { SongLevelMeta } from "./songPlay.ts";
import {
  CLOUD_SONG_TOAST_FADE_MS, CLOUD_SONG_TOAST_MS, CLOUD_SONG_TOAST_TEXT, dismissToast, drawToast,
  getToastRemainingMs, showToast, stepToast,
} from "./toast.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, assignMuseCloudDegrees, BAR_BEATS,
  barBeatVoice, BEAT_BPM, BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildMusicBoxSong,
  buildRecordedReplay, buildSongReplay, chordArpNotes, chordTonesInRange, CLICK_DB,
  CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CLOUD_BREATH_AMPLITUDE, CLOUD_FLASH_SEC,
  CLOUD_SONG_TOAST_FADE_MS, CLOUD_SONG_TOAST_MS, CLOUD_SONG_TOAST_TEXT, CloudBeatVisuals,
  cloudBreathScale, CloudMusicPlayer, cMajorSolfege, colorForLadderNote, colorForMusicBoxRow,
  colorForSongNote, computeMusicBoxSnap, createDefaultMusicBoxSettings, createLadderPlayMod,
  createMusicBoxPlayMod, createSongPlayMod, createWxMusicHost, dbToGain, DEBUG_PANEL_UI,
  debugSwitchOptionRect, describeMusicBoxPitch, dismissToast, drawToast, extractLevelVerticalBounds,
  FALLBACK_POOL_SIZE, getToastRemainingMs, GRID_SNAP_TOLERANCE_SEC, HALF_BEAT_SEC, handleAudioResume,
  hashRowToPentatonicDegree, highestChordRootInRange, isMusicBoxOnBeat, isPentatonicInRange,
  isPentatonicPc, LADDER_LAYER_MERGE_Y, LiveAccompaniment, loadSongScore, MAX_DEFER_SLOTS,
  midiToName, MUSE_DEGREE_COLORS, MUSE_MAX_MIDI_A6, MUSE_MAX_MIDI_C6, MUSE_OCTAVE_SEGMENTS,
  MUSIC_BOX_16TH_SEC, MUSIC_BOX_32ND_SEC, MUSIC_BOX_BANDS, MUSIC_BOX_BEAT_SEC,
  MUSIC_BOX_BGM_ATTEN_DB, MUSIC_BOX_BPM, MUSIC_BOX_CLEAR_UI, MUSIC_BOX_DELAY_FEEDBACK,
  MUSIC_BOX_DELAY_SEC, MUSIC_BOX_DELAY_WET_DB, MUSIC_BOX_DRONE_DB, MUSIC_BOX_DRONE_MIDIS,
  MUSIC_BOX_EIGHTH_SEC, MUSIC_BOX_ENDING_CHORD, MUSIC_BOX_LAYER_ROOT_DB,
  MUSIC_BOX_LAYER_ROOT_MIDI, MUSIC_BOX_LIVE_MASTER_DB, MUSIC_BOX_ON_BEAT_TOLERANCE_SEC,
  MUSIC_BOX_PAD_VOICING, MUSIC_BOX_PENTATONIC, MUSIC_BOX_PENTATONIC_MUSE, MUSIC_BOX_REPEAT_MIN_DB,
  MUSIC_BOX_REPEAT_STEP_DB, MUSIC_BOX_SONG_CHORDS, MUSIC_BOX_SONG_MASTER_DB,
  MUSIC_BOX_SONG_MAX_NOTES, MUSIC_BOX_SONG_MAX_SEC, MUSIC_BOX_SONG_PAD_DB,
  MUSIC_BOX_SONG_PASS_GAP_SLOTS, MUSIC_BOX_SONG_SLOTS_PER_BAR, MUSIC_BOX_SONG_VANISH_DB,
  MUSIC_BOX_SONG_VANISH_DURATION_SEC, MUSIC_BOX_SPRING_ARP_COUNT, MUSIC_BOX_SPRING_STAGGER_SEC,
  MUSIC_BOX_THIRD_DB, MUSIC_BOX_VANISH_DB, MUSIC_BOX_VANISH_DURATION_SEC, MusicBoxClearUi,
  MusicBoxDebugPanel, museColorForDegree,
  museColorForMidi, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB, ON_BEAT_TOLERANCE_SEC,
  onBeatOctaveDouble, parseChordVoicing, PENTATONIC_PCS, pickAvoidanceChordTone,
  pickRepeatChordTone, pitchBarHeightPx, replaceLandingJump, ReplayScheduler,
  resetMusicBoxSessionSettings, resolveChordVoicing, resolveGoalSlotNote,
  resolveMusicBoxPitch, resolveMusicBoxPlaybackCursor,
  resolveMusicBoxRepeat, resolvePentatonicThird, resolveSample, resolveSlotNote,
  resolveSpringArpeggio, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
  SKIPPED_NOTE_STROKE, SLOT_CRESCENDO_ARP_DB, SLOT_CRESCENDO_ROOT_DB, SLOT_CYCLE_LENGTH,
  SLOT_PROGRESSION, SLOT_SEQUENCE, showToast, slotAccompanimentLevels, SONG_CHORDS,
  SONG_SKIP_THRESHOLD, SPRING_FLYOVER_STAGGER_SEC, stepToast,
};

let sharedPlayer: CloudMusicPlayer | null = null;
let sharedHost: MusicHost | null = null;
let musicEnabledFn: () => boolean = () => true;

function getPlayer(host?: MusicHost): { player: CloudMusicPlayer; host: MusicHost } {
  const activeHost = host ?? sharedHost ?? createWxMusicHost();
  sharedHost = activeHost;
  if (!sharedPlayer) {
    sharedPlayer = new CloudMusicPlayer(activeHost, {
      sampleDir: SAMPLE_DIR,
      isMusicEnabled: () => musicEnabledFn(),
    });
    void sharedPlayer.preload();
  }
  return { player: sharedPlayer, host: activeHost };
}

export function bossClass(_level: SideLevel): BossClass | null {
  return null;
}

export function attach(
  world: World,
  level: SideLevel,
  context?: SideAttachContext,
  host?: MusicHost,
  preloadedScore?: SongScoreData,
) {
  musicEnabledFn = context?.isMusicEnabled ?? (() => true);
  const { player, host: activeHost } = getPlayer(host);
  player.setDelayEffect({ enabled: false });
  player.setDronePad(false);
  const meta = level.side4 as (SongLevelMeta & LadderLevelMeta & MusicBoxLevelMeta) | undefined;
  if (meta?.mode === "musicbox" || level.id === 403) {
    world.sideMod = createMusicBoxPlayMod(
      world, level, player, () => musicEnabledFn(), Boolean(context?.showDevTools), activeHost,
    );
  } else if (meta?.song && Array.isArray(meta.mainPathRows)) {
    const score = preloadedScore ?? loadSongScore(meta.song, activeHost);
    world.sideMod = createSongPlayMod(world, level, player, () => musicEnabledFn(), score);
  } else {
    world.sideMod = createLadderPlayMod(world, level, player, () => musicEnabledFn());
  }
}

export function dispose() {
  sharedPlayer?.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
