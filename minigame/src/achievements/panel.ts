// M3.12 Achievement Hall full-screen UI & hit-testing (lives in subpkg_achievements).
// Native palette sampled from atlas_ui.png: ivory-to-ice panel, periwinkle secondary, sky-cyan primary, pastel butter gold.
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
const INK = "#1b2250";
const MUTED = "#55608a";
const SUBTLE = "#7c87ad";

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

  const pad = 26;
  const innerX = frame.x + pad;
  const innerW = frame.w - pad * 2;
  const headerY = frame.y + 52;
  const back: Box = { x: innerX, y: frame.y + 24, w: 120, h: 54 };
  const summaryY = frame.y + 104;

  // Two roomy rows of category pills (4 on row 1, 3 on row 2)
  const tabH = 48;
  const tabGapX = 12;
  const tabGapY = 10;
  const tabRow1Y = frame.y + 136;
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
  const pad = 26;
  return {
    x: layout.frame.x + pad,
    y: layout.listTop + index * (layout.cardH + layout.cardGap),
    w: layout.frame.w - pad * 2,
    h: layout.cardH,
  };
}

function claimBox(card: Box): Box {
  const h = Math.min(66, card.h - 36);
  return { x: card.x + card.w - 164, y: card.y + (card.h - h) / 2, w: 146, h };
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
  radius = 22,
  lineWidth = 3,
) {
  ctx.save();
  ctx.fillStyle = lipColor;
  roundRect(ctx, box.x, box.y + 3, box.w, box.h - 1, radius);
  ctx.fill();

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

  // Gloss highlight bubble matching atlas_ui.png buttons
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  roundRect(ctx, box.x + 12, box.y + 4, box.w - 24, Math.max(7, (box.h - 10) * 0.34), Math.max(6, radius - 8));
  ctx.fill();

  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeColor;
  roundRect(ctx, box.x, box.y, box.w, box.h - 2, radius);
  ctx.stroke();
  ctx.restore();
}

function drawNativeFrame(ctx: CanvasRenderingContext2D, frame: Box) {
  ctx.save();
  // Soft lavender drop shadow
  ctx.fillStyle = "rgba(27,34,80,0.16)";
  roundRect(ctx, frame.x, frame.y + 7, frame.w, frame.h, 36);
  ctx.fill();

  // Native atlas_ui.png double rim: soft sky-periwinkle outer ring + warm ivory-to-ice inner surface
  const rimGrad = ctx.createLinearGradient ? ctx.createLinearGradient(0, frame.y, 0, frame.y + frame.h) : null;
  if (rimGrad) {
    rimGrad.addColorStop(0, "#b9dbfb");
    rimGrad.addColorStop(0.55, "#b7cef8");
    rimGrad.addColorStop(1, "#c2c6f6");
    ctx.fillStyle = rimGrad;
  } else {
    ctx.fillStyle = "#b7cef8";
  }
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 36);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Inner cream-to-ice surface (matches ui_panel inside atlas_ui.png)
  const inset = 10;
  const innerGrad = ctx.createLinearGradient ? ctx.createLinearGradient(0, frame.y + inset, 0, frame.y + frame.h - inset) : null;
  if (innerGrad) {
    innerGrad.addColorStop(0, "#fffdf7");
    innerGrad.addColorStop(0.45, "#f5f7ff");
    innerGrad.addColorStop(1, "#e5edff");
    ctx.fillStyle = innerGrad;
  } else {
    ctx.fillStyle = "#f7f9ff";
  }
  roundRect(ctx, frame.x + inset, frame.y + inset, frame.w - inset * 2, frame.h - inset * 2, 28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#95b2e8";
  ctx.stroke();
  ctx.restore();
}

