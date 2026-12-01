import type { CHARACTER, DIFFICULTY, PLAYER_BOX_PIXELS } from "./constants.ts";
import type { Arena } from "./boss/arena.ts";
import type { Boss } from "./boss/boss.ts";
import type { LevelSession } from "./session.ts";
import type { EndlessRun } from "./endlessRun.ts";
import type { RunModifiers } from "./runModifiers.ts";
import type { GravityFlip } from "./flip.ts";
import type { Weather } from "./weather.ts";

export type JumpDirection = "L" | "M" | "R";
export type Difficulty = keyof typeof DIFFICULTY;
export interface InputSnapshot {
  heldL: boolean;
  heldR: boolean;
  pressL: boolean;
  pressR: boolean;
  pressJump: JumpDirection | null;
}
export const NO_INPUT: Readonly<InputSnapshot> = {
  heldL: false, heldR: false, pressL: false, pressR: false, pressJump: null,
};

export type PlayerState = keyof typeof PLAYER_BOX_PIXELS;
export type CharacterId = typeof CHARACTER[keyof typeof CHARACTER];
export interface Player {
  readonly character: CharacterId;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  coast: number;
  state: PlayerState;
  age: number;
  heldGravity: number;
  extraJumps: number;
  jumpBuffer: { direction: JumpDirection; ticks: number } | null;
  invincible: number;
  blink: number;
  facing: -1 | 1;
  landed: boolean;
  previouslyLanded: boolean;
  flip?: GravityFlip;
  bossKnock?: { E: number; direction: -1 | 1; firstFrame: boolean };
  skin?: string;
  sleepShield?: boolean;
  scatterTimer?: number;
  springHang?: number;
  ninjaTurn?: number;
  skinDash?: { vx: number; vy: number; ticks: number; kind: "pilot" | "ninja" };
  invExtend?: number;
  orbitAngle?: number;
  amenTimer?: number;
  skinFx?: { kind: string; x: number; y: number; age: number; tx?: number; ty?: number }[];
}

export interface StageObject {
  type: number;
  param: number;
  startX: number;
  patrolX?: number;
  x: number;
  y: number;
  px: number;
  py: number;
  direction: -1 | 1;
  age: number;
  vanish: number;
  flipVanish?: number;
  sink: number;
  pressed: number;
  breaks: number;
  used: boolean;
  consumed: boolean;
  curseLocked: boolean;
  flagRaisedAt: number | null;
  hit: { age: number; vx: number; vy: number } | null;
  slowCarry?: number;
  baseY?: number;
  shotTimer?: number;
  shotWarn?: boolean;
  dashTicks?: number;
  dashCd?: number;
}

export interface EnemyShot extends ScreenPoint {
  vx: number;
  vy: number;
}

export type WorldSound =
  | "jump" | "double_jump" | "spring" | "boost" | "ring_score" | "medal" | "enemy_hit"
  | "hurt" | "medal_scatter" | "vanish" | "spike" | "inv_get" | "extra_life" | "time_warn"
  | "death" | "clear" | "gameover" | "score_roll" | "curse_fire" | "new_friend";
export type LevelRows = readonly (readonly number[])[];
export interface ScreenPoint { x: number; y: number; px: number; py: number }
export interface CurseShot extends ScreenPoint {
  target: StageObject | null;
  boss: Boss | null;
  vx?: number;
  vy?: number;
}
export interface Coin extends ScreenPoint {
  sampleX: number; speed: number; direction: -1 | 1; a: number; b: number; c: number;
}
export interface ComboLabel extends ScreenPoint { points: number; age: number; vy: number }

// [本作] TODO(verify): M2.8d keeps only these four fields at each first checkpoint landing.
export interface CheckpointSnapshot {
  readonly medals: number;
  readonly score: number;
  readonly seconds: number;
  readonly extraLifeAwarded: boolean;
}

export interface Settlement {
  newFriend?: CharacterId;
  newFriendSoundPlayed?: boolean;
  processScore: number;
  medals: number;
  timeBonus: number;
  total: number;
  collectionComplete: boolean;
  crowns: number;
  crownTimeSeconds: number;
  crownRevealTicks: number;
  shownMedals: number;
  shownTimeBonus: number;
}

