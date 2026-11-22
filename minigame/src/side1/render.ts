// M3.1 / M3.2b weather drawing (moved from render/weather.ts in M3.3b; ships in subpkg_side1/side1.js).
import { drawWind } from "./wind.ts";
import { OBJECT, VIEW, WEATHER } from "../core/constants.ts";
import { objectBox } from "../core/objects.ts";
import { LIGHTNING_ANIMATION } from "../core/boss/animation.ts";
import type { StageObject, World, WorldMod } from "../core/types.ts";
import { ThunderCloud } from "./thunderCloud.ts";
import type { Weather } from "./weather.ts";
import type { Artwork } from "../render/artwork.ts";
import type { Side1Hooks } from "../fx/side1.ts";

// Design canvas (render/artwork.ts DESIGN_WIDTH/HEIGHT), repeated so the package does not bundle the atlases.
const W = 768, H = 1024;
const SX = W / VIEW, SY = H / VIEW;

export function drawWeather(ctx: CanvasRenderingContext2D, art: Artwork, weather: Weather, camera: number, alpha: number,
                            fx?: Side1Hooks) {
  if (camera >= (weather.options.aboveY ?? Infinity)) return;
  const tick = weather.tick + alpha;
  const { mode } = weather.options;
  // M3.2b: when the side effects loaded they replace the plain rain streaks, splash, sun and bolt drawing.
  ctx.save();
  if (mode === "rain") {
    ctx.fillStyle = "rgba(23,30,62,0.24)";
    ctx.fillRect(0, 0, W, H);
    for (let layer = 0; !fx && layer < 2; layer++) {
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
    if (!fx && splash && tick - splash.tick < 7) {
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
  } else if (mode === "sun" && !fx) {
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
  if (mode === "wind" || mode === "windLightning") drawWind(ctx, art.windImages, tick, W, H);
  fx?.draw(ctx, weather, camera, tick);
  let flash = false;
  if (!fx) for (const [cloud, strikeAt] of weather.strikes) {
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

/** Thunder-cloud warnings drawn under the Boss body: the chasing-bolt column and the raindrop wind-up. */
export function drawThunderWarnings(ctx: CanvasRenderingContext2D, art: Artwork, boss: ThunderCloud, camera: number, alpha: number) {
  if (boss.exited) return;
  const bx = (boss.px + (boss.x - boss.px) * alpha) * W / VIEW;
  const by = (boss.py + (boss.y - boss.py) * alpha - camera) * H / VIEW;
  if (boss.boltAge >= 0) {
    const column = boss.boltX * W / VIEW;
    const floor = H - 12;
    const elapsed = boss.boltAge - WEATHER.bossBolt.warningTicks;
    if (elapsed < 0) {
      ctx.save();
      ctx.strokeStyle = "#fff1a6";
      ctx.lineWidth = 3;
      ctx.globalAlpha *= 0.55 + 0.4 * Math.sin(boss.boltAge * 0.7) ** 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(column, 0);
      for (let i = 1; i <= 16; i++) ctx.lineTo(column + (i % 2 ? 6 : -6), floor * i / 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(column, floor, 34, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      const frame = Math.floor(elapsed / LIGHTNING_ANIMATION.ticks_per_frame);
      art.sprite(ctx, `side_bolt_${frame}`, column, H / 2, 110, H);
    }
  }
  if (boss.rainWarning) art.sprite(ctx, "boss_shot_raindrop_0", bx, by + 18, 34);
}

/** The Side 1 presentation hooks installed on each weather world (see WorldMod in core/types.ts). */
export function weatherHooks(world: Readonly<World>, fx: () => Side1Hooks | undefined): WorldMod {
  let lightningFlash = false;
  return {
    drawBackdrop(ctx, art, _world, camera, alpha) {
      lightningFlash = !!world.weather && !!drawWeather(ctx, art as Artwork, world.weather, camera, alpha, fx());
    },
    drawCloud(ctx, art, obj, x, y) {
      return (!!world.weather || obj.type === OBJECT.thinCloud) && drawWeatherCloud(ctx, art as Artwork, obj, world.weather, x, y);
    },
    cloudHighlight(obj) {
      const weather = world.weather;
      return !!weather?.springFlicker(obj) && weather.tick % 4 < 2;
    },
    drawBeforeBoss(ctx, art, _world, camera, alpha) {
      const boss = world.arena?.boss;
      if (boss instanceof ThunderCloud) drawThunderWarnings(ctx, art as Artwork, boss, camera, alpha);
    },
    drawAfterBoss(ctx, _art, _world, camera, alpha) {
      fx()?.bossDraw(ctx, world, camera, alpha);
    },
    drawOverlay(ctx) {
      if (world.weather) fx()?.flash(ctx, world.weather);
      if (lightningFlash) {
        ctx.fillStyle = "#fffae38c";
        ctx.fillRect(0, 0, W, H);
      }
    },
  };
}
