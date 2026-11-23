// M3.4: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, ACCENT_DB, assignFreeCloudPitches, buildFreeReplay, CloudMusicPlayer,
  cloudArpeggio, createWxMusicHost, dbToGain, FALLBACK_POOL_SIZE, FREE_BAND_HEIGHT,
  FREE_PROGRESSION, GOAL_TONIC_MIDI, isThickenedBand, midiToName, MUSIC_ENGINE_VERSION,
  nameToMidi, OCTAVE_DOUBLE_DB, replaceLandingJump, ReplayScheduler, resolveSample,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES, SKIPPED_REPLAY_DB,
} from "../music/index.ts";
import type { MusicHost } from "../music/index.ts";
import { createFreePlayMod, extractCloudPoints } from "./freePlay.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_DB, ACCENT_DB, assignFreeCloudPitches, buildFreeReplay, CloudMusicPlayer,
  cloudArpeggio, createFreePlayMod, createWxMusicHost, dbToGain, extractCloudPoints,
  FALLBACK_POOL_SIZE, FREE_BAND_HEIGHT, FREE_PROGRESSION, GOAL_TONIC_MIDI, isThickenedBand,
  midiToName, nameToMidi, OCTAVE_DOUBLE_DB, replaceLandingJump, ReplayScheduler, resolveSample,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SECTION_RANGES, SKIPPED_REPLAY_DB,
};

let sharedPlayer: CloudMusicPlayer | null = null;
let musicEnabledFn: () => boolean = () => true;

function getPlayer(host?: MusicHost): CloudMusicPlayer {
  if (!sharedPlayer) {
    sharedPlayer = new CloudMusicPlayer(host ?? createWxMusicHost(), {
      sampleDir: SAMPLE_DIR,
      isMusicEnabled: () => musicEnabledFn(),
    });
    void sharedPlayer.preload();
  }
  return sharedPlayer;
}

export function bossClass(_level: SideLevel): BossClass | null {
  return null;
}

export function attach(world: World, level: SideLevel, context?: SideAttachContext, host?: MusicHost) {
  musicEnabledFn = context?.isMusicEnabled ?? (() => true);
  const player = getPlayer(host);
  // Stage 401 (and 402 fallback until Chunk 4 adds 402 song controller):
  world.sideMod = createFreePlayMod(world, level, player, () => musicEnabledFn());
}

export function dispose() {
  sharedPlayer?.dispose();
  sharedPlayer = null;
}
