// M3.3b: the single side-chapter table. Hub, chapter pages, progress, purchase, save keys, dev unlock-all,
// audio, art loading and the module loader all read from here. A new side chapter adds one row here plus
// one subpackage (see DEV_SPEC M3.3b). Pure data and pure functions: no wx, no DOM.
import { recordStageClear, restoreStage } from "./progress.ts";
import type { CampaignProgress } from "./progress.ts";
import type { StarWallet } from "./starWallet.ts";
import type { Settlement } from "./types.ts";

// [本作] GAME_RULES §15–17 / DEV_SPEC M3.1–M3.3. TODO(verify): shared wallet price and mainline gates.
export const SIDE_UNLOCK_PRICE = 3500;

export interface SideFrame {
  readonly rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
}

export interface SideArtSpec {
  /** Boss atlas JSON/PNG basename inside the package root; omitted when the chapter has no custom atlas. */
  readonly atlas?: string;
  /** Boss portrait drawn over the story banner when available. */
  readonly bossPortrait?: string;
  /** Frames that must exist in the atlas before the chapter can start. */
  readonly requiredFrames?: readonly string[];
  /** [background key, file] pairs, one per stage in order; empty reuses the main package morning sky. */
  readonly backgrounds: readonly (readonly [string, string])[];
  /** Loose PNGs registered as one-frame atlases. */
  readonly looseSprites?: readonly { readonly image: string; readonly name: string; readonly frame: SideFrame }[];
  /** Images handed to the wind renderer (Side 1 only). */
  readonly windImages?: readonly string[];
  /** Effect textures handed to the module's create(); they never block or fail the chapter. */
  readonly fxFiles?: readonly string[];
}

export interface SideChapterDef {
  readonly chapter: number;
  readonly ids: readonly number[];
  /** Mainline stage id that unlocks the chapter; omitted for free chapters. */
  readonly mainlineGate?: number;
  /** Storage key of the 3500-star early unlock; omitted for non-purchasable chapters. */
  readonly unlockKey?: string;
  /** When true, hidden in release builds and directly enterable in develop/trial builds. */
  readonly devOnly?: boolean;
  /** When true, omitted from the Side Hub (e.g. Cloud Song entered via Sound Settings). */
  readonly hiddenInHub?: boolean;
  /** When true, every stage in the chapter is unlocked from the start. */
  readonly openAllStages?: boolean;
  readonly devStages?: readonly number[];
  /** Defaults to true (last stage is a Boss stage); false means all stages are climb stages. */
  readonly boss?: boolean;
  readonly packageName: string;
  readonly root: string;
  /** Gameplay module inside the package root (built from src/<packageName>/index.ts), loaded with require(). */
  readonly script: string;
  /** Hub card title; `menuTitle` overrides it on the chapter page. */
  readonly title: string;
  readonly menuTitle?: string;
  readonly unlockHint: string;
  /** Text of the level-data hint sign drawn by the main renderer; absent when the chapter module draws its own. */
  readonly hintText?: string;
  readonly stageNames: readonly string[];
  /** Chapter-page stage label position and size (default x243, 30 px). */
  readonly stageLabel?: { readonly x: number; readonly size: number };
  readonly art: SideArtSpec;
}

