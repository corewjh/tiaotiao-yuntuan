// M3.12 Achievement pure engine — restore, backfill, live/settlement evaluation, claim & progress.
import {
  ACHIEVEMENT_BY_ID, ACHIEVEMENT_TUNING, ACHIEVEMENTS, MAINLINE_BOSS_LEVEL_IDS, MAINLINE_TOTAL_LEVELS, PAID_SKIN_IDS,
} from "./catalog.ts";
import type {
  AchievementClaimResult, AchievementDef, AchievementEvalResult, AchievementEvent, AchievementSave, AchievementSnapshot,
} from "./types.ts";

function cloneSave(save: Readonly<AchievementSave>): AchievementSave {
  return {
    unlocked: { ...save.unlocked },
    claimed: { ...save.claimed },
    stats: save.stats ? { ...save.stats } : undefined,
  };
}

export function restoreAchievements(saved: unknown): AchievementSave {
  const unlocked: Record<string, number> = {};
  const claimed: Record<string, true> = {};
  let stats: Record<string, number> | undefined;
  if (saved && typeof saved === "object" && !Array.isArray(saved)) {
    const raw = saved as { unlocked?: unknown; claimed?: unknown; stats?: unknown };
    if (raw.unlocked && typeof raw.unlocked === "object") {
      for (const [id, at] of Object.entries(raw.unlocked as Record<string, unknown>)) {
        if (ACHIEVEMENT_BY_ID[id] && typeof at === "number" && Number.isFinite(at) && at >= 0) {
          unlocked[id] = Math.floor(at);
        }
      }
    }
    if (raw.claimed && typeof raw.claimed === "object") {
      for (const [id, flag] of Object.entries(raw.claimed as Record<string, unknown>)) {
        if (unlocked[id] !== undefined && flag === true) claimed[id] = true;
      }
    }
    if (raw.stats && typeof raw.stats === "object") {
      const nextStats: Record<string, number> = {};
      for (const [k, v] of Object.entries(raw.stats as Record<string, unknown>)) {
        if (typeof v === "number" && Number.isFinite(v) && v >= 0) nextStats[k] = Math.floor(v);
      }
      if (Object.keys(nextStats).length) stats = nextStats;
    }
  }
  return stats ? { unlocked, claimed, stats } : { unlocked, claimed };
}

function mainClearedCount(snapshot: AchievementSnapshot) {
  let n = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) if (snapshot.progress[id]?.cleared) n++;
  return n;
}

function mainCrownSum(snapshot: AchievementSnapshot) {
  let n = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) n += snapshot.progress[id]?.bestCrowns ?? 0;
  return n;
}

function mainMaxCrowns(snapshot: AchievementSnapshot) {
  let m = 0;
  for (let id = 1; id <= MAINLINE_TOTAL_LEVELS; id++) {
    const c = snapshot.progress[id]?.bestCrowns ?? 0;
    if (c > m) m = c;
  }
  return m;
}

function bossClearedCount(snapshot: AchievementSnapshot) {
  let n = 0;
  for (const id of MAINLINE_BOSS_LEVEL_IDS) if (snapshot.progress[id]?.cleared) n++;
  return n;
}

function hasBossThreeCrowns(snapshot: AchievementSnapshot) {
  return MAINLINE_BOSS_LEVEL_IDS.some(id => (snapshot.progress[id]?.bestCrowns ?? 0) >= 3);
}

function unlockedCharCount(snapshot: AchievementSnapshot) {
  let n = 0;
  for (let i = 0; i < 4; i++) if (snapshot.unlockedCharacters[i]) n++;
  return n;
}

function paidSkinCount(snapshot: AchievementSnapshot) {
  let n = 0;
  for (const id of PAID_SKIN_IDS) if (snapshot.shopOwned.includes(id)) n++;
  return n;
}

function sideCleared(snapshot: AchievementSnapshot, chapter: 1 | 2 | 3, finalStageId: number) {
  return Boolean(snapshot.sideProgress[chapter]?.[finalStageId]?.cleared);
}

