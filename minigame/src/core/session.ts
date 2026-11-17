import type { Difficulty } from "./types.ts";

// [本作] GAME_RULES §7 / BOSSES §1. Owned by the level scene, never persisted to storage.
export class LevelSession {
  bossHp: number | null = null;
  // Selection changes now; World snapshots it only at level entry or respawn.
  difficulty: Difficulty;

  constructor(difficulty: Difficulty = "normal") {
    this.difficulty = difficulty;
  }
}
