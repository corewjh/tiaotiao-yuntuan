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

function drawStormBolt(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number,
                       width: number, jitter: number, seed: number, segs = 10, forks = true) {
  const pts: [number, number][] = [[x0, y0]];
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const off = (Math.sin(seed * 13.7 + i * 5.3) * 0.78 + (i % 2 === 0 ? 0.45 : -0.45)) * jitter;
    pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
  }
  pts.push([x1, y1]);

  const strokePath = () => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    if (forks && segs >= 6) {
      for (const idx of [3, 6]) {
        if (idx >= pts.length - 1) continue;
        const [fx, fy] = pts[idx];
        const side = ((idx + Math.floor(seed)) % 2 === 0) ? 1 : -1;
        const fx1 = fx + side * (jitter * 1.15);
        const fy1 = fy + 58;
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx1, fy1);
        ctx.lineTo(fx1 + side * (jitter * 0.65), fy1 + 48);
      }
    }
    ctx.stroke();
  };

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(76, 130, 255, 0.76)";
  ctx.lineWidth = width + 11;
  strokePath();
  ctx.strokeStyle = "#ffe34d";
  ctx.lineWidth = width + 4;
  strokePath();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2.4, width * 0.52);
  strokePath();
}

/** Thunder-cloud warnings drawn under the Boss body: the chasing-bolt column and the raindrop wind-up. */
export function drawThunderWarnings(ctx: CanvasRenderingContext2D, art: Artwork, boss: ThunderCloud, camera: number, alpha: number) {
  if (boss.exited) return;
  const bx = (boss.px + (boss.x - boss.px) * alpha) * W / VIEW;
  const by = (boss.py + (boss.y - boss.py) * alpha - camera) * H / VIEW;
  if (boss.boltAge >= 0) {
    const column = boss.boltX * W / VIEW;
    const floor = H - 18;
    const elapsed = boss.boltAge - WEATHER.bossBolt.warningTicks;
    const t = boss.boltAge + alpha;
    ctx.save();
    if (elapsed < 0) {
      // Dynamic electric charge corridor + flickering preview arc (Amen-style)
      const charge = Math.max(0, Math.min(1, t / WEATHER.bossBolt.warningTicks));
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.95) ** 2;
      const halfCol = 44 - 10 * charge;
      ctx.globalAlpha *= (0.12 + 0.16 * charge) * pulse;
      ctx.fillStyle = "#5a9bff";
      ctx.fillRect(column - halfCol, 0, halfCol * 2, H);
      ctx.globalAlpha = 0.35 + 0.50 * charge * pulse;
      drawStormBolt(ctx, column, 0, column, floor, 2.5 + 2 * charge, 14 + 8 * charge, Math.floor(t * 0.8), 9, false);
      // Electrified target ring at ground & gathering sparks at top
      ctx.globalAlpha = 0.5 + 0.45 * charge;
      ctx.strokeStyle = "rgba(76, 130, 255, 0.75)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(column, floor, 42 * (1.2 - 0.35 * charge), 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      // Multi-layered Amen-style dynamic branching thunderbolt + electric impact rings!
      const total = LIGHTNING_ANIMATION.frames * LIGHTNING_ANIMATION.ticks_per_frame;
      const life = Math.max(0, 1 - elapsed / Math.max(1, total));
      const flicker = elapsed % 2 === 0 ? 1 : 0.78;
      // Wide luminous electric corridor glow
      ctx.globalAlpha *= 0.28 * life * flicker;
      ctx.fillStyle = "#76b4ff";
      ctx.fillRect(column - 56, 0, 112, H);
      ctx.globalAlpha = Math.min(1, (0.55 + 0.45 * life) * flicker);
      const seed = Math.floor(t * 1.4);
      drawStormBolt(ctx, column, -12, column, floor, 10 * (0.65 + 0.35 * life), 24, seed, 11, true);
      // Secondary twisting companion arc
      ctx.globalAlpha *= 0.72;
      drawStormBolt(ctx, column + (seed % 2 ? 12 : -12), -12, column, floor, 4.5, 32, seed + 19, 8, false);
      // Impact shockwave & crackling sparks at floor
      const ringR = 30 + (1 - life) * 58;
      ctx.globalAlpha = 0.85 * life;
      ctx.strokeStyle = "rgba(76, 130, 255, 0.8)";
      ctx.lineWidth = 8 * life + 2;
      ctx.beginPath();
      ctx.ellipse(column, floor, ringR, ringR * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3.5 * life + 1.5;
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + seed * 0.7;
        const d = 18 + (1 - life) * 52 + (i % 2) * 14;
        ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#ffe34d";
        ctx.beginPath();
        ctx.arc(column + Math.cos(a) * d, floor + Math.sin(a) * d * 0.32 - 8, 4.5 * life + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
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
