import { CROWN_COLLECTION_COUNT, EXTRA_LIFE_MEDALS, MAX_CROWNS, MEDAL_POINTS } from "../core/constants.ts";
import { FINAL_LEVEL_ID } from "../core/progress.ts";
import type { CampaignProgress } from "../core/progress.ts";
import { isScoreRolling, shownCrowns, visibleNewFriend } from "../core/score.ts";
import type { CharacterId, Difficulty, Settlement } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import { DEFAULT_DRAG_SENSITIVITY } from "../input/drag.ts";
import type { DragSensitivity } from "../input/drag.ts";
import { DESIGN_HEIGHT, DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { drawCrowns, text } from "../render/renderer.ts";
import { resultCrownsReady, revealAge } from "./resultFx.ts";
import { clearButtonStyle, ENTRANCE, logoBounce, panelPop } from "./entrance.ts";
import type { ResultFx } from "./resultFx.ts";
import { drawResultBackdrop, drawResultCharacter, drawResultCrowns, drawResultNumber, drawResultTitle, drawTotalShine,
  ROLL_COLOR, ROLL_FX, rollPulse, totalPop } from "../render/resultFx.ts";
import { resultEntrance, resultLayout } from "./resultCelebration.ts";
import { clamp01, DEFAULT_FX_VIEW, drawCloudCurtain, easeOutBack } from "../render/celebration.ts";
import type { FxViewport } from "../render/celebration.ts";
import { soundSettingsActionAt } from "./soundSettings.ts";
import type { SoundAction, SoundSettingsOptions } from "./soundSettings.ts";
import { PAUSE_TOUCH_SCALE } from "./endlessHud.ts";
import { drawWalletCapsule, WALLET_CAPSULE } from "./walletCapsule.ts";
import type { WalletCapsule } from "./walletCapsule.ts";
import { drawPortraitFrame } from "../render/appearance.ts";

export { PAUSE_BUBBLE, PAUSE_TOUCH_SCALE } from "./endlessHud.ts";

export type Scene = "loading" | "error" | "title" | "select" | "playing" | "paused" | "clear" | "gameover"
  | "story" | "storyList" | "endlessResult" | "perkChoice" | "victory";
type ClearContinuation = number | "select" | "selectFinalRequirements";
export interface ClearMenu {
  settlement: Readonly<Settlement>;
  continuation: ClearContinuation;
  friendLine?: string;
  fx?: ResultFx;
  wallet?: WalletCapsule;
  crownMilestoneNotice?: string;
}
export type Action = "start" | "retry" | "title" | "music" | "pause" | "resume" | "skipSettlement"
  | "controls" | "closeControls" | "toggleControls" | "toggleAutoJump" | "toggleDifficulty"
  | "resetTutorial" | "storyList" | "ageRating" | "closeAge" | ControlScheme | DragSensitivity | ClearContinuation | SoundAction;
export interface Bubble { x: number; y: number; size: number }
export const MUSIC_BUBBLE: Bubble = { x: 702, y: 66, size: 84 };
export const CONTROL_BUBBLE: Bubble = { ...MUSIC_BUBBLE, x: 598 };
export const STORY_BUBBLE: Bubble = { ...CONTROL_BUBBLE, x: 494 };
export const DIFFICULTY_BUBBLE = { x: 598, y: 156, w: 292, height: 64 };
export const AGE_BADGE = { x: 64, y: 66, w: 62, h: 72 } as const;
export const AGE_PANEL = { x: 84, y: 248, w: 600, h: 488 } as const;
export const HEALTH_NOTICE_LINES = [
  "抵制不良游戏，拒绝盗版游戏。注意自我保护，谨防受骗上当。",
  "适度游戏益脑，沉迷游戏伤身。合理安排时间，享受健康生活。",
] as const;

interface MenuBubbles {
  music: Bubble;
  control: Bubble;
  pause: Bubble;
  story?: Bubble;
  difficulty?: typeof DIFFICULTY_BUBBLE;
  ageBadge?: { x: number; y: number; w: number; h: number };
}
interface ButtonBox { x: number; y: number; w: number }
interface Button extends ButtonBox { action: Action; label: string; secondary?: boolean }
const CENTER = DESIGN_WIDTH / 2;
const BUTTON_HEIGHT = 92;
const FRIEND_POP = 250;
const PAUSE_CONTROL_HEIGHT = 76;
const PAUSE_CONTROL: Record<ControlScheme, ButtonBox> = {
  drag: { x: CENTER, y: 365, w: 396 },
  wheel: { x: CENTER, y: 448, w: 396 },
};
const PAUSE_SENSITIVITY_Y = 449;
const PAUSE_AUTO_JUMP: ButtonBox = { x: CENTER, y: 534, w: 396 };
const PAUSE_DIFFICULTY: ButtonBox = { x: CENTER, y: 620, w: 396 };
const TITLE_AUTO_JUMP: ButtonBox = { x: CENTER, y: 640, w: 396 };
const TITLE_SENSITIVITY_Y = 724;
export const TUTORIAL_RESET_NOTICE = "下次进入 1-1 时重新提示";
export const controlResetTutorialBox = (scheme: ControlScheme): ButtonBox => ({ x: CENTER, y: scheme === "drag" ? 798 : 724, w: 396 });
const SENSITIVITY_OPTIONS = [
  { action: "low", label: "低", x: CENTER - 32 },
  { action: "mid", label: "中", x: CENTER + 65 },
  { action: "high", label: "高", x: CENTER + 162 },
] as const;
const SENSITIVITY_OPTION_WIDTH = 88;
const SENSITIVITY_OPTION_HEIGHT = 56;
const CONTROL_OPTIONS = [
  { action: "drag", label: "drag_option", x: CENTER, y: 425, w: 342 },
  { action: "wheel", label: "wheel_option", x: CENTER, y: 535, w: 342 },
] as const;
const START: Button = { action: "start", label: "start", x: CENTER, y: 640, w: 334 };
const LOAD_RETRY: Button = { action: "retry", label: "retry", x: CENTER, y: 632, w: 260 };
// [本作] M2.8f G1: a failed or stalled Boss load can always go back to level select.
const LOAD_BACK: Button = { action: "select", label: "back_select", x: CENTER, y: 740, w: 260, secondary: true };
const GAME_OVER: Button[] = [
  { action: "retry", label: "retry", x: 230, y: 584, w: 254 },
  { action: "select", label: "back_select", x: 538, y: 584, w: 254, secondary: true },
];
const CLEAR_RETRY: Button = { action: "retry", label: "retry", x: 230, y: 780, w: 254, secondary: true };
const RESUME: Button = { action: "resume", label: "resume", x: CENTER, y: 351, w: 312 };
const PAUSE_EXITS: Button[] = [
  { action: "retry", label: "restart_level", x: CENTER, y: 735, w: 312, secondary: true },
  { action: "title", label: "home", x: CENTER, y: 849, w: 312, secondary: true },
];
const PAUSE_BUTTONS: Record<ControlScheme, readonly Button[]> = {
  drag: [{ ...RESUME, y: 277 }, ...PAUSE_EXITS],
  wheel: [RESUME, ...PAUSE_EXITS],
};
// [本作] M2.8f G20: endless hides the difficulty row, so its exits move up and the panel shortens.
const ENDLESS_EXIT_SHIFT = 95;
// M3.5 Chunk 44b: when normal pause adds the BGM row below difficulty, shift exits down so nothing overlaps. TODO(verify)
const PAUSE_BGM_EXIT_SHIFT = 92;
const ENDLESS_PAUSE_BUTTONS: Record<ControlScheme, readonly Button[]> = {
  drag: [{ ...RESUME, y: 277 }, ...PAUSE_EXITS.map(button => ({ ...button, y: button.y - ENDLESS_EXIT_SHIFT }))],
  wheel: [RESUME, ...PAUSE_EXITS.map(button => ({ ...button, y: button.y - ENDLESS_EXIT_SHIFT }))],
};
const MENU_BUTTONS: Partial<Record<Scene, readonly Button[]>> = {
  title: [START], gameover: GAME_OVER,
};

/** M3.5 Chunk 44b: BGM toggle row box inside pause menu (sits below difficulty in normal, below auto-jump in endless). TODO(verify) */
export function pauseBgmBox(endless = false): ButtonBox {
  return { x: CENTER, y: endless ? PAUSE_DIFFICULTY.y : PAUSE_EXITS[0].y, w: PAUSE_DIFFICULTY.w };
}

function pauseButtons(scheme: ControlScheme, endless: boolean, showBgm: boolean): readonly Button[] {
  if (!showBgm) return (endless ? ENDLESS_PAUSE_BUTTONS : PAUSE_BUTTONS)[scheme];
  if (endless) return PAUSE_BUTTONS[scheme];
  return [PAUSE_BUTTONS[scheme][0], ...PAUSE_EXITS.map(button => ({ ...button, y: button.y + PAUSE_BGM_EXIT_SHIFT }))];
}

export function clearContinuation(levelId: number, progress: CampaignProgress): ClearContinuation {
  if (levelId === FINAL_LEVEL_ID) return "select";
  const next = levelId + 1;
  return next === FINAL_LEVEL_ID && !progress[next].unlocked ? "selectFinalRequirements" : next;
}

function menuButtons(scene: Scene, clear: ClearMenu | null, scheme: ControlScheme, endless = false, showBgm = false): readonly Button[] {
  if (scene === "paused") return pauseButtons(scheme, endless, showBgm);
  if (scene !== "clear" || !clear) return MENU_BUTTONS[scene] ?? [];
  if (typeof clear.continuation === "number") {
    return [
      { action: clear.continuation, label: "next_level", x: CENTER, y: 730, w: 334 },
      { ...CLEAR_RETRY, y: 832 },
      { action: "select", label: "back_select", x: 538, y: 832, w: 254, secondary: true },
    ];
  }
  return [CLEAR_RETRY, { action: clear.continuation, label: "back_select", x: 538, y: 780, w: 254 }];
}

function clearPanelHeight(threeButtons: boolean, newFriend: number | undefined, friendLine: string | undefined) {
  if (threeButtons) return friendLine ? 805 : newFriend === undefined ? 700 : 765;
  return friendLine ? 782 : newFriend === undefined ? 668 : 726;
}

function inBubble(x: number, y: number, bubble: Bubble) {
  return Math.hypot(x - bubble.x, y - bubble.y) <= bubble.size / 2;
}

function inButton(x: number, y: number, button: ButtonBox, height = BUTTON_HEIGHT) {
  return Math.abs(x - button.x) <= button.w / 2 && Math.abs(y - button.y) <= height / 2;
}

function sensitivityAt(x: number, y: number, rowY: number) {
  return SENSITIVITY_OPTIONS.find(option =>
    inButton(x, y, { x: option.x, y: rowY, w: SENSITIVITY_OPTION_WIDTH }, SENSITIVITY_OPTION_HEIGHT))?.action;
}

export function actionAt(scene: Scene, x: number, y: number, bubbles: MenuBubbles, controlPanel: boolean,
                         canRetryLoad = false, clear: ClearMenu | null = null,
                         scheme: ControlScheme = "drag", endless = false, soundPanel: boolean | SoundSettingsOptions = false,
                         canLeaveLoad = false, sideError = false, showPauseBgm = false, agePanel = false): Action | undefined {
  if (scene === "clear" && clear) {
    const { settlement } = clear;
    if (isScoreRolling(settlement) || (clear.fx ? !resultCrownsReady(clear.fx, settlement)
      : shownCrowns(settlement) < settlement.crowns)) return "skipSettlement";
  }
  if (scene === "title") {
    if (agePanel) {
      return x >= AGE_PANEL.x && x <= AGE_PANEL.x + AGE_PANEL.w && y >= AGE_PANEL.y && y <= AGE_PANEL.y + AGE_PANEL.h
        ? undefined : "closeAge";
    }
    if (soundPanel) return soundSettingsActionAt(x, y, typeof soundPanel === "object" ? soundPanel : undefined);
    if (controlPanel) {
      if (inButton(x, y, TITLE_AUTO_JUMP, PAUSE_CONTROL_HEIGHT)) return "toggleAutoJump";
      const sensitivity = scheme === "drag" ? sensitivityAt(x, y, TITLE_SENSITIVITY_Y) : undefined;
      if (sensitivity) return sensitivity;
      if (inButton(x, y, controlResetTutorialBox(scheme), 64)) return "resetTutorial";
      // M2.8f G12: blank taps inside the panel are swallowed; only taps outside it close (like the sound panel).
      const option = CONTROL_OPTIONS.find(button => inButton(x, y, button))?.action;
      if (option) return option;
      const panel = controlPanelBox(scheme);
      return x >= panel.x && x <= panel.x + panel.w && y >= panel.y && y <= panel.y + panel.h ? undefined : "closeControls";
    }
    if (inBubble(x, y, bubbles.music)) return "music";
    if (inBubble(x, y, bubbles.control)) return "controls";
    if (inBubble(x, y, bubbles.story ?? STORY_BUBBLE)) return "storyList";
    const age = bubbles.ageBadge ?? AGE_BADGE;
    if (inButton(x, y, age, age.h)) return "ageRating";
    const difficulty = bubbles.difficulty ?? DIFFICULTY_BUBBLE;
    if (inButton(x, y, difficulty, difficulty.height)) return "toggleDifficulty";
  }
  // M2.8f G14: the small pause bubble gets a 1.4x touch radius; its drawing is unchanged.
  if (scene === "playing" && inBubble(x, y, { ...bubbles.pause, size: bubbles.pause.size * PAUSE_TOUCH_SCALE })) return "pause";
  if (scene === "error" && canRetryLoad && (inButton(x, y, LOAD_RETRY)
    || sideError && inButton(x, y, { x: CENTER, y: DESIGN_HEIGHT / 2, w: 420 }, 52))) return LOAD_RETRY.action;
  if ((scene === "error" || scene === "loading") && canLeaveLoad && inButton(x, y, LOAD_BACK)) return LOAD_BACK.action;
  if (scene === "paused") {
    if (inButton(x, y, PAUSE_CONTROL[scheme], PAUSE_CONTROL_HEIGHT)) return "toggleControls";
    const sensitivity = scheme === "drag" ? sensitivityAt(x, y, PAUSE_SENSITIVITY_Y) : undefined;
    if (sensitivity) return sensitivity;
    if (inButton(x, y, PAUSE_AUTO_JUMP, PAUSE_CONTROL_HEIGHT)) return "toggleAutoJump";
    if (!endless && inButton(x, y, PAUSE_DIFFICULTY, PAUSE_CONTROL_HEIGHT)) return "toggleDifficulty";
    if (showPauseBgm && inButton(x, y, pauseBgmBox(endless), PAUSE_CONTROL_HEIGHT)) return "toggleBgm";
  }
  return menuButtons(scene, clear, scheme, endless, showPauseBgm).find(button => inButton(x, y, button))?.action;
}

export function drawBubble(ctx: CanvasRenderingContext2D, art: Artwork, bubble: Bubble, icon: string) {
  art.sprite(ctx, "ui_bubble", bubble.x, bubble.y, bubble.size);
  art.sprite(ctx, icon, bubble.x, bubble.y, bubble.size * 0.58);
}

export function drawHealthNotice(ctx: CanvasRenderingContext2D) {
  text(ctx, HEALTH_NOTICE_LINES[0], CENTER, 988, 17, "#2c3553");
  text(ctx, HEALTH_NOTICE_LINES[1], CENTER, 1010, 17, "#2c3553");
}

export function drawAgeBadge(ctx: CanvasRenderingContext2D, badge: { x: number; y: number; w: number; h: number } = AGE_BADGE) {
  const left = badge.x - badge.w / 2, top = badge.y - badge.h / 2;
  ctx.save();
  ctx.fillStyle = "#171c44";
  ctx.fillRect(left, top, badge.w, badge.h);
  ctx.fillStyle = "#2f9e44";
  ctx.fillRect(left + 3, top + 3, badge.w - 6, badge.h - 25);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(left + 3, top + badge.h - 22, badge.w - 6, 19);
  text(ctx, "8+", badge.x, top + 26, 28, "#ffffff");
  text(ctx, "适龄提示", badge.x, top + badge.h - 12, 12, "#171c44");
  ctx.restore();
}

export function drawAgeRatingPanel(ctx: CanvasRenderingContext2D, art: Artwork) {
  art.panel(ctx, AGE_PANEL.x, AGE_PANEL.y, AGE_PANEL.w, AGE_PANEL.h);
  text(ctx, "适龄提示", CENTER, AGE_PANEL.y + 52, 36);
  const lines = [
    "1. 本游戏为休闲跳跃单机小游戏，适用于年满",
    "   8 周岁及以上的用户，未成年人请在家长监护下使用。",
    "2. 游戏画风清新，不含暴力、恐怖等不良内容，",
    "   玩法以攀爬跳跃与音乐创作为主，锻炼反应能力。",
    "3. 本游戏纯单机免费体验，不含付费充值与联网社交，",
    "   所有游戏进度均仅保存在本地设备。",
    "4. 请合理安排游戏时间，注意保护视力，适度娱乐。",
  ];
  for (let i = 0; i < lines.length; i++) {
    text(ctx, lines[i], CENTER, AGE_PANEL.y + 114 + i * 44, 21, "#2c3553");
  }
  text(ctx, "点面板外关闭", CENTER, AGE_PANEL.y + AGE_PANEL.h - 32, 24);
}

function drawTitle(ctx: CanvasRenderingContext2D, art: Artwork, time: number, scheme: ControlScheme,
                   autoDoubleJump: boolean, entrance: number = ENTRANCE.done) {
  art.sprite(ctx, "ui_logo", CENTER, 270 + Math.sin(time / 470) * 5, 560 * logoBounce(entrance));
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
  if (scheme === "drag") {
    drawDragRules(ctx, art);
  } else {
    drawRuleStick(ctx, art, 160, false);
    drawRuleStick(ctx, art, 384, true);
  }
  art.sprite(ctx, "medal_0", 589, 842, 44);
  art.sprite(ctx, "medal_1", 630, 838, 38);
  const labels = [
    [scheme === "drag" ? "slide" : "move", "move_detail"],
    ["tap", "up_detail"],
    ["collect", "collect_detail"],
  ];
  for (const [i, [first, second]] of labels.entries()) {
    const x = 160 + 224 * i;
    if (i === 1 && scheme === "wheel") text(ctx, "上推", x, 913, 32);
    else if (i === 1 && autoDoubleJump) text(ctx, "上推 / 点一下", x, 913, 29);
    else art.sprite(ctx, `txt_${first}`, x, 913);
    if (i === 2) text(ctx, "赢取王冠", x, 947, 26);
    else art.sprite(ctx, `txt_${second}`, x, 947);
  }
  drawHealthNotice(ctx);
}

function drawDragRules(ctx: CanvasRenderingContext2D, art: Artwork) {
  art.sprite(ctx, "ui_joy_knob", 160, 839, 50);
  drawRuleArrows(ctx, art, 160, 54, 32);
  art.sprite(ctx, "ui_joy_base", 384, 839, 75);
  art.sprite(ctx, "ui_joy_knob", 384, 839, 35);
}

function drawRuleStick(ctx: CanvasRenderingContext2D, art: Artwork, x: number, up: boolean) {
  art.sprite(ctx, "ui_joy_base", x, 839, 92);
  art.sprite(ctx, "ui_joy_knob", x + (up ? 0 : 15), up ? 822 : 839, 48);
  if (up) {
    art.sprite(ctx, "ui_joy_dir_center", x, 781, 30);
    return;
  }
  drawRuleArrows(ctx, art, x, 68, 35);
}

function drawRuleArrows(ctx: CanvasRenderingContext2D, art: Artwork, x: number, spacing: number, size: number) {
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.translate(x + direction * spacing, 839);
    ctx.rotate(direction * Math.PI / 4);
    art.sprite(ctx, direction < 0 ? "ui_joy_dir_left" : "ui_joy_dir_right", 0, 0, size);
    ctx.restore();
  }
}

