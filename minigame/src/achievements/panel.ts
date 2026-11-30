// M3.12 Achievement Panel UI & hit-testing (lives in subpkg_achievements).
import { ACHIEVEMENTS, CATEGORY_LABELS, FILTER_ORDER } from "./catalog.ts";
import { achievementProgress, unclaimedCount } from "./engine.ts";
import type {
  AchievementArt, AchievementDef, AchievementFilter, AchievementPanelAction, AchievementPanelView,
  AchievementSave, AchievementSnapshot,
} from "./types.ts";

interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

const PAGE_SIZE = 4;
const PANEL = { x: 54, y: 99, w: 660, h: 833 } as const;
const BACK: Box = { x: 78, y: 122, w: 112, h: 52 };
const PREV: Box = { x: 76, y: 842, w: 84, h: 58 };
const NEXT: Box = { x: 248, y: 842, w: 84, h: 58 };
const CLAIM_ALL: Box = { x: 356, y: 842, w: 336, h: 58 };
const INK = "#171c44";
const MUTED = "#495678";

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function tabBox(index: number): Box {
  const w = 82;
  const gap = 8;
  const startX = 72;
  return { x: startX + index * (w + gap), y: 188, w, h: 44 };
}

function cardBox(index: number): Box {
  return { x: 76, y: 246 + index * 146, w: 616, h: 134 };
}

function claimBox(card: Box): Box {
  return { x: card.x + card.w - 154, y: card.y + 36, w: 138, h: 62 };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number,
               color = INK, align: CanvasTextAlign = "center", maxWidth?: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (maxWidth !== undefined) ctx.fillText(value, x, y, maxWidth);
  else ctx.fillText(value, x, y);
  ctx.restore();
}

export function filteredAchievements(filter: AchievementFilter, save: Readonly<AchievementSave>): readonly AchievementDef[] {
  const base = filter === "all" ? [...ACHIEVEMENTS] : ACHIEVEMENTS.filter(d => d.category === filter);
  // Sort unclaimed unlocked first, then locked, then claimed so ready-to-claim rewards surface immediately.
  return base.sort((a, b) => {
    const rank = (d: AchievementDef) => {
      const u = save.unlocked[d.id] !== undefined;
      if (u && !save.claimed[d.id]) return 0;
      if (!u) return 1;
      return 2;
    };
    return rank(a) - rank(b);
  });
}

export function totalPagesFor(filter: AchievementFilter, save: Readonly<AchievementSave>) {
  return Math.max(1, Math.ceil(filteredAchievements(filter, save).length / PAGE_SIZE));
}

function hasUnclaimedInFilter(filter: AchievementFilter, save: Readonly<AchievementSave>) {
  for (const def of ACHIEVEMENTS) {
    if (filter !== "all" && def.category !== filter) continue;
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id]) return true;
  }
  return false;
}

function unclaimedRewardSum(save: Readonly<AchievementSave>) {
  let sum = 0;
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id]) sum += def.reward;
  }
  return sum;
}

export function panelActionAt(
  view: Readonly<AchievementPanelView>,
  save: Readonly<AchievementSave>,
  x: number,
  y: number,
): AchievementPanelAction | undefined {
  if (inside(BACK, x, y)) return { type: "close" };
  for (let i = 0; i < FILTER_ORDER.length; i++) {
    if (inside(tabBox(i), x, y)) return { type: "filter", filter: FILTER_ORDER[i] };
  }
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(view.page, pages - 1);
  if (page > 0 && inside(PREV, x, y)) return { type: "page", page: page - 1 };
  if (page < pages - 1 && inside(NEXT, x, y)) return { type: "page", page: page + 1 };
  if (unclaimedCount(save) > 0 && inside(CLAIM_ALL, x, y)) return { type: "claimAll" };
  const slice = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id] && inside(claimBox(cardBox(i)), x, y)) {
      return { type: "claim", id: def.id };
    }
  }
  return undefined;
}

