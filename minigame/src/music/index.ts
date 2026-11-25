// M3.4: Generic cloud-song music engine barrel.
// Never imports side* or core runtime code (type-only core imports allowed); ready to split into subpkg_music.
import type { InnerAudioLike, MusicHost, WebAudioContextLike } from "./types.ts";

export const MUSIC_ENGINE_VERSION = 1;

export * from "./types.ts";
export * from "./theory.ts";
export * from "./clock.ts";
export * from "./player.ts";
export * from "./accompaniment.ts";
export * from "./scheduler.ts";
export * from "./harmony.ts";
export * from "./replay.ts";
export * from "./song.ts";
export * from "./ladder.ts";
export * from "./musicBox.ts";

interface WxAudioGlobals {
  createWebAudioContext?(): WebAudioContextLike;
  createInnerAudioContext(): InnerAudioLike;
  getFileSystemManager(): {
    readFileSync(path: string): ArrayBuffer;
    readFileSync(path: string, encoding: "utf8"): string;
  };
}

/** Builds a MusicHost backed by the WeChat Mini Game global `wx` object without importing platform/wx.ts. */
export function createWxMusicHost(): MusicHost {
  const getWx = () => (globalThis as { wx?: WxAudioGlobals }).wx;
  return {
    createWebAudioContext: () => getWx()?.createWebAudioContext?.() ?? null,
    createInnerAudioContext: () => {
      const w = getWx();
      if (!w) throw new Error("wx audio host unavailable");
      return w.createInnerAudioContext();
    },
    readSampleBinary: (path: string) => {
      try {
        const raw = getWx()?.getFileSystemManager().readFileSync(path);
        return raw instanceof ArrayBuffer ? raw : null;
      } catch {
        return null;
      }
    },
    readTextFile: (path: string) => {
      try {
        const raw = getWx()?.getFileSystemManager().readFileSync(path, "utf8");
        return typeof raw === "string" ? raw : null;
      } catch {
        return null;
      }
    },
  };
}
