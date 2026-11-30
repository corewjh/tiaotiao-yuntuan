"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/achievements/index.ts
var index_exports = {};
__export(index_exports, {
  ACHIEVEMENTS: () => ACHIEVEMENTS,
  ACHIEVEMENT_BY_ID: () => ACHIEVEMENT_BY_ID,
  ACHIEVEMENT_TUNING: () => ACHIEVEMENT_TUNING,
  AchievementToastQueue: () => AchievementToastQueue,
  CATEGORY_LABELS: () => CATEGORY_LABELS,
  FILTER_ORDER: () => FILTER_ORDER,
  PAID_SKIN_IDS: () => PAID_SKIN_IDS,
  achievementProgress: () => achievementProgress,
  backfillAchievements: () => backfillAchievements,
  claimAchievement: () => claimAchievement,
  claimAllAchievements: () => claimAllAchievements,
  createAchievementPack: () => createAchievementPack,
  drawPanel: () => drawPanel,
  evaluateAchievements: () => evaluateAchievements,
  filteredAchievements: () => filteredAchievements,
  panelActionAt: () => panelActionAt,
  restoreAchievements: () => restoreAchievements,
  totalPagesFor: () => totalPagesFor,
  unclaimedCount: () => unclaimedCount
});
module.exports = __toCommonJS(index_exports);

