// M3.12 Achievement Hall full-screen UI & hit-testing (lives in subpkg_achievements).
import { ACHIEVEMENTS, CATEGORY_LABELS, FILTER_ORDER } from "./catalog.ts";
import { achievementProgress, unclaimedCount } from "./engine.ts";
import type {
  AchievementArt, AchievementDef, AchievementFilter, AchievementPanelAction, AchievementPanelView,
  AchievementSave, AchievementSnapshot, AchievementViewport,
} from "./types.ts";

interface Box { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

export interface PanelLayout {
  readonly view: AchievementViewport;
  readonly frame: Box;
  readonly back: Box;
  readonly tabs: readonly { readonly filter: AchievementFilter; readonly box: Box }[];
  readonly listTop: number;
  readonly cardH: number;
  readonly cardGap: number;
  readonly pageSize: number;
  readonly prev: Box;
  readonly next: Box;
  readonly pageCenterX: number;
  readonly claimAll: Box;
  readonly headerY: number;
  readonly summaryY: number;
}

const DEFAULT_VIEW: AchievementViewport = { x: 0, y: 0, width: 768, height: 1024 };
const INK = "#171c44";
const MUTED = "#4e5c7d";
const SUBTLE = "#7381a1";

function inside(box: Box, x: number, y: number) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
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

export function computePanelLayout(viewport?: AchievementViewport): PanelLayout {
  const view = viewport ?? DEFAULT_VIEW;
  const sideMargin = 18;
  const frameW = Math.min(732, Math.max(660, view.width - sideMargin * 2));
  const frameX = view.x + (view.width - frameW) / 2;
  const topFloor = view.topSafe !== undefined ? Math.max(view.y + 16, view.topSafe + 12) : view.y + 18;
  const bottomCeil = view.y + view.height - 20;
  const rawH = Math.max(920, bottomCeil - topFloor);
  const frameH = Math.min(rawH, 1420);
  const frameY = topFloor + (rawH - frameH) * 0.25;
  const frame: Box = { x: frameX, y: frameY, w: frameW, h: frameH };

  const pad = 22;
  const innerX = frame.x + pad;
  const innerW = frame.w - pad * 2;
  const headerY = frame.y + 46;
  const back: Box = { x: innerX, y: frame.y + 18, w: 120, h: 54 };
  const summaryY = frame.y + 98;

  // Two roomy rows of category pills (4 on row 1, 3 on row 2)
  const tabH = 48;
  const tabGapX = 12;
  const tabGapY = 10;
  const tabRow1Y = frame.y + 132;
  const tabRow2Y = tabRow1Y + tabH + tabGapY;
  const row1W = (innerW - tabGapX * 3) / 4;
  const row2W = (innerW - tabGapX * 2) / 3;
  const tabs = FILTER_ORDER.map((filter, i) => {
    const box: Box = i < 4
      ? { x: innerX + i * (row1W + tabGapX), y: tabRow1Y, w: row1W, h: tabH }
      : { x: innerX + (i - 4) * (row2W + tabGapX), y: tabRow2Y, w: row2W, h: tabH };
    return { filter, box };
  });

  const footerH = 66;
  const footerY = frame.y + frame.h - pad - footerH;
  const listTop = tabRow2Y + tabH + 16;
  const listAvail = Math.max(400, footerY - 16 - listTop);
  const cardGap = 14;
  const idealCardH = 146;
  const pageSize = Math.max(4, Math.min(6, Math.floor((listAvail + cardGap) / (idealCardH + cardGap))));
  const cardH = Math.min(162, Math.floor((listAvail - cardGap * (pageSize - 1)) / pageSize));

  const prev: Box = { x: innerX, y: footerY, w: 82, h: footerH };
  const next: Box = { x: innerX + 190, y: footerY, w: 82, h: footerH };
  const pageCenterX = innerX + 136;
  const claimAll: Box = { x: innerX + 292, y: footerY, w: innerW - 292, h: footerH };

  return { view, frame, back, tabs, listTop, cardH, cardGap, pageSize, prev, next, pageCenterX, claimAll, headerY, summaryY };
}

function cardBox(layout: PanelLayout, index: number): Box {
  const pad = 22;
  return {
    x: layout.frame.x + pad,
    y: layout.listTop + index * (layout.cardH + layout.cardGap),
    w: layout.frame.w - pad * 2,
    h: layout.cardH,
  };
}

function claimBox(card: Box): Box {
  const h = Math.min(68, card.h - 36);
  return { x: card.x + card.w - 166, y: card.y + (card.h - h) / 2, w: 148, h };
}

export function filteredAchievements(filter: AchievementFilter, save: Readonly<AchievementSave>): readonly AchievementDef[] {
  const base = filter === "all" ? [...ACHIEVEMENTS] : ACHIEVEMENTS.filter(d => d.category === filter);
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

export function totalPagesFor(filter: AchievementFilter, save: Readonly<AchievementSave>, viewport?: AchievementViewport) {
  const layout = computePanelLayout(viewport);
  return Math.max(1, Math.ceil(filteredAchievements(filter, save).length / layout.pageSize));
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
  viewport?: AchievementViewport,
): AchievementPanelAction | undefined {
  const layout = computePanelLayout(viewport);
  if (inside(layout.back, x, y)) return { type: "close" };
  for (const tab of layout.tabs) {
    if (inside(tab.box, x, y)) return { type: "filter", filter: tab.filter };
  }
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / layout.pageSize));
  const page = Math.min(view.page, pages - 1);
  if (page > 0 && inside(layout.prev, x, y)) return { type: "page", page: page - 1 };
  if (page < pages - 1 && inside(layout.next, x, y)) return { type: "page", page: page + 1 };
  if (unclaimedCount(save) > 0 && inside(layout.claimAll, x, y)) return { type: "claimAll" };
  const slice = items.slice(page * layout.pageSize, (page + 1) * layout.pageSize);
  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id] && inside(claimBox(cardBox(layout, i)), x, y)) {
      return { type: "claim", id: def.id };
    }
  }
  return undefined;
}

