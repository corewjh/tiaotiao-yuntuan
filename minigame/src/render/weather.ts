import { OBJECT, VIEW, WEATHER } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import type { StageObject } from "../core/types.ts";
import type { Weather } from "../core/weather.ts";
import { DESIGN_HEIGHT as H, DESIGN_WIDTH as W } from "./artwork.ts";
import type { Artwork } from "./artwork.ts";

const SX = W / VIEW, SY = H / VIEW;

export function drawWeather(ctx: CanvasRenderingContext2D, weather: Weather, camera: number, alpha: number) {
  if (camera >= (weather.options.aboveY ?? Infinity)) return;
  const tick = weather.tick + alpha;
  const { mode } = weather.options;
  ctx.save();
  if (mode === "rain") {
    ctx.fillStyle = "rgba(23,30,62,0.24)";
    ctx.fillRect(0, 0, W, H);
    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer ? "#d2efff88" : "#769bc999";
      ctx.lineWidth = layer ? 4 : 2;
      ctx.beginPath();
      for (let i = 0; i < (layer ? 56 : 100); i++) {
        const x = (i * 107 + layer * 61 + 21 - tick * layer + W * 10000) % W;
        const y = (i * 127 + tick * (14 + 15 * layer + i % 4)) % H;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8 - layer * 7, y + 29 + layer * 23);
      }
      ctx.stroke();
    }
    const splash = weather.splash;
    if (splash && tick - splash.tick < 7) {
      const t = tick - splash.tick;
      ctx.fillStyle = "#e5f7ff";
      ctx.globalAlpha *= 1 - t / 7;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(splash.x * SX + i * (8 + 3 * t), (splash.y - camera) * SY - t * (9 - t),
          3 + Math.abs(i) % 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha /= 1 - t / 7;
    }
  } else if (mode === "sun") {
    const light = ctx.createRadialGradient(W, 0, 18, W, 0, W);
    light.addColorStop(0, "#fff2a492");
    light.addColorStop(1, "#fff2a400");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#fff6ce55";
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const y = H * 0.4 + i * 118;
      const ripple = Math.sin(tick / 12 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y - ripple, W * 0.7, y + ripple, W, y);
      ctx.stroke();
    }
  }
  const gust = weather.gust;
  if (gust) {
    const fade = gust.warning ? 1 - (WEATHER.wind.interval - weather.tick % WEATHER.wind.interval - alpha) / WEATHER.wind.warningTicks : 1;
    const span = gust.warning ? 70 + fade * 220 : W + 100;
    const { direction } = gust;
    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.strokeStyle = "#e4f4ffe5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 34; i++) {
      const drift = (i * 131 + tick * 18) % span;
      const x = direction > 0 ? drift : W - drift;
      const y = 115 + (i * 149) % (H - 150);
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + direction * 54, y - 20, x + direction * (96 + i % 4 * 22), y);
      if (i % 4 === 0) {
        ctx.moveTo(x + 9, y + 15);
        ctx.ellipse(x, y + 15, 9, 4, direction * 0.25, 0, Math.PI * 2);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  let flash = false;
  for (const [cloud, strikeAt] of weather.strikes) {
    if (weather.tick < strikeAt) continue;
    const x = (cloud.x + objectBox(cloud.type).width / 2) * SX, y = (cloud.y - camera) * SY;
    const struck = weather.tick === strikeAt;
    ctx.strokeStyle = "#ffeb87";
    ctx.lineWidth = struck ? 10 : 3;
    ctx.beginPath();
    if (struck) {
      flash = true;
      ctx.moveTo(x - 32, 0);
      ctx.lineTo(x + 26, y * 0.35);
      ctx.lineTo(x - 18, y * 0.65);
      ctx.lineTo(x, y);
    } else for (let i = 0; i < 5; i++) {
      const sx = x - 82 + (i * 47 + tick * 11) % 164;
      const sy = y - 15 + i % 2 * 59;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 7, sy - 11);
      ctx.lineTo(sx + 12, sy - 7);
      ctx.lineTo(sx + 17, sy - 14);
    }
    ctx.stroke();
  }
  ctx.restore();
  return flash;
}

export function drawWeatherCloud(ctx: CanvasRenderingContext2D, art: Artwork, obj: StageObject,
                                 weather: Weather | null, x: number, y: number) {
  if (obj.type === OBJECT.thinCloud) {
    const remaining = weather?.melting.get(obj) ?? Infinity;
    ctx.save();
    if (remaining <= WEATHER.sun.meltTicks) {
      ctx.shadowColor = `rgba(255,64,47,${1 - remaining / 25})`;
      ctx.shadowBlur = 12;
    }
    art.sprite(ctx, "plat_thin", x, y);
    ctx.restore();
    return true;
  }
  if (!weather || obj.type !== OBJECT.platform) return false;
  const rain = weather.rainClouds.get(obj)?.depth ?? 0;
  const strikeAt = weather.strikes.get(obj);
  if (strikeAt !== undefined && weather.tick < strikeAt && weather.tick % 4 < 2) {
    art.sprite(ctx, "plat_normal", x, y, undefined, undefined, [255, 202, 69]);
    return true;
  }
  if (rain > 0) {
    const frame = obj.param > 0 ? "plat_move" : "plat_normal";
    art.sprite(ctx, frame, x, y);
    ctx.save();
    ctx.globalAlpha *= rain / WEATHER.rain.maxDepth;
    art.sprite(ctx, frame, x, y, undefined, undefined, "wet");
    ctx.restore();
    return true;
  }
  return false;
}
