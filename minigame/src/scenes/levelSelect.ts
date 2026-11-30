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
export const SKIN_BAR = { x: 62, y: 198, w: 644, h: 48 } as const;
const THUMBNAIL = { x: 144, y: 252, w: 480, h: 146 };
const PREVIOUS = { x: 44, y: 281, w: 88, h: 88 };
const NEXT = { ...PREVIOUS, x: DESIGN_WIDTH - PREVIOUS.x - PREVIOUS.w };
const SIDE = { x: 62, y: 798, w: 152, h: 82 };
const BACK = { x: 226, y: 798, w: 152, h: 82 };
export const ACHIEVEMENTS_BUTTON = { x: 390, y: 798, w: 152, h: 82 } as const;
const SHOP = { x: 554, y: 798, w: 152, h: 82 };
const UNLOCK = { x: 252, y: 894, w: 264, h: 54 };
const CLOSE = { x: 252, y: 725, w: 264, h: 82 };
const INK = "#171c44";
const MUTED = "#495678";

function levelBox(index: number): Box {
  return { x: 62, y: 418 + index * 120, w: 644, h: 106 };
}

function characterBox(id: CharacterId, five: boolean): Box {
  return { x: 62 + id * (five ? 131 : 164), y: 87, w: five ? 120 : 152, h: 106 };
}

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function stageLabel(level: Level) {
  return `${level.world}-${level.stage}`;
}

export function selectActionAt(selection: Selection, devBuild: boolean, x: number, y: number,
                               endlessUnlocked = false, amenOpen = false): SelectAction | undefined {
  if (selection.showFinalRequirements) return inside(CLOSE, x, y) ? "closeRequirements" : undefined;
  if (endlessUnlocked && inside(ENDLESS_BUTTON, x, y)) return "endless";
  const five = selection.unlockAll || amenOpen;
  const character = CHARACTER_IDS.find(id => (five || id < 4) && inside(characterBox(id, five), x, y));
  if (character !== undefined) return { character };
  if (!selection.lockedLevelHint && inside(SKIN_BAR, x, y)) return { skin: x < CENTER ? -1 : 1 };
  if (selection.page > 0 && inside(PREVIOUS, x, y)) return "previous";
  if (selection.page < WORLDS.length - 1 && inside(NEXT, x, y)) return "next";
  if (inside(BACK, x, y)) return "title";
  if (inside(ACHIEVEMENTS_BUTTON, x, y)) return "achievements";
  if (inside(SHOP, x, y)) return "shop";
  if (inside(SIDE, x, y)) return "side";
  if (devBuild && inside(UNLOCK, x, y)) return "unlockAll";
  return WORLDS[selection.page].levels.find((_, index) => inside(levelBox(index), x, y))?.id;
}

function drawButton(ctx: CanvasRenderingContext2D, art: Artwork, box: Box, label: string, primary = false) {
  art.panel(ctx, box.x, box.y, box.w, box.h, primary ? "ui_btn_primary" : "ui_btn_secondary");
  text(ctx, label, box.x + box.w / 2, box.y + box.h / 2, 31);
}

export function isWorldUnlocked(page: number, progress: CampaignProgress, unlockAll: boolean) {
  const world = WORLDS[page];
  return !!world && (unlockAll || world.levels.some(level => progress[level.id].unlocked));
}