function drawPillButton(
  ctx: CanvasRenderingContext2D,
  box: Box,
  topColor: string,
  bottomColor: string,
  lipColor: string,
  strokeColor: string,
  radius = 18,
  lineWidth = 3,
) {
  ctx.save();
  // Bottom 3D lip
  ctx.fillStyle = lipColor;
  roundRect(ctx, box.x, box.y + 3, box.w, box.h, radius);
  ctx.fill();

  // Main body
  const grad = ctx.createLinearGradient ? ctx.createLinearGradient(0, box.y, 0, box.y + box.h) : null;
  if (grad) {
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = topColor;
  }
  roundRect(ctx, box.x, box.y, box.w, box.h - 3, radius);
  ctx.fill();

  // Top gloss sheen
  ctx.fillStyle = "rgba(255,255,255,0.34)";
  roundRect(ctx, box.x + 8, box.y + 4, box.w - 16, Math.max(8, (box.h - 10) * 0.36), Math.max(6, radius - 6));
  ctx.fill();

  // Outline
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeColor;
  roundRect(ctx, box.x, box.y, box.w, box.h - 2, radius);
  ctx.stroke();
  ctx.restore();
}

function drawBadgeIcon(ctx: CanvasRenderingContext2D, def: AchievementDef, cx: number, cy: number,
                       unlocked: boolean, hiddenLocked: boolean) {
  ctx.save();
  // Ribbon tails behind unlocked medal
  if (unlocked) {
    ctx.fillStyle = "#ff8559";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 20);
    ctx.lineTo(cx - 26, cy + 44);
    ctx.lineTo(cx - 13, cy + 38);
    ctx.lineTo(cx - 4, cy + 45);
    ctx.lineTo(cx - 2, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 18, cy + 20);
    ctx.lineTo(cx + 26, cy + 44);
    ctx.lineTo(cx + 13, cy + 38);
    ctx.lineTo(cx + 4, cy + 45);
    ctx.lineTo(cx + 2, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Soft outer rim
  ctx.beginPath();
  ctx.arc(cx, cy, 37, 0, Math.PI * 2);
  ctx.fillStyle = unlocked ? "#fff6cf" : "#e5ecf7";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unlocked ? INK : "#99a6c2";
  ctx.stroke();

  // Inner colored disc
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = unlocked ? def.accent : "#cfd8ea";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = unlocked ? "rgba(23,28,68,0.35)" : "rgba(115,129,161,0.3)";
  ctx.stroke();

  // Top-left gloss crescent
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 10, 12, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fill();

  if (hiddenLocked) {
    label(ctx, "?", cx, cy + 2, 34, "#677596");
    ctx.restore();
    return;
  }

  ctx.fillStyle = unlocked ? "#fffbe0" : "#9aa6c2";
  ctx.strokeStyle = unlocked ? INK : "#7884a1";
  ctx.lineWidth = 2.4;
  switch (def.icon) {
    case "crown":
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 10);
      ctx.lineTo(cx - 19, cy - 8);
      ctx.lineTo(cx - 8, cy);
      ctx.lineTo(cx, cy - 14);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx + 19, cy - 8);
      ctx.lineTo(cx + 16, cy + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case "shield":
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 14, cy - 10);
      ctx.lineTo(cx + 12, cy + 4);
      ctx.quadraticCurveTo(cx, cy + 18, cx, cy + 18);
      ctx.quadraticCurveTo(cx, cy + 18, cx - 12, cy + 4);
      ctx.lineTo(cx - 14, cy - 10);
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
      ctx.fillStyle = unlocked ? INK : "#7884a1";
      ctx.beginPath();
      ctx.arc(cx - 5, cy, 2.8, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy, 2.8, 0, Math.PI * 2);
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
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "skin":
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 15, cy);
      ctx.lineTo(cx, cy + 16);
      ctx.lineTo(cx - 15, cy);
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