function drawToggleRow(ctx: CanvasRenderingContext2D, art: Artwork, box: ButtonBox, label: string, enabled: boolean) {
  const { x, y, w } = box;
  art.panel(ctx, x - w / 2, y - PAUSE_CONTROL_HEIGHT / 2, w, PAUSE_CONTROL_HEIGHT, enabled ? "ui_btn_primary" : "ui_btn_secondary");
  text(ctx, `${label} ${enabled ? "开" : "关"}`, x, y, 30);
}

function drawSensitivitySetting(ctx: CanvasRenderingContext2D, art: Artwork, y: number,
                                sensitivity: DragSensitivity) {
  text(ctx, "灵敏度：", CENTER - 145, y, 30);
  for (const { action, label, x } of SENSITIVITY_OPTIONS) {
    const frame = action === sensitivity ? "ui_btn_primary" : "ui_btn_secondary";
    art.panel(ctx, x - SENSITIVITY_OPTION_WIDTH / 2, y - SENSITIVITY_OPTION_HEIGHT / 2,
      SENSITIVITY_OPTION_WIDTH, SENSITIVITY_OPTION_HEIGHT, frame);
    text(ctx, label, x, y, 30);
  }
}

// [本作] M2.8f G13: the chosen option gets an orange dot under it; the other stays muted.
function selectedMark(ctx: CanvasRenderingContext2D, x: number, y: number, _width: number) {
  text(ctx, "●", x, y + 24, 11, "#ff9f43");
}
export function drawDifficultySetting(ctx: CanvasRenderingContext2D, art: Artwork,
                                      box: ButtonBox, difficulty: Difficulty, height = PAUSE_CONTROL_HEIGHT) {
  art.panel(ctx, box.x - box.w / 2, box.y - height / 2, box.w, height, "ui_btn_secondary");
  text(ctx, "难度：", box.x - 94, box.y, 27);
  text(ctx, "简单", box.x - 18, box.y, 27, difficulty === "easy" ? "#171c44" : "#596579");
  text(ctx, "/", box.x + 31, box.y, 27);
  text(ctx, "普通", box.x + 80, box.y, 27, difficulty === "normal" ? "#171c44" : "#596579");
  selectedMark(ctx, box.x + (difficulty === "easy" ? -18 : 80), box.y, 54);
}

