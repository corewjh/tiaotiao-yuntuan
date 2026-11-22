"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/fx/side1.ts
var side1_exports = {};
__export(side1_exports, {
  BossFxState: () => BossFxState,
  FX1: () => FX1,
  FX1_DRAWS: () => FX1_DRAWS,
  FX1_MAX_DRAWS: () => FX1_MAX_DRAWS,
  afterglow: () => afterglow,
  boltAlpha: () => boltAlpha,
  boltWidth: () => boltWidth,
  create: () => create,
  flashAlpha: () => flashAlpha,
  hitAlpha: () => hitAlpha,
  hitRadius: () => hitRadius,
  meltGlow: () => meltGlow,
  meltProgress: () => meltProgress,
  splashAlpha: () => splashAlpha,
  splashScale: () => splashScale,
  warnGlow: () => warnGlow,
  windUpGlow: () => windUpGlow
});
module.exports = __toCommonJS(side1_exports);

// minigame/src/core/constants.ts
var VIEW = 128;
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var RUN = 4;
var AUTO_RISE_CAMERA_END = VIEW / 4;
var OBJECT = {
  platform: 0,
  vanish: 1,
  spike: 2,
  spring: 3,
  boost: 4,
  ring: 5,
  checkpointFlag: 6,
  medal: 7,
  orb: 9,
  firstEnemy: 10,
  lastEnemy: 16,
  finishFlag: 17,
  thinCloud: 19,
  flipCloud: 20
};
var CLOUD_BOX_PIXELS = [46, 18];
var OBJECT_BOX_PIXELS = {
  0: CLOUD_BOX_PIXELS,
  1: [46, 18],
  2: [46, 18],
  3: CLOUD_BOX_PIXELS,
  4: [67, 20],
  5: [70, 20],
  7: [21, 21],
  9: [22, 22],
  10: [41, 38],
  11: [41, 35],
  12: [28, 26],
  13: [59, 37],
  14: [26, 52],
  15: [32, 37],
  16: [31, 47],
  17: [56, 68],
  [OBJECT.thinCloud]: CLOUD_BOX_PIXELS,
  [OBJECT.flipCloud]: CLOUD_BOX_PIXELS
};
var WEATHER = {
  rain: { sink: 1.2, recover: 0.3, maxDepth: 90 },
  sun: { exposureTicks: 51, meltTicks: 17 },
  wind: { interval: 120, duration: 40, warningTicks: 25, speed: 1.2 },
  lightning: { interval: 75, warningTicks: 20, springTicks: 68, flickerTicks: 20 },
  bossRain: { minWait: 24, maxWait: 56, warningTicks: 16, spread: 48 },
  bossWind: { secondTick: 20, lowerOffset: 60 },
  bossBolt: { interval: 90, warningTicks: 24, radiusPx: 20 },
  bossGrace: 30
};
var INVINCIBLE_TICKS = 160;
var HURT_RUN = RUN / 2;
var MEDAL_LOSS = 10;
var JOYSTICK = {
  area: 136,
  radius: 55,
  knob: 22,
  horizontal: 0.35,
  jump: -0.55,
  rearm: -0.35,
  angle: Math.PI / 6
};
var ENDLESS_CLOUD = {
  startMeters: 200,
  maxBelowCamera: VIEW,
  catcherDrop: VIEW / 2,
  reviveDrop: VIEW,
  warningDistance: VIEW / 2
};
var PERKS = {
  firstOfferHeight: 1e3,
  // TODO(verify): world units
  offerGapIncrease: 500,
  // TODO(verify): world units
  maxOfferGap: 2500,
  // TODO(verify): DEV_SPEC M2.12, world units
  maxChoices: 3,
  // TODO(verify)
  maxOwned: 5,
  // TODO(verify)
  consumableMaxCharges: 3,
  // TODO(verify): DEV_SPEC M2.10c
  maxRerolls: 1,
  // TODO(verify): per run
  shieldBlinkTicks: 50,
  // TODO(verify)
  frenzyMedalLossMultiplier: 2,
  // TODO(verify)
  cards: {
    shield: { name: "\u4E91\u62A4\u76FE", category: "consumable", effect: "\u62B5\u4F24" },
    keeper: { name: "\u661F\u661F\u4FDD\u7BA1", category: "defense", values: [MEDAL_LOSS, 7, 5, 3] },
    // TODO(verify)
    catcher: { name: "\u515C\u5E95\u4E91", category: "consumable", effect: "\u6258\u56DE" },
    invTime: { name: "\u65E0\u654C\u5EF6\u957F", category: "defense", values: [INVINCIBLE_TICKS, 200, 250, 300] },
    // TODO(verify)
    spring: { name: "\u5F39\u529B\u4E91", category: "movement", values: [JUMP.spring, -14, -15, -16] },
    // TODO(verify)
    airJump: { name: "\u7A7A\u4E2D\u8865\u8DF3", category: "consumable", effect: "\u8865\u8DF3" },
    light: { name: "\u8F7B\u76C8", category: "movement", values: [1, 1.1, 1.2, 1.3] },
    // TODO(verify)
    magnet: { name: "\u661F\u661F\u78C1\u94C1", category: "score", values: [0, 6, 12, 18] },
    // TODO(verify)
    ringCore: { name: "\u73AF\u5FC3\u5438\u9644", category: "score", values: [0, 1, 2, 3] },
    // TODO(verify): offset from RING_POINTS
    bounty: { name: "\u649E\u602A\u5956\u91D1", category: "score", values: [1, 1.5, 2, 2.5] },
    // TODO(verify)
    frenzy: { name: "\u9AD8\u7A7A\u72C2\u70ED", category: "tradeoff", values: [1, 1.3, 1.6, 2] },
    // TODO(verify)
    allIn: { name: "\u5B64\u6CE8\u4E00\u63B7", category: "tradeoff", values: [0, 2] },
    // TODO(verify): one-time shield charges
    fbStars: { name: "\u661F\u661F\u8865\u7ED9", category: "fallback", values: [10] },
    // TODO(verify)
    fbScore: { name: "\u79EF\u5206\u5956\u52B1", category: "fallback", values: [1e3] }
    // TODO(verify)
  }
};

