import { MEDAL_POINTS } from "../core/constants.ts";
import { isScoreRolling } from "../core/score.ts";
import type { Settlement } from "../core/types.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

export const LEVELS = ["0", "2", "4", "6"] as const;
export type Level = typeof LEVELS[number];
export type Scene = "loading" | "error" | "title" | "select" | "playing" | "paused" | "clear" | "gameover";
export type Action = "start" | "retry" | "select" | "title" | "music" | "pause" | "resume" | Level;
export interface Bubble { x: number; y: number; size: number }
export const MUSIC_BUBBLE: Bubble = { x: 702, y: 66, size: 84 };
export const PAUSE_BUBBLE: Bubble = { x: 48, y: 45, size: 64 };

interface Button { action: Action; label: string; x: number; y: number; w: number; secondary?: boolean }
const CENTER = DESIGN_WIDTH / 2;
const BUTTON_HEIGHT = 92;
const START: Button = { action: "start", label: "start", x: CENTER, y: 640, w: 334 };
const SELECT: Button[] = [
  { action: "0", label: "level0", x: 225, y: 442, w: 272 },
  { action: "2", label: "level2", x: 543, y: 442, w: 272 },
  { action: "4", label: "level4", x: 225, y: 574, w: 272 },
  { action: "6", label: "level6", x: 543, y: 574, w: 272 },
  { action: "title", label: "back_title", x: CENTER, y: 714, w: 235, secondary: true },
];
const OUTCOME: Button[] = [
  { action: "retry", label: "retry", x: 230, y: 554, w: 254 },
  { action: "select", label: "back_select", x: 538, y: 554, w: 254, secondary: true },
];
const PAUSE: Button[] = [
  { action: "resume", label: "resume", x: CENTER, y: 452, w: 312 },
  { action: "retry", label: "restart_level", x: CENTER, y: 574, w: 312, secondary: true },
  { action: "title", label: "home", x: CENTER, y: 696, w: 312, secondary: true },
];
const MENU_BUTTONS: Partial<Record<Scene, readonly Button[]>> = {
  title: [START], select: SELECT, paused: PAUSE,
  clear: OUTCOME.map(button => ({ ...button, y: 780 })), gameover: OUTCOME,
};

function inBubble(x: number, y: number, bubble: Bubble) {
  return Math.hypot(x - bubble.x, y - bubble.y) <= bubble.size / 2;
}

export function actionAt(scene: Scene, x: number, y: number, music: Bubble, pause: Bubble): Action | undefined {
  if (scene === "title" && inBubble(x, y, music)) return "music";
  if (scene === "playing" && inBubble(x, y, pause)) return "pause";
  return MENU_BUTTONS[scene]?.find(b => Math.abs(x - b.x) <= b.w / 2
    && Math.abs(y - b.y) <= BUTTON_HEIGHT / 2)?.action;
}

export function drawBubble(ctx: CanvasRenderingContext2D, art: Artwork, bubble: Bubble, icon: string) {
  art.sprite(ctx, "ui_bubble", bubble.x, bubble.y, bubble.size);
  art.sprite(ctx, icon, bubble.x, bubble.y, bubble.size * 0.58);
}

function drawTitle(ctx: CanvasRenderingContext2D, art: Artwork, time: number) {
  art.sprite(ctx, "ui_logo", CENTER, 215 + Math.sin(time / 470) * 5, 605);
  art.sprite(ctx, "plat_normal", CENTER, 482, 230);
  const jump = time % 1600 / 1600;
  const bounce = Math.sin(jump * Math.PI) * 86;
  const pose = jump < 0.5 ? "rise" : "fall";
  art.sprite(ctx, `player_${pose}_${Math.floor(time / 150) % 2}`, CENTER, 504 - bounce, 145);
  for (const [i, [x, y]] of [[233, 360], [533, 328], [488, 441]].entries()) {
    art.sprite(ctx, `medal_${Math.floor(time / 250 + i) % 3}`, x, y, 38);
  }
  ctx.save();
  ctx.globalAlpha = 0.62 + 0.38 * Math.sin(time / 230) ** 2;
  art.sprite(ctx, "fx_star_0", 272, 300, 32);
  ctx.globalAlpha = 0.62 + 0.38 * Math.cos(time / 230) ** 2;
  art.sprite(ctx, "fx_star_0", 443, 281, 25);
  ctx.restore();

  art.sprite(ctx, "ui_rules_card", CENTER, 875);
  ctx.fillStyle = "#171c44";
  ctx.fillRect(271, 800, 2, 151);
  ctx.fillRect(495, 800, 2, 151);
  drawRuleStick(ctx, art, 160, false);
  drawRuleStick(ctx, art, 384, true);
  art.sprite(ctx, "medal_0", 589, 842, 44);
  art.sprite(ctx, "medal_1", 630, 838, 38);
  for (const [i, [first, second]] of [["move", "move_detail"], ["up", "up_detail"], ["collect", "collect_detail"]].entries()) {
    const x = 160 + 224 * i;
    art.sprite(ctx, `txt_${first}`, x, 913);
    art.sprite(ctx, `txt_${second}`, x, 947);
  }
}

