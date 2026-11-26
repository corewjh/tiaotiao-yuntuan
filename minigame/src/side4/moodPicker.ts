// M3.6 Chunk 59: Pre-stage 3-card mood picker for Cloud Song (lives exclusively in subpkg_side4).
// Persists last selected mood inside existing storage key "sideProgress.v1" (side4Mood field, zero new keys).
// All layout, color & copy values are design proposals: TODO(verify).
import {
  CLOUD_SONG_MOOD_ORDER, DEFAULT_CLOUD_SONG_MOOD, isCloudSongMoodId, MOOD_MUSIC_PROFILE,
} from "../music/index.ts";
import type { CloudSongMoodId, ReplayPanelArt } from "../music/index.ts";

const SIDE_PROGRESS_STORAGE_KEY = "sideProgress.v1";
let sessionLastMood: CloudSongMoodId | null = null;

interface WxStorageLike {
  getStorageSync?(key: string): unknown;
  setStorageSync?(key: string, value: unknown): void;
}

function getWxStorage(): WxStorageLike | null {
  const g = (globalThis as { wx?: WxStorageLike }).wx;
  return g && typeof g === "object" ? g : null;
}

/**
 * Loads the last chosen Cloud Song mood from the existing "sideProgress.v1" key (zero new storage keys).
 * Falls back to in-memory session choice, then DEFAULT_CLOUD_SONG_MOOD ("morning"). TODO(verify)
 */
export function loadLastCloudSongMood(): CloudSongMoodId {
  try {
    const raw = getWxStorage()?.getStorageSync?.(SIDE_PROGRESS_STORAGE_KEY);
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const saved = (raw as { side4Mood?: unknown }).side4Mood;
      if (isCloudSongMoodId(saved)) {
        sessionLastMood = saved;
        return saved;
      }
    }
  } catch {
    // Ignore storage read errors; fall back to session / default mood.
  }
  return sessionLastMood ?? DEFAULT_CLOUD_SONG_MOOD;
}

/**
 * Saves the chosen Cloud Song mood inside the existing "sideProgress.v1" record without adding any new key
 * and without modifying chapters 1-3 progress. Silently stays in-memory if storage is unavailable. TODO(verify)
 */
export function saveLastCloudSongMood(moodId: CloudSongMoodId): void {
  sessionLastMood = moodId;
  try {
    const wx = getWxStorage();
    if (!wx?.setStorageSync) return;
    const raw = wx.getStorageSync?.(SIDE_PROGRESS_STORAGE_KEY);
    const prev = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
    wx.setStorageSync(SIDE_PROGRESS_STORAGE_KEY, { ...prev, side4Mood: moodId });
  } catch {
    // Graceful no-op when storage write is unavailable.
  }
}

/** Resets in-memory last mood cache (used by tests). */
export function resetLastCloudSongMood(): void {
  sessionLastMood = null;
}

export interface MoodPickerRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Layout constants in 768×1024 design coordinates (3 cards + back button, zero overlap). TODO(verify) */
export const MOOD_PICKER_UI = {
  panel: { x: 64, y: 146, w: 640, h: 732 } as MoodPickerRect,
  titleY: 206,
  cardX: 108,
  cardW: 552,
  cardH: 140,
  cardStartY: 256,
  cardGap: 20,
  backBtn: { x: 244, y: 762, w: 280, h: 76 } as MoodPickerRect,
} as const;

export function moodCardRect(index: number): MoodPickerRect {
  return {
    x: MOOD_PICKER_UI.cardX,
    y: MOOD_PICKER_UI.cardStartY + index * (MOOD_PICKER_UI.cardH + MOOD_PICKER_UI.cardGap),
    w: MOOD_PICKER_UI.cardW,
    h: MOOD_PICKER_UI.cardH,
  };
}

