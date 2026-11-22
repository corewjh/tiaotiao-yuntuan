import type { BossId } from "./animation.ts";
import { BOSS_PIXELS_Y } from "./animation.ts";
import type { Boss } from "./boss.ts";
import type { Difficulty } from "../types.ts";
import { Dandelion } from "./dandelion.ts";
import { LanternOwl } from "./lanternOwl.ts";
import { LotusBell } from "./lotusBell.ts";
import { Conch } from "./conch.ts";
import { GloomCloud } from "./gloomCloud.ts";
import { BubbleWhale } from "./bubbleWhale.ts";
import { HourglassCamel } from "./hourglassCamel.ts";
import { StormKing } from "./stormKing.ts";
import { ThunderCloud } from "./thunderCloud.ts";
import { FlipBeast } from "./flipBeast.ts";

const TYPES: Partial<Record<BossId, new (difficulty?: Difficulty) => Boss>> = {
  dandelion: Dandelion,
  lantern_owl: LanternOwl,
  lotus_bell: LotusBell,
  conch: Conch,
  gloom_cloud: GloomCloud,
  bubble_whale: BubbleWhale,
  hourglass_camel: HourglassCamel,
  storm_king: StormKing,
  thunder_cloud: ThunderCloud,
  flip_beast: FlipBeast,
};

export interface Arena {
  phase: "climb" | "entry" | "fight";
  frames: number;
  exitFrames: number;
  boss: Boss | null;
  create: new (difficulty?: Difficulty) => Boss;
  presentDuringClimb: boolean;
}

export function createArena(id: BossId | (new (difficulty?: Difficulty) => Boss) | null, difficulty: Difficulty = "normal"): Arena | null {
  if (id === null) return null;
  const create = typeof id === "function" ? id : TYPES[id]!;
  const presentDuringClimb = id === "lotus_bell"; // x.java:2199–2200.
  return { phase: "climb", frames: 0, exitFrames: 0, boss: presentDuringClimb ? new create(difficulty) : null,
    create, presentDuringClimb };
}

export function resetArena(arena: Arena, difficulty: Difficulty = "normal") {
  arena.phase = "climb";
  arena.frames = arena.exitFrames = 0;
  arena.boss = arena.presentDuringClimb ? new arena.create(difficulty) : null;
}

// x.java:2271–2282,2299–2338 and 3690–3728.
export const ENTRY_FRAME = 23;
export const ENTRY_CAMERA_STEP = 3 / BOSS_PIXELS_Y;
export const BOSS_EXIT_FRAMES = 21;
