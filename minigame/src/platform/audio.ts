// M3.5 / M3.5b: Fixed BGM removed; cloudSongEnabled is no longer read or written;
// customBgm stores saved melody + BGM switch state. TODO(verify)
import type { CharacterId, WorldSound } from "../core/types.ts";
import { loadSubpackageOnce, resetSubpackageCache } from "./diagnostics.ts";
import { platform } from "./wx.ts";
import type { AudioContext } from "./wx.ts";

type Sound = WorldSound | "ui_tap" | "ui_back" | "medal_1" | "medal_2" | "medal_3";
const SFX_POOL_SIZE = 8;
const MEDAL_VARIANTS = ["medal_1", "medal_2", "medal_3"] as const;
export const CUSTOM_BGM_KEY = "customBgm";
const SFX_KEY = "sfxEnabled";

let deathSfxReady = false;
export function isDeathSfxReady() { return deathSfxReady; }
export function resetDeathSfxState() { deathSfxReady = false; resetSubpackageCache("sfx"); }
export function preloadSfxPackage() {
  return deathSfxReady ? Promise.resolve(true) : loadSubpackageOnce("sfx").then(ok => (deathSfxReady = ok));
}

/**
 * Compact saved note tuple:
 * - v1 (legacy): [midi, cloudKind (0=normal, 1=vanish, 2=spring), onBeat (0|1)] (duration defaults to 1 eighth)
 * - v2 (M3.5d Chunk 55): [midi, cloudKind, onBeat, durationSlots (1..4 eighths)]
 * Type-only extension (0 B added to main-package bundle). TODO(verify)
 */
export type CustomBgmNoteTuple =
  | readonly [number, 0 | 1 | 2, 0 | 1]
  | readonly [number, 0 | 1 | 2, 0 | 1, 1 | 2 | 3 | 4];

export interface CustomBgmCardMeta {
  readonly moodId: string;
  readonly count: number;
}

export interface CustomBgmRecord {
  readonly enabled: boolean;
  readonly levelId: number;
  readonly moodId?: string;
  readonly savedAt: number;
  readonly notes: readonly CustomBgmNoteTuple[];
  /** M3.6b Chunk 62: optional phrase-card boundaries & per-card moods in card order. */
  readonly cards?: readonly CustomBgmCardMeta[];
}

/** Scenes eligible to loop custom BGM: everything except loading/error and Cloud Song menu/stages. */
export function isCustomBgmScene(scene: string, sideMenu: number | null, sideChapter: number | null): boolean {
  return scene !== "loading" && scene !== "error" && sideMenu !== 4 && sideChapter !== 4;
}

interface Voice {
  audio: AudioContext;
  busy: boolean;
  order: number;
}

function readCustomBgm(): CustomBgmRecord | null {
  try {
    const raw = platform.getStorageSync(CUSTOM_BGM_KEY) as Partial<CustomBgmRecord> | null | undefined;
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.notes) || raw.notes.length === 0) return null;
    return {
      enabled: raw.enabled !== false,
      levelId: typeof raw.levelId === "number" ? raw.levelId : 403,
      ...(typeof raw.moodId === "string" ? { moodId: raw.moodId } : {}),
      ...(Array.isArray(raw.cards) && raw.cards.length > 0 ? { cards: raw.cards } : {}),
      savedAt: typeof raw.savedAt === "number" ? raw.savedAt : 0,
      notes: raw.notes,
    };
  } catch {
    return null;
  }
}

export function createAudio() {
  // M3.5b Chunk 48: cloudSongEnabled is no longer read or written; sfxEnabled defaults true.
  const readBool = (key: string, fallback: boolean) => {
    try {
      const v = platform.getStorageSync(key);
      return typeof v === "boolean" ? v : fallback;
    } catch { return fallback; }
  };
  const write = (key: string, value: unknown) => {
    try { platform.setStorageSync(key, value); } catch (error) { console.warn("保存声音设置失败", error); }
  };
  let sfxEnabled = readBool(SFX_KEY, true);
  let customBgm: CustomBgmRecord | null = readCustomBgm();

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

  function dispatch(src: string, volume: number) {
    const voice = voices.find(v => !v.busy && v.audio.src === src)
      ?? voices.find(v => !v.busy)
      ?? voices.reduce((oldest, v) => v.order < oldest.order ? v : oldest);
    if (voice.busy) voice.audio.stop();
    if (voice.audio.src !== src) voice.audio.src = src;
    voice.audio.volume = Math.max(0, Math.min(1, volume));
    voice.busy = true;
    voice.order = ++serial;
    voice.audio.play();
  }

  return {
    get sfxEnabled() { return sfxEnabled; },
    get hasCustomBgm() { return customBgm !== null; },
    get bgmEnabled() { return customBgm !== null && customBgm.enabled; },
    get customBgm() { return customBgm; },
    startMusic() {},
    suspendMusic() {},
    toggleBgm() {
      if (!customBgm) return;
      customBgm = { ...customBgm, enabled: !customBgm.enabled };
      write(CUSTOM_BGM_KEY, customBgm);
    },
    saveCustomBgm(record: Omit<CustomBgmRecord, "enabled">) {
      customBgm = { ...record, enabled: true };
      write(CUSTOM_BGM_KEY, customBgm);
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      write(SFX_KEY, sfxEnabled);
      if (!sfxEnabled) stopEffects();
    },
    stopEffects,
    playFx(key: string, volume = 1) {
      if (sfxEnabled && deathSfxReady) dispatch(`subpkg_sfx/sfx_${key}.mp3`, volume);
    },
    play(sound: Sound, character: CharacterId = 0, volume = 1, world = 0) {
      if (!sfxEnabled) return;
      // TODO(verify): Confirm medal pitch order on device. M1 rotates the three recorded variants.
      const file = sound === "inv_get" ? `power_${character === 4 ? 0 : character}`
        : sound === "medal" ? MEDAL_VARIANTS[medal++ % MEDAL_VARIANTS.length]
        : sound === "score_roll" ? "score_tick" : sound;
      const plat = /^(jump|spring|vanish|boost)$/.test(sound);
      const src = deathSfxReady && sound === "death"
        ? `subpkg_sfx/sfx_death_${character}.mp3`
        : deathSfxReady && sound === "inv_get" && character === 4
          ? "subpkg_sfx/sfx_power_4.mp3"
          : deathSfxReady && plat && world >= 1 && world <= 8
            ? `subpkg_sfx/sfx_w${world}_${sound}.mp3`
            : deathSfxReady && plat && world >= 101 && world <= 103
              ? `subpkg_sfx/sfx_s${world - 100}_${sound}.mp3`
              : `audio/sfx_${file}.mp3`;
      dispatch(src, volume);
    },
  };
}
