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

// minigame/src/skins/index.ts
var index_exports = {};
__export(index_exports, {
  characterSkinOptions: () => characterSkinOptions,
  createSkinPack: () => createSkinPack,
  cycleCharacterSkin: () => cycleCharacterSkin
});
module.exports = __toCommonJS(index_exports);

// minigame/src/core/constants.ts
var VIEW = 128;
var CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3 };
var SKIN_SKILLS = {
  glideFallScale: 0.5,
  shockwaveRiseSpeed: -10,
  shockwaveHalfW: 1.5,
  shockwaveHalfH: 1,
  sleepShieldBlinkTicks: 50,
  scatterInterval: 20,
  scatterSpeed: 6,
  scatterMaxShots: 12,
  scatterAngles: [-Math.PI / 4, 0, Math.PI / 4]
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

// minigame/src/core/crownMilestones.ts
var CROWN_MILESTONES = [
  { crowns: 10, id: "crown-frame", label: "\u738B\u51A0\u5934\u50CF\u6846" },
  { crowns: 30, id: "crown-trail", label: "\u738B\u51A0\u62D6\u5C3E" },
  { crowns: 50, id: "crown-trail-comet", label: "\u738B\u51A0\u5F57\u661F\u62D6\u5C3E" },
  { crowns: 72, id: "crown-palette", label: "\u738B\u51A0\u76AE\u80A4" }
];

// minigame/src/core/shop.ts
var PRICES = { skin: 1500, trail: 1e3, frame: 800, starter: 300, reroll: 100, character: 2500 };
var CHARACTER_UNLOCK_PRICE = PRICES.character;
var [crownFrame, crownTrail, crownComet, crownSkin] = CROWN_MILESTONES;
var COSMETICS = [
  { id: "palette-white", kind: "skin", character: CHARACTER.white, name: "\u5C0F\u767D\u56E2 \xB7 \u6674\u7A7A", tint: [148, 222, 255] },
  { id: "palette-pink", kind: "skin", character: CHARACTER.pink, name: "\u7C89\u7C89\u56E2 \xB7 \u8461\u8404", tint: [180, 159, 250] },
  { id: "palette-lazy", kind: "skin", character: CHARACTER.lazy, name: "\u61D2\u61D2\u56E2 \xB7 \u8584\u8377", tint: [136, 233, 187] },
  { id: "palette-egg", kind: "skin", character: CHARACTER.egg, name: "\u86CB\u86CB\u56E2 \xB7 \u6843\u5B50", tint: [255, 165, 183] },
  { id: "trail-rainbow", kind: "trail", name: "\u5F69\u8679\u62D6\u5C3E", shape: "dots", colors: ["#ff9eb0", "#ffde8c", "#9deacb", "#92c8ff", "#c9b5ff"] },
  { id: "trail-stars", kind: "trail", name: "\u661F\u5C51\u62D6\u5C3E", shape: "stars", colors: ["#fff8ca", "#ffe493", "#e1d6ff"] },
  { id: "trail-rain", kind: "trail", name: "\u96E8\u6EF4\u62D6\u5C3E", shape: "rain", colors: ["#a3e8f9", "#a5c6ff", "#effaff"] },
  { id: "frame-sky", kind: "frame", name: "\u6674\u7A7A\u5934\u50CF\u6846", border: "#9bdaff", accent: "#ecfbff" },
  { id: "frame-peach", kind: "frame", name: "\u871C\u6843\u5934\u50CF\u6846", border: "#ffacb6", accent: "#fff3cb" },
  { id: crownFrame.id, kind: "frame", name: crownFrame.label, crowns: crownFrame.crowns, border: "#ffcd65", accent: "#fff9d4" },
  { id: crownTrail.id, kind: "trail", name: crownTrail.label, crowns: crownTrail.crowns, shape: "stars", colors: ["#ffd06b", "#fff9c4", "#f7a769"] },
  { id: crownComet.id, kind: "trail", name: crownComet.label, crowns: crownComet.crowns, shape: "stars", colors: ["#ffd06b", "#c9b5ff", "#fff9c4"] },
  { id: crownSkin.id, kind: "skin", name: crownSkin.label, crowns: crownSkin.crowns, tint: [255, 213, 117] }
];
var SHOP_ITEMS = {
  starter: { name: "\u5F00\u5C40\u5361", price: PRICES.starter, detail: "\u5F00\u5C40\u9009\u4E00\u5F20\u5361\uFF0C\u83B7\u5F97 1 \u6B21\u6216 1 \u5C42" },
  reroll: { name: "\u91CD\u9009\u5238", price: PRICES.reroll, detail: "\u4E09\u9009\u4E00\u65F6\u6362\u4E00\u6279\u5361" }
};
var STARTING_PERKS = Object.keys(PERKS.cards).filter((id) => PERKS.cards[id].category !== "fallback");
var findCosmetic = (id) => COSMETICS.find((e) => e.id === id);
var asSkin = (id) => {
  const e = typeof id === "string" ? findCosmetic(id) : void 0;
  return e && e.kind === "skin" ? e : void 0;
};
var fits = (e, id) => e.character === void 0 || e.character === id;
function equippedSkinFor(equip, c) {
  const e = equip.skins ? asSkin(equip.skins[c]) : void 0;
  return e && fits(e, c) ? e : void 0;
}

// minigame/src/skins/meta.ts
var SKIN_KIND_LABEL = "\u4EBA\u7269\u76AE\u80A4";
var SKIN_META = {
  "palette-white": { shortName: "\u6ED1\u7FD4", skillDesc: "\u65E0\u654C\u65F6\u4E0B\u843D\u51CF\u534A\uFF0C\u4E8C\u6BB5\u8DF3\u56DE1\u6B21", accessory: "windmill" },
  "palette-pink": { shortName: "\u843D\u5730\u51B2\u51FB\u6CE2", skillDesc: "\u65E0\u654C\u65F6\u843D\u5730\u51B2\u51FB\u6CE2\u51FB\u98DE\u5468\u56F4\u5C0F\u602A", accessory: "grape" },
  "palette-lazy": { shortName: "\u7761\u7720\u62A4\u76FE", skillDesc: "\u65E0\u654C\u7ED3\u675F\u83B71\u5C42\u62A4\u76FE\u63211\u6B21\u4F24", accessory: "mintCap" },
  "palette-egg": { shortName: "\u6563\u82B1\u5F39", skillDesc: "\u65E0\u654C\u65F6\u5B9A\u65F6\u9F50\u5C04\u4E09\u5411\u76F4\u7EBF\u5149\u5F39", accessory: "peachLeaf" },
  "crown-palette": { shortName: "", skillDesc: "\u5168\u89D2\u8272\u53EF\u7528 \xB7 \u4FDD\u7559\u539F\u7279\u6280", accessory: "crown" }
};
var DEFAULT_POWER_DESC = [
  "\u65E0\u654C\u65F6\u53EF\u4EE5\u4E09\u6BB5\u8DF3",
  "\u65E0\u654C\u65F6\u4ECE\u4E91\u4E0A\u8D77\u8DF3\u66F4\u9AD8",
  "\u65E0\u654C\u65F6\u81EA\u52A8\u5438\u6765\u5C4F\u5E55\u91CC\u7684\u661F\u661F",
  "\u65E0\u654C\u65F6\u81EA\u52A8\u653E\u5149\u5F39\u51FB\u98DE\u654C\u4EBA"
];

// minigame/src/skins/accessories.ts
var OUTLINE = "#25234a";
var HEAD_ANCHORS = {
  rise_0: { nx: 0.52, ny: 0.31, rot: -0.08, scale: 1 },
  rise_1: { nx: 0.5, ny: 0.3, rot: 0.08, scale: 1 },
  rise_2: { nx: 0.52, ny: 0.32, rot: 0, scale: 1 },
  fall_0: { nx: 0.52, ny: 0.25, rot: 0, scale: 1 },
  fall_1: { nx: 0.52, ny: 0.26, rot: 0.05, scale: 1 },
  land: { nx: 0.52, ny: 0.54, rot: 0, scale: 0.94 },
  dbl_0: { nx: 0.53, ny: 0.23, rot: -0.06, scale: 1 },
  dbl_1: { nx: 0.46, ny: 0.88, rot: Math.PI, scale: 1 },
  dbl_2: { nx: 0.5, ny: 0.23, rot: 0.06, scale: 1 },
  hurt: { nx: 0.56, ny: 0.19, rot: -0.14, scale: 1 },
  dead: { nx: 0.54, ny: 0.17, rot: 0.14, scale: 1 },
  portrait: { nx: 0.52, ny: 0.14, rot: 0, scale: 1.05 },
  cheer_0: { nx: 0.54, ny: 0.2, rot: 0, scale: 1.05 },
  cheer_1: { nx: 0.54, ny: 0.12, rot: -0.05, scale: 1.05 },
  cheer_2: { nx: 0.56, ny: 0.12, rot: 0.05, scale: 1.05 },
  cheer_3: { nx: 0.54, ny: 0.12, rot: 0, scale: 1.05 }
};
var CHAR_NUDGE = [
  { dx: 0, dy: 0.02 },
  { dx: 0.03, dy: -0.01 },
  { dx: 0.02, dy: -0.02 },
  { dx: 0, dy: -0.01 }
];
var ACCESSORY_WIDTH_RATIO = 0.28;
function resolveHeadAnchor(key) {
  var _a;
  if (key === "player_inv" || key === "ui_char_locked") return null;
  let character = -1;
  let pose = "";
  if (key.startsWith("player_")) {
    character = 0;
    pose = key.slice(7);
  } else {
    const m = /^(?:p([1-3])_(.+)|ui_char_([0-3])$|cheer_([0-3])_([0-3]))$/.exec(key);
    if (!m) return null;
    if (m[1]) {
      character = Number(m[1]);
      pose = m[2];
    } else if (m[3]) {
      character = Number(m[3]);
      pose = "portrait";
    } else {
      character = Number(m[4]);
      pose = `cheer_${m[5]}`;
    }
  }
  const base = HEAD_ANCHORS[pose];
  if (!base) return null;
  const n = (_a = CHAR_NUDGE[character]) != null ? _a : CHAR_NUDGE[0];
  const sign = pose === "dbl_1" ? -1 : 1;
  return {
    character,
    pose,
    anchor: {
      nx: base.nx + n.dx * sign,
      ny: base.ny + n.dy * sign,
      rot: base.rot,
      scale: base.scale
    }
  };
}
function circle(ctx, x, y, r, fill, strokeWidth) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeWidth) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
}
function drawWindmill(ctx, s) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.45;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.25);
  ctx.lineTo(0, -s * 0.42);
  ctx.stroke();
  ctx.strokeStyle = "#f4cf7a";
  ctx.lineWidth = lw * 0.65;
  ctx.stroke();
  const blades = ["#66c4ff", "#ffe875", "#ff9ec4", "#8ce8c4"];
  ctx.save();
  ctx.translate(0, -s * 0.48);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 2 + 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * 0.36, -s * 0.14, s * 0.56, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.12, -s * 0.54, 0, -s * 0.16);
    ctx.closePath();
    ctx.fillStyle = blades[i];
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }
  circle(ctx, 0, 0, s * 0.15, "#fff29a", lw);
  ctx.restore();
}
function drawGrape(ctx, s) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.save();
  ctx.translate(s * 0.18, -s * 0.08);
  ctx.rotate(0.18);
  ctx.beginPath();
  ctx.moveTo(-s * 0.52, -s * 0.05);
  ctx.lineTo(s * 0.44, -s * 0.05);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.6;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = "#ffd66b";
  ctx.lineWidth = lw * 0.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.06, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.58, s * 0.44, -s * 0.18);
  ctx.quadraticCurveTo(s * 0.18, -s * 0.06, -s * 0.06, -s * 0.22);
  ctx.fillStyle = "#79db72";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  const berries = [
    [-0.22, -0.22, "#9a5be6"],
    [0.06, -0.2, "#b47aff"],
    [-0.08, 0.02, "#8747d6"],
    [0.18, 0.04, "#a968f5"]
  ];
  for (const [bx, by, col] of berries) {
    circle(ctx, bx * s, by * s, s * 0.21, col, lw);
    circle(ctx, (bx - 0.06) * s, (by - 0.06) * s, s * 0.055, "#f5eaff");
  }
  ctx.restore();
}
function drawMintCap(ctx, s) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-s * 0.62, s * 0.08);
  ctx.quadraticCurveTo(-s * 0.3, -s * 0.68, s * 0.36, -s * 0.56);
  ctx.quadraticCurveTo(s * 0.72, -s * 0.46, s * 0.76, -s * 0.04);
  ctx.quadraticCurveTo(s * 0.28, -s * 0.18, -s * 0.62, s * 0.08);
  ctx.closePath();
  ctx.fillStyle = "#76e3b8";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.16);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.42, s * 0.48, -s * 0.3);
  ctx.strokeStyle = "#c8ffea";
  ctx.lineWidth = lw * 0.65;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.64, s * 0.08);
  ctx.quadraticCurveTo(0, -s * 0.12, s * 0.56, s * 0.04);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.9;
  ctx.stroke();
  ctx.strokeStyle = "#e6fff4";
  ctx.lineWidth = lw * 0.95;
  ctx.stroke();
  circle(ctx, s * 0.78, -s * 0.02, s * 0.19, "#fff6cc", lw);
}
function drawPeachLeaf(ctx, s) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, s * 0.12);
  ctx.quadraticCurveTo(-s * 0.04, -s * 0.16, 0, -s * 0.3);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.18);
  ctx.quadraticCurveTo(-s * 0.52, -s * 0.56, -s * 0.6, -s * 0.12);
  ctx.quadraticCurveTo(-s * 0.3, s * 0.04, 0, -s * 0.18);
  ctx.fillStyle = "#76d96a";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.48, -s * 0.66, s * 0.62, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.32, -s * 0.02, 0, -s * 0.22);
  ctx.fillStyle = "#9cf089";
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, -s * 0.28, s * 0.17, "#ff9eb8", lw);
  circle(ctx, -s * 0.05, -s * 0.33, s * 0.05, "#fff0f5");
}
function drawCrown(ctx, s) {
  const lw = Math.max(1.4, s * 0.11);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-s * 0.56, s * 0.06);
  ctx.lineTo(-s * 0.64, -s * 0.44);
  ctx.lineTo(-s * 0.24, -s * 0.18);
  ctx.lineTo(0, -s * 0.62);
  ctx.lineTo(s * 0.24, -s * 0.18);
  ctx.lineTo(s * 0.64, -s * 0.44);
  ctx.lineTo(s * 0.56, s * 0.06);
  ctx.closePath();
  ctx.fillStyle = "#ffd34d";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.54, s * 0.04);
  ctx.lineTo(s * 0.54, s * 0.04);
  ctx.strokeStyle = "#e89c24";
  ctx.lineWidth = lw * 1.1;
  ctx.stroke();
  circle(ctx, 0, -s * 0.14, s * 0.1, "#ff6b8b");
  circle(ctx, -s * 0.32, -s * 0.1, s * 0.075, "#6dd5ff");
  circle(ctx, s * 0.32, -s * 0.1, s * 0.075, "#6dd5ff");
  circle(ctx, 0, -s * 0.64, s * 0.09, "#fff4ad", lw * 0.75);
}
var DRAWERS = {
  windmill: drawWindmill,
  grape: drawGrape,
  mintCap: drawMintCap,
  peachLeaf: drawPeachLeaf,
  crown: drawCrown
};
function drawSkinAccessory(ctx, key, left, top, w, h, skinId) {
  const meta = SKIN_META[skinId];
  const resolved = meta ? resolveHeadAnchor(key) : null;
  if (!meta || !resolved) return false;
  const drawer = DRAWERS[meta.accessory];
  const { anchor } = resolved;
  const s = w * ACCESSORY_WIDTH_RATIO * anchor.scale;
  ctx.save();
  ctx.translate(left + w * anchor.nx, top + h * anchor.ny);
  if (anchor.rot) ctx.rotate(anchor.rot);
  drawer(ctx, s);
  ctx.restore();
  return true;
}
function drawSleepShield(ctx, x, y, dir, tick) {
  const pulse = 1 + 0.05 * Math.sin(tick * 0.35);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y - 46 * dir, 52 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(116,232,188,0.18)";
  ctx.fill();
  ctx.strokeStyle = "#56d6a6";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const bx = 46, by = 118, r = 21;
  ctx.translate(bx, by);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r, -r * 0.8, r * 0.9, -r * 0.05);
  ctx.quadraticCurveTo(r * 0.72, r * 0.72, 0, r * 1.05);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.72, -r * 0.9, -r * 0.05);
  ctx.quadraticCurveTo(-r, -r * 0.8, 0, -r);
  ctx.closePath();
  ctx.fillStyle = "#76e8bd";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, 7);
  ctx.quadraticCurveTo(-8, -6, 7, -8);
  ctx.quadraticCurveTo(8, 5, -6, 7);
  ctx.fillStyle = "#eafff5";
  ctx.fill();
  ctx.strokeStyle = "#2b8a68";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

