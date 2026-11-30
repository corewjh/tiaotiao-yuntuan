import { restoreCharacters } from "../core/characterProgress.ts";
import type { CharacterProgress } from "../core/characterProgress.ts";
import { restoreEndlessBest } from "../core/endlessProgress.ts";
import type { EndlessBest } from "../core/endlessProgress.ts";
import { restoreProgress } from "../core/progress.ts";
import type { CampaignProgress } from "../core/progress.ts";
import { restoreSideProgress, SIDE_UNLOCK_KEYS, SIDE4_PROGRESS_REV, sideChapter } from "../core/sideChapters.ts";
import type { SideChapter, SidePurchase } from "../core/sideChapters.ts";
import { restoreShopEquip, restoreShopItems } from "../core/shop.ts";
import type { ShopEquip, ShopItems } from "../core/shop.ts";
import { restoreStarWallet } from "../core/starWallet.ts";
import type { StarWallet } from "../core/starWallet.ts";
import { restoreStorySeen } from "../core/story.ts";
import type { StoryId } from "../core/story.ts";
import type { Difficulty } from "../core/types.ts";
import type { ControlScheme } from "../input/controller.ts";
import { DEFAULT_DRAG_SENSITIVITY } from "../input/drag.ts";
import type { DragSensitivity } from "../input/drag.ts";
import { platform } from "./wx.ts";

const PROGRESS_KEY = "campaignProgress.v1";
const CONTROL_SCHEME_KEY = "controlScheme";
const DRAG_SENSITIVITY_KEY = "dragSensitivity";
const AUTO_DOUBLE_JUMP_KEY = "autoDoubleJump";
const DIFFICULTY_KEY = "difficulty";
const CHARACTER_KEY = "character";
const UNLOCKED_CHARACTERS_KEY = "unlockedCharacters";
const STORY_SEEN_KEY = "storySeen";
const ENDLESS_BEST_KEY = "endlessBest";
const STAR_WALLET_KEY = "starWallet";
const SHOP_OWNED_KEY = "shopOwned";
const SHOP_EQUIP_KEY = "shopEquip";
const SHOP_ITEMS_KEY = "shopItems";
const SIDE_PROGRESS_KEY = "sideProgress.v1";
const ACHIEVEMENTS_KEY = "achievements";

export function loadSideProgress(chapter: SideChapter = 1) {
  try { return restoreSideProgress(platform.getStorageSync(SIDE_PROGRESS_KEY), chapter); }
  catch { return restoreSideProgress(undefined, chapter); }
}

export function saveSideProgress(progress: CampaignProgress) {
  try {
    const saved = platform.getStorageSync(SIDE_PROGRESS_KEY);
    const previous = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
    const rev = progress[401] || progress[402] || progress[403] ? { side4Rev: SIDE4_PROGRESS_REV } : {};
    platform.setStorageSync(SIDE_PROGRESS_KEY, { ...previous, ...progress, ...rev });
  } catch (error) { console.warn("保存外传进度失败", error); }
}

export function loadSideUnlocked(chapter: SideChapter = 1) {
  const key = sideChapter(chapter).unlockKey;
  if (!key) return false;
  try { return platform.getStorageSync(key) === true; }
  catch { return false; }
}

export function loadShopEquip(owned: readonly string[]) {
  try {
    const raw = platform.getStorageSync(SHOP_EQUIP_KEY);
    const equip = restoreShopEquip(raw, owned);
    if (raw && typeof raw === "object" && ("cloud" in raw || "palette" in raw)) saveShopEquip(equip);
    return equip;
  } catch (error) {
    console.warn("读取商店装备存档失败", error);
    return {};
  }
}

export function loadShopItems() {
  try {
    return restoreShopItems(platform.getStorageSync(SHOP_ITEMS_KEY));
  } catch (error) {
    console.warn("读取商店道具存档失败", error);
    return restoreShopItems(undefined);
  }
}

export function saveShopEquip(equip: ShopEquip) {
  try {
    platform.setStorageSync(SHOP_EQUIP_KEY, equip);
    return true;
  } catch (error) {
    console.warn("保存商店装备失败", error);
    return false;
  }
}

export function saveShopItems(items: ShopItems) {
  try {
    platform.setStorageSync(SHOP_ITEMS_KEY, items);
    return true;
  } catch (error) {
    console.warn("保存商店道具失败", error);
    return false;
  }
}

type ShopPurchase = SidePurchase | { wallet: StarWallet } & (
  { owned: readonly string[] } | { items: ShopItems } | { unlockedCharacters: readonly boolean[] });

export function saveShopPurchase(previous: StarWallet, purchase: ShopPurchase) {
  try {
    platform.setStorageSync(STAR_WALLET_KEY, purchase.wallet);
  } catch (error) {
    console.warn("保存商店扣款失败", error);
    return false;
  }
  try {
    const sideKey = SIDE_UNLOCK_KEYS.find(key => key in purchase);
    if ("owned" in purchase) platform.setStorageSync(SHOP_OWNED_KEY, purchase.owned);
    else if ("items" in purchase) platform.setStorageSync(SHOP_ITEMS_KEY, purchase.items);
    else if (sideKey) platform.setStorageSync(sideKey, true);
    else if ("unlockedCharacters" in purchase) platform.setStorageSync(UNLOCKED_CHARACTERS_KEY, purchase.unlockedCharacters);
    return true;
  } catch (error) {
    console.warn("保存商店商品失败", error);
    saveStarWallet(previous);
    return false;
  }
}