// minigame/src/achievements/catalog.ts
var ACHIEVEMENT_TUNING = {
  endlessMeters: [300, 1e3, 2e3, 3600],
  crownsMid: 36,
  crownsFull: 72,
  singleRunStars: 60,
  toastHoldMs: 2600,
  toastSlideMs: 220,
  toastGapMs: 260
};
var MAINLINE_BOSS_LEVEL_IDS = [3, 6, 9, 12, 15, 18, 21, 24];
var MAINLINE_TOTAL_LEVELS = 24;
var PAID_SKIN_IDS = ["palette-white", "palette-pink", "palette-lazy", "palette-egg"];
var CATEGORY_LABELS = {
  all: "\u5168\u90E8",
  main: "\u4E3B\u7EBF",
  boss: "Boss",
  endless: "\u65E0\u5C3D",
  collect: "\u6536\u96C6",
  side: "\u5916\u4F20",
  hidden: "\u9690\u85CF"
};
var FILTER_ORDER = [
  "all",
  "main",
  "boss",
  "endless",
  "collect",
  "side",
  "hidden"
];
var ACHIEVEMENTS = [
  // 1. 主线探索 (4) — 1,200 stars
  {
    id: "main_first_clear",
    category: "main",
    title: "\u521D\u767B\u4E91\u7AEF",
    desc: "\u901A\u5173\u7B2C 1-1 \u5173",
    reward: 150,
    target: 1,
    icon: "flag",
    accent: "#69c7ff"
  },
  {
    id: "main_midway",
    category: "main",
    title: "\u534A\u7A0B\u4E91\u65C5",
    desc: "\u901A\u5173\u7B2C 4-3 \u5173",
    reward: 250,
    target: 1,
    icon: "flag",
    accent: "#6fd7a8"
  },
  {
    id: "main_all_clear",
    category: "main",
    title: "\u5929\u7A7A\u5C9B\u91CD\u9022",
    desc: "\u901A\u5173\u5168\u90E8 24 \u5173\u4E3B\u7EBF",
    reward: 600,
    target: MAINLINE_TOTAL_LEVELS,
    unit: "\u5173",
    icon: "crown",
    accent: "#ffd25a"
  },
  {
    id: "main_three_crowns",
    category: "main",
    title: "\u5B8C\u7F8E\u4E00\u6B65",
    desc: "\u4EFB\u610F\u4E3B\u7EBF\u5173\u83B7\u5F97 3 \u9876\u738B\u51A0",
    reward: 200,
    target: 3,
    unit: "\u51A0",
    icon: "crown",
    accent: "#ffb85c"
  },
  // 2. Boss 挑战 (4) — 1,450 stars
  {
    id: "boss_first",
    category: "boss",
    title: "\u521D\u6B21\u8FCE\u6218",
    desc: "\u51FB\u8D25\u9996\u4E2A\u4E3B\u7EBF Boss",
    reward: 200,
    target: 1,
    icon: "boss",
    accent: "#ff8c9b"
  },
  {
    id: "boss_all",
    category: "boss",
    title: "\u5168\u80DC\u5927\u738B",
    desc: "\u51FB\u8D25\u5168\u90E8 8 \u4E2A\u4E3B\u7EBF Boss",
    reward: 500,
    target: MAINLINE_BOSS_LEVEL_IDS.length,
    unit: "\u4E2A",
    icon: "boss",
    accent: "#ff6f91"
  },
  {
    id: "boss_no_damage",
    category: "boss",
    title: "\u6BEB\u53D1\u65E0\u635F",
    desc: "\u65E0\u4F24\u901A\u5173\u4EFB\u610F\u4E3B\u7EBF Boss \u5173",
    reward: 400,
    target: 1,
    icon: "shield",
    accent: "#7ae5c3"
  },
  {
    id: "boss_three_crowns",
    category: "boss",
    title: "\u8F7B\u677E\u62FF\u634F",
    desc: "\u5355\u5C40 3 \u51A0\u901A\u5173\u4EFB\u610F\u4E3B\u7EBF Boss \u5173",
    reward: 350,
    target: 1,
    icon: "crown",
    accent: "#ffc857"
  },
  // 3. 无尽攀登 (4) — 1,500 stars
  {
    id: "endless_300",
    category: "endless",
    title: "\u521D\u63A2\u65E0\u5C3D",
    desc: "\u65E0\u5C3D\u6A21\u5F0F\u8FBE\u5230 300 \u7C73",
    reward: 200,
    target: ACHIEVEMENT_TUNING.endlessMeters[0],
    unit: "\u7C73",
    icon: "cloud",
    accent: "#7ecbff"
  },
  {
    id: "endless_1000",
    category: "endless",
    title: "\u4E91\u9704\u6F2B\u6B65",
    desc: "\u65E0\u5C3D\u6A21\u5F0F\u8FBE\u5230 1000 \u7C73",
    reward: 300,
    target: ACHIEVEMENT_TUNING.endlessMeters[1],
    unit: "\u7C73",
    icon: "cloud",
    accent: "#8cb4ff"
  },
  {
    id: "endless_2000",
    category: "endless",
    title: "\u5929\u9645\u65C5\u4EBA",
    desc: "\u65E0\u5C3D\u6A21\u5F0F\u8FBE\u5230 2000 \u7C73",
    reward: 400,
    target: ACHIEVEMENT_TUNING.endlessMeters[2],
    unit: "\u7C73",
    icon: "cloud",
    accent: "#b39dff"
  },
  {
    id: "endless_3600",
    category: "endless",
    title: "\u73AF\u6E38\u516B\u754C",
    desc: "\u65E0\u5C3D\u6A21\u5F0F\u8FBE\u5230 3600 \u7C73\uFF08\u516B\u4E16\u754C\u4E00\u8F6E\uFF09",
    reward: 600,
    target: ACHIEVEMENT_TUNING.endlessMeters[3],
    unit: "\u7C73",
    icon: "crown",
    accent: "#ffd25a"
  },
  // 4. 收集与皮肤 (4) — 1,300 stars
  {
    id: "collect_all_chars",
    category: "collect",
    title: "\u5168\u5458\u96C6\u7ED3",
    desc: "\u89E3\u9501\u5168\u90E8 4 \u4F4D\u4E3B\u89D2",
    reward: 300,
    target: 4,
    unit: "\u4F4D",
    icon: "star",
    accent: "#ff9eb8"
  },
  {
    id: "collect_first_skin",
    category: "collect",
    title: "\u7115\u7136\u4E00\u65B0",
    desc: "\u8D2D\u5165\u9996\u6B3E\u4EBA\u7269\u76AE\u80A4",
    reward: 200,
    target: 1,
    icon: "skin",
    accent: "#a898ff"
  },
  {
    id: "collect_crowns_36",
    category: "collect",
    title: "\u738B\u51A0\u6536\u85CF\u5BB6",
    desc: "\u4E3B\u7EBF\u7D2F\u8BA1\u83B7\u5F97 36 \u9876\u738B\u51A0",
    reward: 300,
    target: ACHIEVEMENT_TUNING.crownsMid,
    unit: "\u51A0",
    icon: "crown",
    accent: "#ffc45e"
  },
  {
    id: "collect_crowns_72",
    category: "collect",
    title: "\u6EE1\u51A0\u4F20\u8BF4",
    desc: "\u4E3B\u7EBF\u7D2F\u8BA1\u83B7\u5F97 72 \u9876\u738B\u51A0",
    reward: 500,
    target: ACHIEVEMENT_TUNING.crownsFull,
    unit: "\u51A0",
    icon: "crown",
    accent: "#ffd966"
  },
  // 5. 外传趣事 (4) — 1,100 stars
  {
    id: "side_1_clear",
    category: "side",
    title: "\u4E58\u98CE\u7834\u6D6A",
    desc: "\u901A\u5173\u5916\u4F20 1 \u96F7\u96E8\u4E91",
    reward: 300,
    target: 1,
    icon: "portal",
    accent: "#6eb8ff"
  },
  {
    id: "side_2_clear",
    category: "side",
    title: "\u98A0\u5012\u4E7E\u5764",
    desc: "\u901A\u5173\u5916\u4F20 2 \u7FFB\u4E91\u517D",
    reward: 300,
    target: 1,
    icon: "portal",
    accent: "#a28cff"
  },
  {
    id: "side_3_clear",
    category: "side",
    title: "\u7A7F\u8D8A\u661F\u95E8",
    desc: "\u901A\u5173\u5916\u4F20 3 \u95E8\u73AF\u517D",
    reward: 300,
    target: 1,
    icon: "portal",
    accent: "#62e2d8"
  },
  {
    id: "side_stars_60",
    category: "side",
    title: "\u661F\u5C18\u6536\u96C6\u8005",
    desc: "\u5355\u5C40\u5403\u5230\u81F3\u5C11 60 \u9897\u661F\u661F",
    reward: 200,
    target: ACHIEVEMENT_TUNING.singleRunStars,
    unit: "\u9897",
    icon: "star",
    accent: "#ffe074"
  },
  // 6. 隐藏成就 (2) — 500 stars
  {
    id: "hidden_no_damage_climb",
    category: "hidden",
    title: "\u96F6\u4F24\u98DE\u8DC3",
    desc: "\u65E0\u4F24\u901A\u5173\u4EFB\u610F\u4E3B\u7EBF\u6500\u767B\u5173",
    reward: 300,
    hidden: true,
    target: 1,
    icon: "shield",
    accent: "#7ae5c3"
  },
  {
    id: "hidden_skin_clear",
    category: "hidden",
    title: "\u76AE\u80A4\u521D\u4F53\u9A8C",
    desc: "\u88C5\u5907\u4EFB\u610F\u4ED8\u8D39\u76AE\u80A4\u901A\u5173\u4E00\u5173",
    reward: 200,
    hidden: true,
    target: 1,
    icon: "skin",
    accent: "#ff9ed0"
  }
];
var ACHIEVEMENT_BY_ID = Object.fromEntries(
  ACHIEVEMENTS.map((def) => [def.id, def])
);