// minigame/src/fx/side1.ts
var W = 768;
var H = 1024;
var SX = W / VIEW;
var SY = H / VIEW;
var FX1 = {
  rainFar: 18,
  rainNear: 10,
  rainSlant: 0.26,
  splashTicks: 9,
  glowStart: 47,
  meltTicks: WEATHER.sun.meltTicks,
  maxGlowClouds: 4,
  sunMotes: 6,
  boltTicks: 4,
  afterglowTicks: 12,
  flashTicks: 4,
  flashMax: 0.32,
  warnTicks: WEATHER.lightning.warningTicks,
  hitTicks: 14,
  hitSparks: 6,
  bossRainTicks: 16
};
var FX1_DRAWS = {
  rain: FX1.rainFar + FX1.rainNear + 2,
  sun: 1 + FX1.sunMotes + FX1.maxGlowClouds * 4,
  lightning: 2 * 3,
  boss: 1 + FX1.hitSparks
};
var FX1_MAX_DRAWS = Math.max(FX1_DRAWS.rain, FX1_DRAWS.sun, FX1_DRAWS.lightning) + FX1_DRAWS.boss;
var clamp = (x) => Math.max(0, Math.min(1, x));
var smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
var unit = (i, salt) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;
function splashScale(age) {
  return 0.7 + 0.9 * clamp(age / FX1.splashTicks);
}
function splashAlpha(age) {
  return age < 0 || age >= FX1.splashTicks ? 0 : 0.95 * (1 - age / FX1.splashTicks) ** 1.4;
}
function meltGlow(remaining) {
  if (remaining > FX1.glowStart) return 0;
  return remaining <= FX1.meltTicks ? 1 : smooth((FX1.glowStart - remaining) / (FX1.glowStart - FX1.meltTicks));
}
function meltProgress(remaining) {
  return remaining > FX1.meltTicks ? 0 : 1 - remaining / FX1.meltTicks;
}
function warnGlow(untilStrike, tick) {
  if (untilStrike <= 0 || untilStrike > FX1.warnTicks) return 0;
  return 0.5 * smooth(1 - untilStrike / FX1.warnTicks) * (0.78 + 0.22 * Math.sin(tick * 0.8));
}
var BOLT_ALPHA = [1, 0.4, 0.85, 0.3];
var BOLT_WIDTH = [9, 5, 7, 4];
function boltAlpha(age) {
  return age < 0 || age >= FX1.boltTicks ? 0 : BOLT_ALPHA[Math.floor(age)];
}
function boltWidth(age) {
  return BOLT_WIDTH[Math.min(FX1.boltTicks - 1, Math.max(0, Math.floor(age)))];
}
function afterglow(age) {
  return age < 0 || age >= FX1.afterglowTicks ? 0 : 0.8 * (1 - age / FX1.afterglowTicks) ** 1.5;
}
function flashAlpha(age) {
  return age < 0 || age >= FX1.flashTicks ? 0 : FX1.flashMax * (1 - age / FX1.flashTicks);
}
function hitRadius(age) {
  return 18 + 70 * (1 - (1 - clamp(age / FX1.hitTicks)) ** 2);
}
function hitAlpha(age) {
  return age < 0 || age >= FX1.hitTicks ? 0 : 1 - age / FX1.hitTicks;
}
function windUpGlow(age, tick) {
  return age < 0 ? 0 : 0.55 * smooth(age / FX1.bossRainTicks) * (0.8 + 0.2 * Math.sin(tick));
}
var BossFxState = class {
  constructor() {
    this.world = null;
    this.boss = null;
    this.tick = 0;
    this.hp = 0;
    this.hitTick = -1e9;
    this.windUpTick = -1e9;
    this.boltTick = -1e9;
  }
  clear() {
    this.hitTick = this.windUpTick = this.boltTick = -1e9;
  }
  update(world, boss) {
    var _a;
    if (world !== this.world || boss !== this.boss || world.tick < this.tick) {
      this.world = world;
      this.boss = boss;
      this.hp = boss.hp;
      this.clear();
    }
    this.tick = world.tick;
    if (boss.hp < this.hp) this.hitTick = world.tick;
    this.hp = boss.hp;
    if (boss.rainWarning) {
      if (this.windUpTick < 0) this.windUpTick = world.tick;
    } else this.windUpTick = -1e9;
    if (((_a = boss.boltAge) != null ? _a : -1) === 0) this.boltTick = world.tick;
  }
};
function create(images) {
  const [rainFar, rainNear, splash, warm, cool, spark] = images;
  const boss = new BossFxState();
  let base = 1, c, cam = 0, now = 0, wTick = 0, glowDrawn = 0, flashPeak = 0;
  function drawSpark(x, y, size) {
    c.drawImage(spark, x - size / 2, y - size / 2, size, size);
  }
  const eachMelt = (remaining, cloud) => {
    if (glowDrawn >= FX1.maxGlowClouds || cloud.consumed) return;
    const glow = meltGlow(remaining);
    const x = (cloud.x + 23) * SX, y = (cloud.y - cam) * SY + 28;
    if (glow <= 0 || y < -90 || y > H + 90) return;
    glowDrawn++;
    c.globalAlpha = base * (0.55 * glow * (0.85 + 0.15 * Math.sin(now * 0.5 + glowDrawn)));
    c.drawImage(warm, x - 100, y - 70, 200, 140);
    const progress = meltProgress(remaining);
    if (progress > 0) {
      for (let i = 0; i < 3; i++) {
        const phase = clamp(progress * 1.4 - i * 0.2);
        c.globalAlpha = base * (Math.sin(Math.PI * phase) * 0.9);
        drawSpark(x + (i - 1) * 34 + 6 * Math.sin(now * 0.4 + i), y - 10 - 70 * phase, 18 + 8 * unit(i, 3));
      }
    }
  };
  const eachStrike = (strikeAt, cloud) => {
    const x = (cloud.x + 23) * SX, top = (cloud.y - cam) * SY;
    const untilStrike = strikeAt - wTick;
    const warn = warnGlow(untilStrike, now);
    if (warn > 0) {
      c.globalAlpha = base * warn;
      c.drawImage(cool, x - 90, top - 40, 180, 130);
    }
    const age = wTick - strikeAt;
    if (age < 0) return;
    const after = afterglow(age);
    if (after > 0) {
      c.globalAlpha = base * after;
      c.drawImage(cool, x - 110, top - 50, 220, 150);
      c.globalAlpha = base * (after * 0.9);
      drawSpark(x + 30, top - 8 - age * 3, 30);
      drawSpark(x - 40, top + 4 - age * 2, 22);
    }
    const alpha = boltAlpha(age);
    if (alpha <= 0) return;
    bolt(x, top, alpha, boltWidth(age), Math.floor(cloud.x * 10));
  };
  function bolt(x, bottom, alpha, width, seed) {
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? "#fffbe0" : "#ffe36a";
      c.globalAlpha = base * (alpha * (pass ? 1 : 0.5));
      c.lineWidth = pass ? width * 0.45 : width * 1.6;
      c.lineJoin = "round";
      c.beginPath();
      let px = x + (unit(0, seed) - 0.5) * 70;
      c.moveTo(px, -20);
      const steps = 7;
      let forkX = 0, forkY = 0;
      for (let i = 1; i <= steps; i++) {
        const y = -20 + (bottom + 20) * i / steps;
        px = i === steps ? x : x + (unit(i, seed) - 0.5) * 64 * (1 - i / steps);
        c.lineTo(px, y);
        if (i === 3) {
          forkX = px;
          forkY = y;
        }
      }
      for (let f = 0; f < 2; f++) {
        c.moveTo(forkX, forkY + f * 60);
        const side = f ? -1 : 1;
        c.lineTo(forkX + side * 26, forkY + f * 60 + 34);
        c.lineTo(forkX + side * 20, forkY + f * 60 + 52);
        c.lineTo(forkX + side * 46, forkY + f * 60 + 86);
      }
      c.stroke();
    }
  }
  const eachFlash = (strikeAt) => {
    flashPeak = Math.max(flashPeak, flashAlpha(wTick - strikeAt));
  };
  return {
    textures: images.length,
    boss,
    draw(ctx, weather, camera, tick) {
      base = ctx.globalAlpha;
      c = ctx;
      cam = camera;
      now = tick;
      wTick = weather.tick;
      const mode = weather.options.mode;
      ctx.save();
      if (mode === "rain") {
        for (let layer = 0; layer < 2; layer++) {
          const count = layer ? FX1.rainNear : FX1.rainFar;
          const image = layer ? rainNear : rainFar;
          const length = layer ? 96 : 64;
          ctx.globalAlpha = base * (layer ? 0.8 : 0.5);
          for (let i = 0; i < count; i++) {
            const fall = unit(i, 50 + layer) * (H + 200) + tick * (14 + 15 * layer + i % 4) * 0.9;
            const y = fall % (H + 200) - 100;
            const x = ((unit(i, 40 + layer) * (W + 60) - fall * Math.tan(FX1.rainSlant)) % (W + 60) + W + 60) % (W + 60) - 30;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(FX1.rainSlant);
            ctx.scale(1, -1);
            ctx.drawImage(image, -image.width / 2, -length, image.width, length);
            ctx.restore();
          }
        }
      }
      ctx.restore();
      ctx.save();
      if (mode === "rain") {
        const s = weather.splash;
        if (s) {
          for (let ring = 0; ring < 2; ring++) {
            const age = tick - s.tick - ring * 3;
            const alpha = splashAlpha(age);
            if (alpha <= 0) continue;
            const scale = splashScale(age) * (ring ? 1.25 : 1);
            ctx.globalAlpha = base * (alpha * (ring ? 0.6 : 1));
            const w = 64 * scale, h = 32 * scale;
            ctx.drawImage(splash, s.x * SX - w / 2, (s.y - camera) * SY - h + 6, w, h);
          }
        }
      } else if (mode === "sun") {
        ctx.globalAlpha = base * 0.5;
        ctx.drawImage(warm, W - W * 0.95, -W * 0.85, W * 1.9, W * 1.9);
        ctx.strokeStyle = "#fff6ce";
        ctx.lineWidth = 9;
        for (let i = 0; i < 4; i++) {
          const y = H * 0.42 + i * 130;
          const ripple = Math.sin(tick / 20 + i * 1.3) * 8;
          ctx.globalAlpha = base * (0.1 + 0.05 * Math.sin(tick / 31 + i));
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(W * 0.3, y - ripple, W * 0.7, y + ripple, W, y);
          ctx.stroke();
        }
        for (let i = 0; i < FX1.sunMotes; i++) {
          const rise = (tick * (0.5 + 0.3 * unit(i, 60)) + unit(i, 61) * H) % (H + 80);
          ctx.globalAlpha = base * (0.25 + 0.35 * Math.sin(tick / 10 + i * 2) ** 2);
          drawSpark(unit(i, 62) * W + 14 * Math.sin(tick / 25 + i), H - rise + 20, 12 + 10 * unit(i, 63));
        }
        glowDrawn = 0;
        weather.melting.forEach(eachMelt);
      } else if (weather.strikes.size > 0) {
        weather.strikes.forEach(eachStrike);
      }
      ctx.restore();
    },
    flash(ctx, weather) {
      if (weather.strikes.size === 0) return;
      base = ctx.globalAlpha;
      wTick = weather.tick;
      flashPeak = 0;
      weather.strikes.forEach(eachFlash);
      if (flashPeak <= 0) return;
      ctx.save();
      ctx.globalAlpha = base * flashPeak;
      ctx.fillStyle = "#fffae3";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    bossDraw(ctx, world, camera, alpha) {
      var _a, _b, _c, _d;
      const thunder = (_a = world.arena) == null ? void 0 : _a.boss;
      if (!thunder || thunder.id !== "thunder_cloud") return;
      boss.update(world, thunder);
      if (thunder.exited) return;
      base = ctx.globalAlpha;
      c = ctx;
      const tick = world.tick + alpha;
      const bx = (thunder.px + (thunder.x - thunder.px) * alpha) * SX;
      const by = (thunder.py + (thunder.y - thunder.py) * alpha - camera) * SY;
      ctx.save();
      const wind = windUpGlow(boss.windUpTick < 0 ? -1 : tick - boss.windUpTick, tick);
      const bolt2 = ((_b = thunder.boltAge) != null ? _b : -1) >= 0 && ((_c = thunder.boltAge) != null ? _c : 0) < WEATHER.bossBolt.warningTicks ? 0.6 * smooth(((_d = thunder.boltAge) != null ? _d : 0) / WEATHER.bossBolt.warningTicks) : 0;
      if (wind > 0 || bolt2 > 0) {
        ctx.globalAlpha = base * Math.max(wind, bolt2);
        ctx.drawImage(bolt2 > wind ? warm : cool, bx - 110, by - 80, 220, 170);
      }
      const age = tick - boss.hitTick;
      if (age >= 0 && age < FX1.hitTicks) {
        const radius = hitRadius(age), fade = hitAlpha(age);
        for (let i = 0; i < FX1.hitSparks; i++) {
          const angle = (i + unit(i, 70) * 0.5) * (Math.PI * 2 / FX1.hitSparks);
          ctx.globalAlpha = base * fade;
          drawSpark(bx + Math.cos(angle) * radius * 1.2, by + Math.sin(angle) * radius * 0.9, 26 + 10 * unit(i, 71));
        }
      }
      ctx.restore();
    }
  };
}
