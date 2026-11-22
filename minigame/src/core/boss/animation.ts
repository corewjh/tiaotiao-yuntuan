import data from "../../../../data/boss_anim.json" with { type: "json" };
import { ORIGINAL_HEIGHT, ORIGINAL_WIDTH, VIEW } from "../constants.ts";

export type BossId = keyof typeof data.bosses | "thunder_cloud" | "flip_beast" | "ring_beast";
export const BOSS_ORDER: readonly BossId[] = ["dandelion", "lantern_owl", "lotus_bell", "conch",
  "gloom_cloud", "bubble_whale", "hourglass_camel", "storm_king"];

export const BOSS_DESIGN_SCALE = data.scale_to_design;
export const BOSS_PIXELS_X = ORIGINAL_WIDTH / VIEW;
export const BOSS_PIXELS_Y = ORIGINAL_HEIGHT / VIEW;
export const IMPACT_ANIMATION = data.projectiles.impact;
export const LIGHTNING_ANIMATION = data.projectiles.lightning_ball;
export const BUBBLE_ANIMATION = data.projectiles.heart_bubble;

type BoxKind = "body" | "hazard";
interface AnimationData {
  actions: Record<string, { loop: boolean; steps: readonly (readonly number[])[] }>;
  frames: readonly { boxes: readonly (readonly (readonly number[])[])[] }[];
  groups: Record<string, string>;
}
// Independent side-boss poses. Keep the approved contact rectangles while replacing the animation data.
const thunderCloud: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
  },
  frames: [{ boxes: [[[-27, -41, 39, 40]]] }, { boxes: [[[-27, -42, 38, 41]]] }, { boxes: [] }],
  groups: { 0: "body" },
};
// Side 2 body contact spans 43–97 original pixels at the 28-unit patrol height.
const flipBody = { boxes: [[[-32, -27, 64, 54]]] };
const flipBeast: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
  },
  frames: [flipBody, flipBody, { boxes: [] }],
  groups: { 0: "body" },
};
// Side 3 body contact spans 23–61 original pixels at the 18-unit patrol height.
const ringBody = { boxes: [[[-30, -22, 60, 38]]] };
const ringBeast: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
    defeat: { loop: true, steps: [[3, 1]] },
  },
  frames: [ringBody, ringBody, { boxes: [] }, { boxes: [] }],
  groups: { 0: "body" },
};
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
    const poses = id === "thunder_cloud" ? thunderCloud
      : id === "flip_beast" ? flipBeast
      : id === "ring_beast" ? ringBeast : data.bosses[id];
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
