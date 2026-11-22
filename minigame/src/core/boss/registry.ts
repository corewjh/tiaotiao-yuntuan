// M3.3b: side Bosses register their class under their own id so string-id callers (old tests, replays) can build
// them. Kept apart from arena.ts so side packages do not bundle the eight campaign Boss classes.
import type { Boss } from "./boss.ts";
import type { Difficulty } from "../types.ts";

export type BossClass = new (difficulty?: Difficulty) => Boss;

export const SIDE_BOSS_TYPES = new Map<string, BossClass>();
export function registerBossType(id: string, create: BossClass) {
  SIDE_BOSS_TYPES.set(id, create);
}
