import type { Arena } from "../core/boss/arena.ts";
import type { BossId } from "../core/boss/animation.ts";
import { ORIGINAL_HEIGHT, ORIGINAL_WIDTH } from "../core/constants.ts";

// x.java:1302–1362. Focal points are in source pixels; two worlds draw in front of the clouds.
const FOCUS: Record<BossId, readonly [number, number]> = {
  dandelion: [120, 0],
  lantern_owl: [240, 50],
  lotus_bell: [120, 160],
  conch: [240, 160],
  gloom_cloud: [60, 0],
  thunder_cloud: [60, 0],
  flip_beast: [120, 0],
  ring_beast: [120, 0],
  bubble_whale: [120, 0],
  hourglass_camel: [60, 0],
  storm_king: [240, 50],
};
const INTRO_HIGHLIGHTS = ["#fff2d4", "#f9bfdb"] as const;
const DEFEAT_HIGHLIGHTS = ["#392747", "#c54567"] as const;

export function drawArenaSky(ctx: CanvasRenderingContext2D, arena: Arena | null, tick: number, width: number,
                             height: number, originY: number, designScale: number, overClouds: boolean) {
  const boss = arena?.boss;
  if (!boss || arena.phase !== "fight") return;
  const front = boss.id === "dandelion" || boss.id === "hourglass_camel";
  if (front !== overClouds) return;

  // x.java:3693–3699. Entry rays stop after tick 20; defeat alternates for 24 updates.
  const red = boss.defeatAge !== null && boss.defeatAge <= 24;
  if (!red && arena.frames > 20) return;
  const flash = tick % 4 < 2 ? 0 : 1;
  ctx.save();
  ctx.globalAlpha = red ? 0.66 : 0.58;
  ctx.fillStyle = red ? DEFEAT_HIGHLIGHTS[flash] : INTRO_HIGHLIGHTS[flash];
  ctx.fillRect(0, 0, width, height);
  if (!red) {
    const [sourceX, sourceY] = FOCUS[boss.id];
    const x = sourceX * width / ORIGINAL_WIDTH;
    const y = originY + sourceY * designScale;
    ctx.fillStyle = INTRO_HIGHLIGHTS[1 - flash];
    // a.java:37–73 triangulates alternating fifths of all four edges.
    const ray = (ax: number, ay: number, bx: number, by: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fill();
    };
    for (let i = 0; i <= 2; i++) {
      const a = 2 * i / 5;
      const b = (2 * i + 1) / 5;
      const c = (2 * i + 2) / 5;
      ray(a * width, 0, b * width, 0);
      ray(a * width, height, b * width, height);
      ray(0, b * height, 0, c * height);
      ray(width, b * height, width, c * height);
    }
  }
  ctx.restore();
}
