import type { WorldSound } from "../core/types.ts";
import { platform } from "./wx.ts";
import type { AudioContext } from "./wx.ts";

type Sound = WorldSound | "ui_tap" | "ui_back";
const SFX_POOL_SIZE = 8;
const MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"] as const;
const MUSIC_KEY = "musicEnabled";

interface Voice {
  audio: AudioContext;
  busy: boolean;
  order: number;
}

export function createAudio() {
  const bgm = platform.createInnerAudioContext();
  bgm.src = "audio/bgm_morning.mp3";
  bgm.loop = true;
  bgm.volume = 0.55;
  let musicEnabled = platform.getStorageSync(MUSIC_KEY) !== false;

  const voices = Array.from({ length: SFX_POOL_SIZE }, (): Voice => {
    const audio = platform.createInnerAudioContext();
    const voice = { audio, busy: false, order: 0 };
    audio.onEnded(() => { voice.busy = false; });
    audio.onError(() => { voice.busy = false; });
    return voice;
  });
  let serial = 0;
  let medal = 0;

  return {
    get musicEnabled() { return musicEnabled; },
    startMusic() {
      if (musicEnabled) bgm.play();
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      platform.setStorageSync(MUSIC_KEY, musicEnabled);
      if (musicEnabled) bgm.play();
      else bgm.pause();
    },
    suspend: () => {
      bgm.pause();
      for (const voice of voices) {
        if (voice.busy) voice.audio.stop();
        voice.busy = false;
      }
    },
    play(sound: Sound) {
      // TODO(verify): Confirm medal pitch order on device. M1 rotates the three recorded variants.
      const file = sound === "medal" ? MEDAL_VARIANTS[medal++ % MEDAL_VARIANTS.length]
        : sound === "score_roll" ? "score_tick" : sound;
      const src = `audio/sfx_${file}.mp3`;
      const voice = voices.find(v => !v.busy && v.audio.src === src)
        ?? voices.find(v => !v.busy)
        ?? voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
      if (voice.busy) voice.audio.stop();
      if (voice.audio.src !== src) voice.audio.src = src;
      voice.busy = true;
      voice.order = ++serial;
      voice.audio.play();
    },
  };
}
