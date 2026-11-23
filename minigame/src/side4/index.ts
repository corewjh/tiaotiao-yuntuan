// M3.4 / M3.4b: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, ACCENT_DB, arpeggioFromPitch, bandIndexForY, bandLadder, buildFreeReplay,
  buildSongReplay, chordBandColor, chordForBand, CloudMusicPlayer, cMajorDegree, cMajorDiatonicToMidi,
  cMajorSolfege, colorForLadderNote, colorForSongNote, computePassingToneMidi, createWxMusicHost,
  dbToGain, FALLBACK_POOL_SIZE, FIRST_NOTE_TARGET_MIDI, FREE_BAND_HEIGHT, FREE_CHORD_COLORS,
  FREE_PROGRESSION, goalTonicMidi, isThickenedBand, LADDER_COMBO_MAX_TICKS, LADDER_COMBO_MIN_STREAK,
  LADDER_CYCLE_LENGTH, LADDER_DEGREE_CHORD, LADDER_LAYER_MERGE_Y, LADDER_SECTION_START_DEGREE,
  ladderChordByName, LadderMusicState, ladderNoteForLayer, MAX_SAME_BAND_SEMITONES, midiToCMajorDiatonic,
  midiToName, MUSIC_ENGINE_VERSION, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB,
  parseChordVoicing, PASSING_NOTE_BEATS, PASSING_NOTE_DB, PASSING_NOTE_SEC, pickAvoidanceChordTone,
  pickRepeatChordTone, RelativeFreePitcher, replaceLandingJump, ReplayScheduler, resolveChordVoicing,
  resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES, selectLadderChord,
  SKIPPED_NOTE_STROKE, SONG_CHORDS, SONG_SKIP_THRESHOLD,
} from "../music/index.ts";
import type { MusicHost, SongScoreData } from "../music/index.ts";
import { createFreePlayMod, extractLevelVerticalBounds } from "./freePlay.ts";
import { createLadderPlayMod } from "./ladderPlay.ts";
import type { LadderLevelMeta } from "./ladderPlay.ts";
import { createSongPlayMod, loadSongScore, SPRING_FLYOVER_STAGGER_SEC } from "./songPlay.ts";
import type { SongLevelMeta } from "./songPlay.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_DB, ACCENT_DB, arpeggioFromPitch, bandIndexForY, bandLadder, buildFreeReplay,
  buildSongReplay, chordBandColor, chordForBand, CloudMusicPlayer, cMajorDegree, cMajorDiatonicToMidi,
  cMajorSolfege, colorForLadderNote, colorForSongNote, computePassingToneMidi, createFreePlayMod,
  createLadderPlayMod, createSongPlayMod, createWxMusicHost, dbToGain, extractLevelVerticalBounds,
  FALLBACK_POOL_SIZE, FIRST_NOTE_TARGET_MIDI, FREE_BAND_HEIGHT, FREE_CHORD_COLORS, FREE_PROGRESSION,
  goalTonicMidi, isThickenedBand, LADDER_COMBO_MAX_TICKS, LADDER_COMBO_MIN_STREAK,
  LADDER_CYCLE_LENGTH, LADDER_DEGREE_CHORD, LADDER_LAYER_MERGE_Y, LADDER_SECTION_START_DEGREE,
  ladderChordByName, LadderMusicState, ladderNoteForLayer, loadSongScore, MAX_SAME_BAND_SEMITONES,
  midiToCMajorDiatonic, midiToName, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB,
  parseChordVoicing, PASSING_NOTE_BEATS, PASSING_NOTE_DB, PASSING_NOTE_SEC, pickAvoidanceChordTone,
  pickRepeatChordTone, RelativeFreePitcher, replaceLandingJump, ReplayScheduler, resolveChordVoicing,
  resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES, selectLadderChord,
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
  } else if (meta?.mode === "ladder" && Array.isArray(meta.clouds)) {
    world.sideMod = createLadderPlayMod(world, level, player, () => musicEnabledFn());
  } else {
    world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
  }
}

export function dispose() {
  sharedPlayer?.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
