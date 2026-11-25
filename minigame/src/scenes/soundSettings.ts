import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

// [本作] M3.5 Chunk 41: Dynamic sound settings overlay. TODO(verify): layout & spacing.
export const SOUND_PANEL = { x: 154, y: 320, w: 460, h: 350 } as const;

export type SoundAction = "toggleMusic" | "enterCloudSong" | "toggleBgm" | "toggleSfx" | "closeSound";

export interface SoundSettingsOptions {
  readonly showCloudSong?: boolean;
  readonly music?: boolean;
  readonly hasBgm?: boolean;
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
  readonly fontSize: number;
}

export function soundSettingsLayout(options: SoundSettingsOptions = {}) {
  const showCloud = options.showCloudSong !== false;
  const music = Boolean(options.music);
  const hasBgm = showCloud && Boolean(options.hasBgm);
  const bgm = hasBgm && Boolean(options.bgm);
  const sfx = options.sfx !== false;

  const specs: { action: SoundRow["action"]; label: string; h: number; w: number; gapBefore: number; primary: boolean; fontSize: number }[] = [];
  if (showCloud) {
    specs.push({ action: "toggleMusic", label: `音乐 ${music ? "开" : "关"}`, h: 84, w: 340, gapBefore: 0, primary: music, fontSize: 36 });
    if (music) specs.push({ action: "enterCloudSong", label: "进入云之歌", h: 56, w: 260, gapBefore: 14, primary: true, fontSize: 28 });
    if (hasBgm) specs.push({ action: "toggleBgm", label: `BGM ${bgm ? "开" : "关"}`, h: 84, w: 340, gapBefore: 26, primary: bgm, fontSize: 36 });
  }
  specs.push({ action: "toggleSfx", label: `音效 ${sfx ? "开" : "关"}`, h: 84, w: 340, gapBefore: specs.length ? 26 : 0, primary: sfx, fontSize: 36 });

  const bodyH = specs.reduce((sum, r) => sum + r.h + r.gapBefore, 0);
  const h = 88 + bodyH + 68;
  const panelY = specs.length <= 2 ? 320 : Math.round(500 - h / 2);
  let cursorY = panelY + 88;
  const rows: SoundRow[] = specs.map(spec => {
    cursorY += spec.gapBefore;
    const y = cursorY + spec.h / 2;
    cursorY += spec.h;
    return { action: spec.action, label: spec.label, y, h: spec.h, w: spec.w, primary: spec.primary, fontSize: spec.fontSize };
  });
  return { panel: { x: 154, y: panelY, w: 460, h }, rows };
}

export function soundSettingsActionAt(x: number, y: number, options: SoundSettingsOptions = {}): SoundAction | undefined {
  const { panel, rows } = soundSettingsLayout(options);
  const hit = rows.find(row => Math.abs(x - 384) <= row.w / 2 && Math.abs(y - row.y) <= row.h / 2);
  if (hit) return hit.action;
  if (x < panel.x || x > panel.x + panel.w || y < panel.y || y > panel.y + panel.h) return "closeSound";
}

export function soundBubbleIcon(music: boolean, sfx: boolean, bgm = false) {
  return music || bgm || sfx ? "ui_icon_music_on" : "ui_icon_music_off";
}

export function drawSoundSettings(
  ctx: CanvasRenderingContext2D,
  art: Artwork,
  music: boolean,
  sfx: boolean,
  hasBgm = false,
  bgm = false,
  showCloudSong = true,
) {
  const { panel, rows } = soundSettingsLayout({ showCloudSong, music, hasBgm, bgm, sfx });
  art.panel(ctx, panel.x, panel.y, panel.w, panel.h);
  text(ctx, "声音设置", 384, panel.y + 49, 38);
  for (const row of rows) {
    art.panel(ctx, 384 - row.w / 2, row.y - row.h / 2, row.w, row.h, row.primary ? "ui_btn_primary" : "ui_btn_secondary");
    text(ctx, row.label, 384, row.y, row.fontSize);
  }
  text(ctx, "点面板外关闭", 384, panel.y + panel.h - 35, 25);
}
