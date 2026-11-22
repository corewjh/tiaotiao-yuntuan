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

// minigame/src/side3/index.ts
var index_exports = {};
__export(index_exports, {
  PORTAL: () => PORTAL,
  PortalController: () => PortalController,
  attach: () => attach,
  drawPortalBehind: () => drawPortalBehind,
  drawPortalFront: () => drawPortalFront,
  movingPortalPeriod: () => movingPortalPeriod,
  movingPortalX: () => movingPortalX,
  portalFlashAlpha: () => portalFlashAlpha,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/core/constants.ts
var VIEW = 128;
var ORIGINAL_WIDTH = 240;
var ORIGINAL_HEIGHT = 320;
var CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3 };
var PINK_INVINCIBLE_JUMP = -11;
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var TAKEOFF_SPEED_FRAMES = 2;
var RUN = 4;
var LAND_BASE = 2;
var PLATFORM_OFFSET = 3;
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
var PATROL_SPEED = 1;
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

// minigame/src/core/objects.ts
function objectBox(type) {
  const [width, height] = OBJECT_BOX_PIXELS[type];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

// minigame/src/core/runModifiers.ts
var { cards } = PERKS;
var DEFAULT_RUN_MODIFIERS = Object.freeze({
  medalLoss: cards.keeper.values[0],
  invincibleTicks: cards.invTime.values[0],
  springSpeed: cards.spring.values[0],
  airJumpCharges: 0,
  movementScale: cards.light.values[0],
  medalReach: cards.magnet.values[0],
  ringReach: cards.ringCore.values[0],
  enemyScoreScale: cards.bounty.values[0],
  finalScoreScale: cards.frenzy.values[0],
  shieldBlinkTicks: 0,
  consumeShield: () => false,
  consumeCatcher: () => false,
  consumeAirJump: () => {
  }
});

// minigame/src/core/player.ts
function startBounce(player, kind, modifiers = DEFAULT_RUN_MODIFIERS) {
  var _a, _b;
  player.state = kind;
  const speed = kind === "rise" && player.character === CHARACTER.pink && player.invincible > 0 ? PINK_INVINCIBLE_JUMP : kind === "spring" ? modifiers.springSpeed : JUMP[kind];
  player.vy = speed * ((_b = (_a = player.flip) == null ? void 0 : _a.direction) != null ? _b : 1);
  player.age = 0;
  player.extraJumps = 0;
  player.jumpBuffer = null;
  player.heldGravity = kind === "boost" ? 0 : TAKEOFF_SPEED_FRAMES - 1;
  player.landed = kind !== "boost";
}

// minigame/src/side3/portal.ts
var PORTAL = {
  delayTicks: 3,
  cooldownTicks: 20,
  exitSpeed: -9,
  maxUpScreens: 1.5,
  maxPairsOnScreen: 3,
  cameraSnapTicks: 3,
  cameraExitFraction: 2 / 3,
  moveSpeed: PATROL_SPEED,
  moveRange: 46,
  // ~3 player widths (3 * 29 * 128 / 240 ≈ 46.4)
  flashTicks: 6,
  flashMaxAlpha: 0.2,
  colors: ["#3de0d4", "#ff77c8", "#ffd447"]
};
function movingPortalPeriod(range, speed = PORTAL.moveSpeed) {
  return range > 0 ? Math.round(2 * range / speed) : 0;
}
function movingPortalX(originX, range, tick, speed = PORTAL.moveSpeed) {
  if (range <= 0) return originX;
  const period = movingPortalPeriod(range, speed);
  const half = period / 2;
  const phase = (tick % period + period) % period;
  const offset = phase <= half ? phase * speed : (period - phase) * speed;
  return originX + offset;
}
var PortalController = class {
  constructor(defs = [], world) {
    this.pairs = [];
    this.pending = null;
    this.cameraSnap = null;
    this.flash = null;
    this.defs = defs;
    if (world) this.bind(world);
  }
  bind(world) {
    var _a, _b;
    this.pairs = [];
    for (const def of this.defs) {
      const entry = world.objects[def.entryRow];
      const exit = world.objects[def.exitRow];
      if (!entry || !exit) continue;
      const moveRange = (_a = def.moveRange) != null ? _a : 0;
      const moveOriginX = (_b = def.moveOriginX) != null ? _b : entry.startX;
      this.pairs.push({
        id: def.id,
        color: def.color,
        entry,
        exit,
        cooldownUntil: 0,
        moveRange,
        moveOriginX,
        movePeriod: movingPortalPeriod(moveRange)
      });
    }
    this.pending = null;
    this.cameraSnap = null;
    this.flash = null;
  }
  setDynamicPair(pair) {
    var _a;
    this.pairs = this.pairs.filter((p) => !p.dynamic);
    if ((_a = this.pending) == null ? void 0 : _a.pair.dynamic) this.pending = null;
    if (pair) this.pairs.push(pair);
  }
  onReset(world) {
    this.bind(world);
  }
  onHurt() {
    this.pending = null;
  }
  onLand(world, obj) {
    var _a;
    if (world.result !== "playing" || world.player.state === "hurt" || world.player.state === "dead") return;
    const pair = this.pairs.find((item) => item.entry === obj);
    if (!pair || pair.exit.consumed || world.tick < pair.cooldownUntil) return;
    if ((_a = this.isExitBlocked) == null ? void 0 : _a.call(this, pair.exit, world)) return;
    this.pending = { pair, executeAt: world.tick + PORTAL.delayTicks };
  }
  stepBefore(world) {
    for (const pair of this.pairs) {
      if (pair.moveRange > 0 && !pair.entry.consumed) {
        pair.entry.x = movingPortalX(pair.moveOriginX, pair.moveRange, world.tick, PORTAL.moveSpeed);
      }
    }
  }
  stepCamera(world) {
    if (!this.cameraSnap) return false;
    this.cameraSnap.elapsed++;
    const t = Math.min(1, this.cameraSnap.elapsed / this.cameraSnap.duration);
    const next = this.cameraSnap.start + (this.cameraSnap.target - this.cameraSnap.start) * t;
    world.camera = Math.max(world.cameraTop, Math.min(world.camera, next));
    if (this.cameraSnap.elapsed >= this.cameraSnap.duration) this.cameraSnap = null;
    return true;
  }
  stepAfter(world) {
    var _a;
    if (this.flash && --this.flash.remaining <= 0) this.flash = null;
    if (!this.pending) return;
    const p = world.player;
    if (world.result !== "playing" || p.state === "hurt" || p.state === "dead") {
      this.pending = null;
      return;
    }
    if (world.tick < this.pending.executeAt) return;
    const { pair } = this.pending;
    this.pending = null;
    if (pair.exit.consumed || !this.pairs.includes(pair) || ((_a = this.isExitBlocked) == null ? void 0 : _a.call(this, pair.exit, world))) return;
    const box = objectBox(pair.exit.type);
    const savedVx = p.vx;
    const savedCoast = p.coast;
    p.x = p.px = pair.exit.x + box.width / 2;
    p.y = p.py = pair.exit.y + PLATFORM_OFFSET + LAND_BASE;
    startBounce(p, "rise");
    p.vy = PORTAL.exitSpeed;
    p.vx = savedVx;
    p.coast = savedCoast;
    p.landed = false;
    pair.cooldownUntil = world.tick + PORTAL.cooldownTicks;
    this.flash = { color: pair.color, remaining: PORTAL.flashTicks };
    world.sounds.push("boost");
    if (pair.exit.y < world.camera) {
      const target = Math.max(world.cameraTop, Math.min(world.camera, pair.exit.y - VIEW * PORTAL.cameraExitFraction));
      if (target < world.camera) {
        this.cameraSnap = { start: world.camera, target, elapsed: 0, duration: PORTAL.cameraSnapTicks };
      }
    }
  }
};

// minigame/src/side3/render.ts
var DESIGN_WIDTH = 768;
var DESIGN_HEIGHT = 1024;
var SX = DESIGN_WIDTH / VIEW;
var SY = DESIGN_HEIGHT / VIEW;
var INK = "#171c44";
var tween = (from, to, alpha) => from + (to - from) * alpha;
function portalFlashAlpha(remaining) {
  if (remaining <= 0) return 0;
  return PORTAL.flashMaxAlpha * Math.min(1, remaining / PORTAL.flashTicks);
}
function drawPortalBehind(ctx, art, portals, world, camera, alpha, hint) {
  var _a;
  const t = world.tick + alpha;
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || pair.exit.consumed) continue;
    const color = PORTAL.colors[pair.color];
    const ex = tween(pair.entry.px, pair.entry.x, alpha) * SX + halfW;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW;
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    const entryVisible = ey >= -80 && ey <= DESIGN_HEIGHT + 80;
    const exitVisible = oy >= 0 && oy <= DESIGN_HEIGHT;
    const cooling = world.tick < pair.cooldownUntil;
    if (pair.moveRange > 0 && entryVisible) {
      const leftX = pair.moveOriginX * SX + halfW;
      const rightX = (pair.moveOriginX + pair.moveRange) * SX + halfW;
      ctx.save();
      ctx.globalAlpha *= 0.24;
      ctx.strokeStyle = color;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(leftX, ey);
      ctx.lineTo(rightX, ey);
      ctx.stroke();
      ctx.restore();
    }
    if (entryVisible && exitVisible) {
      ctx.save();
      ctx.globalAlpha *= cooling ? 0.2 : 0.45;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ox, oy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (entryVisible) {
      ctx.save();
      ctx.translate(ex, ey - 6);
      ctx.globalAlpha *= cooling ? 0.35 : 0.92;
      ctx.rotate(t * 0.14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      for (let arm = 0; arm < 3; arm++) {
        const start = arm * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(0, 0, 18, start, start + Math.PI * 0.48);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (exitVisible) {
      ctx.save();
      ctx.translate(ox, oy - 4);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-3, -3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (hint) {
    const x = hint.x * SX;
    const y = (hint.y - camera) * SY;
    if (y > 112 && y < DESIGN_HEIGHT - 44) {
      (_a = art == null ? void 0 : art.panel) == null ? void 0 : _a.call(art, ctx, x - 180, y - 22, 360, 44, "ui_btn_secondary");
      ctx.save();
      ctx.fillStyle = INK;
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hint.text, x, y);
      ctx.restore();
    }
  }
}
function drawPortalFront(ctx, portals, world, camera, alpha) {
  const { width, height } = objectBox(0);
  const halfW = width * SX / 2;
  const halfH = height * SY / 2;
  for (const pair of portals.pairs) {
    if (pair.entry.consumed || pair.exit.consumed) continue;
    const ey = (tween(pair.entry.py, pair.entry.y, alpha) - camera) * SY + halfH;
    const ox = Math.max(36, Math.min(DESIGN_WIDTH - 36, tween(pair.exit.px, pair.exit.x, alpha) * SX + halfW));
    const oy = (tween(pair.exit.py, pair.exit.y, alpha) - camera) * SY + halfH;
    if (ey >= 0 && ey <= DESIGN_HEIGHT && oy < 0) {
      const bob = Math.sin((world.tick + alpha) * 0.25) * 4;
      const y = 30 + bob;
      ctx.save();
      ctx.fillStyle = PORTAL.colors[pair.color];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox, y - 14);
      ctx.lineTo(ox - 16, y + 10);
      ctx.lineTo(ox + 16, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  if (portals.flash) {
    const flashAlpha = portalFlashAlpha(portals.flash.remaining);
    if (flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha *= flashAlpha;
      ctx.fillStyle = PORTAL.colors[portals.flash.color];
      ctx.fillRect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT);
      ctx.restore();
    }
  }
}

// minigame/src/side3/index.ts
var version = 1;
function attach(world, level) {
  var _a;
  const data = level.side3;
  const portals = new PortalController((_a = data == null ? void 0 : data.pairs) != null ? _a : [], world);
  const hint = level.hint && (data == null ? void 0 : data.hintText) ? { x: level.hint.x, y: level.hint.y, text: data.hintText } : void 0;
  portals.drawBehind = (ctx, art, w, camera, alpha) => drawPortalBehind(ctx, art, portals, w, camera, alpha, hint);
  portals.drawFront = (ctx, _art, w, camera, alpha) => drawPortalFront(ctx, portals, w, camera, alpha);
  world.sideMod = portals;
}
