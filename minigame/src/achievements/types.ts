// M3.12 Achievement System — shared types (type-only import from main package = 0 B emitted).
import type { CampaignProgress } from "../core/progress.ts";
import type { EndlessBest } from "../core/endlessProgress.ts";
import type { SideChapter } from "../core/sideChapters.ts";
import type { World } from "../core/types.ts";

export type AchievementCategory = "main" | "boss" | "endless" | "collect" | "side" | "hidden";
export type AchievementFilter = "all" | AchievementCategory;

export interface AchievementDef {
  readonly id: string;
  readonly category: AchievementCategory;
  readonly title: string;
  readonly desc: string;
  readonly reward: number;
  readonly hidden?: boolean;
  readonly target: number;
  readonly unit?: string;
  readonly icon: "flag" | "crown" | "boss" | "shield" | "cloud" | "star" | "skin" | "portal";
  readonly accent: string;
}

export interface AchievementSave {
  unlocked: Record<string, number>;
  claimed: Record<string, true>;
  stats?: Record<string, number>;
}

export interface AchievementSnapshot {
  readonly progress: Readonly<CampaignProgress>;
  readonly sideProgress: Readonly<Partial<Record<SideChapter, Readonly<CampaignProgress>>>>;
  readonly endlessBest: Readonly<EndlessBest> | null;
  readonly unlockedCharacters: readonly boolean[];
  readonly shopOwned: readonly string[];
}

export type AchievementEvent =
  | { readonly type: "clear"; readonly levelId: number; readonly isBoss: boolean; readonly isSide: boolean;
      readonly crowns: number; readonly medals: number; readonly damaged: boolean; readonly paidSkin: boolean;
      readonly character?: number }
  | { readonly type: "endless"; readonly height: number; readonly medals: number; readonly ended?: boolean }
  | { readonly type: "medals"; readonly medals: number }
  | { readonly type: "shop" };

export interface AchievementPanelView {
  filter: AchievementFilter;
  page: number;
  notice?: string;
}

export interface AchievementArt {
  panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key?: string): void;
  sprite(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w?: number, h?: number): void;
}

export interface AchievementViewport {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly topSafe?: number;
}

export type AchievementPanelAction =
  | { readonly type: "close" }
  | { readonly type: "filter"; readonly filter: AchievementFilter }
  | { readonly type: "page"; readonly page: number }
  | { readonly type: "claim"; readonly id: string }
  | { readonly type: "claimAll" };

export interface AchievementEvalResult {
  readonly save: AchievementSave;
  readonly changed: boolean;
  readonly newlyUnlocked: readonly AchievementDef[];
}

export interface AchievementClaimResult {
  readonly save: AchievementSave;
  readonly reward: number;
  readonly ids: readonly string[];
}

export interface AchievementHost {
  load(): unknown;
  save(data: AchievementSave): boolean;
  snapshot(): AchievementSnapshot;
  addStars(amount: number): void;
}

export interface AchievementPack {
  init(host: AchievementHost): void;
  onStartRun(): void;
  onWorldTick(world: Readonly<World>): void;
  onFinish(world: Readonly<World>, levelId: number, isBoss: boolean, isSide: boolean): void;
  onShop(): void;
  hasUnclaimed(): boolean;
  open(): void;
  isOpen(): boolean;
  touch(x: number, y: number, viewport?: AchievementViewport): "ui_tap" | "ui_back" | null;
  advanceToast(elapsedMs: number): void;
  drawPanel(ctx: CanvasRenderingContext2D, art: AchievementArt, balance: number, viewport?: AchievementViewport): void;
  drawToast(ctx: CanvasRenderingContext2D, art: AchievementArt, topY?: number): void;
  getSave(): Readonly<AchievementSave>;
}
