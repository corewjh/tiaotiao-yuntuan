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
  const { mode, shade } = weather.options;
  ctx.save();
  if (mode === "rain") {
    ctx.strokeStyle = "rgba(46,87,145,0.26)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 48; i++) {
      const x = (i * 107 + 21) % W;
      const y = (i * 127 + tick * (13 + i % 4)) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 25);
    }
    ctx.stroke();
  } else if (mode === "sun") {
    const light = ctx.createRadialGradient(W, 0, 18, W, 0, W);
    light.addColorStop(0, "#fff2a492");
    light.addColorStop(1, "#fff2a400");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(46,60,105,0.21)";
    for (const area of shade ?? []) {
      ctx.fillRect(area.x * SX, (area.y - camera) * SY, area.width * SX, area.height * SY);
    }
  }
  const gust = weather.gust;
  if (gust) {
    ctx.strokeStyle = gust.warning ? "rgba(59,106,149,0.62)" : "rgba(255,255,255,0.82)";
    ctx.lineWidth = gust.warning ? 3 : 4;
    ctx.beginPath();
    for (let i = 0; i < 18; i++) {
      const drift = (i * 131 + tick * 14) % (gust.warning ? 100 : W);
      const x = gust.direction > 0 ? drift : W - drift;
      const y = 140 + (i * 149) % (H - 190);
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + gust.direction * 34, y - 12, x + gust.direction * 64, y);
    }
    ctx.stroke();
  }
  for (const [cloud, strikeAt] of weather.strikes) {
    if (weather.tick !== strikeAt) continue;
    const x = (cloud.x + objectBox(cloud.type).width / 2) * SX, y = (cloud.y - camera) * SY;
    ctx.strokeStyle = "#ffeb87";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(x - 32, 0);
    ctx.lineTo(x + 26, y * 0.35);
    ctx.lineTo(x - 18, y * 0.65);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWeatherCloud(ctx: CanvasRenderingContext2D, art: Artwork, obj: StageObject,
                                 weather: Weather | null, x: number, y: number) {
  if (obj.type === OBJECT.thinCloud) {
    const remaining = weather?.melting.get(obj) ?? WEATHER.sun.meltTicks;
    const progress = 1 - remaining / WEATHER.sun.meltTicks;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-69, 30);
    ctx.bezierCurveTo(-86, 9, -52, -3, -32, 12);
    ctx.bezierCurveTo(-28, -9, 20, -9, 33, 9);
    ctx.bezierCurveTo(56, 1, 83, 13, 69, 32);
    ctx.bezierCurveTo(56, 51, -58, 51, -69, 30);
    ctx.fillStyle = "#f6eeff";
    ctx.strokeStyle = `rgb(${Math.round(109 + progress * 133)},${Math.round(109 - progress * 51)},132)`;
    ctx.lineWidth = 4 + 3 * progress;
    ctx.fill();
    ctx.stroke();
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
    const wet = Math.ceil(rain / WEATHER.rain.maxDepth * 12) / 12;
    art.sprite(ctx, "plat_normal", x, y, undefined, undefined,
      [255 - Math.round(143 * wet), 255 - Math.round(113 * wet), 255 - Math.round(71 * wet)]);
    return true;
  }
  return false;
}
