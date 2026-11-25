// M3.5 Chunk 40: Fixed BGM tracks & subpkg_bgm removed; retains SFX pool & sound preference flags.
import type { CharacterId, WorldSound } from "../core/types.ts";
import { platform } from "./wx.ts";
import type { AudioContext } from "./wx.ts";

type Sound = WorldSound | "ui_tap" | "ui_back" | "medal_1" | "medal_2" | "medal_3";
const SFX_POOL_SIZE = 8;
const MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"] as const;
const MUSIC_KEY = "musicEnabled";
const SFX_KEY = "sfxEnabled";

interface Voice {
  audio: AudioContext;
  busy: boolean;
  order: number;
}

export function createAudio() {
  // M2.8f G26: storage can throw on some clients; fall back to default and keep playing.
  const readFlag = (key: string) => { try { return platform.getStorageSync(key) !== false; } catch { return true; } };
  const writeFlag = (key: string, value: boolean) => {
    try { platform.setStorageSync(key, value); } catch (error) { console.warn("保存声音设置失败", error); }
  };
  let musicEnabled = readFlag(MUSIC_KEY);
  let sfxEnabled = readFlag(SFX_KEY);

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
    startMusic() {},
    suspendMusic() {},
    toggleMusic() {
      musicEnabled = !musicEnabled;
      writeFlag(MUSIC_KEY, musicEnabled);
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
