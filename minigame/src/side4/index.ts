// M3.4 / M3.4d: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, BAR_BEATS, barBeatVoice, BEAT_BPM,
  BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildLadderReplay, buildSongReplay, chordArpNotes,
  CLICK_DB, CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CloudMusicPlayer, cMajorDegree,
  cMajorDiatonicToMidi, cMajorSolfege, colorForLadderNote, colorForSongNote, computeMedian,
  computePassingToneMidi, createWxMusicHost, dbToGain, FALLBACK_POOL_SIZE, GRID_SNAP_TOLERANCE_SEC,
  HALF_BEAT_SEC, handleAudioResume, LADDER_BASS_FIFTH_DB,
  LADDER_CHORDS, LADDER_COMBO_MAX_TICKS, LADDER_COMBO_MIN_STREAK, LADDER_CRESCENDO_FIFTH_DB,
  LADDER_CRESCENDO_ROOT_DB, LADDER_CYCLE_LENGTH, LADDER_FALL_DECAY1_DB, LADDER_FALL_DECAY2_DB,
  LADDER_FINALE_NOTES, LADDER_GOAL_BEATS, LADDER_GOAL_MIDI, LADDER_LAYER_MERGE_Y,
  LADDER_PAIR_CHORDS, LADDER_PHRASES, LADDER_REPEAT_NORMAL_MAX, LADDER_REPEAT_ORNAMENT_DB,
  LADDER_REPEAT_ORNAMENT_MAX, LADDER_ROUND_BREATH_BEATS, LADDER_ROUND_ROTATION,
  ladderAccompanimentLevels, ladderChordByName, LadderMusicState,
  ladderNoteForLayer, ladderVariantForRound, LiveAccompaniment, MAX_DEFER_SLOTS, midiToCMajorDiatonic, midiToName,
  MUSIC_ENGINE_VERSION, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB, ON_BEAT_TOLERANCE_SEC,
  parseChordVoicing, PASSING_NOTE_BEATS, PASSING_NOTE_DB, PASSING_NOTE_MIN_SEMITONES,
  PASSING_NOTE_SEC, pickAvoidanceChordTone, pickRepeatChordTone, quantizeOrdinaryBeats,
  replaceLandingJump, ReplayScheduler, resolveChordVoicing, resolveSample, SAMPLE_MAX_MIDI,
  SAMPLE_MIN_MIDI, SKIPPED_NOTE_STROKE, SONG_CHORDS, SONG_SKIP_THRESHOLD,
} from "../music/index.ts";
import type { MusicHost, SongScoreData } from "../music/index.ts";
import { createLadderPlayMod, extractLevelVerticalBounds } from "./ladderPlay.ts";
import type { LadderLevelMeta } from "./ladderPlay.ts";
import { createSongPlayMod, loadSongScore, SPRING_FLYOVER_STAGGER_SEC } from "./songPlay.ts";
import type { SongLevelMeta } from "./songPlay.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_ARP_DB, ACCOMP_DB, ACCOMP_ROOT_DB, ACCENT_DB, BAR_BEATS, barBeatVoice, BEAT_BPM,
  BEAT_LOOKAHEAD_SEC, BEAT_SEC, BeatGridClock, buildLadderReplay, buildSongReplay, chordArpNotes,
  CLICK_DB, CLICK_DURATION_SEC, CLICK_HIGHPASS_HZ, CloudMusicPlayer, cMajorDegree,
  cMajorDiatonicToMidi, cMajorSolfege, colorForLadderNote, colorForSongNote, computeMedian,
  computePassingToneMidi, createLadderPlayMod, createSongPlayMod, createWxMusicHost, dbToGain,
  extractLevelVerticalBounds, FALLBACK_POOL_SIZE, GRID_SNAP_TOLERANCE_SEC, HALF_BEAT_SEC,
  handleAudioResume, LADDER_BASS_FIFTH_DB, LADDER_CHORDS,
  LADDER_COMBO_MAX_TICKS, LADDER_COMBO_MIN_STREAK, LADDER_CRESCENDO_FIFTH_DB,
  LADDER_CRESCENDO_ROOT_DB, LADDER_CYCLE_LENGTH, LADDER_FALL_DECAY1_DB,
  LADDER_FALL_DECAY2_DB, LADDER_FINALE_NOTES, LADDER_GOAL_BEATS, LADDER_GOAL_MIDI,
  LADDER_LAYER_MERGE_Y, LADDER_PAIR_CHORDS, LADDER_PHRASES, LADDER_REPEAT_NORMAL_MAX,
  LADDER_REPEAT_ORNAMENT_DB, LADDER_REPEAT_ORNAMENT_MAX, LADDER_ROUND_BREATH_BEATS,
  LADDER_ROUND_ROTATION, ladderAccompanimentLevels, ladderChordByName, LadderMusicState, ladderNoteForLayer,
  ladderVariantForRound, LiveAccompaniment, loadSongScore, MAX_DEFER_SLOTS, midiToCMajorDiatonic, midiToName, nameToMidi,
  NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB, ON_BEAT_TOLERANCE_SEC, parseChordVoicing,
  PASSING_NOTE_BEATS, PASSING_NOTE_DB, PASSING_NOTE_MIN_SEMITONES, PASSING_NOTE_SEC,
  pickAvoidanceChordTone, pickRepeatChordTone, quantizeOrdinaryBeats, replaceLandingJump,
  ReplayScheduler, resolveChordVoicing, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI,
  SKIPPED_NOTE_STROKE, SONG_CHORDS, SONG_SKIP_THRESHOLD, SPRING_FLYOVER_STAGGER_SEC,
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
  const meta = level.side4 as (SongLevelMeta & LadderLevelMeta) | undefined;
  if (meta?.song && Array.isArray(meta.mainPathRows)) {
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
