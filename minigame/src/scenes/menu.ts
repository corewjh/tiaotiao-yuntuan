import { DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { text } from "../render/renderer.ts";

export const LEVELS = ["0", "2", "4", "6"] as const;
export type Level = typeof LEVELS[number];
export type Scene = "loading" | "error" | "title" | "select" | "playing" | "clear" | "gameover";
export type Action = "start" | "retry" | "select" | "title" | Level;
interface Button { action: Action; label: string; x: number; y: number; w: number; secondary?: boolean }
const CENTER = DESIGN_WIDTH / 2;
const BUTTON_HEIGHT = 92;
const START: Button = { action: "start", label: "开始", x: CENTER, y: 532, w: 278 };
const SELECT: Button[] = [
  { action: "0", label: "第 1 关 · 清晨", x: 225, y: 442, w: 272 },
  { action: "2", label: "第 2 关 · 白天", x: 543, y: 442, w: 272 },
  { action: "4", label: "第 3 关 · 黄昏", x: 225, y: 574, w: 272 },
  { action: "6", label: "第 4 关 · 星夜", x: 543, y: 574, w: 272 },
  { action: "title", label: "回标题", x: CENTER, y: 714, w: 235, secondary: true },
];
const OUTCOME: Button[] = [
  { action: "retry", label: "重来", x: 230, y: 554, w: 254 },
  { action: "select", label: "回选关", x: 538, y: 554, w: 254, secondary: true },
];
const MENU_BUTTONS: Partial<Record<Scene, readonly Button[]>> = {
  title: [START], select: SELECT, clear: OUTCOME, gameover: OUTCOME,
};
export function actionAt(scene: Scene, x: number, y: number) {
  return MENU_BUTTONS[scene]?.find(b => Math.abs(x - b.x) <= b.w / 2
    && Math.abs(y - b.y) <= BUTTON_HEIGHT / 2)?.action;
}

export function drawMenu(ctx: CanvasRenderingContext2D, art: Artwork, scene: Scene, dev: boolean) {
  if (scene === "title") {
    art.background(ctx, "title");
    art.sprite(ctx, "ui_logo", CENTER, 304);
    text(ctx, "左右移动 · 上推二段跳", CENTER, 630, 28);
    if (dev) text(ctx, "开发版键盘  A / D · Q / W / E", CENTER, 678, 23);
  } else if (scene === "select") {
    art.background(ctx, "title");
    text(ctx, "选择关卡", CENTER, 300, 56);
  } else if (scene === "clear" || scene === "gameover") {
    ctx.fillStyle = "rgba(23,28,68,0.28)";
    ctx.fillRect(0, 0, DESIGN_WIDTH, 1024);
    art.panel(ctx, 68, 332, 632, 330);
    text(ctx, scene === "clear" ? "过关" : "游戏结束", CENTER, 438, 52);
  }
  for (const b of MENU_BUTTONS[scene] ?? []) {
    art.sprite(ctx, b.secondary ? "ui_btn_secondary" : "ui_btn_primary", b.x, b.y, b.w, BUTTON_HEIGHT);
    text(ctx, b.label, b.x, b.y, 31);
  }
}
