// M3.4: Side 4 (Cloud Song prototype) gameplay module, bundled into minigame/subpkg_side4/side4.js.
import type { BossClass } from "../core/boss/arena.ts";
import type { World } from "../core/types.ts";
import type { SideLevel } from "../platform/side.ts";
import { MUSIC_ENGINE_VERSION } from "../music/index.ts";

export const version = MUSIC_ENGINE_VERSION;

export function bossClass(_level: SideLevel): BossClass | null {
  return null;
}

export function attach(_world: World, _level: SideLevel) {
  // Music hooks will be attached in Chunks 2–4.
}

export function dispose() {
  // Audio resources cleaned up in Chunks 2–4.
}