// minigame/src/achievements/engine.ts
function cloneSave(save) {
  return {
    unlocked: { ...save.unlocked },
    claimed: { ...save.claimed },
    stats: save.stats ? { ...save.stats } : void 0
  };
}
function restoreAchievements(saved) {
  const unlocked = {};
  const claimed = {};
  let stats;
  if (saved && typeof saved === "object" && !Array.isArray(saved)) {
    const raw = saved;
    if (raw.unlocked && typeof raw.unlocked === "object") {
      for (const [id, at] of Object.entries(raw.unlocked)) {
        if (ACHIEVEMENT_BY_ID[id] && typeof at === "number" && Number.isFinite(at) && at >= 0) {
          unlocked[id] = Math.floor(at);
        }
      }
    }
    if (raw.claimed && typeof raw.claimed === "object") {
      for (const [id, flag] of Object.entries(raw.claimed)) {
        if (unlocked[id] !== void 0 && flag === true) claimed[id] = true;
      }
    }
    if (raw.stats && typeof raw.stats === "object") {
      const nextStats = {};
      for (const [k, v] of Object.entries(raw.stats)) {
        if (typeof v === "number" && Number.isFinite(v) && v >= 0) nextStats[k] = Math.floor(v);
      }
      if (Object.keys(nextStats).length) stats = nextStats;
    }
  }
  return stats ? { unlocked, claimed, stats } : { unlocked, claimed };
}
function mainClearedCount(snapshot) {
  var _a;
  let n = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) if ((_a = snapshot.progress[id]) == null ? void 0 : _a.cleared) n++;
  return n;
}
function mainCrownSum(snapshot) {
  var _a, _b;
  let n = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) n += (_b = (_a = snapshot.progress[id]) == null ? void 0 : _a.bestCrowns) != null ? _b : 0;
  return n;
}
function mainMaxCrowns(snapshot) {
  var _a, _b;
  let m = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) {
    const c = (_b = (_a = snapshot.progress[id]) == null ? void 0 : _a.bestCrowns) != null ? _b : 0;
    if (c > m) m = c;
  }
  return m;
}
function bossClearedCount(snapshot) {
  var _a;
  let n = 0;
  for (const id of MAINLINE_BOSS_LEVEL_IDS) if ((_a = snapshot.progress[id]) == null ? void 0 : _a.cleared) n++;
  return n;
}
function hasBossThreeCrowns(snapshot) {
  return MAINLINE_BOSS_LEVEL_IDS.some((id) => {
    var _a, _b;
    return ((_b = (_a = snapshot.progress[id]) == null ? void 0 : _a.bestCrowns) != null ? _b : 0) >= 3;
  });
}
function unlockedCharCount(snapshot) {
  let n = 0;
  for (let i = 0; i < 4; i++) if (snapshot.unlockedCharacters[i]) n++;
  return n;
}
function paidSkinCount(snapshot) {
  let n = 0;
  for (const id of PAID_SKIN_IDS) if (snapshot.shopOwned.includes(id)) n++;
  return n;
}
function sideCleared(snapshot, chapter, finalStageId) {
  var _a, _b;
  return Boolean((_b = (_a = snapshot.sideProgress[chapter]) == null ? void 0 : _a[finalStageId]) == null ? void 0 : _b.cleared);
}
function stateMetIds(snapshot, save, extraHeight = 0, extraMedals = 0) {
  var _a, _b, _c, _d, _e, _f;
  const met = /* @__PURE__ */ new Set();
  const bestHeight = Math.max((_b = (_a = snapshot.endlessBest) == null ? void 0 : _a.height) != null ? _b : 0, extraHeight);
  const maxMedals = Math.max((_d = (_c = save.stats) == null ? void 0 : _c.maxRunStars) != null ? _d : 0, extraMedals);
  if ((_e = snapshot.progress[1]) == null ? void 0 : _e.cleared) met.add("main_first_clear");
  if ((_f = snapshot.progress[12]) == null ? void 0 : _f.cleared) met.add("main_midway");
  if (mainClearedCount(snapshot) >= MAINLINE_TOTAL_LEVELS) met.add("main_all_clear");
  if (mainMaxCrowns(snapshot) >= 3) met.add("main_three_crowns");
  const bosses = bossClearedCount(snapshot);
  if (bosses >= 1) met.add("boss_first");
  if (bosses >= MAINLINE_BOSS_LEVEL_IDS.length) met.add("boss_all");
  if (hasBossThreeCrowns(snapshot)) met.add("boss_three_crowns");
  const [m0, m1, m2, m3] = ACHIEVEMENT_TUNING.endlessMeters;
  if (bestHeight >= m0) met.add("endless_300");
  if (bestHeight >= m1) met.add("endless_1000");
  if (bestHeight >= m2) met.add("endless_2000");
  if (bestHeight >= m3) met.add("endless_3600");
  if (unlockedCharCount(snapshot) >= 4) met.add("collect_all_chars");
  if (paidSkinCount(snapshot) >= 1) met.add("collect_first_skin");
  const crowns = mainCrownSum(snapshot);
  if (crowns >= ACHIEVEMENT_TUNING.crownsMid) met.add("collect_crowns_36");
  if (crowns >= ACHIEVEMENT_TUNING.crownsFull) met.add("collect_crowns_72");
  if (sideCleared(snapshot, 1, 104)) met.add("side_1_clear");
  if (sideCleared(snapshot, 2, 204)) met.add("side_2_clear");
  if (sideCleared(snapshot, 3, 304)) met.add("side_3_clear");
  if (maxMedals >= ACHIEVEMENT_TUNING.singleRunStars) met.add("side_stars_60");
  return met;
}
function applyUnlocks(save, ids, now) {
  let next = null;
  const newlyUnlocked = [];
  for (const id of ids) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def || save.unlocked[id] !== void 0) continue;
    if (!next) next = cloneSave(save);
    if (next.unlocked[id] !== void 0) continue;
    next.unlocked[id] = now;
    newlyUnlocked.push(def);
  }
  return next ? { save: next, changed: true, newlyUnlocked } : { save, changed: false, newlyUnlocked };
}
function backfillAchievements(save, snapshot, now = Date.now()) {
  return applyUnlocks(save, stateMetIds(snapshot, save), now);
}
function evaluateAchievements(save, snapshot, event, now = Date.now()) {
  var _a, _b, _c;
  let working = save;
  let statChanged = false;
  const extraHeight = event.type === "endless" ? event.height : 0;
  const extraMedals = event.type === "clear" || event.type === "endless" || event.type === "medals" ? event.medals : 0;
  if (extraMedals > ((_b = (_a = working.stats) == null ? void 0 : _a.maxRunStars) != null ? _b : 0)) {
    working = cloneSave(working);
    working.stats = { ...(_c = working.stats) != null ? _c : {}, maxRunStars: Math.floor(extraMedals) };
    statChanged = true;
  }
  const met = stateMetIds(snapshot, working, extraHeight, extraMedals);
  if (event.type === "clear") {
    if (!event.isSide && event.isBoss && !event.damaged) met.add("boss_no_damage");
    if (!event.isSide && event.isBoss && event.crowns >= 3) met.add("boss_three_crowns");
    if (!event.isSide && !event.isBoss && !event.damaged) met.add("hidden_no_damage_climb");
    if (event.paidSkin) met.add("hidden_skin_clear");
  }
  const res = applyUnlocks(working, met, now);
  return { save: res.save, changed: res.changed || statChanged, newlyUnlocked: res.newlyUnlocked };
}
function unclaimedCount(save) {
  let count = 0;
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id]) count++;
  }
  return count;
}
function claimAchievement(save, id) {
  const def = ACHIEVEMENT_BY_ID[id];
  if (!def || save.unlocked[id] === void 0 || save.claimed[id]) return null;
  const next = cloneSave(save);
  next.claimed[id] = true;
  return { save: next, reward: def.reward, ids: [id] };
}
function claimAllAchievements(save) {
  let reward = 0;
  const ids = [];
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id]) {
      reward += def.reward;
      ids.push(def.id);
    }
  }
  if (!ids.length) return null;
  const next = cloneSave(save);
  for (const id of ids) next.claimed[id] = true;
  return { save: next, reward, ids };
}
function achievementProgress(def, save, snapshot) {
  var _a, _b, _c, _d;
  const unlocked = save.unlocked[def.id] !== void 0;
  if (unlocked) return { current: def.target, target: def.target, label: "\u5DF2\u8FBE\u6210" };
  let current = 0;
  switch (def.id) {
    case "main_all_clear":
      current = mainClearedCount(snapshot);
      break;
    case "main_three_crowns":
      current = mainMaxCrowns(snapshot);
      break;
    case "boss_first":
    case "boss_all":
      current = bossClearedCount(snapshot);
      break;
    case "endless_300":
    case "endless_1000":
    case "endless_2000":
    case "endless_3600":
      current = (_b = (_a = snapshot.endlessBest) == null ? void 0 : _a.height) != null ? _b : 0;
      break;
    case "collect_all_chars":
      current = unlockedCharCount(snapshot);
      break;
    case "collect_first_skin":
      current = paidSkinCount(snapshot);
      break;
    case "collect_crowns_36":
    case "collect_crowns_72":
      current = mainCrownSum(snapshot);
      break;
    case "side_stars_60":
      current = (_d = (_c = save.stats) == null ? void 0 : _c.maxRunStars) != null ? _d : 0;
      break;
    default:
      current = 0;
      break;
  }
  const clamped = Math.min(def.target, current);
  if (def.target <= 1) return { current: clamped, target: def.target, label: "\u672A\u8FBE\u6210" };
  return { current: clamped, target: def.target, label: `${clamped} / ${def.target}${def.unit ? ` ${def.unit}` : ""}` };
}

