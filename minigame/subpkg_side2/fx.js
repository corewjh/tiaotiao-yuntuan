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

// minigame/src/fx/side2.ts
var side2_exports = {};
__export(side2_exports, {
  FX2: () => FX2,
  FX2_MAX_DRAWS: () => FX2_MAX_DRAWS,
  FlipFxState: () => FlipFxState,
  arrowScale: () => arrowScale,
  breath: () => breath,
  cloudGlow: () => cloudGlow,
  create: () => create,
  flashAlpha: () => flashAlpha,
  flowSign: () => flowSign,
  flowSpeed: () => flowSpeed,
  rippleAlpha: () => rippleAlpha,
  rippleRadius: () => rippleRadius,
  tintLevel: () => tintLevel,
  warnBlink: () => warnBlink
});
module.exports = __toCommonJS(side2_exports);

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
var VANISH_TICKS = 49;
var FLIP = {
  switchTicks: 6,
  vanishTicks: VANISH_TICKS,
  boss: {
    patrolY: 28,
    flipIntervals: [240, 180, 150],
    flipWarning: 40,
    shotInterval: 90,
    shotSpacing: 15,
    grace: 30,
    pulse: { interval: 180, warning: 16, duration: 20, gravityScale: 2 }
  }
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

// minigame/src/fx/side2.ts
var W = 768;
var H = 1024;
var SX = W / 128;
var SY = H / 128;
var FX2 = {
  tintMax: 0.16,
  tintTicks: 12,
  rippleTicks: 20,
  rippleStart: 24,
  rippleSpan: 330,
  rippleAlpha: 0.72,
  flashTicks: 6,
  flashMax: 0.15,
  arrowTicks: 8,
  cloudGlowTicks: 10,
  warnTicks: 40,
  warnBlinks: 2,
  motes: 10,
  streaks: 6,
  speedLines: 6,
  maxClouds: 4,
  flowBase: 3,
  flowPerVy: 0.45
};
var FX2_MAX_DRAWS = FX2.motes + FX2.streaks + FX2.speedLines + 1 + 2 + FX2.maxClouds * 2;
var base = 1;
var clamp = (x) => Math.max(0, Math.min(1, x));
var smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
var unit = (i, salt) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) / 4294967296;
function tintLevel(from, direction, age) {
  const target = direction === -1 ? 1 : 0;
  return from + (target - from) * smooth(age / FX2.tintTicks);
}
function rippleRadius(age) {
  const t = clamp(age / FX2.rippleTicks);
  return FX2.rippleStart + FX2.rippleSpan * (1 - (1 - t) ** 2);
}
function rippleAlpha(age) {
  return age < 0 || age >= FX2.rippleTicks ? 0 : FX2.rippleAlpha * (1 - age / FX2.rippleTicks) ** 1.5;
}
function flashAlpha(age) {
  return age < 0 || age >= FX2.flashTicks ? 0 : FX2.flashMax * (1 - age / FX2.flashTicks);
}
function arrowScale(age, direction) {
  return direction * (age >= FX2.arrowTicks ? 1 : -Math.cos(Math.PI * Math.max(0, age) / FX2.arrowTicks));
}
function cloudGlow(age) {
  return age < 0 || age >= FX2.cloudGlowTicks ? 0 : 1 - age / FX2.cloudGlowTicks;
}
function breath(tick, index) {
  return 0.5 + 0.5 * Math.sin(tick / 9 + index * 1.7);
}
function warnBlink(age) {
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * FX2.warnBlinks * clamp(age / FX2.warnTicks));
}
function flowSpeed(vy) {
  return FX2.flowBase + FX2.flowPerVy * Math.min(9, Math.abs(vy));
}
function flowSign(direction, warning) {
  return warning ? -direction : direction;
}
var wrap = (x, span) => (x % span + span) % span;
var FlipFxState = class {
  constructor() {
    this.world = null;
    this.player = null;
    this.objects = null;
    this.phase = 0;
    this.tick = 0;
    this.direction = 1;
    this.tintFrom = 0;
    this.flipTick = -1e9;
    this.pending = -1;
    this.trigger = null;
    this.triggerTick = -1e9;
    this.warnTick = -1e9;
    this.warnAmount = 0;
    this.pulseAmount = 0;
    this.drift = 0;
    this.speed = 0;
    this.sign = 1;
    this.synced = false;
  }
  clear(direction = 1) {
    this.direction = direction;
    this.tintFrom = direction === -1 ? 1 : 0;
    this.flipTick = this.triggerTick = this.warnTick = -1e9;
    this.pending = -1;
    this.trigger = null;
    this.warnAmount = this.pulseAmount = this.drift = this.speed = 0;
    this.sign = direction;
  }
  tint(tick) {
    return tintLevel(this.tintFrom, this.direction, tick - this.flipTick);
  }
  /** Overall airflow visibility: inverted fall segments plus a Boss warning window. */
  flowAlpha(tick) {
    return Math.max(this.tint(tick) > 1e-3 ? this.tint(tick) : 0, this.warnAmount * 0.8);
  }
  /** Idempotent per tick: render hooks may call it several times a frame. Returns false when the world has no flip. */
  update(world) {
    var _a, _b, _c;
    const flip = world.player.flip;
    if (!flip) {
      this.world = null;
      return false;
    }
    const boss = (_a = world.arena) == null ? void 0 : _a.boss;
    const phase = (_b = boss == null ? void 0 : boss.phaseNumber) != null ? _b : 0;
    if (world !== this.world || world.player !== this.player || world.objects !== this.objects || world.tick < this.tick || phase !== this.phase) {
      this.world = world;
      this.player = world.player;
      this.objects = world.objects;
      this.phase = phase;
      this.tick = world.tick;
      this.clear(flip.direction);
      this.synced = true;
      return true;
    }
    if (this.synced && world.tick === this.tick) return true;
    const dt = Math.min(world.tick - this.tick, 5);
    this.tick = world.tick;
    this.synced = true;
    if (flip.direction !== this.direction) {
      this.tintFrom = this.tint(world.tick);
      this.direction = flip.direction;
      this.flipTick = this.pending >= 0 && this.pending <= world.tick ? this.pending : world.tick;
      this.pending = -1;
    } else if (flip.switchAt === null) this.pending = -1;
    if (flip.switchAt !== null && flip.switchAt !== this.pending) {
      this.pending = flip.switchAt;
      this.triggerTick = flip.switchAt - FLIP.switchTicks;
      this.trigger = this.nearestFlipCloud(world);
    }
    const fighting = boss && ((_c = world.arena) == null ? void 0 : _c.phase) === "fight" && !boss.exited;
    const warning = !!(fighting && boss.flipWarning);
    if (warning && this.warnTick < 0) this.warnTick = world.tick;
    if (!warning) this.warnTick = -1e9;
    this.warnAmount = clamp(this.warnAmount + (warning ? 1 / 6 : -1 / 4) * dt);
    this.pulseAmount = clamp(this.pulseAmount + (flip.gravityScale > 1 ? 1 / 3 : -1 / 4) * dt);
    this.sign = flowSign(this.direction, warning);
    this.speed = flowSpeed(world.player.vy);
    this.drift += this.sign * this.speed * dt;
    return true;
  }
  nearestFlipCloud(world) {
    let best = null, distance = Infinity;
    const p = world.player;
    for (const obj of world.objects) {
      if (obj.type !== OBJECT.flipCloud || obj.consumed) continue;
      const d = Math.abs(obj.x + 23 - p.x) + Math.abs(obj.y - p.y);
      if (d < distance) {
        distance = d;
        best = obj;
      }
    }
    return best;
  }
};
function create(images) {
  const [ring, mote, streak, edge, chevron, glow] = images;
  const state = new FlipFxState();
  function lines(ctx, count, offset, alpha, sign, salt, lengthScale) {
    ctx.save();
    if (sign > 0) {
      ctx.translate(0, H);
      ctx.scale(1, -1);
    }
    const span = H + 160, length = 96 * lengthScale;
    for (let i = 0; i < count; i++) {
      const top = wrap(unit(i, salt + 1) * span + offset * (0.7 + 0.6 * unit(i, salt)), span) - 80;
      ctx.globalAlpha = base * (alpha * (0.35 + 0.5 * unit(i, salt + 2)));
      ctx.drawImage(streak, unit(i, salt + 3) * (W - 12), sign > 0 ? H - top - length : top, 12, length);
    }
    ctx.restore();
  }
  return {
    textures: images.length,
    state,
    sky(ctx, world, width, height) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const level = state.tint(world.tick);
      if (level <= 1e-3) return;
      ctx.fillStyle = `rgba(68, 75, 160, ${FX2.tintMax * level * base})`;
      ctx.fillRect(0, 0, width, height);
    },
    behind(ctx, world, camera, alpha) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const tick = world.tick + alpha;
      const flow = state.flowAlpha(tick);
      ctx.save();
      if (flow > 0.01) {
        const offset = state.drift + state.sign * state.speed * alpha;
        for (let i = 0; i < FX2.motes; i++) {
          const rate = 0.5 + 0.8 * unit(i, 11);
          const y = wrap(unit(i, 12) * (H + 60) + offset * rate, H + 60) - 30;
          const size = 10 + 14 * unit(i, 13);
          ctx.globalAlpha = base * (flow * (0.3 + 0.5 * unit(i, 14)) * (0.7 + 0.3 * Math.sin(tick / 7 + i)));
          ctx.drawImage(mote, unit(i, 15) * W - size / 2, y - size / 2, size, size);
        }
        lines(ctx, FX2.streaks, offset, flow * 0.55, state.sign, 21, 1);
      }
      let drawn = 0;
      const direction = state.direction;
      for (const obj of world.objects) {
        if (obj.type !== OBJECT.flipCloud || obj.consumed || drawn >= FX2.maxClouds) continue;
        const cx = (obj.px + (obj.x - obj.px) * alpha + 23) * SX;
        const cy = (obj.py + (obj.y - obj.py) * alpha - camera) * SY + 24;
        if (cy < -80 || cy > H + 80) continue;
        const pulse = breath(tick, drawn);
        const lit = obj === state.trigger ? cloudGlow(tick - state.triggerTick) : 0;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = base * Math.min(1, 0.14 + 0.1 * pulse + 0.75 * lit);
        ctx.drawImage(glow, cx - 96, cy - 48);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = base * (0.3 + 0.14 * pulse + 0.3 * lit);
        const scale = 0.96 + 0.1 * pulse;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, arrowScale(tick - state.flipTick, direction) * scale);
        ctx.drawImage(chevron, -24, -12, 48, 24);
        ctx.restore();
        drawn++;
      }
      ctx.restore();
    },
    front(ctx, world, alpha, px, py) {
      if (!state.update(world)) return;
      base = ctx.globalAlpha;
      const tick = world.tick + alpha;
      ctx.save();
      if (state.warnAmount > 0.01) {
        const blink = state.warnTick < 0 ? 1 : warnBlink(tick - state.warnTick);
        ctx.globalAlpha = base * (state.warnAmount * (0.25 + 0.6 * blink));
        ctx.drawImage(edge, 0, 0, W, 150);
        ctx.save();
        ctx.translate(0, H);
        ctx.scale(1, -1);
        ctx.drawImage(edge, 0, 0, W, 150);
        ctx.restore();
      }
      if (state.pulseAmount > 0.01) {
        lines(ctx, FX2.speedLines, tick * 38 * state.direction, state.pulseAmount * 0.6, state.direction, 31, 1.6);
      }
      const age = tick - state.flipTick;
      if (age >= 0 && age < FX2.rippleTicks) {
        const radius = rippleRadius(age);
        ctx.globalAlpha = base * rippleAlpha(age);
        ctx.drawImage(ring, px - radius, py - radius, radius * 2, radius * 2);
      }
      const flash = flashAlpha(age);
      if (flash > 0) {
        ctx.globalAlpha = base * flash;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
  };
}