function controlPanelBox(scheme: ControlScheme) {
  return { x: 114, y: 288, w: 540, h: scheme === "drag" ? 590 : 516 };
}
export function drawControlPanel(ctx: CanvasRenderingContext2D, art: Artwork, scheme: ControlScheme,
                                 autoDoubleJump: boolean, sensitivity: DragSensitivity, tutorialResetNotice = false) {
  const box = controlPanelBox(scheme);
  art.panel(ctx, box.x, box.y, box.w, box.h, "ui_pause_panel");
  text(ctx, "点面板外关闭", CENTER, box.y + box.h + 30, 24, "#ffffff"); // M2.8f G25
  art.sprite(ctx, "txt_controls", CENTER, 345);
  for (const button of CONTROL_OPTIONS) {
    const frame = button.action === scheme ? "ui_btn_primary" : "ui_btn_secondary";
    art.panel(ctx, button.x - button.w / 2, button.y - BUTTON_HEIGHT / 2, button.w, BUTTON_HEIGHT, frame);
    art.sprite(ctx, `txt_${button.label}`, button.x, button.y);
  }
  drawToggleRow(ctx, art, TITLE_AUTO_JUMP, "上推自动二段跳", autoDoubleJump);
  if (scheme === "drag") drawSensitivitySetting(ctx, art, TITLE_SENSITIVITY_Y, sensitivity);
  const r = controlResetTutorialBox(scheme);
  art.panel(ctx, 186, r.y - 32, 396, 64, "ui_btn_secondary");
  text(ctx, "重看新手提示", CENTER, r.y, 28);
  if (tutorialResetNotice) text(ctx, TUTORIAL_RESET_NOTICE, CENTER, r.y + 52, 22, "#2f6b4f");
}