// minigame/src/achievements/panel.ts
var PAGE_SIZE = 4;
var PANEL = { x: 54, y: 99, w: 660, h: 833 };
var BACK = { x: 78, y: 122, w: 112, h: 52 };
var PREV = { x: 76, y: 842, w: 84, h: 58 };
var NEXT = { x: 248, y: 842, w: 84, h: 58 };
var CLAIM_ALL = { x: 356, y: 842, w: 336, h: 58 };
var INK = "#171c44";
var MUTED = "#495678";
function inside(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
function tabBox(index) {
  const w = 82;
  const gap = 8;
  const startX = 72;
  return { x: startX + index * (w + gap), y: 188, w, h: 44 };
}
function cardBox(index) {
  return { x: 76, y: 246 + index * 146, w: 616, h: 134 };
}
function claimBox(card) {
  return { x: card.x + card.w - 154, y: card.y + 36, w: 138, h: 62 };
}
function roundRect(ctx, x, y, w, h, r) {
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
function label(ctx, value, x, y, size, color = INK, align = "center", maxWidth) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (maxWidth !== void 0) ctx.fillText(value, x, y, maxWidth);
  else ctx.fillText(value, x, y);
  ctx.restore();
}
function filteredAchievements(filter, save) {
  const base = filter === "all" ? [...ACHIEVEMENTS] : ACHIEVEMENTS.filter((d) => d.category === filter);
  return base.sort((a, b) => {
    const rank = (d) => {
      const u = save.unlocked[d.id] !== void 0;
      if (u && !save.claimed[d.id]) return 0;
      if (!u) return 1;
      return 2;
    };
    return rank(a) - rank(b);
  });
}
function totalPagesFor(filter, save) {
  return Math.max(1, Math.ceil(filteredAchievements(filter, save).length / PAGE_SIZE));
}
function hasUnclaimedInFilter(filter, save) {
  for (const def of ACHIEVEMENTS) {
    if (filter !== "all" && def.category !== filter) continue;
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id]) return true;
  }
  return false;
}
function unclaimedRewardSum(save) {
  let sum = 0;
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id]) sum += def.reward;
  }
  return sum;
}
function panelActionAt(view, save, x, y) {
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
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id] && inside(claimBox(cardBox(i)), x, y)) {
      return { type: "claim", id: def.id };
    }
  }
  return void 0;
}
function drawBadgeIcon(ctx, def, cx, cy, unlocked, hiddenLocked) {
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
function drawPanel(ctx, art, view, save, snapshot, balance) {
  var _a;
  art.panel(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  art.panel(ctx, BACK.x, BACK.y, BACK.w, BACK.h, "ui_btn_secondary");
  label(ctx, "\u8FD4\u56DE", BACK.x + BACK.w / 2, BACK.y + BACK.h / 2, 24);
  const unlockedTotal = Object.keys(save.unlocked).length;
  label(ctx, "\u6210\u5C31", 336, 148, 40);
  label(ctx, `${unlockedTotal}/${ACHIEVEMENTS.length}`, 424, 150, 22, MUTED);
  art.sprite(ctx, "ui_icon_medal", 522, 148, 40);
  label(ctx, String(balance), 548, 150, 27, INK, "left", 142);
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
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(view.page, pages - 1);
  const slice = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    const card = cardBox(i);
    const unlocked = save.unlocked[def.id] !== void 0;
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
    const desc = hiddenLocked ? "\u8FBE\u6210\u9690\u85CF\u6761\u4EF6\u540E\u63ED\u6653" : def.desc;
    label(ctx, title, tx, card.y + 34, 26, unlocked ? INK : MUTED, "left", 336);
    label(ctx, desc, tx, card.y + 69, 20, MUTED, "left", 342);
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
    label(ctx, hiddenLocked ? "\u9690\u85CF" : prog.label, tx + 214, card.y + 104, 18, unlocked ? "#2c8a57" : MUTED, "left", 132);
    const act = claimBox(card);
    if (unlocked && !claimed) {
      art.panel(ctx, act.x, act.y, act.w, act.h, "ui_btn_primary");
      label(ctx, `\u9886 +${def.reward}\u2605`, act.x + act.w / 2, act.y + act.h / 2, 22, INK, "center", act.w - 12);
    } else if (claimed) {
      ctx.save();
      ctx.fillStyle = "#e1f6ea";
      roundRect(ctx, act.x, act.y + 8, act.w, act.h - 16, 14);
      ctx.fill();
      ctx.restore();
      label(ctx, "\u2713 \u5DF2\u9886\u53D6", act.x + act.w / 2, act.y + act.h / 2, 21, "#2c8a57");
    } else {
      ctx.save();
      ctx.fillStyle = "#e8eef8";
      roundRect(ctx, act.x, act.y + 8, act.w, act.h - 16, 14);
      ctx.fill();
      ctx.restore();
      label(ctx, `+${def.reward}\u2605`, act.x + act.w / 2, act.y + act.h / 2, 21, MUTED);
    }
  }
  if (page > 0) {
    art.panel(ctx, PREV.x, PREV.y, PREV.w, PREV.h, "ui_btn_secondary");
    label(ctx, "\u2039", PREV.x + PREV.w / 2, PREV.y + PREV.h / 2, 32);
  }
  label(ctx, `${page + 1} / ${pages}`, 204, PREV.y + PREV.h / 2, 25, MUTED);
  if (page < pages - 1) {
    art.panel(ctx, NEXT.x, NEXT.y, NEXT.w, NEXT.h, "ui_btn_secondary");
    label(ctx, "\u203A", NEXT.x + NEXT.w / 2, NEXT.y + NEXT.h / 2, 32);
  }
  const readySum = unclaimedRewardSum(save);
  if (readySum > 0) {
    art.panel(ctx, CLAIM_ALL.x, CLAIM_ALL.y, CLAIM_ALL.w, CLAIM_ALL.h, "ui_btn_primary");
    label(ctx, `\u5168\u90E8\u9886\u53D6 (+${readySum}\u2605)`, CLAIM_ALL.x + CLAIM_ALL.w / 2, CLAIM_ALL.y + CLAIM_ALL.h / 2, 25, INK, "center", CLAIM_ALL.w - 18);
  } else {
    ctx.save();
    ctx.fillStyle = "#e8eef8";
    roundRect(ctx, CLAIM_ALL.x, CLAIM_ALL.y + 4, CLAIM_ALL.w, CLAIM_ALL.h - 8, 16);
    ctx.fill();
    ctx.restore();
    label(ctx, (_a = view.notice) != null ? _a : `\u5DF2\u8FBE\u6210 ${unlockedTotal} / ${ACHIEVEMENTS.length}`, CLAIM_ALL.x + CLAIM_ALL.w / 2, CLAIM_ALL.y + CLAIM_ALL.h / 2, 22, MUTED, "center", CLAIM_ALL.w - 18);
  }
}

// minigame/src/achievements/toast.ts
var DESIGN_WIDTH = 768;
var TOAST_W = 532;
var TOAST_H = 78;
function roundRect2(ctx, x, y, w, h, r) {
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
function drawMiniStar(ctx, cx, cy, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 === 0 ? r : r * 0.48;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#171c44";
  ctx.stroke();
}
var AchievementToastQueue = class {
  constructor() {
    this.queue = [];
    this.active = null;
    this.gapMs = 0;
  }
  enqueue(defs) {
    var _a;
    for (const def of defs) {
      if (((_a = this.active) == null ? void 0 : _a.def.id) === def.id || this.queue.some((item) => item.id === def.id)) continue;
      this.queue.push(def);
    }
    if (!this.active && this.gapMs <= 0 && this.queue.length) {
      this.active = { def: this.queue.shift(), elapsed: 0 };
    }
  }
  advance(elapsedMs) {
    if (elapsedMs <= 0) return;
    const total = ACHIEVEMENT_TUNING.toastSlideMs * 2 + ACHIEVEMENT_TUNING.toastHoldMs;
    if (this.active) {
      this.active.elapsed += elapsedMs;
      if (this.active.elapsed >= total) {
        this.active = null;
        this.gapMs = ACHIEVEMENT_TUNING.toastGapMs;
      }
      return;
    }
    if (this.gapMs > 0) {
      this.gapMs = Math.max(0, this.gapMs - elapsedMs);
    }
    if (this.gapMs <= 0 && this.queue.length) {
      this.active = { def: this.queue.shift(), elapsed: 0 };
    }
  }
  hasActive() {
    return this.active !== null || this.queue.length > 0;
  }
  draw(ctx, _art, topY = 92) {
    if (!this.active) return;
    const { def, elapsed } = this.active;
    const slide = ACHIEVEMENT_TUNING.toastSlideMs;
    const hold = ACHIEVEMENT_TUNING.toastHoldMs;
    let progress = 1;
    if (elapsed < slide) progress = elapsed / slide;
    else if (elapsed > slide + hold) progress = Math.max(0, 1 - (elapsed - slide - hold) / slide);
    const eased = 1 - Math.pow(1 - progress, 3);
    const x = (DESIGN_WIDTH - TOAST_W) / 2;
    const y = topY - (1 - eased) * 52;
    ctx.save();
    ctx.globalAlpha *= eased;
    ctx.fillStyle = "rgba(23,28,68,0.22)";
    roundRect2(ctx, x, y + 5, TOAST_W, TOAST_H, 22);
    ctx.fill();
    ctx.fillStyle = "#fff9e6";
    roundRect2(ctx, x, y, TOAST_W, TOAST_H, 22);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();
    const bx = x + 44;
    const by = y + TOAST_H / 2;
    ctx.beginPath();
    ctx.arc(bx, by, 25, 0, Math.PI * 2);
    ctx.fillStyle = def.accent;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();
    drawMiniStar(ctx, bx, by, 14, "#fff7c2");
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b56a00";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(def.hidden ? "\u9690\u85CF\u6210\u5C31\u8FBE\u6210\uFF01" : "\u6210\u5C31\u8FBE\u6210\uFF01", x + 82, y + 25);
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(def.title, x + 82, y + 54, 290);
    const rx = x + TOAST_W - 134;
    const ry = y + 18;
    ctx.fillStyle = "#ffd659";
    roundRect2(ctx, rx, ry, 118, 42, 14);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#171c44";
    ctx.stroke();
    ctx.fillStyle = "#171c44";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`+${def.reward} \u2605`, rx + 59, ry + 22);
    ctx.restore();
  }
};

// minigame/src/achievements/index.ts
function createAchievementPack() {
  const toasts = new AchievementToastQueue();
  let host = null;
  let save = { unlocked: {}, claimed: {} };
  let ready = false;
  let view = null;
  let damaged = false;
  let liveH = 0;
  let liveM = 0;
  function evalAndToast(ev) {
    if (!host || !ready) return;
    const res = evaluateAchievements(save, host.snapshot(), ev);
    save = res.save;
    if (res.changed) host.save(save);
    if (res.newlyUnlocked.length) toasts.enqueue(res.newlyUnlocked);
  }
  return {
    init(h) {
      host = h;
      if (ready) return;
      ready = true;
      const res = backfillAchievements(restoreAchievements(h.load()), h.snapshot());
      save = res.save;
      if (res.changed) h.save(save);
    },
    onStartRun() {
      damaged = false;
      liveH = 0;
      liveM = 0;
    },
    onWorldTick(world) {
      if (world.sounds.includes("hurt") || world.sounds.includes("death")) damaged = true;
      if (world.endless) {
        const h = world.endless.height;
        if (h > liveH && ACHIEVEMENT_TUNING.endlessMeters.some((m) => liveH < m && h >= m)) {
          liveH = h;
          evalAndToast({ type: "endless", height: h, medals: world.medals });
        }
      }
      if (world.medals >= ACHIEVEMENT_TUNING.singleRunStars && liveM < ACHIEVEMENT_TUNING.singleRunStars) {
        liveM = world.medals;
        evalAndToast({ type: "medals", medals: world.medals });
      }
    },
    onFinish(world, levelId, isBoss, isSide) {
      var _a;
      const endless = (_a = world.endless) == null ? void 0 : _a.result;
      if (endless) {
        evalAndToast({ type: "endless", height: endless.height, medals: endless.medals, ended: true });
      } else if (world.result === "clear" && world.settlement) {
        const sk = world.player.skin;
        evalAndToast({
          type: "clear",
          levelId,
          isBoss,
          isSide,
          crowns: world.settlement.crowns,
          medals: world.settlement.medals,
          damaged,
          paidSkin: Boolean(sk && sk !== "crown-palette")
        });
      }
    },
    onShop() {
      evalAndToast({ type: "shop" });
    },
    hasUnclaimed() {
      return ready && unclaimedCount(save) > 0;
    },
    open() {
      if (ready) view = { filter: "all", page: 0 };
    },
    isOpen() {
      return view !== null;
    },
    touch(x, y) {
      if (!view || !host) {
        view = null;
        return null;
      }
      const action = panelActionAt(view, save, x, y);
      if (!action) return null;
      view.notice = void 0;
      if (action.type === "close") {
        view = null;
        return "ui_back";
      }
      if (action.type === "filter") {
        view.filter = action.filter;
        view.page = 0;
      } else if (action.type === "page") view.page = action.page;
      else {
        const res = action.type === "claim" ? claimAchievement(save, action.id) : claimAllAchievements(save);
        if (res) {
          if (!host.save(res.save)) view.notice = "\u9886\u53D6\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5";
          else {
            save = res.save;
            host.addStars(res.reward);
          }
        }
      }
      return "ui_tap";
    },
    advanceToast(elapsedMs) {
      toasts.advance(elapsedMs);
    },
    drawPanel(ctx, art, balance) {
      if (view && host) drawPanel(ctx, art, view, save, host.snapshot(), balance);
    },
    drawToast(ctx, art, topY) {
      if (toasts.hasActive()) toasts.draw(ctx, art, topY);
    },
    getSave() {
      return save;
    }
  };
}
