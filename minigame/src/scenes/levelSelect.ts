import { CROWN_COLLECTION_COUNT } from "../core/constants.ts";
import { CHARACTER_IDS } from "../core/characterProgress.ts";
import type { CharacterProgress } from "../core/characterProgress.ts";
import type { CharacterId } from "../core/types.ts";
import { LEVELS } from "../core/levels.ts";
import { canPlayEndless } from "../core/endlessProgress.ts";
import { BOSS_ORDER } from "../core/boss/animation.ts";
import { missingFinalCrowns } from "../core/progress.ts";
import type { CampaignProgress } from "../core/progress.ts";
import { backgroundTone, DESIGN_HEIGHT, DESIGN_WIDTH } from "../render/artwork.ts";
import type { Artwork } from "../render/artwork.ts";
import { getWorldThumbs } from "../platform/story.ts";
import type { ShopEquip } from "../core/shop.ts";
import { getSkinPack } from "../render/skinPack.ts";
import type { SelectEntrance } from "./entrance.ts";
import { drawCrowns, text } from "../render/renderer.ts";

export type SelectAction = number | "previous" | "next" | "title" | "unlockAll" | "closeRequirements" | "endless" | "shop" | "side" | "achievements"
  | { character: CharacterId } | { skin: -1 | 1 };
export interface Selection {
  page: number;
  unlockAll: boolean;
  showFinalRequirements: boolean;
  devCharacter: CharacterId | null;
  /** @deprecated M2.8f G24: never set since locked characters open the intro card; kept for save/test shape. */
  lockedCharacterHint: CharacterId | null;
  /** M2.8f G8: a tapped locked level shows which stage unlocks it. */
  lockedLevelHint?: number | null;
}

type Level = typeof LEVELS[number];
const WORLDS = LEVELS.filter(level => level.stage === 1).map(first => ({
  name: first.worldName,
  background: first.background,
  levels: LEVELS.filter(level => level.world === first.world),
}));

interface Box { x: number; y: number; w: number; h: number }
const CENTER = DESIGN_WIDTH / 2;
const ENDLESS_BUTTON = { x: 62, y: 16, w: 158, h: 60 };
const CLOSE = { x: 252, y: 725, w: 264, h: 82 };
const INK = "#171c44";
const MUTED = "#495678";

export function selectLayout(viewBottom = DESIGN_HEIGHT) {
  const t = Math.max(0, Math.min(1, (viewBottom - 1160) / 280));
  const charY = 87 + Math.round(11 * t);
  const skinBar: Box = { x: 62, y: charY + 113 + Math.round(17 * t), w: 644, h: 78 + Math.round(6 * t) };
  const thumb: Box = { x: 144, y: skinBar.y + skinBar.h + 8 + Math.round(20 * t), w: 480, h: 146 + Math.round(48 * t) };
  const prevY = thumb.y + Math.round((thumb.h - 88) / 2);
  const prev: Box = { x: 44, y: prevY, w: 88, h: 88 };
  const next: Box = { x: DESIGN_WIDTH - 44 - 88, y: prevY, w: 88, h: 88 };
  const cardY = thumb.y + thumb.h + 10 + Math.round(20 * t);
  const cardH = 104 + Math.round(6 * t);
  const cardStep = cardH + 10 + Math.round(14 * t);
  const btnY = cardY + cardStep * 2 + cardH + 20 + Math.round(32 * t);
  const btnH = 82 + Math.round(4 * t);
  const side: Box = { x: 62, y: btnY, w: 152, h: btnH };
  const back: Box = { x: 226, y: btnY, w: 152, h: btnH };
  const ach: Box = { x: 390, y: btnY, w: 152, h: btnH };
  const shop: Box = { x: 554, y: btnY, w: 152, h: btnH };
  const unlock: Box = { x: 252, y: btnY + btnH + 14 + Math.round(16 * t), w: 264, h: 54 + Math.round(4 * t) };
  return { charY, skinBar, thumb, prev, next, cardY, cardH, cardStep, side, back, ach, shop, unlock };
}

const COMPACT = selectLayout();
export const SKIN_BAR = COMPACT.skinBar;
export const ACHIEVEMENTS_BUTTON = COMPACT.ach;

function levelBox(layout: ReturnType<typeof selectLayout>, index: number): Box {
  return { x: 62, y: layout.cardY + index * layout.cardStep, w: 644, h: layout.cardH };
}

function characterBox(id: CharacterId, five: boolean, y: number): Box {
  return { x: 62 + id * (five ? 131 : 164), y, w: five ? 120 : 152, h: 106 };
}

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function stageLabel(level: Level) {
  return `${level.world}-${level.stage}`;
}

