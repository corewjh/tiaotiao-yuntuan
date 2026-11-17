import type { BossId } from "./animation.ts";
import { BOSS_PIXELS_Y } from "./animation.ts";
import type { Boss } from "./boss.ts";
import { Dandelion } from "./dandelion.ts";
import { LanternOwl } from "./lanternOwl.ts";

const TYPES: Partial<Record<BossId, new () => Boss>> = {
  dandelion: Dandelion,
  lantern_owl: LanternOwl,
};

export interface Arena {
  phase: "climb" | "entry" | "fight";
  frames: number;
  exitFrames: number;
  boss: Boss | null;
  create: new () => Boss;
}

export function createArena(id: BossId | null): Arena | null {
  const create = id === null ? undefined : TYPES[id];
  return create ? { phase: "climb", frames: 0, exitFrames: 0, boss: null, create } : null;
}

export function resetArena(arena: Arena) {
  arena.phase = "climb";
  arena.frames = arena.exitFrames = 0;
  arena.boss = null;
}

// x.java:2271–2282,2299–2338 and 3690–3728.
export const ENTRY_FRAME = 23;
export const ENTRY_CAMERA_STEP = 3 / BOSS_PIXELS_Y;
export const BOSS_EXIT_FRAMES = 21;