function drawThumbnail(ctx: CanvasRenderingContext2D, art: Artwork, world: typeof WORLDS[number], page: number, unlocked: boolean) {
  const { x, y, w, h } = THUMBNAIL;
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

function drawLevelCard(ctx: CanvasRenderingContext2D, art: Artwork, level: Level, index: number,
                       progress: CampaignProgress, unlockAll: boolean) {
  const entry = progress[level.id];
  const open = entry.unlocked || unlockAll;
  const { x, y, w, h } = levelBox(index);
  art.panel(ctx, x, y, w, h, open ? "ui_btn_primary" : "ui_btn_secondary");
  if (!open) art.sprite(ctx, "ui_lock", 116, y + h / 2, 42);
  const portrait = `ui_boss_icon_${BOSS_ORDER[level.world - 1]}`;
  if (level.kind === "boss" && art.hasSprite(portrait)) {
    art.sprite(ctx, portrait, 175, y + h / 2, 64);
    text(ctx, stageLabel(level), 248, y + h / 2, 42);
  } else {
    text(ctx, stageLabel(level), 214, y + (level.kind === "boss" ? 40 : h / 2), 42);
    if (level.kind === "boss") text(ctx, "Boss", 214, y + 77, 26);
  }
  text(ctx, entry.cleared ? "已过关" : "未过关", 394, y + 33, 30, entry.cleared ? INK : MUTED);
  drawCrowns(ctx, art, entry.bestCrowns, 394, y + 73, 36);
  text(ctx, "最高分", 580, y + 33, 26, MUTED);
  text(ctx, entry.cleared ? String(entry.bestScore) : "—" /* M2.8f G23: same plain digits as HUD and results */, 580, y + 72, 30);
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
                        characters: Readonly<CharacterProgress>, portrait = 1,
                        skin?: { equip: ShopEquip; owned: readonly string[] }) {
  const active = selection.devCharacter !== null ? selection.devCharacter : characters.character;
  const five = selection.unlockAll || !!characters.unlockedCharacters[4];
  for (const id of CHARACTER_IDS) {
    if (!five && id === 4) continue;
    const open = selection.unlockAll || characters.unlockedCharacters[id];
    const box = characterBox(id, five), x = box.x + box.w / 2;
    art.panel(ctx, box.x, box.y, box.w, box.h, id === active ? "ui_btn_primary" : "ui_btn_secondary");
    art.sprite(ctx, open ? `ui_char_${id}` : "ui_char_locked", x, box.y + 41, (five ? 56 : 64) * portrait);
    if (id === 4) text(ctx, "阿闷", x, box.y + 84, 24);
    else art.sprite(ctx, open ? `txt_char_name_${id}` : `txt_char_unlock_${id}`, x, box.y + 84, five ? (open ? 100 : 106) : undefined);
  }
  if (selection.lockedLevelHint) {
    const previous = LEVELS.find(level => level.id === selection.lockedLevelHint! - 1);
    if (previous) {
      art.panel(ctx, CENTER - 170, 199, 340, 47, "ui_btn_secondary");
      text(ctx, `通过 ${stageLabel(previous)} 解锁`, CENTER, 222, 26);
    }
  } else if (skin) {
    const sp = getSkinPack();
    if (sp) sp.drawSkinBar(ctx, art, active, skin.equip, skin.owned, SKIN_BAR);
  }
}

export interface SelectMotion {
  entrance?: SelectEntrance; slide?: { dx: number; alpha: number }; endlessOpen?: boolean;
  skin?: { equip: ShopEquip; owned: readonly string[] };
  achBadge?: boolean;
}
export function drawLevelSelect(ctx: CanvasRenderingContext2D, art: Artwork, selection: Selection,
                                progress: CampaignProgress, characters: CharacterProgress, devBuild: boolean,
                                motion: SelectMotion = {}) {
  const { page, unlockAll, showFinalRequirements } = selection;
  const world = WORLDS[page];
  // [本作] M2.8f F18: drawing-only offsets; every hit box above stays where it is.
  const entrance = motion.entrance && !motion.entrance.done ? motion.entrance : undefined;
  const slide = motion.slide && motion.slide.dx !== 0 ? motion.slide : undefined;
  const shift = (dx: number, dy: number, alpha: number, draw: () => void) => {
    if (dx === 0 && dy === 0 && alpha === 1) { draw(); return; }
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(dx, dy); draw(); ctx.restore();
  };
  shift(0, entrance ? entrance.titleY : 0, 1, () => art.sprite(ctx, "txt_choose", CENTER, 46));
  if (motion.endlessOpen !== undefined ? motion.endlessOpen : canPlayEndless(progress)) drawButton(ctx, art, ENDLESS_BUTTON, "无尽", true);
  drawCharacters(ctx, art, selection, characters, entrance ? entrance.portrait : 1, motion.skin);
  const sdx = slide ? slide.dx : 0, sa = slide ? slide.alpha : 1;
  shift(sdx, 0, sa, () => drawThumbnail(ctx, art, world, page, isWorldUnlocked(page, progress, unlockAll)));
  if (page > 0) drawButton(ctx, art, PREVIOUS, "‹");
  if (page < WORLDS.length - 1) drawButton(ctx, art, NEXT, "›");
  for (const [index, level] of world.levels.entries()) {
    const card = entrance ? entrance.cards[index] : undefined;
    shift(sdx, card ? card.dy : 0, (card ? card.alpha : 1) * sa, () => drawLevelCard(ctx, art, level, index, progress, unlockAll));
  }
  drawButton(ctx, art, BACK, "回首页");
  drawButton(ctx, art, ACHIEVEMENTS_BUTTON, "成就");
  if (motion.achBadge) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(532, 808, 10, 0, 6.29);
    ctx.fillStyle = "#ff4d5a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.restore();
  }
  drawButton(ctx, art, SHOP, "商店");
  drawButton(ctx, art, SIDE, "外传");
  if (devBuild) {
    drawButton(ctx, art, UNLOCK, `全部解锁 ${unlockAll ? "开" : "关"}`, unlockAll);
  }
  if (showFinalRequirements) drawRequirements(ctx, art, progress);
}
