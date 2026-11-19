import { loadObservedSubpackage } from "./diagnostics.ts";
import type { CharacterId, WorldSound } from "../core/types.ts";
import { platform } from "./wx.ts";
import type { AudioContext } from "./wx.ts";

type Sound = WorldSound | "ui_tap" | "ui_back" | "medal_1" | "medal_2" | "medal_3";
const SFX_POOL_SIZE = 8;
const MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"] as const;
const MUSIC_KEY = "musicEnabled";
const SFX_KEY = "sfxEnabled";
const WORLD_MUSIC = ["morning", "night", "day", "dusk", "morning", "day", "dusk", "night"] as const;
type Track = "title" | "boss" | typeof WORLD_MUSIC[number];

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
  let musicEnabled = platform.getStorageSync(MUSIC_KEY) !== false;
  let sfxEnabled = platform.getStorageSync(SFX_KEY) !== false;
  let track: Track = "title";
  let foreground = true;
  let playbackState = "静音";
  bgm.onPlay?.(() => { playbackState = "播放中"; });
  bgm.onPause?.(() => { playbackState = "已暂停"; });
  bgm.onStop?.(() => { playbackState = "已停止"; });
  bgm.onError(() => { playbackState = "失败"; });

  async function setMusic(next: Track) {
    try {
      if (track !== next) {
        track = next;
        if (bgm.src) { playbackState = "已停止"; bgm.stop(); }
      }
      if (!musicEnabled || !foreground) return;
      // TODO(verify): Check subpackage BGM playback and silent entry after a download failure on device.
      if (next !== "morning") {
        playbackState = "等待分包";
        if (!await loadBgmPackage()) { playbackState = "分包失败 / 静音"; return; }
      }
      if (track !== next || !musicEnabled || !foreground) return;
      const src = `${next === "morning" ? "audio" : "subpkg_bgm"}/bgm_${next}.mp3`;
      const changed = bgm.src !== src;
      if (changed) bgm.src = src;
      if (changed || bgm.paused) { playbackState = "请求播放"; bgm.play(); }
    } catch (error) {
      playbackState = "失败";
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
    get musicDebug() {
      return { requested: track, current: bgm.src?.match(/bgm_(\w+)\.mp3$/)?.[1] ?? "无",
        state: !musicEnabled ? "音乐关闭" : !foreground ? "后台暂停"
          : playbackState === "失败" ? playbackState : bgm.src && bgm.paused === false ? "播放中" : playbackState };
    },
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
      platform.setStorageSync(MUSIC_KEY, musicEnabled);
      if (musicEnabled) void setMusic(track);
      else if (bgm.src) bgm.pause();
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      platform.setStorageSync(SFX_KEY, sfxEnabled);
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
