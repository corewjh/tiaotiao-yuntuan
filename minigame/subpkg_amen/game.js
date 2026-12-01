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

// minigame/src/amen/index.ts
var index_exports = {};
__export(index_exports, {
  AmenReveal: () => AmenReveal,
  amenPortraitKeyFor: () => amenPortraitKeyFor,
  amenSlugFor: () => amenSlugFor,
  createAmenPack: () => createAmenPack,
  drawAmenFx: () => drawAmenFx,
  ensureAmenAtlas: () => ensureAmenAtlas,
  ensureAmenPortraits: () => ensureAmenPortraits,
  releaseUnusedAmenAtlases: () => releaseUnusedAmenAtlases,
  resolveAmenFrame: () => resolveAmenFrame,
  resolveAmenPortrait: () => resolveAmenPortrait
});
module.exports = __toCommonJS(index_exports);

// minigame/src/amen/atlases.ts
var ROOT = "subpkg_amen";
var MAX_ACTION_CACHE = 2;
var CHEER_POSES = ["land", "dbl_0", "fall_0", "dbl_2"];
var portraits = null;
var portraitsPending = null;
var actionAtlases = /* @__PURE__ */ new Map();
var actionPending = /* @__PURE__ */ new Map();
var actionOrder = [];
function wxHost() {
  var _a;
  return (_a = globalThis.wx) != null ? _a : null;
}
function loadAtlasFile(name) {
  return new Promise((resolve, reject) => {
    try {
      const host = wxHost();
      if (!host || !host.getFileSystemManager || !host.createImage) {
        reject(new Error("wx host unavailable"));
        return;
      }
      const fs = host.getFileSystemManager();
      const raw = fs.readFileSync(`${ROOT}/${name}.json`, "utf8");
      if (!raw) {
        reject(new Error(`empty ${name}.json`));
        return;
      }
      const data = JSON.parse(raw);
      const img = host.createImage();
      img.onload = () => resolve({ image: img, frames: data.frames });
      img.onerror = () => reject(new Error(`image fail ${data.image}`));
      img.src = `${ROOT}/${data.image}`;
    } catch (e) {
      reject(e);
    }
  });
}
function amenSlugFor(skinId) {
  if (skinId === "skin-amen-rainbow") return "rainbow";
  if (skinId === "skin-amen-storm") return "storm";
  if (skinId === "crown-palette") return "crown";
  return "base";
}
function amenPortraitKeyFor(skinId) {
  if (skinId === "skin-amen-rainbow") return "skin-amen-rainbow";
  if (skinId === "skin-amen-storm") return "skin-amen-storm";
  if (skinId === "crown-palette") return "crown_4";
  return "base";
}
function ensureAmenPortraits() {
  if (portraits) return Promise.resolve();
  if (portraitsPending) return portraitsPending;
  portraitsPending = loadAtlasFile("atlas_amen_portraits").then((loaded) => {
    portraits = loaded;
    portraitsPending = null;
  }, () => {
    portraitsPending = null;
  });
  return portraitsPending;
}
function touchSlug(slug) {
  const idx = actionOrder.indexOf(slug);
  if (idx >= 0) actionOrder.splice(idx, 1);
  actionOrder.push(slug);
}
function evictExcess(keep) {
  while (actionOrder.length > MAX_ACTION_CACHE) {
    const oldest = actionOrder.find((s) => s !== keep);
    if (!oldest) break;
    const idx = actionOrder.indexOf(oldest);
    if (idx >= 0) actionOrder.splice(idx, 1);
    const entry = actionAtlases.get(oldest);
    if (entry) {
      entry.image.src = "";
      actionAtlases.delete(oldest);
    }
  }
}
function ensureAmenAtlas(skinId) {
  const jobs = [ensureAmenPortraits()];
  const slug = amenSlugFor(skinId);
  if (!actionAtlases.has(slug)) {
    let pending = actionPending.get(slug);
    if (!pending) {
      pending = loadAtlasFile(`atlas_amen_${slug}`).then((loaded) => {
        actionAtlases.set(slug, loaded);
        touchSlug(slug);
        actionPending.delete(slug);
        evictExcess(slug);
      }, () => {
        actionPending.delete(slug);
      });
      actionPending.set(slug, pending);
    }
    jobs.push(pending);
  } else {
    touchSlug(slug);
  }
  return Promise.all(jobs).then(() => void 0);
}
function releaseUnusedAmenAtlases(keepSlug) {
  for (const slug of [...actionAtlases.keys()]) {
    if (keepSlug && slug === keepSlug) continue;
    const entry = actionAtlases.get(slug);
    if (entry) entry.image.src = "";
    actionAtlases.delete(slug);
    const idx = actionOrder.indexOf(slug);
    if (idx >= 0) actionOrder.splice(idx, 1);
  }
}
function parseAmenKey(key) {
  if (key === "ui_char_4") return { pose: "portrait", portrait: true };
  if (key.startsWith("p4_")) return { pose: key.slice(3), portrait: false };
  const m = /^cheer_4_([0-3])$/.exec(key);
  if (m) return { pose: CHEER_POSES[Number(m[1])], portrait: false };
  return null;
}
function resolveAmenPortrait(skinId) {
  var _a;
  if (!portraits) {
    void ensureAmenPortraits();
    return null;
  }
  const pKey = amenPortraitKeyFor(skinId);
  const frame = (_a = portraits.frames[pKey]) != null ? _a : portraits.frames.base;
  return frame ? { image: portraits.image, frame } : null;
}
function resolveAmenFrame(skinId, key) {
  var _a;
  const parsed = parseAmenKey(key);
  if (!parsed) return null;
  if (parsed.portrait) return resolveAmenPortrait(skinId);
  const slug = amenSlugFor(skinId);
  const atlas = (_a = actionAtlases.get(slug)) != null ? _a : slug !== "base" ? actionAtlases.get("base") : void 0;
  if (!actionAtlases.has(slug)) void ensureAmenAtlas(skinId);
  if (!atlas) return null;
  touchSlug(slug);
  const frame = atlas.frames[parsed.pose];
  return frame ? { image: atlas.image, frame } : null;
}

