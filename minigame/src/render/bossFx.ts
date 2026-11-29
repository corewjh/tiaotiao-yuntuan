// M3.8 Block 72: Main-package Boss presentation hook contract & subpackage loader.
// All FX logic, particles, and constants live in subpkg_boss/game.js and side chapter bundles.
import type { Boss } from "../core/boss/boss.ts";
import type { World, WorldSound } from "../core/types.ts";
import type { Artwork } from "./artwork.ts";

export interface BossSpriteTransform {
  readonly scale: number;
  readonly dx: number;
  readonly dy: number;
  readonly alpha: number;
  readonly whiten: boolean;
  readonly angle: number;
}

export interface BossFx {
  onTick?(world: Readonly<World>): readonly WorldSound[];
  reset?(): void;
  cameraShake?(alpha: number): { readonly dx: number; readonly dy: number } | null;
  healthRatio?(world: Readonly<World>, boss: Readonly<Boss>, alpha: number): number | undefined;
  spriteTransform?(boss: Readonly<Boss>, world?: Readonly<World>, alpha?: number): BossSpriteTransform;
  drawBack?(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, alpha: number): void;
  drawFront?(ctx: CanvasRenderingContext2D, art: Artwork, world: Readonly<World>, camera: number, alpha: number): void;
}

interface BossFxPackage {
  readonly createBossFx?: () => BossFx;
}

let activeBossFx: BossFx | null = null;

export function getBossFx(): BossFx | null {
  return activeBossFx;
}

export function setBossFx(fx: BossFx | null): void {
  activeBossFx = fx;
}

export function loadMainBossFx(): BossFx | null {
  try {
    const mod = typeof require === "function" ? require("./subpkg_boss/game.js") as BossFxPackage : null;
    return typeof mod?.createBossFx === "function" ? mod.createBossFx() : null;
  } catch {
    return null;
  }
}