function stateMetIds(snapshot: AchievementSnapshot, save: Readonly<AchievementSave>, extraHeight = 0, extraMedals = 0) {
  const met = new Set<string>();
  const bestHeight = Math.max(snapshot.endlessBest?.height ?? 0, extraHeight);
  const maxMedals = Math.max(save.stats?.maxRunStars ?? 0, extraMedals);

  if (snapshot.progress[1]?.cleared) met.add("main_first_clear");
  if (snapshot.progress[12]?.cleared) met.add("main_midway");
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

function applyUnlocks(save: AchievementSave, ids: Iterable<string>, now: number): AchievementEvalResult {
  let next: AchievementSave | null = null;
  const newlyUnlocked: AchievementDef[] = [];
  for (const id of ids) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def || save.unlocked[id] !== undefined) continue;
    if (!next) next = cloneSave(save);
    if (next.unlocked[id] !== undefined) continue;
    next.unlocked[id] = now;
    newlyUnlocked.push(def);
  }
  return next ? { save: next, changed: true, newlyUnlocked } : { save, changed: false, newlyUnlocked };
}

/** Silent legacy-save backfill: unlocks already-satisfied achievements without popping toasts. */
export function backfillAchievements(save: AchievementSave, snapshot: AchievementSnapshot, now = Date.now()): AchievementEvalResult {
  return applyUnlocks(save, stateMetIds(snapshot, save), now);
}

/** Live / settlement / shop evaluation: unlocks newly satisfied achievements and returns them for toast display. */
export function evaluateAchievements(
  save: AchievementSave,
  snapshot: AchievementSnapshot,
  event: AchievementEvent,
  now = Date.now(),
): AchievementEvalResult {
  let working = save;
  let statChanged = false;
  const extraHeight = event.type === "endless" ? event.height : 0;
  const extraMedals = event.type === "clear" || event.type === "endless" || event.type === "medals" ? event.medals : 0;
  if (extraMedals > (working.stats?.maxRunStars ?? 0)) {
    working = cloneSave(working);
    working.stats = { ...(working.stats ?? {}), maxRunStars: Math.floor(extraMedals) };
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

export function unclaimedCount(save: Readonly<AchievementSave>): number {
  let count = 0;
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id]) count++;
  }
  return count;
}

export function claimAchievement(save: AchievementSave, id: string): AchievementClaimResult | null {
  const def = ACHIEVEMENT_BY_ID[id];
  if (!def || save.unlocked[id] === undefined || save.claimed[id]) return null;
  const next = cloneSave(save);
  next.claimed[id] = true;
  return { save: next, reward: def.reward, ids: [id] };
}

export function claimAllAchievements(save: AchievementSave): AchievementClaimResult | null {
  let reward = 0;
  const ids: string[] = [];
  for (const def of ACHIEVEMENTS) {
    if (save.unlocked[def.id] !== undefined && !save.claimed[def.id]) {
      reward += def.reward;
      ids.push(def.id);
    }
  }
  if (!ids.length) return null;
  const next = cloneSave(save);
  for (const id of ids) next.claimed[id] = true;
  return { save: next, reward, ids };
}

export function achievementProgress(def: AchievementDef, save: Readonly<AchievementSave>, snapshot: AchievementSnapshot) {
  const unlocked = save.unlocked[def.id] !== undefined;
  if (unlocked) return { current: def.target, target: def.target, label: "已达成" };
  let current = 0;
  switch (def.id) {
    case "main_all_clear": current = mainClearedCount(snapshot); break;
    case "main_three_crowns": current = mainMaxCrowns(snapshot); break;
    case "boss_first":
    case "boss_all": current = bossClearedCount(snapshot); break;
    case "endless_300":
    case "endless_1000":
    case "endless_2000":
    case "endless_3600": current = snapshot.endlessBest?.height ?? 0; break;
    case "collect_all_chars": current = unlockedCharCount(snapshot); break;
    case "collect_first_skin": current = paidSkinCount(snapshot); break;
    case "collect_crowns_36":
    case "collect_crowns_72": current = mainCrownSum(snapshot); break;
    case "side_stars_60": current = save.stats?.maxRunStars ?? 0; break;
    default: current = 0; break;
  }
  const clamped = Math.min(def.target, current);
  if (def.target <= 1) return { current: clamped, target: def.target, label: "未达成" };
  return { current: clamped, target: def.target, label: `${clamped} / ${def.target}${def.unit ? ` ${def.unit}` : ""}` };
}