export function selectActionAt(selection: Selection, devBuild: boolean, x: number, y: number,
                               endlessUnlocked = false, amenOpen = false, viewBottom = DESIGN_HEIGHT): SelectAction | undefined {
  if (selection.showFinalRequirements) return inside(CLOSE, x, y) ? "closeRequirements" : undefined;
  const L = selectLayout(viewBottom);
  if (endlessUnlocked && inside(ENDLESS_BUTTON, x, y)) return "endless";
  const five = selection.unlockAll || amenOpen;
  const character = CHARACTER_IDS.find(id => (five || id < 4) && inside(characterBox(id, five, L.charY), x, y));
  if (character !== undefined) return { character };
  if (!selection.lockedLevelHint && inside(L.skinBar, x, y)) return { skin: x < CENTER ? -1 : 1 };
  if (selection.page > 0 && inside(L.prev, x, y)) return "previous";
  if (selection.page < WORLDS.length - 1 && inside(L.next, x, y)) return "next";
  if (inside(L.back, x, y)) return "title";
  if (inside(L.ach, x, y)) return "achievements";
  if (inside(L.shop, x, y)) return "shop";
  if (inside(L.side, x, y)) return "side";
  if (devBuild && inside(L.unlock, x, y)) return "unlockAll";
  return WORLDS[selection.page].levels.find((_, index) => inside(levelBox(L, index), x, y))?.id;
}

function drawButton(ctx: CanvasRenderingContext2D, art: Artwork, box: Box, label: string, primary = false) {
  art.panel(ctx, box.x, box.y, box.w, box.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2, 31);
}

export function isWorldUnlocked(page: number, progress: CampaignProgress, unlockAll: boolean) {
  const world = WORLDS[page];
  return !!world && (unlockAll || world.levels.some(level => progress[level.id].unlocked));
}

function drawThumbnail(ctx: CanvasRenderingContext2D, art: Artwork, world: typeof WORLDS[number], page: number, unlocked: boolean, box: Box) {
  const { x, y, w, h } = box;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (!getWorldThumbs()?.draw(ctx, page + 1, x, y, w, h, unlocked)) {
    const tone = backgroundTone(world.background);
    const height = w * DESIGN_HEIGHT / DESIGN_WIDTH;
    const top = y + (h - height) / 4;
    art.background(ctx, tone, x, top, w, height);
    art.sprite(ctx, `bg_${tone}_clouds`, x, top, w, height);
  }
  ctx.fillStyle = "rgba(23,28,68,0.78)";
  ctx.fillRect(x, y + h - 64, w, 64);
  text(ctx, world.name, CENTER, y + h - 32, 35, "#ffffff");
  text(ctx, `${page + 1} / ${WORLDS.length}`, x + w - 62, y + h - 32, 26, "#ffffff");
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeRect(x, y, w, h);
}

function drawLevelCard(ctx: CanvasRenderingContext2D, art: Artwork, level: Level, box: Box,
                       progress: CampaignProgress, unlockAll: boolean) {
  const entry = progress[level.id];
  const open = entry.unlocked || unlockAll;
  const { x, y, w, h } = box;
  const cy = y + h / 2;
  art.panel(ctx, x, y, w, h, open ? "ui_btn_primary" : "ui_btn_secondary");
  if (!open) art.sprite(ctx, "ui_lock", 116, cy, 42);
  const portrait = `ui_boss_icon_${BOSS_ORDER[level.world - 1]}`;
  if (level.kind === "boss" && art.hasSprite(portrait)) {
    art.sprite(ctx, portrait, 175, cy, 64);
    text(ctx, stageLabel(level), 248, cy, 42);
  } else {
    text(ctx, stageLabel(level), 214, level.kind === "boss" ? cy - 13 : cy, 42);
    if (level.kind === "boss") text(ctx, "Boss", 214, cy + 24, 26);
  }
  text(ctx, entry.cleared ? "已过关" : "未过关", 394, cy - 20, 30, entry.cleared ? INK : MUTED);
  drawCrowns(ctx, art, entry.bestCrowns, 394, cy + 20, 36);
  text(ctx, "最高分", 580, cy - 20, 26, MUTED);
  text(ctx, entry.cleared ? String(entry.bestScore) : "—" /* M2.8f G23: same plain digits as HUD and results */, 580, cy + 19, 30);
}

function drawRequirements(ctx: CanvasRenderingContext2D, art: Artwork, progress: CampaignProgress) {
  const missing = missingFinalCrowns(progress);
  ctx.fillStyle = "rgba(23,28,68,0.55)";
  ctx.fillRect(-1000, -1000, DESIGN_WIDTH + 2000, DESIGN_HEIGHT + 2000); // M2.8f G11: whole view
  art.panel(ctx, 62, 180, 644, 652);
  text(ctx, "最终关尚未解锁", CENTER, 253, 43);
  text(ctx, `前 ${LEVELS.length - 1} 关每关至少 ${CROWN_COLLECTION_COUNT} 顶王冠`, CENTER, 315, 30, MUTED);
  text(ctx, `还差 ${missing.length} 关`, CENTER, 353, 27, MUTED);
  for (const [index, level] of missing.entries()) {
    text(ctx, stageLabel(level), 174 + index % 4 * 140, 407 + Math.floor(index / 4) * 54, 31);
  }
  drawButton(ctx, art, CLOSE, "返回选关", true);
}

