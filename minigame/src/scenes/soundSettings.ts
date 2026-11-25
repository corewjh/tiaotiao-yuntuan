import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

// [本作] M3.5b Chunk 48: Fixed 3-row dev/trial sound settings (进入云之歌 / BGM / 音效) and 1-row release (音效). TODO(verify)
export const SOUND_PANEL = { x: 154, y: 264, w: 460, h: 472 } as const;
export const BGM_EMPTY_NOTICE = "去云之歌创作吧！";
export const BGM_EMPTY_NOTICE_MS = 2000; // TODO(verify)

export type SoundAction = "enterCloudSong" | "toggleBgm" | "toggleSfx" | "closeSound";

export interface SoundSettingsOptions {
  readonly showCloudSong?: boolean;
  readonly bgm?: boolean;
  readonly sfx?: boolean;
}

export interface SoundRow {
  readonly action: Exclude<SoundAction, "closeSound">;
  readonly label: string;
  readonly y: number;
  readonly h: number;
  readonly w: number;
  readonly primary: boolean;
}

export function soundSettingsLayout(options: SoundSettingsOptions = {}) {
  const showCloud = options.showCloudSong !== false;
  const bgm = showCloud && Boolean(options.bgm);
  const sfx = options.sfx !== false;
  if (!showCloud) {
    return {
      panel: { x: 154, y: 320, w: 460, h: 240 },
      rows: [{ action: "toggleSfx" as const, label: `音效 ${sfx ? "开" : "关"}`, y: 450, h: 84, w: 340, primary: sfx }],
    };
  }
  const rows: SoundRow[] = [
    { action: "enterCloudSong", label: "进入云之歌", y: 394, h: 84, w: 340, primary: true },
    { action: "toggleBgm", label: `BGM ${bgm ? "开" : "关"}`, y: 504, h: 84, w: 340, primary: bgm },
    { action: "toggleSfx", label: `音效 ${sfx ? "开" : "关"}`, y: 614, h: 84, w: 340, primary: sfx },
  ];
  return { panel: SOUND_PANEL, rows };
}

export function soundSettingsActionAt(x: number, y: number, options: SoundSettingsOptions = {}): SoundAction | undefined {
  const { panel, rows } = soundSettingsLayout(options);
  const hit = rows.find(row => Math.abs(x - 384) <= row.w / 2 && Math.abs(y - row.y) <= row.h / 2);
  if (hit) return hit.action;
  if (x < panel.x || x > panel.x + panel.w || y < panel.y || y > panel.y + panel.h) return "closeSound";
}

/** Top bubble icon depends only on BGM and SFX (on if either is enabled). */
export function soundBubbleIcon(bgm: boolean, sfx: boolean) {
  return bgm || sfx ? "ui_icon_music_on" : "ui_icon_music_off";
}

export function drawSoundSettings(
  ctx: CanvasRenderingContext2D,
  art: Artwork,
  sfx: boolean,
  bgm = false,
  showCloudSong = true,
  notice?: string,
) {
  const { panel, rows } = soundSettingsLayout({ showCloudSong, bgm, sfx });
  art.panel(ctx, panel.x, panel.y, panel.w, panel.h);
  text(ctx, "声音设置", 384, panel.y + 49, 38);
  for (const row of rows) {
    art.panel(ctx, 384 - row.w / 2, row.y - row.h / 2, row.w, row.h, row.primary ? "ui_btn_primary" : "ui_btn_secondary");
    text(ctx, row.label, 384, row.y, 36);
  }
  if (notice) text(ctx, notice, 384, panel.y + panel.h - 56, 24, "#8d511e");
  text(ctx, "点面板外关闭", 384, panel.y + panel.h - 24, 25);
}