export const SIDE_CHAPTER_DEFS = [
  {
    chapter: 1, ids: [101, 102, 103, 104], mainlineGate: 6, unlockKey: "sideUnlocked",
    packageName: "side1", root: "subpkg_side1", script: "side1.js",
    title: "外传 1 · 天气", menuTitle: "外传 · 天气", unlockHint: "通关 2-3 解锁",
    stageNames: ["雨", "烈日", "风与雷", "雷雨云"],
    art: {
      atlas: "atlas_boss_thunder_cloud",
      bossPortrait: "boss_thunder_cloud_idle",
      requiredFrames: ["boss_thunder_cloud_idle", "boss_thunder_cloud_attack", "boss_thunder_cloud_hurt"],
      backgrounds: [["weather", "bg_weather_sky.jpg"], ["weatherSun", "bg_weather_sun.jpg"], ["weatherStorm", "bg_weather_storm.jpg"]],
      looseSprites: [{ image: "plat_thin.png", name: "plat_thin", frame: { rect: { x: 0, y: 0, w: 144, h: 56 }, anchor: { x: 72, y: 0 } } }],
      windImages: ["wind_far", "wind_near", "wind_tuft", "wind_leaf_mint", "wind_leaf_gold"],
      fxFiles: ["fx1_rain_far", "fx1_rain_near", "fx1_splash", "fx1_glow_warm", "fx1_glow_cool", "fx1_spark"],
    },
  },
  {
    chapter: 2, ids: [201, 202, 203, 204], mainlineGate: 12, unlockKey: "side2Unlocked",
    packageName: "side2", root: "subpkg_side2", script: "side2.js",
    title: "外传 2 · 重力翻转", unlockHint: "通关 4-3 解锁", hintText: "踩上去，世界就倒过来",
    stageNames: ["翻转云", "弹簧与消失云", "刺云迷径", "翻云兽"], stageLabel: { x: 250, size: 27 },
    art: {
      atlas: "atlas_boss_flip_beast",
      bossPortrait: "boss_flip_beast_idle",
      requiredFrames: ["boss_flip_beast_idle", "boss_flip_beast_attack", "boss_flip_beast_hurt", "boss_shot_flip_cloud_0",
        "plat_flip", "ui_side2_boss_hp_track", "ui_side2_boss_hp_icon", "ui_side2_boss_hp_fill"],
      backgrounds: [["flip", "bg_flip_sky.jpg"]],
      fxFiles: ["fx_flip_ring", "fx_flip_mote", "fx_flip_streak", "fx_flip_edge", "fx_flip_chevron", "fx_flip_glow"],
    },
  },
  {
    chapter: 3, ids: [301, 302, 303, 304], mainlineGate: 18, unlockKey: "side3Unlocked",
    packageName: "side3", root: "subpkg_side3", script: "side3.js",
    title: "外传 3 · 传送门", unlockHint: "通关 6-3 解锁",
    stageNames: ["传送门", "跨屏传送", "移动入口", "门环兽"],
    art: {
      atlas: "atlas_boss_ring_beast",
      bossPortrait: "boss_ring_beast_idle",
      requiredFrames: ["boss_ring_beast_idle", "boss_ring_beast_attack", "boss_ring_beast_hurt", "boss_ring_beast_defeat",
        "boss_shot_ring_0", "ui_side3_boss_hp_track", "ui_side3_boss_hp_icon", "ui_side3_boss_hp_fill"],
      backgrounds: [["portal", "bg_portal_sky.jpg"]],
      fxFiles: ["fx3_swirl_0", "fx3_swirl_1", "fx3_swirl_2", "fx3_halo_0", "fx3_halo_1", "fx3_halo_2",
        "fx3_ring_0", "fx3_ring_1", "fx3_ring_2", "fx3_arrow_0", "fx3_arrow_1", "fx3_arrow_2",
        "fx3_mote", "fx3_spark", "fx3_streak", "fx3_shadow"],
    },
  },
  {
    chapter: 4, ids: [401, 402, 403], hiddenInHub: true, openAllStages: true, boss: false,
    packageName: "side4", root: "subpkg_side4", script: "side4.js",
    title: "云之歌", menuTitle: "云之歌", unlockHint: "",
    stageNames: ["B · 白云起音（八音盒）", "G · 高云逐响（马林巴）", "M · 漫云成曲（竖琴）"], stageLabel: { x: 384, size: 30 },
    art: { backgrounds: [] },
  },
] as const satisfies readonly SideChapterDef[];

type Def = typeof SIDE_CHAPTER_DEFS[number];
export type SideChapter = Def["chapter"];
export type SidePackageName = Def["packageName"];
export type SideUnlockKey = Extract<Def, { readonly unlockKey: string }>["unlockKey"];
export type SideSky = Def["art"]["backgrounds"][number][0];

export const SIDE_CHAPTER_LIST: readonly SideChapter[] = SIDE_CHAPTER_DEFS.map(def => def.chapter);
export const SIDE_UNLOCK_KEYS: readonly SideUnlockKey[] = SIDE_CHAPTER_DEFS
  .map(def => ("unlockKey" in def ? def.unlockKey : undefined))
  .filter((key): key is SideUnlockKey => key !== undefined);