function inside(x: number, y: number, r: MoodPickerRect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function roundRect(ctx: CanvasRenderingContext2D, r: MoodPickerRect, radius: number) {
  const rad = Math.min(radius, r.w / 2, r.h / 2);
  ctx.beginPath();
  ctx.moveTo(r.x + rad, r.y);
  ctx.lineTo(r.x + r.w - rad, r.y);
  ctx.quadraticCurveTo(r.x + r.w, r.y, r.x + r.w, r.y + rad);
  ctx.lineTo(r.x + r.w, r.y + r.h - rad);
  ctx.quadraticCurveTo(r.x + r.w, r.y + r.h, r.x + r.w - rad, r.y + r.h);
  ctx.lineTo(r.x + rad, r.y + r.h);
  ctx.quadraticCurveTo(r.x, r.y + r.h, r.x, r.y + r.h - rad);
  ctx.lineTo(r.x, r.y + rad);
  ctx.quadraticCurveTo(r.x, r.y, r.x + rad, r.y);
  ctx.closePath();
}

export type MoodPickerMode = "start" | "midrun";

export type MoodPickerAction =
  | { readonly type: "select"; readonly moodId: CloudSongMoodId }
  | { readonly type: "back" }
  | { readonly type: "keep" }
  | { readonly type: "consume" };

export class MoodPickerUi {
  open: boolean;
  highlighted: CloudSongMoodId;
  mode: MoodPickerMode;

  constructor(open: boolean, highlighted: CloudSongMoodId, mode: MoodPickerMode = "start") {
    this.open = open;
    this.highlighted = highlighted;
    this.mode = mode;
  }

  /** M3.6b Chunk 63: opens the same mood card picker mid-run when landing on a mood cloud. */
  openMidRun(currentMood: CloudSongMoodId) {
    this.highlighted = currentMood;
    this.mode = "midrun";
    this.open = true;
  }

  touch(x: number, y: number): MoodPickerAction | null {
    if (!this.open) return null;
    for (let i = 0; i < CLOUD_SONG_MOOD_ORDER.length; i++) {
      if (inside(x, y, moodCardRect(i))) {
        const moodId = CLOUD_SONG_MOOD_ORDER[i];
        this.highlighted = moodId;
        return { type: "select", moodId };
      }
    }
    if (inside(x, y, MOOD_PICKER_UI.backBtn)) {
      return this.mode === "midrun" ? { type: "keep" } : { type: "back" };
    }
    return { type: "consume" };
  }

  draw(ctx: CanvasRenderingContext2D, art?: ReplayPanelArt) {
    if (!this.open) return;
    const { panel, titleY, backBtn } = MOOD_PICKER_UI;

    ctx.save();
    ctx.fillStyle = "rgba(23, 28, 68, 0.56)";
    ctx.fillRect(-1000, -1000, 2768, 3024);

    if (art) {
      art.panel(ctx, panel.x, panel.y, panel.w, panel.h, "ui_panel");
    } else {
      roundRect(ctx, panel, 24);
      ctx.fillStyle = "rgba(255, 252, 246, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.fillStyle = "#171c44";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.mode === "midrun" ? "切换此刻的心情" : "选择此刻的心情", panel.x + panel.w / 2, titleY);

    for (let i = 0; i < CLOUD_SONG_MOOD_ORDER.length; i++) {
      const moodId = CLOUD_SONG_MOOD_ORDER[i];
      const p = MOOD_MUSIC_PROFILE[moodId];
      const rect = moodCardRect(i);
      const isHighlighted = moodId === this.highlighted;

      ctx.save();
      roundRect(ctx, rect, 18);
      ctx.fillStyle = p.moodBg;
      ctx.fill();
      ctx.strokeStyle = isHighlighted ? "#f5a623" : p.moodColor;
      ctx.lineWidth = isHighlighted ? 5 : 2.5;
      ctx.stroke();

      // Left primary-color accent bar
      roundRect(ctx, { x: rect.x + 12, y: rect.y + 18, w: 12, h: rect.h - 36 }, 6);
      ctx.fillStyle = p.moodColor;
      ctx.fill();

      // Mood name
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#171c44";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText(p.moodName, rect.x + 42, rect.y + 44);

      // Short mood description
      ctx.fillStyle = "#364470";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(p.moodDescription, rect.x + 42, rect.y + 84);

      // Scale & tempo line
      ctx.fillStyle = "#5c6c99";
      ctx.font = "17px sans-serif";
      ctx.fillText(`${p.modeName} · ${p.bpm} BPM`, rect.x + 42, rect.y + 116);

      if (isHighlighted) {
        const badge: MoodPickerRect = { x: rect.x + rect.w - 102, y: rect.y + 22, w: 84, h: 34 };
        roundRect(ctx, badge, 12);
        ctx.fillStyle = "#f5a623";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("已选", badge.x + badge.w / 2, badge.y + badge.h / 2);
      }
      ctx.restore();
    }

    // Bottom back button
    if (art) {
      art.panel(ctx, backBtn.x, backBtn.y, backBtn.w, backBtn.h, "ui_btn_secondary");
    } else {
      roundRect(ctx, backBtn, 18);
      ctx.fillStyle = "#e7eefc";
      ctx.fill();
      ctx.strokeStyle = "#2b3566";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.mode === "midrun" ? "保持" : "返回", backBtn.x + backBtn.w / 2, backBtn.y + backBtn.h / 2);

    ctx.restore();
  }
}