function drawBadgeIcon(ctx: CanvasRenderingContext2D, def: AchievementDef, cx: number, cy: number,
                       unlocked: boolean, hiddenLocked: boolean) {
  ctx.save();
  if (unlocked) {
    ctx.fillStyle = "#ff9ea8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy + 20);
    ctx.lineTo(cx - 24, cy + 43);
    ctx.lineTo(cx - 12, cy + 37);
    ctx.lineTo(cx - 4, cy + 44);
    ctx.lineTo(cx - 2, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 17, cy + 20);
    ctx.lineTo(cx + 24, cy + 43);
    ctx.lineTo(cx + 12, cy + 37);
    ctx.lineTo(cx + 4, cy + 44);
    ctx.lineTo(cx + 2, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.fillStyle = unlocked ? "#fff5c8" : "#e7eaf9";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unlocked ? INK : "#9aa4c9";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 29, 0, Math.PI * 2);
  ctx.fillStyle = unlocked ? def.accent : "#d5daf0";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = unlocked ? "rgba(27,34,80,0.28)" : "rgba(124,135,173,0.28)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx - 8, cy - 10, 11, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.34)";
  ctx.fill();

  if (hiddenLocked) {
    label(ctx, "?", cx, cy + 2, 34, "#747fa6");
    ctx.restore();
    return;
  }

  ctx.fillStyle = unlocked ? "#fffdf0" : "#a7b0cf";
  ctx.strokeStyle = unlocked ? INK : "#818bb0";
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
      ctx.fillStyle = unlocked ? INK : "#818bb0";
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

  // 1. Native atlas_ui.png double-rimmed ivory-to-lavender main container (sits on the real game sky!)
  drawNativeFrame(ctx, frame);

  // 2. Header row: Periwinkle Back button | Title | Soft butter-gold star balance pill
  drawPillButton(ctx, back, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 22, 3);
  label(ctx, "‹ 返回", back.x + back.w / 2, back.y + back.h / 2 - 1, 25, INK);

  label(ctx, "成就殿堂", frame.x + frame.w / 2 - 18, headerY, 38, INK);

  const coinBox: Box = { x: frame.x + frame.w - 26 - 192, y: frame.y + 26, w: 192, h: 48 };
  ctx.save();
  ctx.fillStyle = "#fff8df";
  roundRect(ctx, coinBox.x, coinBox.y, coinBox.w, coinBox.h, 24);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "#e6b446";
  ctx.stroke();
  ctx.restore();
  art.sprite(ctx, "ui_icon_medal", coinBox.x + 28, coinBox.y + coinBox.h / 2, 36);
  label(ctx, String(balance), coinBox.x + 54, coinBox.y + coinBox.h / 2 + 1, 26, INK, "left", coinBox.w - 66);

  // 3. Soft lavender summary progress strip
  const unlockedTotal = Object.keys(save.unlocked).length;
  const readyCount = unclaimedCount(save);
  const sumBox: Box = { x: frame.x + 26, y: summaryY - 17, w: frame.w - 52, h: 36 };
  ctx.save();
  ctx.fillStyle = "#ebefff";
  roundRect(ctx, sumBox.x, sumBox.y, sumBox.w, sumBox.h, 18);
  ctx.fill();
  const ratioAll = ACHIEVEMENTS.length > 0 ? unlockedTotal / ACHIEVEMENTS.length : 0;
  const barX = sumBox.x + 108;
  const barW = sumBox.w - 268;
  ctx.fillStyle = "#d5dcf8";
  roundRect(ctx, barX, sumBox.y + 10, barW, 16, 8);
  ctx.fill();
  if (ratioAll > 0) {
    ctx.fillStyle = "#ffc74d";
    roundRect(ctx, barX, sumBox.y + 10, Math.max(16, barW * ratioAll), 16, 8);
    ctx.fill();
  }
  ctx.restore();
  label(ctx, "总进度", sumBox.x + 54, summaryY + 1, 20, MUTED);
  label(
    ctx,
    readyCount > 0 ? `${unlockedTotal}/${ACHIEVEMENTS.length} · 待领 ${readyCount}` : `${unlockedTotal} / ${ACHIEVEMENTS.length}`,
    sumBox.x + sumBox.w - 16, summaryY + 1, 20, readyCount > 0 ? "#c67a10" : INK, "right",
  );

  // 4. Two-row roomy category tabs (sky-cyan active + lavender-white inactive matching ui_btn_primary/secondary)
  for (const tab of tabs) {
    const active = view.filter === tab.filter;
    if (active) {
      drawPillButton(ctx, tab.box, "#88e7ff", "#49c3ff", "#2a9ce0", INK, 20, 3);
      label(ctx, CATEGORY_LABELS[tab.filter], tab.box.x + tab.box.w / 2, tab.box.y + tab.box.h / 2 - 1, 24, INK);
    } else {
      drawPillButton(ctx, tab.box, "#eef0ff", "#d4d9fb", "#b3b9ea", "#5b6696", 20, 2.4);
      label(ctx, CATEGORY_LABELS[tab.filter], tab.box.x + tab.box.w / 2, tab.box.y + tab.box.h / 2 - 1, 23, MUTED);
    }
    if (hasUnclaimedInFilter(tab.filter, save)) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tab.box.x + tab.box.w - 8, tab.box.y + 8, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#ff5c72";
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Spacious warm-ivory & periwinkle achievement cards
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
    ctx.fillStyle = ready ? "rgba(232,174,52,0.2)" : "rgba(124,136,204,0.14)";
    roundRect(ctx, card.x, card.y + 4, card.w, card.h, 24);
    ctx.fill();

    ctx.fillStyle = ready ? "#fffbe9" : unlocked ? "#fffdf9" : "#f4f6fd";
    roundRect(ctx, card.x, card.y, card.w, card.h, 24);
    ctx.fill();
    ctx.lineWidth = ready ? 3.2 : 2.4;
    ctx.strokeStyle = ready ? "#e8ae32" : unlocked ? "#b2c7f2" : "#ccd3ee";
    ctx.stroke();
    ctx.restore();

    drawBadgeIcon(ctx, def, card.x + 60, card.y + card.h / 2 - (unlocked ? 4 : 0), unlocked, hiddenLocked);

    const tx = card.x + 116;
    const titleY = card.y + card.h * 0.25;
    const descY = card.y + card.h * 0.52;
    const barY = card.y + card.h * 0.78;
    const title = hiddenLocked ? "???" : def.title;
    const desc = hiddenLocked ? "达成隐藏条件后揭晓" : def.desc;

    label(ctx, title, tx, titleY, 27, unlocked ? INK : "#636f96", "left", 374);
    label(ctx, desc, tx, descY, 21, MUTED, "left", 382);

    const prog = achievementProgress(def, save, snapshot);
    const ratio = hiddenLocked ? 0 : Math.max(0, Math.min(1, prog.target > 0 ? prog.current / prog.target : 0));
    const pBarW = 224;
    const pBarH = 16;
    ctx.save();
    ctx.fillStyle = "#e2e7f8";
    roundRect(ctx, tx, barY - pBarH / 2, pBarW, pBarH, 8);
    ctx.fill();
    if (ratio > 0) {
      ctx.fillStyle = unlocked ? "#58cf93" : "#5ac4ff";
      roundRect(ctx, tx, barY - pBarH / 2, Math.max(16, pBarW * ratio), pBarH, 8);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.38)";
      roundRect(ctx, tx + 3, barY - pBarH / 2 + 2, Math.max(10, pBarW * ratio - 6), 5, 3);
      ctx.fill();
    }
    ctx.restore();
    label(
      ctx,
      hiddenLocked ? "隐藏" : prog.label,
      tx + pBarW + 14, barY, 19, unlocked ? "#2c8a5e" : SUBTLE, "left", 146,
    );

    const act = claimBox(card);
    if (ready) {
      drawPillButton(ctx, act, "#fff192", "#ffc547", "#de9424", INK, 20, 3);
      label(ctx, `领 +${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2 - 1, 23, INK, "center", act.w - 14);
    } else if (claimed) {
      ctx.save();
      ctx.fillStyle = "#e3f8ee";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 18);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#76cca0";
      ctx.stroke();
      ctx.restore();
      label(ctx, "✓ 已领取", act.x + act.w / 2, act.y + act.h / 2, 22, "#267d57");
    } else {
      ctx.save();
      ctx.fillStyle = "#ebeffb";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 18);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#c7cfe9";
      ctx.stroke();
      ctx.restore();
      label(ctx, `+${def.reward}★`, act.x + act.w / 2, act.y + act.h / 2, 22, SUBTLE);
    }
  }

  // 6. Footer pagination (periwinkle pills) + pastel butter-gold Claim All
  if (page > 0) {
    drawPillButton(ctx, prev, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 20, 3);
    label(ctx, "‹", prev.x + prev.w / 2, prev.y + prev.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#ebeffb";
    roundRect(ctx, prev.x, prev.y + 4, prev.w, prev.h - 8, 18);
    ctx.fill();
    ctx.restore();
    label(ctx, "‹", prev.x + prev.w / 2, prev.y + prev.h / 2 - 1, 32, "#b5bdd9");
  }
  label(ctx, `${page + 1} / ${pages}`, pageCenterX, prev.y + prev.h / 2, 26, INK);
  if (page < pages - 1) {
    drawPillButton(ctx, next, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 20, 3);
    label(ctx, "›", next.x + next.w / 2, next.y + next.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#ebeffb";
    roundRect(ctx, next.x, next.y + 4, next.w, next.h - 8, 18);
    ctx.fill();
    ctx.restore();
    label(ctx, "›", next.x + next.w / 2, next.y + next.h / 2 - 1, 32, "#b5bdd9");
  }

  const readySum = unclaimedRewardSum(save);
  if (readySum > 0) {
    drawPillButton(ctx, claimAll, "#fff192", "#ffc547", "#de9424", INK, 22, 3);
    label(ctx, `全部领取 (+${readySum}★)`, claimAll.x + claimAll.w / 2, claimAll.y + claimAll.h / 2 - 1, 26, INK, "center", claimAll.w - 18);
  } else {
    ctx.save();
    ctx.fillStyle = "#ebeffb";
    roundRect(ctx, claimAll.x, claimAll.y + 4, claimAll.w, claimAll.h - 8, 20);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#c9d1ec";
    ctx.stroke();
    ctx.restore();
    label(
      ctx,
      view.notice ?? (unlockedTotal >= ACHIEVEMENTS.length ? "全部成就已达成！" : `已达成 ${unlockedTotal} / ${ACHIEVEMENTS.length} · 继续探索`),
      claimAll.x + claimAll.w / 2, claimAll.y + claimAll.h / 2, 22, MUTED, "center", claimAll.w - 20,
    );
  }
}