// minigame/src/skins/index.ts
var INK = "#171c44";
var MUTED = "#495678";
function drawText(ctx, label, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}
function characterSkinOptions(c, owned) {
  return [null, ...COSMETICS.filter((e) => e.kind === "skin" && owned.includes(e.id) && (e.character === void 0 || e.character === c))];
}
function cycleCharacterSkin(equip, owned, c, dir = 1) {
  const opts = characterSkinOptions(c, owned);
  if (opts.length <= 1) return null;
  const cur = equip.skins ? equip.skins[c] : void 0;
  const idx = Math.max(0, opts.findIndex((o) => (o ? o.id : void 0) === cur));
  const pick = opts[(idx + dir + opts.length) % opts.length];
  const skins = { ...equip.skins };
  if (pick) skins[c] = pick.id;
  else delete skins[c];
  const next = { ...equip };
  if (Object.keys(skins).length) next.skins = skins;
  else delete next.skins;
  return next;
}
function createSkinPack() {
  return {
    kindLabel: SKIN_KIND_LABEL,
    meta: (id) => id ? SKIN_META[id] : void 0,
    defaultDesc: (c) => {
      var _a;
      return (_a = DEFAULT_POWER_DESC[c]) != null ? _a : "";
    },
    cycle: cycleCharacterSkin,
    drawSkinBar(ctx, art, active, equip, owned, bar) {
      var _a, _b, _c;
      const cur = equippedSkinFor(equip, active);
      const multi = characterSkinOptions(active, owned).length > 1;
      art.panel(ctx, bar.x, bar.y, bar.w, bar.h, "ui_btn_secondary");
      if (multi) {
        drawText(ctx, "\u2039", bar.x + 28, bar.y + 24, 30, INK);
        drawText(ctx, "\u203A", bar.x + bar.w - 28, bar.y + 24, 30, INK);
      }
      const cx = bar.x + bar.w / 2;
      drawText(ctx, cur ? `\u76AE\u80A4\uFF1A${cur.name}` : "\u76AE\u80A4\uFF1A\u9ED8\u8BA4", cx, bar.y + 15, 19, INK);
      const desc = cur ? (_b = (_a = SKIN_META[cur.id]) == null ? void 0 : _a.skillDesc) != null ? _b : "" : (_c = DEFAULT_POWER_DESC[active]) != null ? _c : "";
      if (desc) drawText(ctx, desc, cx, bar.y + 35, 17, MUTED);
    },
    drawShopSkin(ctx, item, box) {
      var _a;
      const x = box.x + box.w / 2;
      const big = box.h > 200;
      const sz = big ? 92 : 54;
      const py = box.y + Math.round((box.h - 68) * 0.36);
      drawSkinAccessory(ctx, `ui_char_${(_a = item.character) != null ? _a : 0}`, x - sz / 2, py - sz / 2, sz, sz, item.id);
      drawText(ctx, item.name, x, box.y + box.h - (big ? 116 : 94), big ? 26 : 22, INK);
      const m = SKIN_META[item.id];
      if (m) drawText(ctx, m.skillDesc, x, box.y + box.h - (big ? 84 : 68), big ? 19 : 17, MUTED);
    },
    introInfo(id, skin, baseLines) {
      const m = skin ? SKIN_META[skin.id] : void 0;
      if (skin && m && m.shortName) return { lines: [skin.name, m.skillDesc], sub: "\u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548" };
      return { lines: baseLines, sub: skin ? `${skin.name} \xB7 \u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548` : "\u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548" };
    },
    drawAccessory: drawSkinAccessory,
    drawSleepShield
  };
}
