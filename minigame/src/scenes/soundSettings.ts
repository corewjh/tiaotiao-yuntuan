import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

// [本作] TODO(verify): compact title overlay, using existing panels and text only.
export const SOUND_PANEL = { x: 154, y: 320, w: 460, h: 350 } as const;
const ROWS = [
  { action: "toggleMusic", label: "音乐", y: 450 },
  { action: "toggleSfx", label: "音效", y: 560 },
] as const;
export type SoundAction = typeof ROWS[number]["action"] | "closeSound";

export function soundSettingsActionAt(x: number, y: number): SoundAction | undefined {
  const row = ROWS.find(row => Math.abs(x - 384) <= 170 && Math.abs(y - row.y) <= 42);
  if (row) return row.action;
  const p = SOUND_PANEL;
  if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h) return "closeSound";
}

export function soundBubbleIcon(music: boolean, sfx: boolean) {
  return music || sfx ? "ui_icon_music_on" : "ui_icon_music_off";
}

export function drawSoundSettings(ctx: CanvasRenderingContext2D, art: Artwork, music: boolean, sfx: boolean) {
  const p = SOUND_PANEL;
  art.panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, "声音设置", 384, 369, 38);
  for (const [i, row] of ROWS.entries()) {
    const enabled = i === 0 ? music : sfx;
    art.panel(ctx, 214, row.y - 42, 340, 84, enabled ? "ui_btn_primary" : "ui_btn_secondary");
    text(ctx, `${row.label} ${enabled ? "开" : "关"}`, 384, row.y, 36);
  }
  text(ctx, "点面板外关闭", 384, 635, 25);
}
