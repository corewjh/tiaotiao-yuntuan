// M3.1 wind textures (moved from render/wind.ts in M3.3b; ships in subpkg_side1/side1.js).
import { WEATHER } from "../core/constants.ts";

// Images are loaded once by the side package. All positions come from simulation time.
export function drawWind(ctx: CanvasRenderingContext2D, images: readonly HTMLImageElement[],
                         tick: number, width: number, height: number) {
  const { interval, warningTicks, duration } = WEATHER.wind;
  const cycle = Math.floor((tick + warningTicks) / interval);
  const age = tick - cycle * interval;
  if (cycle < 1 || age >= duration + 20) return;
  const warning = age < 0;
  const fade = warning ? 1 + age / warningTicks : Math.min(1, (duration + 20 - age) / 20);
  if (fade <= 0) return;
  const eased = fade * fade * (3 - 2 * fade); // M3.2b: soft fade in/out; positions keep the linear fade
  ctx.save();
  const opacity = ctx.globalAlpha;
  if (cycle % 2 === 0) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  for (let layer = 0; layer < (warning ? 1 : 2); layer++) {
    const band = images[layer];
    const travel = width + band.width;
    ctx.globalAlpha = opacity * eased * (layer ? 0.74 : 0.46);
    for (let i = 0; i < 4; i++) {
      const offset = (i * 233 + (age + warningTicks) * (layer ? 24 : 12)) % travel;
      const x = offset * (warning ? fade : 1) - band.width;
      ctx.drawImage(band, x, height * (0.08 + 0.23 * i + layer * 0.09));
    }
  }
  if (!warning) {
    ctx.globalAlpha = opacity * eased * 0.85;
    for (let i = 0; i < 8; i++) {
      const item = images[2 + i % 3];
      const x = (i * 173 + age * (16 + i % 5)) % (width + 64) - 32;
      const y = height * (i + 0.6) / 8 + 15 * Math.sin(age / 9 + i);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + age * (i % 2 ? 0.06 : -0.045));
      ctx.drawImage(item, -item.width / 2, -item.height / 2);
      ctx.restore();
    }
  }
  ctx.restore();
}