function drawCharacters(ctx: CanvasRenderingContext2D, art: Artwork, selection: Selection,
                        characters: Readonly<CharacterProgress>, layout: ReturnType<typeof selectLayout>, portrait = 1,
                        skin?: { equip: ShopEquip; owned: readonly string[] }) {
  const active = selection.devCharacter !== null ? selection.devCharacter : characters.character;
  const five = selection.unlockAll || !!characters.unlockedCharacters[4];
  for (const id of CHARACTER_IDS) {
    if (!five && id === 4) continue;
    const open = selection.unlockAll || characters.unlockedCharacters[id];
    const box = characterBox(id, five, layout.charY), x = box.x + box.w / 2;
    art.panel(ctx, box.x, box.y, box.w, box.h, id === active ? "ui_btn_primary" : "ui_btn_secondary");
    art.sprite(ctx, open ? `ui_char_${id}` : "ui_char_locked", x, box.y + 41, (five ? 56 : 64) * portrait);
    if (id === 4) text(ctx, "阿闷", x, box.y + 84, 24);
    else art.sprite(ctx, open ? `txt_char_name_${id}` : `txt_char_unlock_${id}`, x, box.y + 84, five ? (open ? 100 : 106) : undefined);
  }
  if (selection.lockedLevelHint) {
    const previous = LEVELS.find(level => level.id === selection.lockedLevelHint! - 1);
    if (previous) {
      art.panel(ctx, CENTER - 190, layout.skinBar.y, 380, layout.skinBar.h, "ui_btn_secondary");
      text(ctx, `通过 ${stageLabel(previous)} 解锁`, CENTER, layout.skinBar.y + layout.skinBar.h / 2, 27);
    }
  } else if (skin) {
    const sp = getSkinPack();
    if (sp) sp.drawSkinBar(ctx, art, active, skin.equip, skin.owned, layout.skinBar);
  }
}

export interface SelectMotion {
  entrance?: SelectEntrance; slide?: { dx: number; alpha: number }; endlessOpen?: boolean;
  skin?: { equip: ShopEquip; owned: readonly string[] };
  achBadge?: boolean;
  viewBottom?: number;
}
export function drawLevelSelect(ctx: CanvasRenderingContext2D, art: Artwork, selection: Selection,
                                progress: CampaignProgress, characters: CharacterProgress, devBuild: boolean,
                                motion: SelectMotion = {}) {
  const { page, unlockAll, showFinalRequirements } = selection;
  const world = WORLDS[page];
  const L = selectLayout(motion.viewBottom);
  // [本作] M2.8f F18: drawing-only offsets; every hit box above stays where it is.
  const entrance = motion.entrance && !motion.entrance.done ? motion.entrance : undefined;
  const slide = motion.slide && motion.slide.dx !== 0 ? motion.slide : undefined;
  const shift = (dx: number, dy: number, alpha: number, draw: () => void) => {
    if (dx === 0 && dy === 0 && alpha === 1) { draw(); return; }
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(dx, dy); draw(); ctx.restore();
  };
  shift(0, entrance ? entrance.titleY : 0, 1, () => art.sprite(ctx, "txt_choose", CENTER, 46));
  if (motion.endlessOpen !== undefined ? motion.endlessOpen : canPlayEndless(progress)) drawButton(ctx, art, ENDLESS_BUTTON, "无尽", true);
  drawCharacters(ctx, art, selection, characters, L, entrance ? entrance.portrait : 1, motion.skin);
  const sdx = slide ? slide.dx : 0, sa = slide ? slide.alpha : 1;
  shift(sdx, 0, sa, () => drawThumbnail(ctx, art, world, page, isWorldUnlocked(page, progress, unlockAll), L.thumb));
  if (page > 0) drawButton(ctx, art, L.prev, "‹");
  if (page < WORLDS.length - 1) drawButton(ctx, art, L.next, "›");
  for (const [index, level] of world.levels.entries()) {
    const card = entrance ? entrance.cards[index] : undefined;
    shift(sdx, card ? card.dy : 0, (card ? card.alpha : 1) * sa, () => drawLevelCard(ctx, art, level, levelBox(L, index), progress, unlockAll));
  }
  drawButton(ctx, art, L.back, "回首页");
  drawButton(ctx, art, L.ach, "成就");
  if (motion.achBadge) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(L.ach.x + L.ach.w - 10, L.ach.y + 10, 10, 0, 6.29);
    ctx.fillStyle = "#ff4d5a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.restore();
  }
  drawButton(ctx, art, L.shop, "商店");
  drawButton(ctx, art, L.side, "外传");
  if (devBuild) {
    drawButton(ctx, art, L.unlock, `全部解锁 ${unlockAll ? "开" : "关"}`, unlockAll);
  }
  if (showFinalRequirements) drawRequirements(ctx, art, progress);
}