export function loadShopOwned(): string[] {
  try {
    const saved = platform.getStorageSync(SHOP_OWNED_KEY);
    return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === "string" && id !== ""))] : [];
  } catch (error) {
    console.warn("读取商店外观存档失败", error);
    return [];
  }
}

export function saveShopOwned(owned: readonly string[]) {
  try {
    platform.setStorageSync(SHOP_OWNED_KEY, owned);
  } catch (error) {
    console.warn("保存商店外观存档失败", error);
  }
}

export function loadStarWallet() {
  try {
    return restoreStarWallet(platform.getStorageSync(STAR_WALLET_KEY));
  } catch (error) {
    console.warn("读取星星钱包失败", error);
    return restoreStarWallet(undefined);
  }
}

export function saveStarWallet(wallet: StarWallet) {
  try {
    platform.setStorageSync(STAR_WALLET_KEY, wallet);
  } catch (error) {
    console.warn("保存星星钱包失败", error);
  }
}

export function loadEndlessBest() {
  try {
    return restoreEndlessBest(platform.getStorageSync(ENDLESS_BEST_KEY));
  } catch {
    return null;
  }
}

export function saveEndlessBest(best: EndlessBest) {
  try {
    platform.setStorageSync(ENDLESS_BEST_KEY, best);
  } catch (error) {
    console.warn("保存无尽纪录失败", error);
  }
}

export function loadStorySeen() {
  try {
    return restoreStorySeen(platform.getStorageSync(STORY_SEEN_KEY));
  } catch {
    return restoreStorySeen();
  }
}

export function saveStorySeen(seen: ReadonlySet<StoryId>) {
  try {
    platform.setStorageSync(STORY_SEEN_KEY, [...seen]);
  } catch (error) {
    console.warn("保存剧情记录失败", error);
  }
}

export function loadCharacters(progress: CampaignProgress) {
  try {
    return restoreCharacters(progress, platform.getStorageSync(CHARACTER_KEY),
      platform.getStorageSync(UNLOCKED_CHARACTERS_KEY));
  } catch (error) {
    console.warn("读取角色存档失败", error);
    return restoreCharacters(progress);
  }
}

export function saveCharacters(progress: CharacterProgress) {
  try {
    platform.setStorageSync(UNLOCKED_CHARACTERS_KEY, progress.unlockedCharacters);
    platform.setStorageSync(CHARACTER_KEY, progress.character);
  } catch (error) {
    console.warn("保存角色存档失败", error);
  }
}

export function loadControlScheme(): ControlScheme {
  try {
    return platform.getStorageSync(CONTROL_SCHEME_KEY) === "wheel" ? "wheel" : "drag";
  } catch (error) {
    console.warn("读取操控设置失败", error);
    return "drag";
  }
}

export function loadDifficulty(): Difficulty {
  try {
    return platform.getStorageSync(DIFFICULTY_KEY) === "easy" ? "easy" : "normal";
  } catch (error) {
    console.warn("读取难度设置失败", error);
    return "normal";
  }
}

export function saveDifficulty(difficulty: Difficulty) {
  try {
    platform.setStorageSync(DIFFICULTY_KEY, difficulty);
  } catch (error) {
    console.warn("保存难度设置失败", error);
  }
}

export function saveControlScheme(scheme: ControlScheme) {
  try {
    platform.setStorageSync(CONTROL_SCHEME_KEY, scheme);
  } catch (error) {
    console.warn("保存操控设置失败", error);
  }
}

export function loadDragSensitivity(): DragSensitivity {
  try {
    const saved = platform.getStorageSync(DRAG_SENSITIVITY_KEY);
    if (saved === "low" || saved === "mid" || saved === "high") return saved;
  } catch (error) {
    console.warn("读取拖动灵敏度失败", error);
  }
  return DEFAULT_DRAG_SENSITIVITY;
}

export function saveDragSensitivity(sensitivity: DragSensitivity) {
  try {
    platform.setStorageSync(DRAG_SENSITIVITY_KEY, sensitivity);
  } catch (error) {
    console.warn("保存拖动灵敏度失败", error);
  }
}

export function loadAutoDoubleJump() {
  try {
    return platform.getStorageSync(AUTO_DOUBLE_JUMP_KEY) !== false;
  } catch (error) {
    console.warn("读取上推自动二段跳设置失败", error);
    return true;
  }
}

export function saveAutoDoubleJump(enabled: boolean) {
  try {
    platform.setStorageSync(AUTO_DOUBLE_JUMP_KEY, enabled);
  } catch (error) {
    console.warn("保存上推自动二段跳设置失败", error);
  }
}

export function loadProgress() {
  try {
    return restoreProgress(platform.getStorageSync(PROGRESS_KEY));
  } catch (error) {
    console.warn("读取关卡存档失败", error);
    return restoreProgress();
  }
}

export function saveProgress(progress: CampaignProgress) {
  try {
    platform.setStorageSync(PROGRESS_KEY, progress);
  } catch (error) {
    console.warn("保存关卡存档失败", error);
  }
}

export function loadAchievementsRaw(): unknown {
  try { return platform.getStorageSync(ACHIEVEMENTS_KEY); }
  catch { return undefined; }
}

export function saveAchievementsRaw(data: unknown) {
  try { platform.setStorageSync(ACHIEVEMENTS_KEY, data); return true; }
  catch (error) { console.warn("保存成就存档失败", error); return false; }
}