export function sideChapter(chapter: SideChapter): SideChapterDef & { readonly packageName: SidePackageName } {
  const def = SIDE_CHAPTER_DEFS.find(entry => entry.chapter === chapter);
  if (!def) throw new RangeError(`no side ${chapter}`);
  return def;
}

export const sideStageIds = (chapter: SideChapter) => sideChapter(chapter).ids;

export const isDevOnlySideStage = (id: number) =>
  SIDE_CHAPTER_DEFS.some(d => "devStages" in d && (d.devStages as readonly number[]).includes(id));

export const visibleSideStageIds = (chapter: SideChapter, dev = false) =>
  sideChapter(chapter).ids.filter(id => dev || !isDevOnlySideStage(id));

export function sideChapterForLevel(id: number): SideChapter | null {
  return SIDE_CHAPTER_DEFS.find(def => def.ids.some(level => level === id))?.chapter ?? null;
}

export const isSideLevel = (id: number) => sideChapterForLevel(id) !== null;

/** The background a side stage draws behind the world (empty list falls back to main morning sky). */
export function sideSky(chapter: SideChapter, stage = Infinity): SideSky | "morning" {
  const { backgrounds } = sideChapter(chapter).art;
  if (!backgrounds.length) return "morning";
  return backgrounds[Math.min(stage, backgrounds.length) - 1][0] as SideSky;
}

export function canEnterSide(chapter: SideChapter, progress: CampaignProgress, savedUnlock: boolean) {
  const gate = sideChapter(chapter).mainlineGate;
  if (gate === undefined) return true;
  // M2.9 can grant access through the same saved unlock.
  return savedUnlock || progress[gate].cleared;
}

export type SidePurchase = { wallet: StarWallet } & { [key in SideUnlockKey]?: true };

export function buySide(chapter: SideChapter, wallet: StarWallet, unlocked: boolean): SidePurchase | null {
  const key = sideChapter(chapter).unlockKey;
  if (!key || unlocked || wallet.balance < SIDE_UNLOCK_PRICE) return null;
  return { wallet: { ...wallet, balance: wallet.balance - SIDE_UNLOCK_PRICE }, [key]: true };
}

export const SIDE4_PROGRESS_REV = 2;

export function restoreSideProgress(saved?: unknown, chapter: SideChapter = 1): CampaignProgress {
  const entries = saved && typeof saved === "object" ? saved as Record<string, Parameters<typeof restoreStage>[0]> : {};
  const staleSide4 = chapter === 4 && (entries as { side4Rev?: unknown }).side4Rev !== SIDE4_PROGRESS_REV;
  const progress: CampaignProgress = {};
  const def = sideChapter(chapter);
  const ids = visibleSideStageIds(chapter, false);
  for (const [index, id] of ids.entries()) {
    const previous = index > 0 ? progress[ids[index - 1]] : null;
    const raw = staleSide4 && (id === 401 || id === 402) ? undefined : entries[id];
    const entry = restoreStage(raw, previous === null);
    entry.unlocked = def.devOnly === true || def.openAllStages === true || previous === null || previous.unlocked && previous.cleared;
    progress[id] = entry;
  }
  return progress;
}

export function recordSideClear(progress: CampaignProgress, id: number, result: Pick<Settlement, "crowns" | "total">) {
  if (!progress[id] || isDevOnlySideStage(id)) return;
  recordStageClear(progress[id], result);
  const next = nextSideLevel(progress, id);
  if (next) progress[next].unlocked = true;
}

export function nextSideLevel(progress: CampaignProgress, id: number) {
  return progress[id + 1] ? id + 1 : null;
}

/** One value per chapter in the table, e.g. each chapter's progress or saved unlock. */
export function bySideChapter<T>(value: (chapter: SideChapter) => T): Record<SideChapter, T> {
  return Object.fromEntries(SIDE_CHAPTER_LIST.map(chapter => [chapter, value(chapter)])) as Record<SideChapter, T>;
}