function drawRuleStick(ctx: CanvasRenderingContext2D, art: Artwork, x: number, up: boolean) {
  art.sprite(ctx, "ui_joy_base", x, 839, 92);
  art.sprite(ctx, "ui_joy_knob", x + (up ? 0 : 15), up ? 822 : 839, 48);
  if (up) {
    art.sprite(ctx, "ui_joy_dir_center", x, 781, 30);
    return;
  }
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.translate(x + direction * 68, 839);
    ctx.rotate(direction * Math.PI / 4);
    art.sprite(ctx, direction < 0 ? "ui_joy_dir_left" : "ui_joy_dir_right", 0, 0, 35);
    ctx.restore();
  }
}

export function drawMenu(ctx: CanvasRenderingContext2D, art: Artwork, scene: Scene, titleTime: number,
                         settlement: Readonly<Settlement> | null) {
  if (scene === "title") {
    drawTitle(ctx, art, titleTime);
  } else if (scene === "select") {
    art.sprite(ctx, "txt_choose", CENTER, 300);
  } else if (scene === "paused") {
    art.panel(ctx, 68, 242, 632, 538, "ui_pause_panel");
    art.sprite(ctx, "txt_paused", CENTER, 345);
  } else if (scene === "clear" && settlement) {
    art.panel(ctx, 61, 207, 646, 668);
    art.sprite(ctx, "txt_clear", CENTER, 297);
    art.sprite(ctx, "txt_process_score", 221, 396);
    text(ctx, String(settlement.processScore), 522, 396, 33);
    art.sprite(ctx, "txt_medal_bonus", 221, 462);
    text(ctx, `${settlement.shownMedals} × ${MEDAL_POINTS}`, 522, 462, 33);
    art.sprite(ctx, "txt_time_bonus", 221, 528);
    text(ctx, String(settlement.shownTimeBonus), 522, 528, 33);
    if (!isScoreRolling(settlement)) {
      art.sprite(ctx, "txt_total", 221, 609);
      text(ctx, String(settlement.total), 522, 609, 43);
    }
    art.sprite(ctx, settlement.collectionComplete ? "txt_collection_done" : "txt_collection_open", CENTER, 688);
  } else if (scene === "gameover") {
    art.panel(ctx, 68, 332, 632, 330);
    art.sprite(ctx, "txt_gameover", CENTER, 438);
  }
  for (const b of MENU_BUTTONS[scene] ?? []) {
    const frame = b.action === "start" ? "ui_title_start" : b.secondary ? "ui_btn_secondary" : "ui_btn_primary";
    art.sprite(ctx, frame, b.x, b.y, b.w, b.action === "start" ? 88 : BUTTON_HEIGHT);
    art.sprite(ctx, `txt_${b.label}`, b.x, b.y);
  }
}

export function drawLoading(ctx: CanvasRenderingContext2D, art: Artwork, scene: "loading" | "error") {
  const frame = scene === "loading" ? "txt_loading" : "txt_load_error";
  if (art.hasSprite(frame)) art.sprite(ctx, frame, CENTER, DESIGN_HEIGHT / 2);
  else if (scene === "error") text(ctx, "加载失败，请重新打开小游戏", CENTER, DESIGN_HEIGHT / 2, 31);
}
