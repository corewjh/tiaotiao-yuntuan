// M3.12 / M3.15 Achievement Catalog — 20 regular (5 categories × 4) + 4 hidden = 24 achievements (7,750 stars total).
// All rewards and thresholds are [本作] TODO(verify).
import type { AchievementCategory, AchievementDef, AchievementFilter } from "./types.ts";

export const ACHIEVEMENT_TUNING = {
  endlessMeters: [300, 1000, 2000, 3600] as const,
  crownsMid: 36,
  crownsFull: 72,
  singleRunStars: 60,
  toastHoldMs: 2600,
  toastSlideMs: 220,
  toastGapMs: 260,
} as const;

export const MAINLINE_BOSS_LEVEL_IDS = [3, 6, 9, 12, 15, 18, 21, 24] as const;
export const MAINLINE_TOTAL_LEVELS = 24;
export const PAID_SKIN_IDS = [
  "palette-white", "skin-white-mage",
  "palette-pink", "skin-pink-ninja",
  "palette-lazy", "skin-lazy-milk",
  "palette-egg", "skin-egg-mecha",
  "skin-amen-rainbow", "skin-amen-storm",
] as const;

export const CATEGORY_LABELS: Readonly<Record<AchievementFilter, string>> = {
  all: "全部",
  main: "主线",
  boss: "Boss",
  endless: "无尽",
  collect: "收集",
  side: "外传",
  hidden: "隐藏",
};

export const FILTER_ORDER: readonly AchievementFilter[] = [
  "all", "main", "boss", "endless", "collect", "side", "hidden",
];