function drawBackdrop(ctx: CanvasRenderingContext2D, v: AchievementViewport) {
  ctx.save();
  const grad = ctx.createLinearGradient ? ctx.createLinearGradient(0, v.y, 0, v.y + v.height) : null;
  if (grad) {
    grad.addColorStop(0, "#9cd4ff");
    grad.addColorStop(0.5, "#d6edff");
    grad.addColorStop(1, "#e7f3ff");
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = "#cde7ff";
  }
  ctx.fillRect(v.x - 4, v.y - 4, v.width + 8, v.height + 8);

  // Subtle decorative cloud puffs along top & bottom edges
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  const puffs = [
    [v.x + 80, v.y + 40, 90], [v.x + 190, v.y + 20, 70], [v.x + v.width - 90, v.y + 50, 86],
    [v.x + 110, v.y + v.height - 30, 100], [v.x + v.width - 120, v.y + v.height - 20, 110],
  ];
  for (const [cx, cy, r] of puffs) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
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
  viewport?: AchievementViewport,
) {
  const layout = computePanelLayout(viewport);
  const { frame, back, tabs, prev, next, pageCenterX, claimAll, headerY, summaryY } = layout;

  // 1. Full-screen dedicated sky backdrop (completely covers underlying level select)
  drawBackdrop(ctx, layout.view);

  // 2. Main storybook container card
  ctx.save();
  ctx.fillStyle = "rgba(23,28,68,0.14)";
  roundRect(ctx, frame.x, frame.y + 8, frame.w, frame.h, 32);
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient ? ctx.createLinearGradient(0, frame.y, 0, frame.y + frame.h) : null;
  if (bodyGrad) {
    bodyGrad.addColorStop(0, "#fdfeff");
    bodyGrad.addColorStop(1, "#eef5ff");
    ctx.fillStyle = bodyGrad;
  } else {
    ctx.fillStyle = "#f7fbff";
  }
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 32);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();

  // 3. Header row: Back button | Title | Star wallet pill
  drawPillButton(ctx, back, "#eef3ff", "#d4e0fa", "#a8bae3", INK, 18, 3);
  label(ctx, "‹ 返回", back.x + back.w / 2, back.y + back.h / 2 - 1, 25, INK);

  label(ctx, "成就殿堂", frame.x + frame.w / 2 - 18, headerY, 38, INK);

  const coinBox: Box = { x: frame.x + frame.w - 22 - 196, y: frame.y + 20, w: 196, h: 50 };
  ctx.save();
  ctx.fillStyle = "#fff7db";
  roundRect(ctx, coinBox.x, coinBox.y, coinBox.w, coinBox.h, 25);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = "#e3a624";
  ctx.stroke();
  ctx.restore();
  art.sprite(ctx, "ui_icon_medal", coinBox.x + 29, coinBox.y + coinBox.h / 2, 36);
  label(ctx, String(balance), coinBox.x + 56, coinBox.y + coinBox.h / 2 + 1, 26, INK, "left", coinBox.w - 68);

  // 4. Overall progress summary strip
  const unlockedTotal = Object.keys(save.unlocked).length;
  const readyCount = unclaimedCount(save);
  const sumBox: Box = { x: frame.x + 22, y: summaryY - 17, w: frame.w - 44, h: 36 };
  ctx.save();
  ctx.fillStyle = "#e7f1ff";
  roundRect(ctx, sumBox.x, sumBox.y, sumBox.w, sumBox.h, 18);
  ctx.fill();
  const ratioAll = ACHIEVEMENTS.length > 0 ? unlockedTotal / ACHIEVEMENTS.length : 0;
  const barX = sumBox.x + 112;
  const barW = sumBox.w - 270;
  ctx.fillStyle = "#d0e1fa";
  roundRect(ctx, barX, sumBox.y + 10, barW, 16, 8);
  ctx.fill();
  if (ratioAll > 0) {
    ctx.fillStyle = "#ffb82e";
    roundRect(ctx, barX, sumBox.y + 10, Math.max(16, barW * ratioAll), 16, 8);
    ctx.fill();
  }
  ctx.restore();
  label(ctx, "总进度", sumBox.x + 56, summaryY + 1, 20, MUTED);
  label(
    ctx,
    readyCount > 0 ? `${unlockedTotal}/${ACHIEVEMENTS.length} · 待领 ${readyCount}` : `${unlockedTotal} / ${ACHIEVEMENTS.length}`,
    sumBox.x + sumBox.w - 16, summaryY + 1, 20, readyCount > 0 ? "#c87100" : INK, "right",
  );

  // 5. Two-row roomy category tabs
  for (const tab of tabs) {
    const active = view.filter === tab.filter;
    if (active) {
      drawPillButton(ctx, tab.box, "#6ac5ff", "#3a98f5", "#236fc2", INK, 16, 3);
      label(ctx, CATEGORY_LABELS[tab.filter], tab.box.x + tab.box.w / 2, tab.box.y + tab.box.h / 2 - 1, 24, "#ffffff");
    } else {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, tab.box.x, tab.box.y, tab.box.w, tab.box.h, 16);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#b9c9e8";
      ctx.stroke();
      ctx.restore();
      label(ctx, CATEGORY_LABELS[tab.filter], tab.box.x + tab.box.w / 2, tab.box.y + tab.box.h / 2, 23, MUTED);
    }
    if (hasUnclaimedInFilter(tab.filter, save)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tab.box.x + tab.box.w - 8, tab.box.y + 8, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#ff4757";
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Spacious achievement cards (zero 9-slice distortion, zero text collision)
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / layout.pageSize));
  const page = Math.min(view.page, pages - 1);
  const slice = items.slice(page * layout.pageSize, (page + 1) * layout.pageSize);

  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    const card = cardBox(layout, i);
    const unlocked = save.unlocked[def.id] !== undefined;
    const claimed = Boolean(save.claimed[def.id]);
    const ready = unlocked && !claimed;
    const hiddenLocked = Boolean(def.hidden) && !unlocked;

    ctx.save();
    // Subtle bottom shadow bevel
    ctx.fillStyle = ready ? "rgba(235,163,16,0.22)" : "rgba(23,28,68,0.08)";
    roundRect(ctx, card.x, card.y + 4, card.w, card.h, 22);
    ctx.fill();

    // Card surface
    ctx.fillStyle = ready ? "#fffbeb" : unlocked ? "#ffffff" : "#f2f6fd";
    roundRect(ctx, card.x, card.y, card.w, card.h, 22);
    ctx.fill();
    ctx.lineWidth = ready ? 3.5 : 2.5;
    ctx.strokeStyle = ready ? "#eba310" : unlocked ? "#9ec4ea" : "#c7d4eb";
    ctx.stroke();
    ctx.restore();

    // Left badge crest
    drawBadgeIcon(ctx, def, card.x + 62, card.y + card.h / 2 - (unlocked ? 4 : 0), unlocked, hiddenLocked);

    // Middle 3-row info block with generous vertical rhythm
    const tx = card.x + 118;
    const titleY = card.y + card.h * 0.25;
    const descY = card.y + card.h * 0.52;
    const barY = card.y + card.h * 0.78;
    const title = hiddenLocked ? "???" : def.title;
    const desc = hiddenLocked ? "达成隐藏条件后揭晓" : def.desc;

    label(ctx, title, tx, titleY, 27, unlocked ? INK : "#5b698a", "left", 376);
    label(ctx, desc, tx, descY, 21, MUTED, "left", 384);

    // Progress bar + text
    const prog = achievementProgress(def, save, snapshot);
    const ratio = hiddenLocked ? 0 : Math.max(0, Math.min(1, prog.target > 0 ? prog.current / prog.target : 0));
    const pBarW = 228;
    const pBarH = 16;
    ctx.save();
    ctx.fillStyle = "#dde7f7";
    roundRect(ctx, tx, barY - pBarH / 2, pBarW, pBarH, 8);
    ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = unlocked ? "#44c27d" : "#5aa8ff";
      roundRect(ctx, tx, barY - pBarH / 2, Math.max(16, pBarW * ratio), pBarH, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      roundRect(ctx, tx + 3, barY - pBarH / 2 + 2, Math.max(10, pBarW * ratio - 6), 5, 3);
      ctx.fill();
    }
    ctx.restore();
    label(
      ctx,
      hiddenLocked ? "隐藏" : prog.label,
      tx + pBarW + 14, barY, 19, unlocked ? "#238a53" : SUBTLE, "left", 148,
    );

    // Right reward / claim pill
    const act = claimBox(card);
    if (ready) {
      drawPillButton(ctx, act, "#ffe46b", "#ffb92c", "#d68400", INK, 18, 3);
      label(ctx, `领 +${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2 - 1, 23, INK, "center", act.w - 14);
    } else if (claimed) {
      ctx.save();
      ctx.fillStyle = "#e3f8ec";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 16);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#79ce9e";
      ctx.stroke();
      ctx.restore();
      label(ctx, "✓ 已领取", act.x + act.w / 2, act.y + act.h / 2, 22, "#228550");
    } else {
      ctx.save();
      ctx.fillStyle = "#e6eefb";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 16);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#c2d0e8";
      ctx.stroke();
      ctx.restore();
      label(ctx, `+${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2, 22, SUBTLE);
    }
  }

  // 7. Bottom footer bar: pagination + claim all
  if (page > 0) {
    drawPillButton(ctx, prev, "#eef3ff", "#d4e0fa", "#a8bae3", INK, 18, 3);
    label(ctx, "‹", prev.x + prev.w / 2, prev.y + prev.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#e7eef9";
    roundRect(ctx, prev.x, prev.y + 4, prev.w, prev.h - 8, 16);
    ctx.fill();
    ctx.restore();
    label(ctx, "‹", prev.x + prev.w / 2, prev.y + prev.h / 2 - 1, 32, "#aebbd4");
  }
  label(ctx, `${page + 1} / ${pages}`, pageCenterX, prev.y + prev.h / 2, 26, INK);
  if (page < pages - 1) {
    drawPillButton(ctx, next, "#eef3ff", "#d4e0fa", "#a8bae3", INK, 18, 3);
    label(ctx, "›", next.x + next.w / 2, next.y + next.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#e7eef9";
    roundRect(ctx, next.x, next.y + 4, next.w, next.h - 8, 16);
    ctx.fill();
    ctx.restore();
    label(ctx, "›", next.x + next.w / 2, next.y + next.h / 2 - 1, 32, "#aebbd4");
  }

  const readySum = unclaimedRewardSum(save);
  if (readySum > 0) {
    drawPillButton(ctx, claimAll, "#ffe46b", "#ffb92c", "#d68400", INK, 20, 3);
    label(ctx, `全部领取 (+${readySum}★)`, claimAll.x + claimAll.w / 2, claimAll.y + claimAll.h / 2 - 1, 26, INK, "center", claimAll.w - 18);
  } else {
    ctx.save();
    ctx.fillStyle = "#e6eefb";
    roundRect(ctx, claimAll.x, claimAll.y + 4, claimAll.w, claimAll.h - 8, 18);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#c5d3ea";
    ctx.stroke();
    ctx.restore();
    label(
      ctx,
      view.notice ?? (unlockedTotal >= ACHIEVEMENTS.length ? "全部成就已达成！" : `已达成 ${unlockedTotal} / ${ACHIEVEMENTS.length} · 继续探索`),
      claimAll.x + claimAll.w / 2, claimAll.y + claimAll.h / 2, 22, MUTED, "center", claimAll.w - 20,
    );
  }
}