export interface WorldMod {
  onLand?(world: World, obj: StageObject): void;
  onHurt?(world: World): void;
  stepBefore?(world: World): void;
  stepCamera?(world: World): boolean;
  stepAfter?(world: World): void;
  /** Override the fall boundary. Undefined retains the default bottom-edge rule. */
  isOutOfView?(world: Readonly<World>): boolean | undefined;
  /** M3.6 optional hook: return true to handle fall-out (e.g. cloud respawn) instead of enterDeath. */
  onFallOut?(world: World): boolean;
  /** M3.6 optional flag: disable countdown timer & timeout death when true. */
  readonly noTimer?: boolean;
  /** M3.6 optional flag: skip star wallet, daily cap, crowns, and progress recording on clear. */
  readonly noEconomy?: boolean;
  /** M3.6 optional flag: replace mainline clear menu completely with drawClear / touchClear. */
  readonly customClear?: boolean;
  /** M3.6 optional flag: replace mainline victory cutscene & FINISH_FRAMES auto-clear with custom summit transition. */
  readonly customTransition?: boolean;
  /** M3.6 optional hook: advance custom summit transition while world.result === "finishing". */
  stepTransition?(world: World, elapsedMs: number): void;
  /** M3.6 optional hook: skip custom summit transition on tap and complete into "clear". */
  skipTransition?(world: World): void;
  /** M3.6 optional hook: freeze world physics while an in-stage modal/transition (e.g. mood cards) is open. */
  isFrozen?(): boolean;
  /** M3.6 optional hook: hide the pause bubble while a modal or transition is active. */
  hidePause?(): boolean;
  onReset?(world: World): void;
  // Presentation hooks, called by render/renderer.ts in this order (M3.3b: lets side packages own their drawing).
  /** Side-stage sky overlay drawn after the background; return true when it replaced the default tint. */
  drawSky?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, width: number, height: number): boolean;
  /** Behind everything in the world layer (weather). */
  drawBackdrop?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, alpha: number): void;
  /** Draws a cloud in place of the default sprite; return true when drawn. */
  drawCloud?(ctx: CanvasRenderingContext2D, art: unknown, obj: StageObject, x: number, y: number): boolean;
  /** The default cloud sprite is drawn highlighted this frame. */
  cloudHighlight?(obj: StageObject): boolean;
  drawBehind?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, alpha: number): void;
  drawBeforeBoss?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, alpha: number): void;
  drawAfterBoss?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, alpha: number): void;
  /** Full-screen overlay after the world and cloud sea (flashes). */
  drawOverlay?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>): void;
  drawFront?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, alpha: number,
             playerX: number, playerY: number): void;
  /** M3.6 optional hook: return true to replace default campaign HUD with a custom HUD. */
  drawCustomHud?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>, camera: number, rightY: number): boolean;
  /** After the HUD, before the Boss health bar (warnings). */
  drawHud?(ctx: CanvasRenderingContext2D, art: unknown, world: Readonly<World>): void;
  /** Optional clear-screen replay hooks (used by Side 4 Cloud Song). */
  onClear?(world: World): void;
  stepClear?(elapsedMs: number): void;
  drawClear?(ctx: CanvasRenderingContext2D, art: unknown): void;
  touchClear?(x: number, y: number): boolean;
  /** M3.6b optional clear-screen drag hooks for reordering phrase cards. */
  touchClearMove?(x: number, y: number): void;
  touchClearEnd?(x: number, y: number): boolean;
  /** Optional in-play overlay tap hook (e.g. Side 4 403 dev/trial debug panel). */
  touchPlay?(x: number, y: number): boolean;
  onAudioStop?(): void;
  onAudioResume?(): void;
}

export interface World {
  endless: EndlessRun | null;
  weather: Weather | null;
  sideMod?: WorldMod | null;
  modifiers: RunModifiers;
  difficulty: Difficulty;
  readonly session: LevelSession;
  arenaCloud: { x: number; y: number; ticks: number; inverted?: boolean } | null;
  readonly character: CharacterId;
  rows: LevelRows;
  player: Player;
  objects: StageObject[];
  tick: number;
  paused: boolean;
  camera: number;
  previousCamera: number;
  cameraTop: number;
  mapHeight: number;
  goal: number | null;
  finishOnGoalLanding: boolean;
  autoRiseLine: number | null;
  autoRiseUsed: boolean;
  arena: Arena | null;
  checkpoint: number;
  // [本作] TODO(verify): in-session only; revisiting a marker cannot overwrite its snapshot.
  checkpointSnapshots: Partial<Record<number, CheckpointSnapshot>>;
  lastCheckpointSnapshot: CheckpointSnapshot | null;
  lives: number;
  medals: number;
  seconds: number;
  score: number;
  finishFrames: number;
  settlement: Settlement | null;
  medalChain: number;
  enemyChain: number;
  extraLifeAwarded: boolean;
  extraLifeFlash: number;
  combo: ComboLabel | null;
  coins: Coin[];
  curseShots: CurseShot[];
  enemyTier?: number;
  enemyShots?: EnemyShot[];
  sounds: WorldSound[];
  result: "playing" | "finishing" | "clear" | "gameover";
  random: () => number;
}
