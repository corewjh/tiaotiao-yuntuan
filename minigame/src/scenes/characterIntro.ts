import { CHARACTER_IDS } from "../core/characterProgress.ts";
import type { CharacterId } from "../core/types.ts";
import { platform } from "../platform/wx.ts";

export const CHARACTER_INTRO_KEY = "charIntroSeen";
export const CHARACTER_INTRO_BOX = { x: 80, y: 240, w: 608, h: 548 } as const;
export const CHARACTER_BUY_BOX = { x: 210, y: 575, w: 348, h: 57 } as const;
export const CHARACTER_POWERS = [
  { name: "小白团", short: "三段跳", lines: ["无敌时可以三段跳"] },
  { name: "粉粉团", short: "超高跳", lines: ["无敌时从云上起跳更高"] },
  { name: "懒懒团", short: "吸星星", lines: ["无敌时自动吸来屏幕里的星星"] },
  { name: "蛋蛋团", short: "追踪光弹", lines: ["无敌时自动放光弹，", "击飞屏幕里的敌人"] },
  { name: "阿闷", short: "小雷阵雨", lines: ["无敌时召唤迷你小雷云，", "定时劈落小雷电击飞小怪"] },
] as const;
export interface CharacterIntro {
  seen: boolean[];
  open: CharacterId | null;
  purchaseNotice?: string;
}

export function characterPurchaseAt(intro: Readonly<CharacterIntro>, x: number, y: number) {
  const box = CHARACTER_BUY_BOX;
  return intro.open !== null && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h ? intro.open : null;
}

export function restoreCharIntroSeen(value?: unknown) {
  return CHARACTER_IDS.map(id => Array.isArray(value) && value[id] === true);
}

export function loadCharacterIntro(): CharacterIntro {
  let saved: unknown;
  try { saved = platform.getStorageSync(CHARACTER_INTRO_KEY); }
  catch (error) { console.warn("读取角色说明记录失败", error); }
  return { seen: restoreCharIntroSeen(saved), open: null };
}

export function characterIntroTap(intro: CharacterIntro, id: CharacterId, active: CharacterId, unlocked: boolean) {
  const switchCharacter = unlocked && id !== active;
  intro.purchaseNotice = undefined;
  intro.open = !switchCharacter || !intro.seen[id] ? id : null;
  if (unlocked && intro.open !== null && !intro.seen[id]) {
    intro.seen[id] = true;
    try { platform.setStorageSync(CHARACTER_INTRO_KEY, [...intro.seen]); }
    catch (error) { console.warn("保存角色说明记录失败", error); }
  }
  return switchCharacter;
}

export function closeCharacterIntroOutside(intro: CharacterIntro, x: number, y: number) {
  if (intro.open === null) return false;
  const box = CHARACTER_INTRO_BOX;
  if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) intro.open = null;
  return true;
}