export function drawMenu(ctx: CanvasRenderingContext2D, art: Artwork, scene: Scene, titleTime: number,
                         clear: ClearMenu | null, scheme: ControlScheme, autoDoubleJump: boolean,
                         difficulty: Difficulty = "normal", sensitivity = DEFAULT_DRAG_SENSITIVITY, endless = false,
                         view: FxViewport = DEFAULT_FX_VIEW, entrance: number = ENTRANCE.done, character?: CharacterId,
                         pauseBgm?: { readonly show: boolean; readonly enabled: boolean }) {
  const gameOverPop = scene === "gameover" ? panelPop(entrance) : null;
  if (gameOverPop && !gameOverPop.done) {
    ctx.save(); ctx.globalAlpha *= gameOverPop.alpha;
    ctx.translate(CENTER, 497); ctx.scale(gameOverPop.scale, gameOverPop.scale); ctx.translate(-CENTER, -497);
  }
  const layout = scene === "clear" && clear?.fx ? resultLayout(
    clearPanelHeight(typeof clear.continuation === "number", clear.settlement.newFriend,
      clear.settlement.newFriend === undefined ? undefined : clear.friendLine),
    typeof clear.continuation === "number" ? 616 : 667, view,
    clear.wallet ? WALLET_CAPSULE.h + WALLET_CAPSULE.gap + 10 : 0) : null;
  if (layout && clear?.fx) {
    drawResultBackdrop(ctx, clear.fx, view, layout);
    const entrance = resultEntrance(clear.fx), centerY = layout.panel.y + layout.panel.h / 2;
    ctx.save(); ctx.globalAlpha = entrance.alpha;
    ctx.translate(CENTER, centerY); ctx.scale(entrance.scale, entrance.scale); ctx.translate(-CENTER, -centerY);
  }
  if (scene === "title") {
    drawTitle(ctx, art, titleTime, scheme, autoDoubleJump, entrance);
  } else if (scene === "paused") {
    const showBgm = Boolean(pauseBgm?.show);
    const panelTop = scheme === "drag" ? 138 : 196;
    const panelBottom = endless ? (showBgm ? 926 : 926 - ENDLESS_EXIT_SHIFT) : (showBgm ? 1012 : 926);
    art.panel(ctx, 68, panelTop, 632, panelBottom - panelTop, "ui_pause_panel");
    art.sprite(ctx, "txt_paused", CENTER, panelTop + 56);
    const { x, y, w } = PAUSE_CONTROL[scheme];
    art.panel(ctx, x - w / 2, y - PAUSE_CONTROL_HEIGHT / 2, w, PAUSE_CONTROL_HEIGHT, "ui_btn_secondary");
    text(ctx, "操控：", x - 115, y, 30);
    text(ctx, "拖动", x - 24, y, 30, scheme === "drag" ? "#171c44" : "#596579");
    text(ctx, "⇄", x + 43, y, 32);
    text(ctx, "轮盘", x + 109, y, 30, scheme === "wheel" ? "#171c44" : "#596579");
    selectedMark(ctx, x + (scheme === "drag" ? -24 : 109), y, 60);
    if (scheme === "drag") drawSensitivitySetting(ctx, art, PAUSE_SENSITIVITY_Y, sensitivity);
    drawToggleRow(ctx, art, PAUSE_AUTO_JUMP, "上推自动二段跳", autoDoubleJump);
    if (!endless) {
      drawDifficultySetting(ctx, art, PAUSE_DIFFICULTY, difficulty);
      text(ctx, "下次进关或重生生效", CENTER, 677, 25);
    }
    if (showBgm) drawToggleRow(ctx, art, pauseBgmBox(endless), "BGM", Boolean(pauseBgm?.enabled));
  } else if (scene === "clear" && clear) {
    const { settlement } = clear;
    const threeButtons = typeof clear.continuation === "number";
    const at = (compact: number, original: number) => threeButtons ? compact : original;
    const newFriend = clear.fx ? (resultCrownsReady(clear.fx, settlement) ? settlement.newFriend : undefined)
      : visibleNewFriend(settlement);
    const friendLine = newFriend === undefined ? undefined : clear.friendLine;
    const panel = layout?.panel ?? { x: 61, y: 207, w: 646, h: clearPanelHeight(threeButtons, newFriend, friendLine) };
    art.panel(ctx, panel.x, panel.y, panel.w, panel.h);
    if (clear.fx) drawResultTitle(ctx, art, clear.fx, at(276, 297), view);
    else art.sprite(ctx, "txt_clear", CENTER, at(276, 297));
    const fx = clear.fx, rolling = isScoreRolling(settlement);
    const number = (label: string, y: number, size: number, active = false) => layout
      ? drawResultNumber(ctx, label, y, size, layout, active && fx ? rollPulse(fx.time) : 1, active ? ROLL_COLOR : undefined)
      : text(ctx, label, 522, y, size);
    art.sprite(ctx, "txt_process_score", 221, at(362, 396));
    number(String(settlement.processScore), at(362, 396), 33);
    if (art.appearance?.frame && character !== undefined) {
      drawPortraitFrame(ctx, art, art.appearance.frame, character, 626, at(365, 398), 78);
    }
    if (clear.crownMilestoneNotice && (clear.fx ? resultCrownsReady(clear.fx, settlement) : !rolling)) {
      text(ctx, clear.crownMilestoneNotice, CENTER, at(393, 429), 22, "#8d511e");
    }
    const medalsY = at(424, 462);
    art.sprite(ctx, "txt_medal_bonus", 221, medalsY);
    number(`${settlement.shownMedals} × ${MEDAL_POINTS}`, medalsY, 33, settlement.shownMedals < settlement.medals);
    art.sprite(ctx, "txt_time_bonus", 221, at(486, 528));
    number(String(settlement.shownTimeBonus), at(486, 528), 33, settlement.shownTimeBonus > settlement.timeBonus);
    if (!rolling) {
      const age = fx ? revealAge(fx, fx.rolledAt) : Infinity, totalY = at(558, 609), pop = totalPop(age);
      // Only a natural reveal animates; a fast-forward or plain menu draw uses no extra canvas state.
      const popping = pop !== 1, fading = age < ROLL_FX.hintFade;
      if (popping) { ctx.save(); ctx.translate(CENTER, totalY); ctx.scale(pop, pop); ctx.translate(-CENTER, -totalY); }
      art.sprite(ctx, "txt_total", 221, totalY);
      number(String(settlement.total), totalY, 43);
      if (popping) ctx.restore();
      if (age < ROLL_FX.shine) drawTotalShine(ctx, age, totalY);
      if (fading) { ctx.save(); ctx.globalAlpha *= clamp01(age / ROLL_FX.hintFade); }
      if (!settlement.collectionComplete) {
        text(ctx, `结算时持有 ${EXTRA_LIFE_MEDALS} 颗星星可获 ${CROWN_COLLECTION_COUNT} 顶王冠`, CENTER, at(662, 713), 28);
      } else if (settlement.crowns < MAX_CROWNS) {
        text(ctx, `再快一点，${settlement.crownTimeSeconds} 秒内过关`, CENTER, at(662, 713), 28);
      }
      if (fading) ctx.restore();
    }
    if (clear.fx) drawResultCrowns(ctx, art, clear.fx, settlement, CENTER, at(616, 667));
    else if (!isScoreRolling(settlement)) drawCrowns(ctx, art, shownCrowns(settlement), CENTER, at(616, 667), 64);
    if (newFriend !== undefined) {
      // [本作] TODO(verify): M2.8f F15 portrait pops 0 -> 1.15 -> 1 and the copy fades in over 250 ms.
      const age = fx ? revealAge(fx, fx.friendAt) : Infinity, k = clamp01(age / FRIEND_POP);
      art.sprite(ctx, `ui_char_${newFriend}`, 190, at(920, 872), 60 * easeOutBack(k, 2.4));
      if (k < 1) { ctx.save(); ctx.globalAlpha *= k; }
      art.sprite(ctx, `txt_new_friend_${newFriend}`, 412, at(920, 872));
      if (friendLine) text(ctx, friendLine, CENTER, at(978, 942), 28);
      if (k < 1) ctx.restore();
    }
    if (clear.wallet) drawWalletCapsule(ctx, art, clear.wallet, panel, { x: layout?.valueX ?? 522, y: medalsY });
  } else if (scene === "gameover") {
    art.panel(ctx, 68, 332, 632, 330);
    art.sprite(ctx, "txt_gameover", CENTER, 438);
    art.sprite(ctx, "txt_try_again", CENTER, 504);
    if (art.appearance?.frame && character !== undefined) drawPortraitFrame(ctx, art, art.appearance.frame, character, 596, 438, 82);
  }
  const buttonFx = scene === "clear" ? clear?.fx : undefined;
  const ready = buttonFx && clear ? !isScoreRolling(clear.settlement) && resultCrownsReady(buttonFx, clear.settlement) : true;
  for (const [index, b] of menuButtons(scene, clear, scheme, endless, Boolean(pauseBgm?.show)).entries()) {
    const frame = b.action === "start" ? "ui_title_start" : b.secondary ? "ui_btn_secondary" : "ui_btn_primary";
    const style = buttonFx
      ? clearButtonStyle(index, buttonFx.time, ready, revealAge(buttonFx, buttonFx.readyAt), buttonFx.skipped) : null;
    const styled = style !== null && (style.dy !== 0 || style.alpha !== 1 || style.scale !== 1);
    if (styled) {
      ctx.save(); ctx.globalAlpha *= style.alpha;
      ctx.translate(b.x, b.y + style.dy); ctx.scale(style.scale, style.scale); ctx.translate(-b.x, -b.y);
    }
    art.sprite(ctx, frame, b.x, b.y, b.w, b.action === "start" ? 88 : BUTTON_HEIGHT);
    if (endless && scene === "paused" && b.action === "retry") text(ctx, "再来一局", b.x, b.y, 34);
    else art.sprite(ctx, `txt_${b.label}`, b.x, b.y);
    if (styled) ctx.restore();
  }
  if (gameOverPop && !gameOverPop.done) ctx.restore();
  if (layout && clear?.fx) {
    ctx.restore();
    drawResultCharacter(ctx, art, clear.fx, layout);
    drawCloudCurtain(ctx, view, resultEntrance(clear.fx).cloud);
  }
}

