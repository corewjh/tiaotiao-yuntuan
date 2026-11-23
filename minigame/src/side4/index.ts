// M3.4 / M3.4b: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, ACCENT_DB, assignFreeCloudPitches, buildFreeReplay, buildSongReplay, CloudMusicPlayer,
  cloudArpeggio, colorForSongNote, createWxMusicHost, dbToGain, FALLBACK_POOL_SIZE, FREE_BAND_HEIGHT,
  FREE_PROGRESSION, GOAL_TONIC_MIDI, isThickenedBand, midiToName, MUSIC_ENGINE_VERSION,
  nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB, parseChordVoicing, pickAvoidanceChordTone,
  pickRepeatChordTone, replaceLandingJump, ReplayScheduler, resolveChordVoicing, resolveSample,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES, SKIPPED_REPLAY_DB, SONG_CHORDS, SONG_SKIP_THRESHOLD,
} from "../music/index.ts";
import type { MusicHost, SongScoreData } from "../music/index.ts";
import { createFreePlayMod, extractCloudPoints } from "./freePlay.ts";
import { createSongPlayMod, loadSongScore } from "./songPlay.ts";
import type { SongLevelMeta } from "./songPlay.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_DB, ACCENT_DB, assignFreeCloudPitches, buildFreeReplay, buildSongReplay, CloudMusicPlayer,
  cloudArpeggio, colorForSongNote, createFreePlayMod, createSongPlayMod, createWxMusicHost, dbToGain,
  extractCloudPoints, FALLBACK_POOL_SIZE, FREE_BAND_HEIGHT, FREE_PROGRESSION, GOAL_TONIC_MIDI,
  isThickenedBand, loadSongScore, midiToName, nameToMidi, NEUTRAL_CLOUD_COLOR, OCTAVE_DOUBLE_DB,
  parseChordVoicing, pickAvoidanceChordTone, pickRepeatChordTone, replaceLandingJump, ReplayScheduler,
  resolveChordVoicing, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES,
  SKIPPED_REPLAY_DB, SONG_CHORDS, SONG_SKIP_THRESHOLD,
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
  const meta = level.side4 as SongLevelMeta | undefined;
  if (meta?.song && Array.isArray(meta.mainPathRows)) {
    const score = preloadedScore ?? loadSongScore(meta.song, activeHost);
    world.sideMod = createSongPlayMod(world, level, player, () => musicEnabledFn(), score);
  } else {
    world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
  }
}

export function dispose() {
  sharedPlayer?.dispose();
  sharedPlayer = null;
  sharedHost = null;
}
