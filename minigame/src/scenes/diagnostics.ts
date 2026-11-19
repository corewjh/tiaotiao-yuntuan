import { packageStatusText } from "../platform/diagnostics.ts";
import { text } from "../render/renderer.ts";

export const DIAGNOSTICS_BOX = { x: 12, y: 12, width: 420, height: 128 };

export function drawDiagnostics(ctx: CanvasRenderingContext2D,
                                music: { requested: string; current: string; state: string }) {
  const box = DIAGNOSTICS_BOX;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillRect(box.x, box.y, box.width, box.height);
  const lines = [packageStatusText("bgm"), packageStatusText("boss"), packageStatusText("story"),
    `BGM 请求 ${music.requested} / 当前 ${music.current}`, `播放状态: ${music.state}`];
  for (const [index, line] of lines.entries()) text(ctx, line, box.x + box.width / 2, box.y + 19 + index * 22, 16);
}
