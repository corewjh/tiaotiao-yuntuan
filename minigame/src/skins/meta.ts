// M3.11 centralized skin metadata & skill constants (all numeric values TODO(verify)).
import type { CharacterId } from "../core/types.ts";
import type { ShopEquip, SkinCosmetic } from "../core/shop.ts";

export type SkinSkillId = "glide" | "shockwave" | "sleepShield" | "scatter";
export type SkinAccessoryId = "windmill" | "grape" | "mintCap" | "peachLeaf" | "crown";

export interface SkinMeta {
  readonly shortName: string;
  readonly skillDesc: string;
  readonly accessory: SkinAccessoryId;
}

export const SKIN_KIND_LABEL = "人物皮肤";

/** Block 83-84: Per-skin metadata (skill descriptions <= 16 chars, banner short names, accessory IDs). TODO(verify) */
export const SKIN_META: Readonly<Record<string, SkinMeta>> = {
  "palette-white": { shortName: "滑翔", skillDesc: "无敌时下落减半，二段跳回1次", accessory: "windmill" },
  "palette-pink": { shortName: "落地冲击波", skillDesc: "无敌时落地冲击波击飞周围小怪", accessory: "grape" },
  "palette-lazy": { shortName: "睡眠护盾", skillDesc: "无敌结束获1层护盾挡1次伤", accessory: "mintCap" },
  "palette-egg": { shortName: "散花弹", skillDesc: "无敌时定时齐射三向直线光弹", accessory: "peachLeaf" },
  "crown-palette": { shortName: "", skillDesc: "全角色可用 · 保留原特技", accessory: "crown" },
};

export const DEFAULT_POWER_DESC: readonly string[] = [
  "无敌时可以三段跳",
  "无敌时从云上起跳更高",
  "无敌时自动吸来屏幕里的星星",
  "无敌时自动放光弹击飞敌人",
];

export interface SkinPack {
  readonly kindLabel: string;
  meta(id: string | undefined): SkinMeta | undefined;
  defaultDesc(character: CharacterId): string;
  cycle(equip: ShopEquip, owned: readonly string[], c: CharacterId, dir: -1 | 1): ShopEquip | null;
  drawSkinBar(ctx: CanvasRenderingContext2D, art: { panel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k?: string): void },
              active: CharacterId, equip: ShopEquip, owned: readonly string[], bar: { x: number; y: number; w: number; h: number }): void;
  drawShopSkin(ctx: CanvasRenderingContext2D, item: SkinCosmetic, box: { x: number; y: number; w: number; h: number }): void;
  introInfo(id: CharacterId, skin: SkinCosmetic | undefined, baseLines: readonly string[]): { lines: readonly string[]; sub: string };
  drawAccessory?(ctx: CanvasRenderingContext2D, key: string, left: number, top: number, w: number, h: number, skinId: string): void;
  drawSleepShield?(ctx: CanvasRenderingContext2D, x: number, y: number, dir: -1 | 1, tick: number): void;
}