function drawBadgeIcon(ctx: CanvasRenderingContext2D, def: AchievementDef, cx: number, cy: number,
                       unlocked: boolean, hiddenLocked: boolean) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fillStyle = unlocked ? def.accent : "#d8dfee";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unlocked ? INK : "#8c96b0";
  ctx.stroke();

  if (hiddenLocked) {
    label(ctx, "?", cx, cy + 2, 34, "#67728e");
    ctx.restore();
    return;
  }

  ctx.fillStyle = unlocked ? "#fff8d6" : "#a3adc5";
  ctx.strokeStyle = unlocked ? INK : "#78839e";
  ctx.lineWidth = 2.2;
  switch (def.icon) {
    case "crown":
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 11);
      ctx.lineTo(cx - 19, cy - 8);
      ctx.lineTo(cx - 8, cy);
      ctx.lineTo(cx, cy - 15);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx + 19, cy - 8);
      ctx.lineTo(cx + 16, cy + 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "shield":
      ctx.beginPath();
      ctx.moveTo(cx, cy - 17);
      ctx.lineTo(cx + 15, cy - 11);
      ctx.lineTo(cx + 13, cy + 4);
      ctx.quadraticCurveTo(cx, cy + 19, cx, cy + 19);
      ctx.quadraticCurveTo(cx, cy + 19, cx - 13, cy + 4);
      ctx.lineTo(cx - 15, cy - 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "flag":
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 16);
      ctx.lineTo(cx - 10, cy - 15);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 15);
      ctx.lineTo(cx + 15, cy - 7);
      ctx.lineTo(cx - 10, cy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "boss":
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = unlocked ? INK : "#78839e";
      ctx.beginPath();
      ctx.arc(cx - 5, cy, 2.6, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "cloud":
      ctx.beginPath();
      ctx.arc(cx - 9, cy + 4, 9, 0, Math.PI * 2);
      ctx.arc(cx + 9, cy + 4, 9, 0, Math.PI * 2);
      ctx.arc(cx, cy - 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case "portal":
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "skin":
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 16);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "star":
    default:
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const r = i % 2 === 0 ? 16 : 7.5;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export function drawPanel(
  ctx: CanvasRenderingContext2D,
  art: AchievementArt,
  view: Readonly<AchievementPanelView>,
  save: Readonly<AchievementSave>,
  snapshot: AchievementSnapshot,
  balance: number,
) {
  art.panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  art.panel(ctx, BACK.x, BACK.y, BACK.w, BACK.h, "ui_btn_secondary");
  label(ctx, "返回", BACK.x + BACK.w / 2, BACK.y + BACK.h / 2, 24);

  const unlockedTotal = Object.keys(save.unlocked).length;
  label(ctx, "成就", 336, 148, 40);
  label(ctx, `${unlockedTotal}/${ACHIEVEMENTS.length}`, 424, 150, 22, MUTED);

  art.sprite(ctx, "ui_icon_medal", 522, 148, 40);
  label(ctx, String(balance), 548, 150, 27, INK, "left", 142);

  // Filter tabs
  for (let i = 0; i < FILTER_ORDER.length; i++) {
    const f = FILTER_ORDER[i];
    const tb = tabBox(i);
    art.panel(ctx, tb.x, tb.y, tb.w, tb.h, view.filter === f ? "ui_btn_primary" : "ui_btn_secondary");
    label(ctx, CATEGORY_LABELS[f], tb.x + tb.w / 2, tb.y + tb.h / 2, 21);
    if (hasUnclaimedInFilter(f, save)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tb.x + tb.w - 6, tb.y + 6, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#ff4d5a";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    }
  }

  // Cards
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(view.page, pages - 1);
  const slice = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    const card = cardBox(i);
    const unlocked = save.unlocked[def.id] !== undefined;
    const claimed = Boolean(save.claimed[def.id]);
    const hiddenLocked = Boolean(def.hidden) && !unlocked;
    art.panel(ctx, card.x, card.y, card.w, card.h);

    if (unlocked && !claimed) {
      ctx.save();
      ctx.strokeStyle = "#f2a900";
      ctx.lineWidth = 3.5;
      roundRect(ctx, card.x + 3, card.y + 3, card.w - 6, card.h - 6, 16);
      ctx.stroke();
      ctx.restore();
    }

    drawBadgeIcon(ctx, def, card.x + 54, card.y + card.h / 2, unlocked, hiddenLocked);

    const tx = card.x + 104;
    const title = hiddenLocked ? "???" : def.title;
    const desc = hiddenLocked ? "达成隐藏条件后揭晓" : def.desc;
    label(ctx, title, tx, card.y + 34, 26, unlocked ? INK : MUTED, "left", 336);
    label(ctx, desc, tx, card.y + 69, 20, MUTED, "left", 342);

    // Progress bar & text
    const prog = achievementProgress(def, save, snapshot);
    const ratio = hiddenLocked ? 0 : Math.max(0, Math.min(1, prog.target > 0 ? prog.current / prog.target : 0));
    ctx.save();
    ctx.fillStyle = "#dfe6f5";
    roundRect(ctx, tx, card.y + 96, 204, 15, 7);
    ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = unlocked ? "#59c98a" : "#70a8ff";
      roundRect(ctx, tx, card.y + 96, Math.max(14, 204 * ratio), 15, 7);
      ctx.fill();
    }
    ctx.restore();
    label(ctx, hiddenLocked ? "隐藏" : prog.label, tx + 214, card.y + 104, 18, unlocked ? "#2c8a57" : MUTED, "left", 132);

    // Right action button
    const act = claimBox(card);
    if (unlocked && !claimed) {
      art.panel(ctx, act.x, act.y, act.w, act.h, "ui_btn_primary");
      label(ctx, `领 +${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2, 22, INK, "center", act.w - 12);
    } else if (claimed) {
      ctx.save();
      ctx.fillStyle = "#e1f6ea";
      roundRect(ctx, act.x, act.y + 8, act.w, act.h - 16, 14);
      ctx.fill();
      ctx.restore();
      label(ctx, "✓ 已领取", act.x + act.w / 2, act.y + act.h / 2, 21, "#2c8a57");
    } else {
      ctx.save();
      ctx.fillStyle = "#e8eef8";
      roundRect(ctx, act.x, act.y + 8, act.w, act.h - 16, 14);
      ctx.fill();
      ctx.restore();
      label(ctx, `+${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2, 21, MUTED);
    }
  }

  // Bottom bar: pagination + claim all
  if (page > 0) {
    art.panel(ctx, PREV.x, PREV.y, PREV.w, PREV.h, "ui_btn_secondary");
    label(ctx, "‹", PREV.x + PREV.w / 2, PREV.y + PREV.h / 2, 32);
  }
  label(ctx, `${page + 1} / ${pages}`, 204, PREV.y + PREV.h / 2, 25, MUTED);
  if (page < pages - 1) {
    art.panel(ctx, NEXT.x, NEXT.y, NEXT.w, NEXT.h, "ui_btn_secondary");
    label(ctx, "›", NEXT.x + NEXT.w / 2, NEXT.y + NEXT.h / 2, 32);
  }

  const readySum = unclaimedRewardSum(save);
  if (readySum > 0) {
    art.panel(ctx, CLAIM_ALL.x, CLAIM_ALL.y, CLAIM_ALL.w, CLAIM_ALL.h, "ui_btn_primary");
    label(ctx, `全部领取 (+${readySum}★)`, CLAIM_ALL.x + CLAIM_ALL.w / 2, CLAIM_ALL.y + CLAIM_ALL.h / 2, 25, INK, "center", CLAIM_ALL.w - 18);
  } else {
    ctx.save();
    ctx.fillStyle = "#e8eef8";
    roundRect(ctx, CLAIM_ALL.x, CLAIM_ALL.y + 4, CLAIM_ALL.w, CLAIM_ALL.h - 8, 16);
    ctx.fill();
    ctx.restore();
    label(ctx, view.notice ?? `已达成 ${unlockedTotal} / ${ACHIEVEMENTS.length}`, CLAIM_ALL.x + CLAIM_ALL.w / 2, CLAIM_ALL.y + CLAIM_ALL.h / 2, 22, MUTED, "center", CLAIM_ALL.w - 18);
  }
}