// minigame/src/core/constants.ts
var VIEW = 128;
var SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  magePortalCooldown: 10,
  mageMaxExtraJumps: 3,
  mageBlastRx: 22,
  mageBlastRy: 20,
  grapeMoveRiseSpeed: -9.8,
  shockwaveRiseSpeed: -10,
  shockwaveHalfW: 1.8,
  shockwaveHalfH: 1.25,
  ninjaTurnTicks: 6,
  ninjaMoveScale: 1.22,
  ninjaDashSpeed: 7,
  ninjaDashVy: -2,
  ninjaDashTicks: 6,
  ninjaDashRadius: 18,
  mintPassiveMagnetRadius: 24,
  mintPassiveMagnetStep: 3,
  sleepShieldBlinkTicks: 50,
  milkSpringHangTicks: 2,
  milkSlowRatio: 0.6,
  milkStarExtendTicks: 4,
  milkMaxExtendTicks: 40,
  scatterInterval: 20,
  scatterSpeed: 6,
  scatterMaxShots: 12,
  scatterAngles: [-Math.PI / 4, 0, Math.PI / 4],
  mechaAuraRadius: 20,
  mechaOrbitRadius: 22,
  mechaOrbitSpeed: 0.32,
  mechaOrbHitRadius: 8
};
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

