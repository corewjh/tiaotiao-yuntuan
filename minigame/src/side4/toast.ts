// M3.5 Chunk 41: Cloud Song page welcome toast ("自己来创造一首 BGM 吧"), living in subpkg_side4.
// Fades out over ~3 seconds or disappears immediately on tap. All timings & layout: TODO(verify).
import type { ReplayPanelArt } from "../music/index.ts";

export const CLOUD_SONG_TOAST_MS = 3000; // TODO(verify)
export const CLOUD_SONG_TOAST_FADE_MS = 600; // TODO(verify)
export const CLOUD_SONG_TOAST_TEXT = "自己来创造一首 BGM 吧";

let remainingMs = 0;

export function showToast() {
  remainingMs = CLOUD_SONG_TOAST_MS;
}

export function dismissToast() {
  remainingMs = 0;
}

export function getToastRemainingMs(): number {
  return remainingMs;
}

export function stepToast(elapsedMs: number) {
  if (remainingMs > 0) remainingMs = Math.max(0, remainingMs - Math.max(0, elapsedMs));
}

export function drawToast(ctx: CanvasRenderingContext2D, art?: unknown) {
  if (remainingMs <= 0) return;
  const alpha = Math.min(1, remainingMs / CLOUD_SONG_TOAST_FADE_MS);
  ctx.save();
  ctx.globalAlpha *= alpha;
  const panelArt = art as ReplayPanelArt | undefined;
  if (panelArt && typeof panelArt.panel === "function") {
    panelArt.panel(ctx, 114, 96, 540, 62, "ui_btn_primary");
  } else {
    ctx.fillStyle = "#ffe694";
    ctx.fillRect(114, 96, 540, 62);
  }
  ctx.fillStyle = "#171c44";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(CLOUD_SONG_TOAST_TEXT, 384, 127);
  ctx.restore();
}
