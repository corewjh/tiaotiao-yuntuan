import { loadObservedSubpackage } from "./diagnostics.ts";
import { SIDE_CHAPTER_DEFS } from "../core/sideChapters.ts";
import type { SideMusic } from "../core/sideChapters.ts";
import type { CharacterId, WorldSound } from "../core/types.ts";
import { platform } from "./wx.ts";
import type { AudioContext } from "./wx.ts";

type Sound = WorldSound | "ui_tap" | "ui_back" | "medal_1" | "medal_2" | "medal_3";
const SFX_POOL_SIZE = 8;
const MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"] as const;
const MUSIC_KEY = "musicEnabled";
const SFX_KEY = "sfxEnabled";
const WORLD_MUSIC = ["morning", "night", "day", "dusk", "morning", "day", "dusk", "night"] as const;
type Track = "title" | "boss" | SideMusic | typeof WORLD_MUSIC[number];

export function musicForWorld(world: number): Track {
  return WORLD_MUSIC[world - 1];
}

let bgmPackage: Promise<boolean> | undefined;

function loadBgmPackage() {
  bgmPackage ??= new Promise<boolean>(resolve => {
    if (!platform.loadSubpackage) {
      resolve(false);
      return;
    }
    loadObservedSubpackage({ name: "bgm", success: () => resolve(true), fail: () => resolve(false) });
  }).catch(() => false).then(loaded => {
    if (!loaded) bgmPackage = undefined;
    return loaded;
  });
  return bgmPackage;
}

interface Voice {
  audio: AudioContext;
  busy: boolean;
  order: number;
}

export function createAudio() {
  const bgm = platform.createInnerAudioContext();
  bgm.loop = true;
  bgm.volume = 0.55;
  // M2.8f G26: storage can throw on some clients; fall back to "on" and keep playing.
  const readFlag = (key: string) => { try { return platform.getStorageSync(key) !== false; } catch { return true; } };
  const writeFlag = (key: string, value: boolean) => {
    try { platform.setStorageSync(key, value); } catch (error) { console.warn("保存声音设置失败", error); }
  };
  let musicEnabled = readFlag(MUSIC_KEY);
  let sfxEnabled = readFlag(SFX_KEY);
  let track: Track | null = "title";
  let foreground = true;
  bgm.onError(() => {});

  async function setMusic(next: Track | null) {
    try {
      if (track !== next) {
        track = next;
        if (bgm.src) bgm.stop();
      }
      if (!next || !musicEnabled || !foreground) return;
      // TODO(verify): Check subpackage BGM playback and silent entry after a download failure on device.
      // Side chapters keep their music in their own package (core/sideChapters.ts).
      const side = SIDE_CHAPTER_DEFS.find(def => "music" in def && def.music === next);
      if (next !== "morning" && !side) {
        if (!await loadBgmPackage()) return;
      }
      if (track !== next || !musicEnabled || !foreground) return;
      const directory = next === "morning" ? "audio" : side ? side.root : "subpkg_bgm";
      const src = `${directory}/bgm_${next}.mp3`;
      const changed = bgm.src !== src;
      if (changed) bgm.src = src;
      if (changed || bgm.paused) bgm.play();
    } catch (error) {
      console.warn("背景音乐播放失败", error);
    }
  }

  const voices = Array.from({ length: SFX_POOL_SIZE }, (): Voice => {
    const audio = platform.createInnerAudioContext();
    const voice = { audio, busy: false, order: 0 };
    audio.onEnded(() => { voice.busy = false; });
    audio.onError(() => { voice.busy = false; });
    return voice;
  });
  let serial = 0;
  let medal = 0;

  function stopEffects() {
    for (const voice of voices) {
      if (voice.busy) voice.audio.stop();
      voice.busy = false;
    }
  }

  return {
    get musicEnabled() { return musicEnabled; },
    get sfxEnabled() { return sfxEnabled; },
    setMusic,
    startMusic() {
      foreground = true;
      void setMusic(track);
    },
    suspendMusic() {
      foreground = false;
      if (bgm.src) bgm.pause();
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      writeFlag(MUSIC_KEY, musicEnabled);
      if (musicEnabled) void setMusic(track);
      else if (bgm.src) bgm.pause();
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      writeFlag(SFX_KEY, sfxEnabled);
      if (!sfxEnabled) stopEffects();
    },
    stopEffects,
    play(sound: Sound, character: CharacterId = 0, volume = 1) {
      if (!sfxEnabled) return;
      // TODO(verify): Confirm medal pitch order on device. M1 rotates the three recorded variants.
      const file = sound === "inv_get" ? `power_${character}`
        : sound === "medal" ? MEDAL_VARIANTS[medal++ % MEDAL_VARIANTS.length]
        : sound === "score_roll" ? "score_tick" : sound;
      const src = `audio/sfx_${file}.mp3`;
      const voice = voices.find(v => !v.busy && v.audio.src === src)
        ?? voices.find(v => !v.busy)
        ?? voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
      if (voice.busy) voice.audio.stop();
      if (voice.audio.src !== src) voice.audio.src = src;
      voice.audio.volume = Math.max(0, Math.min(1, volume));
      voice.busy = true;
      voice.order = ++serial;
      voice.audio.play();
    },
  };
}
