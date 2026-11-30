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
  computePanelLayout: () => computePanelLayout,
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
var PAID_SKIN_IDS = [
  "palette-white",
  "skin-white-mage",
  "palette-pink",
  "skin-pink-ninja",
  "palette-lazy",
  "skin-lazy-milk",
  "palette-egg",
  "skin-egg-mecha",
  "skin-amen-rainbow",
  "skin-amen-storm"
];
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
  // 6. 隐藏成就 (4) — 1,200 stars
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
  },
  {
    id: "hidden_amen_join",
    category: "hidden",
    title: "\u7B2C\u4E94\u6735\u4E91",
    desc: "\u8FCE\u63A5\u963F\u95F7\u52A0\u5165",
    reward: 300,
    hidden: true,
    target: 1,
    icon: "cloud",
    accent: "#a8b2e0"
  },
  {
    id: "hidden_amen_vs_thunder",
    category: "hidden",
    title: "\u7236\u5B50\u5207\u78CB",
    desc: "\u7528\u963F\u95F7\u51FB\u8D25\u5916\u4F20 1 \u96F7\u96E8\u4E91",
    reward: 400,
    hidden: true,
    target: 1,
    icon: "boss",
    accent: "#82c4ff"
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
  if (snapshot.unlockedCharacters[4]) met.add("hidden_amen_join");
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
    if (event.isSide && event.isBoss && event.levelId === 104 && event.character === 4) met.add("hidden_amen_vs_thunder");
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
var DEFAULT_VIEW = { x: 0, y: 0, width: 768, height: 1024 };
var INK = "#1b2250";
var MUTED = "#55608a";
var SUBTLE = "#7c87ad";
function inside(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
function roundRect(ctx, x, y, w, h, r) {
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
function computePanelLayout(viewport) {
  const view = viewport != null ? viewport : DEFAULT_VIEW;
  const sideMargin = 18;
  const frameW = Math.min(732, Math.max(660, view.width - sideMargin * 2));
  const frameX = view.x + (view.width - frameW) / 2;
  const topFloor = view.topSafe !== void 0 ? Math.max(view.y + 16, view.topSafe + 12) : view.y + 18;
  const bottomCeil = view.y + view.height - 20;
  const rawH = Math.max(920, bottomCeil - topFloor);
  const frameH = Math.min(rawH, 1420);
  const frameY = topFloor + (rawH - frameH) * 0.25;
  const frame = { x: frameX, y: frameY, w: frameW, h: frameH };
  const pad = 26;
  const innerX = frame.x + pad;
  const innerW = frame.w - pad * 2;
  const headerY = frame.y + 52;
  const back = { x: innerX, y: frame.y + 24, w: 120, h: 54 };
  const summaryY = frame.y + 104;
  const tabH = 48;
  const tabGapX = 12;
  const tabGapY = 10;
  const tabRow1Y = frame.y + 136;
  const tabRow2Y = tabRow1Y + tabH + tabGapY;
  const row1W = (innerW - tabGapX * 3) / 4;
  const row2W = (innerW - tabGapX * 2) / 3;
  const tabs = FILTER_ORDER.map((filter, i) => {
    const box = i < 4 ? { x: innerX + i * (row1W + tabGapX), y: tabRow1Y, w: row1W, h: tabH } : { x: innerX + (i - 4) * (row2W + tabGapX), y: tabRow2Y, w: row2W, h: tabH };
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
  const prev = { x: innerX, y: footerY, w: 82, h: footerH };
  const next = { x: innerX + 190, y: footerY, w: 82, h: footerH };
  const pageCenterX = innerX + 136;
  const claimAll = { x: innerX + 292, y: footerY, w: innerW - 292, h: footerH };
  return { view, frame, back, tabs, listTop, cardH, cardGap, pageSize, prev, next, pageCenterX, claimAll, headerY, summaryY };
}
function cardBox(layout, index) {
  const pad = 26;
  return {
    x: layout.frame.x + pad,
    y: layout.listTop + index * (layout.cardH + layout.cardGap),
    w: layout.frame.w - pad * 2,
    h: layout.cardH
  };
}
function claimBox(card) {
  const h = Math.min(66, card.h - 36);
  return { x: card.x + card.w - 164, y: card.y + (card.h - h) / 2, w: 146, h };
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
function totalPagesFor(filter, save, viewport) {
  const layout = computePanelLayout(viewport);
  return Math.max(1, Math.ceil(filteredAchievements(filter, save).length / layout.pageSize));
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
function panelActionAt(view, save, x, y, viewport) {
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
    if (save.unlocked[def.id] !== void 0 && !save.claimed[def.id] && inside(claimBox(cardBox(layout, i)), x, y)) {
      return { type: "claim", id: def.id };
    }
  }
  return void 0;
}
function drawPillButton(ctx, box, topColor, bottomColor, lipColor, strokeColor, radius = 22, lineWidth = 3) {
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
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  roundRect(ctx, box.x + 12, box.y + 4, box.w - 24, Math.max(7, (box.h - 10) * 0.34), Math.max(6, radius - 8));
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeColor;
  roundRect(ctx, box.x, box.y, box.w, box.h - 2, radius);
  ctx.stroke();
  ctx.restore();
}
function drawNativeFrame(ctx, frame) {
  ctx.save();
  ctx.fillStyle = "rgba(27,34,80,0.16)";
  roundRect(ctx, frame.x, frame.y + 7, frame.w, frame.h, 36);
  ctx.fill();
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
function drawBadgeIcon(ctx, def, cx, cy, unlocked, hiddenLocked) {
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
function drawPanel(ctx, art, view, save, snapshot, balance, viewport) {
  var _a;
  const layout = computePanelLayout(viewport);
  const { frame, back, tabs, prev, next, pageCenterX, claimAll, headerY, summaryY } = layout;
  drawNativeFrame(ctx, frame);
  drawPillButton(ctx, back, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 22, 3);
  label(ctx, "\u2039 \u8FD4\u56DE", back.x + back.w / 2, back.y + back.h / 2 - 1, 25, INK);
  label(ctx, "\u6210\u5C31\u6BBF\u5802", frame.x + frame.w / 2 - 18, headerY, 38, INK);
  const coinBox = { x: frame.x + frame.w - 26 - 192, y: frame.y + 26, w: 192, h: 48 };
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
  const unlockedTotal = Object.keys(save.unlocked).length;
  const readyCount = unclaimedCount(save);
  const sumBox = { x: frame.x + 26, y: summaryY - 17, w: frame.w - 52, h: 36 };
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
  label(ctx, "\u603B\u8FDB\u5EA6", sumBox.x + 54, summaryY + 1, 20, MUTED);
  label(
    ctx,
    readyCount > 0 ? `${unlockedTotal}/${ACHIEVEMENTS.length} \xB7 \u5F85\u9886 ${readyCount}` : `${unlockedTotal} / ${ACHIEVEMENTS.length}`,
    sumBox.x + sumBox.w - 16,
    summaryY + 1,
    20,
    readyCount > 0 ? "#c67a10" : INK,
    "right"
  );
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
  const items = filteredAchievements(view.filter, save);
  const pages = Math.max(1, Math.ceil(items.length / layout.pageSize));
  const page = Math.min(view.page, pages - 1);
  const slice = items.slice(page * layout.pageSize, (page + 1) * layout.pageSize);
  for (let i = 0; i < slice.length; i++) {
    const def = slice[i];
    const card = cardBox(layout, i);
    const unlocked = save.unlocked[def.id] !== void 0;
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
    const desc = hiddenLocked ? "\u8FBE\u6210\u9690\u85CF\u6761\u4EF6\u540E\u63ED\u6653" : def.desc;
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
      hiddenLocked ? "\u9690\u85CF" : prog.label,
      tx + pBarW + 14,
      barY,
      19,
      unlocked ? "#2c8a5e" : SUBTLE,
      "left",
      146
    );
    const act = claimBox(card);
    if (ready) {
      drawPillButton(ctx, act, "#fff192", "#ffc547", "#de9424", INK, 20, 3);
      label(ctx, `\u9886 +${def.reward}\u2605`, act.x + act.w / 2, act.y + act.h / 2 - 1, 23, INK, "center", act.w - 14);
    } else if (claimed) {
      ctx.save();
      ctx.fillStyle = "#e3f8ee";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 18);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#76cca0";
      ctx.stroke();
      ctx.restore();
      label(ctx, "\u2713 \u5DF2\u9886\u53D6", act.x + act.w / 2, act.y + act.h / 2, 22, "#267d57");
    } else {
      ctx.save();
      ctx.fillStyle = "#ebeffb";
      roundRect(ctx, act.x, act.y + 6, act.w, act.h - 12, 18);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#c7cfe9";
      ctx.stroke();
      ctx.restore();
      label(ctx, `+${def.reward}\u2605`, act.x + act.w / 2, act.y + act.h / 2, 22, SUBTLE);
    }
  }
  if (page > 0) {
    drawPillButton(ctx, prev, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 20, 3);
    label(ctx, "\u2039", prev.x + prev.w / 2, prev.y + prev.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#ebeffb";
    roundRect(ctx, prev.x, prev.y + 4, prev.w, prev.h - 8, 18);
    ctx.fill();
    ctx.restore();
    label(ctx, "\u2039", prev.x + prev.w / 2, prev.y + prev.h / 2 - 1, 32, "#b5bdd9");
  }
  label(ctx, `${page + 1} / ${pages}`, pageCenterX, prev.y + prev.h / 2, 26, INK);
  if (page < pages - 1) {
    drawPillButton(ctx, next, "#e5e8ff", "#c1c7f7", "#9ba2df", INK, 20, 3);
    label(ctx, "\u203A", next.x + next.w / 2, next.y + next.h / 2 - 2, 34, INK);
  } else {
    ctx.save();
    ctx.fillStyle = "#ebeffb";
    roundRect(ctx, next.x, next.y + 4, next.w, next.h - 8, 18);
    ctx.fill();
    ctx.restore();
    label(ctx, "\u203A", next.x + next.w / 2, next.y + next.h / 2 - 1, 32, "#b5bdd9");
  }
  const readySum = unclaimedRewardSum(save);
  if (readySum > 0) {
    drawPillButton(ctx, claimAll, "#fff192", "#ffc547", "#de9424", INK, 22, 3);
    label(ctx, `\u5168\u90E8\u9886\u53D6 (+${readySum}\u2605)`, claimAll.x + claimAll.w / 2, claimAll.y + claimAll.h / 2 - 1, 26, INK, "center", claimAll.w - 18);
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
      (_a = view.notice) != null ? _a : unlockedTotal >= ACHIEVEMENTS.length ? "\u5168\u90E8\u6210\u5C31\u5DF2\u8FBE\u6210\uFF01" : `\u5DF2\u8FBE\u6210 ${unlockedTotal} / ${ACHIEVEMENTS.length} \xB7 \u7EE7\u7EED\u63A2\u7D22`,
      claimAll.x + claimAll.w / 2,
      claimAll.y + claimAll.h / 2,
      22,
      MUTED,
      "center",
      claimAll.w - 20
    );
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
          paidSkin: Boolean(sk && sk !== "crown-palette"),
          character: world.character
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
    touch(x, y, viewport) {
      if (!view || !host) {
        view = null;
        return null;
      }
      const action = panelActionAt(view, save, x, y, viewport);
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
    drawPanel(ctx, art, balance, viewport) {
      if (view && host) drawPanel(ctx, art, view, save, host.snapshot(), balance, viewport);
    },
    drawToast(ctx, art, topY) {
      if (toasts.hasActive()) toasts.draw(ctx, art, topY);
    },
    getSave() {
      return save;
    }
  };
}