export function drawLoading(ctx: CanvasRenderingContext2D, art: Artwork, scene: "loading" | "error",
                            canRetryLoad = false, canLeaveLoad = false, sideError = false) {
  const frame = scene === "loading" ? "txt_loading" : "txt_load_error";
  if (scene === "error" && canRetryLoad) text(ctx, sideError ? "加载失败，点此重试" : "加载失败，请重试", CENTER, DESIGN_HEIGHT / 2, 31);
  else if (art.hasSprite(frame)) art.sprite(ctx, frame, CENTER, DESIGN_HEIGHT / 2);
  else if (scene === "error") text(ctx, "加载失败，请重新打开小游戏", CENTER, DESIGN_HEIGHT / 2, 31);
  else text(ctx, "加载中…", CENTER, DESIGN_HEIGHT / 2, 31); // M2.8f G9: atlases not decoded yet
  if (scene === "error" && canRetryLoad) {
    if (art.hasSprite("ui_btn_primary")) {
      art.sprite(ctx, "ui_btn_primary", LOAD_RETRY.x, LOAD_RETRY.y, LOAD_RETRY.w, BUTTON_HEIGHT);
      art.sprite(ctx, `txt_${LOAD_RETRY.label}`, LOAD_RETRY.x, LOAD_RETRY.y);
    } else {
      // M2.8f G22: the main atlases failed, so draw the retry button without any sprite.
      ctx.fillStyle = "#ffe27a";
      ctx.fillRect(LOAD_RETRY.x - LOAD_RETRY.w / 2, LOAD_RETRY.y - BUTTON_HEIGHT / 2, LOAD_RETRY.w, BUTTON_HEIGHT);
      text(ctx, "重试", LOAD_RETRY.x, LOAD_RETRY.y, 34);
    }
  }
  if (canLeaveLoad) {
    art.sprite(ctx, "ui_btn_secondary", LOAD_BACK.x, LOAD_BACK.y, LOAD_BACK.w, BUTTON_HEIGHT);
    art.sprite(ctx, `txt_${LOAD_BACK.label}`, LOAD_BACK.x, LOAD_BACK.y);
  }
  drawHealthNotice(ctx);
}
