// M3.3b: Side 2 presentation hooks (moved out of render/renderer.ts; ships in subpkg_side2/side2.js).
import type { World, WorldMod } from "../core/types.ts";
import type { Side2Hooks } from "../fx/side2.ts";
import { FlipBeast } from "./flipBeast.ts";

const W = 768;
const H = 1024;
const INK = "#171c44"; // render/renderer.ts text() colour

function text(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, size: number) {
  ctx.fillStyle = INK;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}

export function flipHooks(world: Readonly<World>, fx: () => Side2Hooks | undefined): WorldMod {
  return {
    // M3.2b: 12-tick fade instead of the hard-switch indigo tint (renderer keeps the tint when effects are missing).
    drawSky(ctx, _art, _world, width, height) {
      const hooks = fx();
      hooks?.sky(ctx, world, width, height);
      return !!hooks;
    },
    drawBehind(ctx, _art, _world, camera, alpha) {
      fx()?.behind(ctx, world, camera, alpha);
    },
    drawFront(ctx, _art, _world, _camera, alpha, playerX, playerY) {
      fx()?.front(ctx, world, alpha, playerX, playerY);
      if (world.player.flip?.direction === -1 && world.player.state !== "dead" && playerY > H) {
        const x = Math.max(13, Math.min(W - 13, playerX));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x - 11, H - 22);
        ctx.lineTo(x + 11, H - 22);
        ctx.lineTo(x, H - 8);
        ctx.closePath();
        ctx.fillStyle = "#ecedff";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    },
    drawHud(ctx) {
      const boss = world.arena?.boss;
      if (!(boss instanceof FlipBeast) || world.arena?.phase !== "fight" || boss.exited) return;
      if (boss.flipWarning) text(ctx, "重力即将翻转", W / 2, 804, 35);
      if (boss.pulseWarning) text(ctx, "重力脉冲即将到来", W / 2, 852, 30);
      else if ((world.player.flip?.gravityScale ?? 1) > 1) text(ctx, "重力 ×2", W / 2, 852, 30);
    },
  };
}
