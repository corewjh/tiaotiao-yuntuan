// M3.4: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import { OBJECT } from "../core/constants.ts";
import type { BossClass } from "../core/boss/arena.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import type { SideAttachContext, SideLevel } from "../platform/side.ts";
import {
  ACCOMP_DB, ACCENT_DB, CloudMusicPlayer, createWxMusicHost, dbToGain, FALLBACK_POOL_SIZE,
  midiToName, MUSIC_ENGINE_VERSION, nameToMidi, OCTAVE_DOUBLE_DB, replaceLandingJump,
  ReplayScheduler, resolveSample, SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SKIPPED_REPLAY_DB,
} from "../music/index.ts";
import type { MusicHost } from "../music/index.ts";

export const version = MUSIC_ENGINE_VERSION;
export const SAMPLE_DIR = "subpkg_side4/samples";

export {
  ACCOMP_DB, ACCENT_DB, CloudMusicPlayer, createWxMusicHost, dbToGain, FALLBACK_POOL_SIZE,
  midiToName, nameToMidi, OCTAVE_DOUBLE_DB, replaceLandingJump, ReplayScheduler, resolveSample,
  SAMPLE_MAX_MIDI, SAMPLE_MIN_MIDI, SKIPPED_REPLAY_DB,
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

export function attach(world: World, _level: SideLevel, context?: SideAttachContext, host?: MusicHost) {
  musicEnabledFn = context?.isMusicEnabled ?? (() => true);
  const player = getPlayer(host);
  const mod: WorldMod = {
    onLand(w: World, obj: StageObject) {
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
    },
  };
  world.sideMod = mod;
}

export function dispose() {
  sharedPlayer?.dispose();
  sharedPlayer = null;
}
