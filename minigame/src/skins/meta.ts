// M3.11 / M3.14 centralized skin metadata & SkinPack contract (all numeric values TODO(verify)).
import type { CharacterId, World } from "../core/types.ts";
import type { Appearance, ShopEquip, SkinCosmetic } from "../core/shop.ts";

export type TrailCosmetic = NonNullable<Appearance["trail"]>;

export type SkinSkillId =
  | "pilot" | "mage" | "grape" | "ninja"
  | "mint" | "milk" | "peach" | "mecha";
export type SkinAccessoryId = "windmill" | "grape" | "mintCap" | "peachLeaf" | "crown";

export interface SkinFrameRect {
  readonly rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
}

export interface ResolvedSkinFrame {
  readonly image: HTMLImageElement;
  readonly frame: SkinFrameRect;
}

export interface SkinMeta {
  readonly shortName: string;
  readonly skillDesc: string;
  readonly passiveDesc: string;
  readonly invDesc: string;
  readonly accessory: SkinAccessoryId;
  readonly slug?: string;
}

export const SKIN_KIND_LABEL = "人物皮肤";

/** M3.14: Per-skin metadata (dual-tier light passive + invincible ultimate). TODO(verify) */
export const SKIN_META: Readonly<Record<string, SkinMeta>> = {
  "palette-white": {
    shortName: "御风滑翔",
    skillDesc: "轻降缓冲 · 无敌御风冲刺",
    passiveDesc: "平时：极限下落微减速",
    invDesc: "无敌：下落减半 + 空中御风冲刺",
    accessory: "windmill",
    slug: "palette_white",
  },
  "skin-white-mage": {
    shortName: "星尘四段跳",
    skillDesc: "星门穿屏 · 无敌4段星爆",
    passiveDesc: "平时：左右边缘开传送门穿屏并返1次空跳",
    invDesc: "无敌：4段跳 + 空跳星尘震飞小怪",
    accessory: "windmill",
    slug: "white_mage",
  },
  "palette-pink": {
    shortName: "紫花冲击波",
    skillDesc: "移云拔高 · 无敌大圈震怪",
    passiveDesc: "平时：移动云起跳微拔高带花纹",
    invDesc: "无敌：落地大圈紫花波震飞小怪",
    accessory: "grape",
    slug: "palette_pink",
  },
  "skin-pink-ninja": {
    shortName: "樱影疾冲",
    skillDesc: "灵巧变向 · 无敌樱影疾冲",
    passiveDesc: "平时：二段跳空中变向更灵巧",
    invDesc: "无敌：二段跳樱影疾冲撞飞小怪",
    accessory: "grape",
    slug: "pink_ninja",
  },
  "palette-lazy": {
    shortName: "薄荷泡泡盾",
    skillDesc: "轻吸星星 · 无敌吸星+泡泡盾",
    passiveDesc: "平时：贴身小半径轻吸星星",
    invDesc: "无敌：扩大吸星 + 结束获1层盾",
    accessory: "mintCap",
    slug: "palette_lazy",
  },
  "skin-lazy-milk": {
    shortName: "暖冬慢享",
    skillDesc: "弹簧滞空 · 无敌减速+续杯",
    passiveDesc: "平时：弹簧云顶峰多滞空2帧",
    invDesc: "无敌：小怪减速60% + 吃星续杯",
    accessory: "mintCap",
    slug: "lazy_milk",
  },
  "palette-egg": {
    shortName: "三向散花弹",
    skillDesc: "弹簧礼花 · 无敌三向齐射",
    passiveDesc: "平时：弹簧/加速环上放1颗礼花弹",
    invDesc: "无敌：定时齐射三向散花弹",
    accessory: "peachLeaf",
    slug: "palette_egg",
  },
  "skin-egg-mecha": {
    shortName: "双星轨道球",
    skillDesc: "冲刺护晕 · 无敌双球扫怪",
    passiveDesc: "平时：加速环冲刺电磁护晕弹怪",
    invDesc: "无敌：双轨道光球绕身扫飞小怪",
    accessory: "peachLeaf",
    slug: "egg_mecha",
  },
  "skin-amen-rainbow": {
    shortName: "彩虹光幕",
    skillDesc: "长闪烁微光 · 无敌彩虹光幕",
    passiveDesc: "平时：受击无敌延长 + 落点彩虹微光",
    invDesc: "无敌：展开大圈彩虹光幕弹飞小怪",
    accessory: "crown",
    slug: "amen_rainbow",
  },
  "skin-amen-storm": {
    shortName: "落雷天罚",
    skillDesc: "空跳电弧 · 无敌双道落雷",
    passiveDesc: "平时：二段跳脚底电弧震飞贴身小怪",
    invDesc: "无敌：定时精准劈落垂直闪电（至多2道）",
    accessory: "crown",
    slug: "amen_storm",
  },
  "crown-palette": {
    shortName: "",
    skillDesc: "全角色金冠礼服 · 保留原特技",
    passiveDesc: "外观：全角色专属金冠礼服贴图",
    invDesc: "特技：完整保留各角色原版特技",
    accessory: "crown",
  },
};

export const DEFAULT_POWER_DESC: readonly string[] = [
  "无敌时可以三段跳",
  "无敌时从云上起跳更高",
  "无敌时自动吸来屏幕里的星星",
  "无敌时自动放光弹击飞敌人",
  "无敌时召唤小雷阵雨劈飞小怪",
];

export interface SkinPack {
  readonly kindLabel: string;
  meta(id: string | undefined): SkinMeta | undefined;
  defaultDesc(character: CharacterId): string;
  cycle(equip: ShopEquip, owned: readonly string[], c: CharacterId, dir: -1 | 1): ShopEquip | null;
  drawSkinBar(ctx: CanvasRenderingContext2D, art: { panel(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k?: string): void },
              active: CharacterId, equip: ShopEquip, owned: readonly string[], bar: { x: number; y: number; w: number; h: number }): void;
  drawShopSkin(ctx: CanvasRenderingContext2D, item: SkinCosmetic, box: { x: number; y: number; w: number; h: number },
               activeChar?: CharacterId, fallback?: () => void): void;
  introInfo(id: CharacterId, skin: SkinCosmetic | undefined, baseLines: readonly string[]): { lines: readonly string[]; sub: string };
  resolveFrame?(skinId: string, key: string): ResolvedSkinFrame | null;
  ensureSkin?(skinId: string | undefined, character?: CharacterId): Promise<void>;
  releaseUnused?(keepSlugs?: readonly string[]): void;
  drawAccessory?(ctx: CanvasRenderingContext2D, key: string, left: number, top: number, w: number, h: number, skinId: string): void;
  drawSleepShield?(ctx: CanvasRenderingContext2D, x: number, y: number, dir: -1 | 1, tick: number): void;
  drawSkinFx?(ctx: CanvasRenderingContext2D, world: Readonly<World>, x: number, y: number, dir: -1 | 1, camera: number, alpha: number): void;
  drawTrail?(ctx: CanvasRenderingContext2D, trail: TrailCosmetic, world: Readonly<World>, camera: number, alpha: number, hidePlayer: boolean): void;
  drawShopTrail?(ctx: CanvasRenderingContext2D, trail: TrailCosmetic, cx: number, cy: number, width: number, height: number): void;
}
