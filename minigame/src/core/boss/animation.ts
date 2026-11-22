import data from "../../../../data/boss_anim.json" with { type: "json" };
import { ORIGINAL_HEIGHT, ORIGINAL_WIDTH, VIEW } from "../constants.ts";

export type MainBossId = keyof typeof data.bosses;
/** Campaign Bosses use the ids in boss_anim.json; side Bosses bring their own id and poses (registerBossPoses). */
export type BossId = MainBossId | (string & {});
export const BOSS_ORDER: readonly MainBossId[] = ["dandelion", "lantern_owl", "lotus_bell", "conch",
  "gloom_cloud", "bubble_whale", "hourglass_camel", "storm_king"];

export const BOSS_DESIGN_SCALE = data.scale_to_design;
export const BOSS_PIXELS_X = ORIGINAL_WIDTH / VIEW;
export const BOSS_PIXELS_Y = ORIGINAL_HEIGHT / VIEW;
export const IMPACT_ANIMATION = data.projectiles.impact;
export const LIGHTNING_ANIMATION = data.projectiles.lightning_ball;
export const BUBBLE_ANIMATION = data.projectiles.heart_bubble;

type BoxKind = "body" | "hazard";
export interface AnimationData {
  actions: Record<string, { loop: boolean; steps: readonly (readonly number[])[] }>;
  frames: readonly { boxes: readonly (readonly (readonly number[])[])[] }[];
  groups: Record<string, string>;
}
// M3.3b: side Bosses declare their own pose tables next to their class and register them here.
const SIDE_POSES = new Map<string, AnimationData>();
export function registerBossPoses(id: string, poses: AnimationData) {
  SIDE_POSES.set(id, poses);
}
export interface BossBox {
  kind: BoxKind;
  x: number;
  y: number;
  width: number;
  height: number;
}

export class BossAnimation {
  private readonly data: AnimationData;
  private stepIndex = 0;
  private frameAge = 0;
  action: string;
  done = false;

  constructor(animation: AnimationData, firstAction: string) {
    this.data = animation;
    this.action = firstAction;
  }

  static body(id: BossId, action: string) {
    const poses = id in data.bosses ? data.bosses[id as MainBossId] : SIDE_POSES.get(id);
    if (!poses) throw new Error(`no poses: ${id}`);
    return new BossAnimation(poses, action);
  }

  static lotusVine(action: string) {
    return new BossAnimation(data.bosses.lotus_bell.overlay, action);
  }

  get frame() { return this.data.actions[this.action].steps[this.stepIndex][0]; }
  get duration() { return this.data.actions[this.action].steps.reduce((sum, [, hold]) => sum + hold, 0); }
  get boxes(): BossBox[] {
    return this.data.frames[this.frame].boxes.flatMap((group, index) => {
      const kind = this.data.groups[index];
      if (kind !== "body" && kind !== "hazard") return [];
      return group.map(([x, y, width, height]) => ({ kind, x, y, width, height }));
    });
  }

  play(action: string) {
    this.action = action;
    this.stepIndex = this.frameAge = 0;
    this.done = false;
  }

  holdLastFrame() {
    this.stepIndex = this.data.actions[this.action].steps.length - 1;
    this.frameAge = 0;
    this.done = true;
  }

  // Each step is already in 60 ms ticks, including the source's extra hold tick.
  tick(waitScale = 1) {
    if (this.done) return;
    const { steps, loop } = this.data.actions[this.action];
    if (++this.frameAge < Math.trunc(steps[this.stepIndex][1] * waitScale)) return;
    this.frameAge = 0;
    if (this.stepIndex + 1 < steps.length) this.stepIndex++;
    else if (loop) this.stepIndex = 0;
    else this.done = true;
  }
}