export const CATEGORY_ORDER: readonly AchievementCategory[] = [
  "main", "boss", "endless", "collect", "side", "hidden",
];

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // 1. 主线探索 (4) — 1,200 stars
  {
    id: "main_first_clear", category: "main", title: "初登云端", desc: "通关第 1-1 关",
    reward: 150, target: 1, icon: "flag", accent: "#69c7ff",
  },
  {
    id: "main_midway", category: "main", title: "半程云旅", desc: "通关第 4-3 关",
    reward: 250, target: 1, icon: "flag", accent: "#6fd7a8",
  },
  {
    id: "main_all_clear", category: "main", title: "天空岛重逢", desc: "通关全部 24 关主线",
    reward: 600, target: MAINLINE_TOTAL_LEVELS, unit: "关", icon: "crown", accent: "#ffd25a",
  },
  {
    id: "main_three_crowns", category: "main", title: "完美一步", desc: "任意主线关获得 3 顶王冠",
    reward: 200, target: 3, unit: "冠", icon: "crown", accent: "#ffb85c",
  },

  // 2. Boss 挑战 (4) — 1,450 stars
  {
    id: "boss_first", category: "boss", title: "初次迎战", desc: "击败首个主线 Boss",
    reward: 200, target: 1, icon: "boss", accent: "#ff8c9b",
  },
  {
    id: "boss_all", category: "boss", title: "全胜大王", desc: "击败全部 8 个主线 Boss",
    reward: 500, target: MAINLINE_BOSS_LEVEL_IDS.length, unit: "个", icon: "boss", accent: "#ff6f91",
  },
  {
    id: "boss_no_damage", category: "boss", title: "毫发无损", desc: "无伤通关任意主线 Boss 关",
    reward: 400, target: 1, icon: "shield", accent: "#7ae5c3",
  },
  {
    id: "boss_three_crowns", category: "boss", title: "轻松拿捏", desc: "单局 3 冠通关任意主线 Boss 关",
    reward: 350, target: 1, icon: "crown", accent: "#ffc857",
  },

  // 3. 无尽攀登 (4) — 1,500 stars
  {
    id: "endless_300", category: "endless", title: "初探无尽", desc: "无尽模式达到 300 米",
    reward: 200, target: ACHIEVEMENT_TUNING.endlessMeters[0], unit: "米", icon: "cloud", accent: "#7ecbff",
  },
  {
    id: "endless_1000", category: "endless", title: "云霄漫步", desc: "无尽模式达到 1000 米",
    reward: 300, target: ACHIEVEMENT_TUNING.endlessMeters[1], unit: "米", icon: "cloud", accent: "#8cb4ff",
  },
  {
    id: "endless_2000", category: "endless", title: "天际旅人", desc: "无尽模式达到 2000 米",
    reward: 400, target: ACHIEVEMENT_TUNING.endlessMeters[2], unit: "米", icon: "cloud", accent: "#b39dff",
  },
  {
    id: "endless_3600", category: "endless", title: "环游八界", desc: "无尽模式达到 3600 米（八世界一轮）",
    reward: 600, target: ACHIEVEMENT_TUNING.endlessMeters[3], unit: "米", icon: "crown", accent: "#ffd25a",
  },

  // 4. 收集与皮肤 (4) — 1,300 stars
  {
    id: "collect_all_chars", category: "collect", title: "全员集结", desc: "解锁全部 4 位主角",
    reward: 300, target: 4, unit: "位", icon: "star", accent: "#ff9eb8",
  },
  {
    id: "collect_first_skin", category: "collect", title: "焕然一新", desc: "购入首款人物皮肤",
    reward: 200, target: 1, icon: "skin", accent: "#a898ff",
  },
  {
    id: "collect_crowns_36", category: "collect", title: "王冠收藏家", desc: "主线累计获得 36 顶王冠",
    reward: 300, target: ACHIEVEMENT_TUNING.crownsMid, unit: "冠", icon: "crown", accent: "#ffc45e",
  },
  {
    id: "collect_crowns_72", category: "collect", title: "满冠传说", desc: "主线累计获得 72 顶王冠",
    reward: 500, target: ACHIEVEMENT_TUNING.crownsFull, unit: "冠", icon: "crown", accent: "#ffd966",
  },

  // 5. 外传趣事 (4) — 1,100 stars
  {
    id: "side_1_clear", category: "side", title: "乘风破浪", desc: "通关外传 1 雷雨云",
    reward: 300, target: 1, icon: "portal", accent: "#6eb8ff",
  },
  {
    id: "side_2_clear", category: "side", title: "颠倒乾坤", desc: "通关外传 2 翻云兽",
    reward: 300, target: 1, icon: "portal", accent: "#a28cff",
  },
  {
    id: "side_3_clear", category: "side", title: "穿越星门", desc: "通关外传 3 门环兽",
    reward: 300, target: 1, icon: "portal", accent: "#62e2d8",
  },
  {
    id: "side_stars_60", category: "side", title: "星尘收集者", desc: "单局吃到至少 60 颗星星",
    reward: 200, target: ACHIEVEMENT_TUNING.singleRunStars, unit: "颗", icon: "star", accent: "#ffe074",
  },

  // 6. 隐藏成就 (4) — 1,200 stars
  {
    id: "hidden_no_damage_climb", category: "hidden", title: "零伤飞跃", desc: "无伤通关任意主线攀登关",
    reward: 300, hidden: true, target: 1, icon: "shield", accent: "#7ae5c3",
  },
  {
    id: "hidden_skin_clear", category: "hidden", title: "皮肤初体验", desc: "装备任意付费皮肤通关一关",
    reward: 200, hidden: true, target: 1, icon: "skin", accent: "#ff9ed0",
  },
  {
    id: "hidden_amen_join", category: "hidden", title: "第五朵云", desc: "迎接阿闷加入",
    reward: 300, hidden: true, target: 1, icon: "cloud", accent: "#a8b2e0",
  },
  {
    id: "hidden_amen_vs_thunder", category: "hidden", title: "父子切磋", desc: "用阿闷击败外传 1 雷雨云",
    reward: 400, hidden: true, target: 1, icon: "boss", accent: "#82c4ff",
  },
];

export const ACHIEVEMENT_BY_ID: Readonly<Record<string, AchievementDef>> = Object.fromEntries(
  ACHIEVEMENTS.map(def => [def.id, def]),
);