// minigame/src/amen/fx.ts
var SX = 768 / VIEW;
var SY = 1024 / VIEW;
var RAINBOW_7 = ["#ff525e", "#ff9b3d", "#ffe042", "#47d176", "#3ec3ff", "#607bff", "#b470ff"];
function drawMiniStormCloud(ctx, cx, cy, tick) {
  const bob = Math.sin(tick * 0.25) * 4;
  const y = cy + bob;
  ctx.save();
  ctx.strokeStyle = "#88d8ff";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const phase = (tick * 0.22 + (i + 1) * 0.37) % 1;
    const rx = cx + i * 16 - phase * 4;
    const ry = y + 18 + phase * 26;
    ctx.globalAlpha = 0.85 * (1 - phase * 0.6);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry + 8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#8790b8";
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx - 18, y + 4, 14, Math.PI * 0.5, Math.PI * 1.6);
  ctx.arc(cx - 2, y - 6, 18, Math.PI * 1.05, Math.PI * 1.95);
  ctx.arc(cx + 18, y + 3, 14, Math.PI * 1.4, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(235, 240, 255, 0.55)";
  ctx.beginPath();
  ctx.ellipse(cx - 6, y - 10, 9, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  if (Math.floor(tick / 3) % 2 === 0) {
    ctx.fillStyle = "#ffe452";
    ctx.strokeStyle = "#171c44";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 2, y + 8);
    ctx.lineTo(cx - 6, y + 19);
    ctx.lineTo(cx, y + 19);
    ctx.lineTo(cx - 4, y + 29);
    ctx.lineTo(cx + 8, y + 15);
    ctx.lineTo(cx + 2, y + 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
function drawLightningSegment(ctx, x0, y0, x1, y1, width, jitter, seed) {
  const segs = 5;
  const pts = [[x0, y0]];
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const off = (Math.sin(seed * 13.7 + i * 5.3) * 0.8 + (i % 2 === 0 ? 0.5 : -0.5)) * jitter;
    pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
  }
  pts.push([x1, y1]);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(76, 130, 255, 0.72)";
  ctx.lineWidth = width + 7;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();
  ctx.strokeStyle = "#ffe34d";
  ctx.lineWidth = width + 2;
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, width * 0.5);
  ctx.stroke();
}
function drawAmenFx(ctx, world, x, y, dir, camera, _alpha) {
  const p = world.player;
  if (p.state === "dead") return;
  const tick = world.tick;
  const cy = y - 48 * dir;
  if (p.invincible > 0 && p.skin !== "skin-amen-rainbow" && p.skin !== "skin-amen-storm") {
    drawMiniStormCloud(ctx, x, y - 134 * dir, tick);
  }
  if (p.skin === "skin-amen-rainbow" && p.blink > 0) {
    ctx.save();
    const r = 56 + Math.sin(tick * 0.35) * 4;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < RAINBOW_7.length; i++) {
      ctx.strokeStyle = RAINBOW_7[i];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, cy, r - i * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const fxList = p.skinFx;
  if (!fxList || !fxList.length) return;
  for (const fx of fxList) {
    const t = fx.age / 14;
    const alpha = Math.max(0, 1 - t);
    const fxX = fx.x * SX;
    const fxY = (fx.y - camera) * SY;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === "amen_bolt" && fx.tx !== void 0 && fx.ty !== void 0) {
      const tx = fx.tx * SX;
      const ty = (fx.ty - camera) * SY;
      drawLightningSegment(ctx, fxX, fxY, tx, ty, 4, 14, fx.age + fx.tx);
      ctx.beginPath();
      ctx.arc(tx, ty, 12 + t * 28, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffe452";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (fx.kind === "amen_rainbow_land") {
      for (let i = 0; i < RAINBOW_7.length; i++) {
        ctx.strokeStyle = RAINBOW_7[i];
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(fxX, fxY + 4 * dir, 22 + t * 44 - i * 2.4, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === "amen_rainbow_wave") {
      const baseR = 42 + t * 175;
      ctx.strokeStyle = "rgba(23, 28, 68, 0.45)";
      ctx.lineWidth = 24 * (1 - t * 0.35);
      ctx.beginPath();
      ctx.arc(fxX, fxY, baseR, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < RAINBOW_7.length; i++) {
        ctx.strokeStyle = RAINBOW_7[i];
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(fxX, fxY, baseR + (3 - i) * 2.8, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (fx.kind === "amen_arc") {
      drawLightningSegment(ctx, fxX - 58, fxY + 18 * dir, fxX + 58, fxY + 18 * dir, 3.5, 16, fx.age * 3);
      ctx.beginPath();
      ctx.ellipse(fxX, fxY + 16 * dir, 34 + t * 76, 12 + t * 22, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffe34d";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (fx.kind === "amen_strike") {
      drawLightningSegment(ctx, fxX, -40, fxX, fxY, 6.5, 18, fx.age * 5 + fx.x);
      ctx.beginPath();
      ctx.arc(fxX, fxY, 18 + t * 52, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 232, 96, 0.28)";
      ctx.fill();
      ctx.strokeStyle = "#ffe042";
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// minigame/src/amen/reveal.ts
var RAINBOW = ["#ff5c6a", "#ffa242", "#ffe24a", "#52d681", "#48c7ff", "#6e86ff", "#b87cff"];
var INK = "#171c44";
var MUTED = "#4a5780";
var GUARD_MS = 450;
var BUTTON = { x: 184, y: 742, w: 400, h: 78 };
function drawText(ctx, label, x, y, size, color = INK, maxW) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (maxW) ctx.fillText(label, x, y, maxW);
  else ctx.fillText(label, x, y);
  ctx.restore();
}
function easeOutBack(t) {
  const c = Math.max(0, Math.min(1, t));
  const u = c - 1;
  return 1 + 2.7 * u * u * u + 1.7 * u * u;
}
var AmenReveal = class {
  constructor() {
    this.open = false;
    this.elapsed = 0;
  }
  show() {
    this.open = true;
    this.elapsed = 0;
    void ensureAmenAtlas("base");
  }
  advance(elapsedMs) {
    if (!this.open) return;
    this.elapsed += Math.max(0, elapsedMs);
  }
  touch(_x, _y) {
    if (!this.open) return false;
    if (this.elapsed < GUARD_MS) return true;
    this.open = false;
    return true;
  }
  draw(ctx, art, view = { x: 0, y: 0, width: 768, height: 1024 }) {
    var _a;
    if (!this.open) return;
    const t = this.elapsed;
    const fade = Math.min(1, t / 240);
    const pop = easeOutBack(t / 380);
    const cx = 384;
    ctx.save();
    ctx.fillStyle = `rgba(22, 30, 72, ${0.68 * fade})`;
    ctx.fillRect(view.x - 40, view.y - 40, view.width + 80, view.height + 80);
    ctx.save();
    ctx.translate(cx, 400);
    ctx.rotate(t * 4e-4);
    ctx.globalAlpha = 0.24 * fade;
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = i % 2 === 0 ? "#ffe985" : "#a8e6ff";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-42, -420);
      ctx.lineTo(42, -420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(cx, 500);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -500);
    art.panel(ctx, 54, 152, 660, 712);
    ctx.save();
    ctx.beginPath();
    ctx.rect(86, 184, 596, 260);
    ctx.clip();
    for (let i = 0; i < RAINBOW.length; i++) {
      ctx.strokeStyle = RAINBOW[i];
      ctx.lineWidth = 7;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, 448, 215 - i * 7.5, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }
    ctx.restore();
    art.sprite(ctx, "fx_ribbon", cx, 218, 520, 96);
    drawText(ctx, "\u9690\u85CF\u4F19\u4F34\u52A0\u5165\uFF01", cx, 216, 38, INK);
    const hopCycle = t % 1100 / 1100;
    const hop = Math.sin(hopCycle * Math.PI) * 32;
    const poseIdx = hopCycle < 0.2 ? 0 : hopCycle < 0.55 ? 1 : hopCycle < 0.8 ? 2 : 3;
    ctx.save();
    ctx.fillStyle = "rgba(42, 54, 108, 0.16)";
    ctx.beginPath();
    ctx.ellipse(cx, 476, 62 * (1 - hop / 180), 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const frame = (_a = resolveAmenFrame(void 0, `cheer_4_${poseIdx}`)) != null ? _a : resolveAmenPortrait();
    if (frame) {
      const { rect, anchor } = frame.frame;
      const w = 166;
      const h = rect.h * w / rect.w;
      const lx = cx - anchor.x * w / rect.w;
      const ly = 470 - hop - anchor.y * h / rect.h;
      ctx.drawImage(frame.image, rect.x, rect.y, rect.w, rect.h, lx, ly, w, h);
    } else {
      art.sprite(ctx, "ui_char_4", cx, 396 - hop, 140);
    }
    for (let i = 0; i < 6; i++) {
      const a = t * 2e-3 + i * Math.PI / 3;
      const sx = cx + Math.cos(a) * 126;
      const sy = 382 + Math.sin(a) * 58;
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 6e-3 + i);
      art.sprite(ctx, "fx_star_0", sx, sy, 14 + i % 2 * 5);
      ctx.restore();
    }
    drawText(ctx, "\u963F\u95F7", cx, 524, 46, INK);
    drawText(ctx, "\u201C\u96E8\u8FC7\u5929\u6674\uFF0C\u7B2C\u4E94\u6735\u4E91\u6765\u62A5\u5230\u5566\uFF01\u201D", cx, 576, 26, MUTED, 580);
    ctx.save();
    ctx.fillStyle = "#eef4ff";
    ctx.strokeStyle = "#a9bce8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(104, 610, 560, 104, 18);
    else ctx.rect(104, 610, 560, 104);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawText(ctx, "\u65E0\u654C\u7279\u6280\uFF1A\u5C0F\u96F7\u9635\u96E8", cx, 642, 26, "#3a4d9c");
    drawText(ctx, "\u5934\u9876\u8FF7\u4F60\u5C0F\u96F7\u4E91\u5B9A\u65F6\u5288\u843D\u5C0F\u7535\u5149\u51FB\u98DE\u5468\u56F4\u5C0F\u602A", cx, 678, 21, MUTED, 530);
    art.panel(ctx, BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, "ui_btn_primary");
    drawText(ctx, "\u6B22\u8FCE\u963F\u95F7\u52A0\u5165\uFF01", cx, BUTTON.y + BUTTON.h / 2, 30, INK);
    ctx.restore();
    ctx.restore();
  }
};

// minigame/src/amen/index.ts
function createAmenPack() {
  const reveal = new AmenReveal();
  return {
    resolveFrame: resolveAmenFrame,
    resolvePortrait: resolveAmenPortrait,
    ensureSkin: ensureAmenAtlas,
    releaseUnused: releaseUnusedAmenAtlases,
    drawFx: drawAmenFx,
    openReveal() {
      reveal.show();
    },
    isRevealOpen() {
      return reveal.open;
    },
    advanceReveal(ms) {
      reveal.advance(ms);
    },
    touchReveal(x, y) {
      return reveal.touch(x, y);
    },
    drawReveal(ctx, art, view) {
      reveal.draw(ctx, art, view);
    }
  };
}
