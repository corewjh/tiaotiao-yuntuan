import { restoreEndlessBest } from "../core/endlessProgress.ts";

export interface WindowInfo {
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
  safeArea?: { left: number; right: number; top: number; bottom: number };
}
export interface TouchPoint { identifier: number; clientX: number; clientY: number }
export interface TouchEvent { changedTouches: readonly TouchPoint[] }
export interface KeyEvent { code?: string; key?: string; keyCode?: number; repeat?: boolean }
interface ShareCard { title: string; imageUrl: string; query: string; imagePreviewUrl?: string }
export interface AudioContext {
  src: string;
  loop: boolean;
  volume: number;
  readonly paused: boolean;
  play(): void;
  pause(): void;
  stop(): void;
  onPlay?(listener: () => void): void;
  onPause?(listener: () => void): void;
  onStop?(listener: () => void): void;
  onEnded(listener: () => void): void;
  onError(listener: () => void): void;
}
interface WeChatGame {
  createCanvas(): HTMLCanvasElement;
  createImage(): HTMLImageElement;
  createInnerAudioContext(): AudioContext;
  getWindowInfo?(): WindowInfo;
  getDeviceInfo?(): { platform: string };
  getSystemInfoSync(): WindowInfo & { platform: string };
  getAccountInfoSync?(): { miniProgram: { envVersion?: string } };
  getMenuButtonBoundingClientRect?(): { left: number; right: number; top: number; bottom: number };
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, data: unknown): void;
  showShareMenu(options: { withShareTicket: boolean; menus: Array<"shareAppMessage" | "shareTimeline"> }): void;
  onShareAppMessage(listener: () => ShareCard): void;
  onShareTimeline?(listener: () => ShareCard): void;
  loadSubpackage?(options: { name: string; success: () => void; fail: () => void }):
    { onProgressUpdate?(listener: (update: { progress: number }) => void): void } | void;
  getFileSystemManager(): { readFileSync(path: string, encoding: "utf8"): string };
  onWindowResize?(listener: () => void): void;
  onTouchStart(listener: (event: TouchEvent) => void): void;
  onTouchMove(listener: (event: TouchEvent) => void): void;
  onTouchEnd(listener: (event: TouchEvent) => void): void;
  onTouchCancel(listener: (event: TouchEvent) => void): void;
  onKeyDown?(listener: (event: KeyEvent) => void): void;
  onKeyUp?(listener: (event: KeyEvent) => void): void;
  onHide(listener: () => void): void;
  onShow(listener: () => void): void;
  onAudioInterruptionBegin?(listener: () => void): void;
  onAudioInterruptionEnd?(listener: () => void): void;
  onMemoryWarning?(listener: (result?: { level?: number }) => void): void;
}

declare const wx: WeChatGame;
export const platform = wx;

export function configureSharing() {
  const card = (timeline: boolean): ShareCard => {
    // Saved height already uses the same whole-meter value displayed on the endless result page.
    let best = null;
    try { best = restoreEndlessBest(platform.getStorageSync("endlessBest")); } catch { /* use default title */ }
    const title = best ? `我在跳跳云团跳了 ${best.height} 米，你能超过吗？` : "跳跳云团：你能跳多高？";
    const imageUrl = timeline ? "assets/share_timeline.jpg" : "assets/share.jpg";
    return { title, imageUrl, query: "", ...(timeline ? { imagePreviewUrl: imageUrl } : {}) };
  };
  platform.onShareAppMessage(() => card(false));
  // TODO(verify): Check the menu and card on supported WeChat clients with the experience build.
  platform.onShareTimeline?.(() => card(true));
  platform.showShareMenu({ withShareTicket: false, menus: ["shareAppMessage", "shareTimeline"] });
}

export function useDevKeyboard() {
  const device = platform.getDeviceInfo?.() ?? platform.getSystemInfoSync();
  const version = platform.getAccountInfoSync?.().miniProgram.envVersion;
  return device.platform === "devtools" && (version === undefined || version === "develop");
}
