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
var ORIGINAL_WIDTH = 240;
var ORIGINAL_HEIGHT = 320;
var CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3, amen: 4 };
var SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  mageCloudEvery: 8,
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
var RISE_BOXES = [[28, 27], [28, 29], [29, 27]];
var PLAYER_BOX_PIXELS = {
  standing: [[28, 36]],
  // q.java:472–476 and ac.java:112, default role's first frame.
  rise: RISE_BOXES,
  spring: RISE_BOXES,
  double: RISE_BOXES,
  autoRise: RISE_BOXES,
  boost: [[29, 36]],
  fall: [[29, 33]],
  hurt: [[35, 37]],
  dead: [[31, 33]]
};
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
var SKIN_TIER2_PRICE = 1800;
var CHARACTER_UNLOCK_PRICE = PRICES.character;
var [crownFrame, crownTrail, crownComet, crownSkin] = CROWN_MILESTONES;
var s = (id, character, name, tint, price) => price !== void 0 ? { id, kind: "skin", character, name, tint, price } : { id, kind: "skin", character, name, tint };
var COSMETICS = [
  s("palette-white", CHARACTER.white, "\u5C0F\u767D\u56E2 \xB7 \u6674\u7A7A\u98DE\u884C\u5458", [148, 222, 255]),
  s("skin-white-mage", CHARACTER.white, "\u5C0F\u767D\u56E2 \xB7 \u661F\u5C18\u9B54\u6CD5\u5E08", [158, 168, 255], SKIN_TIER2_PRICE),
  s("palette-pink", CHARACTER.pink, "\u7C89\u7C89\u56E2 \xB7 \u8461\u8404\u821E\u8005", [180, 159, 250]),
  s("skin-pink-ninja", CHARACTER.pink, "\u7C89\u7C89\u56E2 \xB7 \u6A31\u82B1\u5FCD\u8005", [255, 162, 198], SKIN_TIER2_PRICE),
  s("palette-lazy", CHARACTER.lazy, "\u61D2\u61D2\u56E2 \xB7 \u8584\u8377\u7761\u8863", [136, 233, 187]),
  s("skin-lazy-milk", CHARACTER.lazy, "\u61D2\u61D2\u56E2 \xB7 \u5976\u8336\u6696\u51AC", [232, 192, 148], SKIN_TIER2_PRICE),
  s("palette-egg", CHARACTER.egg, "\u86CB\u86CB\u56E2 \xB7 \u871C\u6843\u6D3E\u5BF9", [255, 165, 183]),
  s("skin-egg-mecha", CHARACTER.egg, "\u86CB\u86CB\u56E2 \xB7 \u673A\u7532\u5C0F\u9E21", [255, 222, 118], SKIN_TIER2_PRICE),
  s("skin-amen-rainbow", CHARACTER.amen, "\u963F\u95F7 \xB7 \u6674\u540E\u5F69\u8679", [180, 210, 245]),
  s("skin-amen-storm", CHARACTER.amen, "\u963F\u95F7 \xB7 \u96F7\u96E8\u5C0F\u9738\u738B", [150, 160, 215], SKIN_TIER2_PRICE),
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
  "palette-white": {
    shortName: "\u5FA1\u98CE\u6ED1\u7FD4",
    skillDesc: "\u8F7B\u964D\u7F13\u51B2 \xB7 \u65E0\u654C\u5FA1\u98CE\u51B2\u523A",
    passiveDesc: "\u5E73\u65F6\uFF1A\u6781\u9650\u4E0B\u843D\u5FAE\u51CF\u901F",
    invDesc: "\u65E0\u654C\uFF1A\u4E0B\u843D\u51CF\u534A + \u7A7A\u4E2D\u5FA1\u98CE\u51B2\u523A",
    accessory: "windmill",
    slug: "palette_white"
  },
  "skin-white-mage": {
    shortName: "\u661F\u5C18\u56DB\u6BB5\u8DF3",
    skillDesc: "8\u4E91\u62A4\u8106\u4E91 \xB7 \u65E0\u654C4\u6BB5\u661F\u7206",
    passiveDesc: "\u5E73\u65F6\uFF1A\u6BCF\u8E298\u6735\u4E91\u5EF6\u7F13\u8106\u4E91\u788E\u88C2",
    invDesc: "\u65E0\u654C\uFF1A4\u6BB5\u8DF3 + \u7A7A\u8DF3\u661F\u5C18\u9707\u98DE\u5C0F\u602A",
    accessory: "windmill",
    slug: "white_mage"
  },
  "palette-pink": {
    shortName: "\u7D2B\u82B1\u51B2\u51FB\u6CE2",
    skillDesc: "\u79FB\u4E91\u62D4\u9AD8 \xB7 \u65E0\u654C\u5927\u5708\u9707\u602A",
    passiveDesc: "\u5E73\u65F6\uFF1A\u79FB\u52A8\u4E91\u8D77\u8DF3\u5FAE\u62D4\u9AD8\u5E26\u82B1\u7EB9",
    invDesc: "\u65E0\u654C\uFF1A\u843D\u5730\u5927\u5708\u7D2B\u82B1\u6CE2\u9707\u98DE\u5C0F\u602A",
    accessory: "grape",
    slug: "palette_pink"
  },
  "skin-pink-ninja": {
    shortName: "\u6A31\u5F71\u75BE\u51B2",
    skillDesc: "\u7075\u5DE7\u53D8\u5411 \xB7 \u65E0\u654C\u6A31\u5F71\u75BE\u51B2",
    passiveDesc: "\u5E73\u65F6\uFF1A\u4E8C\u6BB5\u8DF3\u7A7A\u4E2D\u53D8\u5411\u66F4\u7075\u5DE7",
    invDesc: "\u65E0\u654C\uFF1A\u4E8C\u6BB5\u8DF3\u6A31\u5F71\u75BE\u51B2\u649E\u98DE\u5C0F\u602A",
    accessory: "grape",
    slug: "pink_ninja"
  },
  "palette-lazy": {
    shortName: "\u8584\u8377\u6CE1\u6CE1\u76FE",
    skillDesc: "\u8F7B\u5438\u661F\u661F \xB7 \u65E0\u654C\u5438\u661F+\u6CE1\u6CE1\u76FE",
    passiveDesc: "\u5E73\u65F6\uFF1A\u8D34\u8EAB\u5C0F\u534A\u5F84\u8F7B\u5438\u661F\u661F",
    invDesc: "\u65E0\u654C\uFF1A\u6269\u5927\u5438\u661F + \u7ED3\u675F\u83B71\u5C42\u76FE",
    accessory: "mintCap",
    slug: "palette_lazy"
  },
  "skin-lazy-milk": {
    shortName: "\u6696\u51AC\u6162\u4EAB",
    skillDesc: "\u5F39\u7C27\u6EDE\u7A7A \xB7 \u65E0\u654C\u51CF\u901F+\u7EED\u676F",
    passiveDesc: "\u5E73\u65F6\uFF1A\u5F39\u7C27\u4E91\u9876\u5CF0\u591A\u6EDE\u7A7A2\u5E27",
    invDesc: "\u65E0\u654C\uFF1A\u5C0F\u602A\u51CF\u901F60% + \u5403\u661F\u7EED\u676F",
    accessory: "mintCap",
    slug: "lazy_milk"
  },
  "palette-egg": {
    shortName: "\u4E09\u5411\u6563\u82B1\u5F39",
    skillDesc: "\u5F39\u7C27\u793C\u82B1 \xB7 \u65E0\u654C\u4E09\u5411\u9F50\u5C04",
    passiveDesc: "\u5E73\u65F6\uFF1A\u5F39\u7C27/\u52A0\u901F\u73AF\u4E0A\u653E1\u9897\u793C\u82B1\u5F39",
    invDesc: "\u65E0\u654C\uFF1A\u5B9A\u65F6\u9F50\u5C04\u4E09\u5411\u6563\u82B1\u5F39",
    accessory: "peachLeaf",
    slug: "palette_egg"
  },
  "skin-egg-mecha": {
    shortName: "\u53CC\u661F\u8F68\u9053\u7403",
    skillDesc: "\u51B2\u523A\u62A4\u6655 \xB7 \u65E0\u654C\u53CC\u7403\u626B\u602A",
    passiveDesc: "\u5E73\u65F6\uFF1A\u52A0\u901F\u73AF\u51B2\u523A\u7535\u78C1\u62A4\u6655\u5F39\u602A",
    invDesc: "\u65E0\u654C\uFF1A\u53CC\u8F68\u9053\u5149\u7403\u7ED5\u8EAB\u626B\u98DE\u5C0F\u602A",
    accessory: "peachLeaf",
    slug: "egg_mecha"
  },
  "skin-amen-rainbow": {
    shortName: "\u5F69\u8679\u5149\u5E55",
    skillDesc: "\u957F\u95EA\u70C1\u5FAE\u5149 \xB7 \u65E0\u654C\u5F69\u8679\u5149\u5E55",
    passiveDesc: "\u5E73\u65F6\uFF1A\u53D7\u51FB\u65E0\u654C\u5EF6\u957F + \u843D\u70B9\u5F69\u8679\u5FAE\u5149",
    invDesc: "\u65E0\u654C\uFF1A\u5C55\u5F00\u5927\u5708\u5F69\u8679\u5149\u5E55\u5F39\u98DE\u5C0F\u602A",
    accessory: "crown",
    slug: "amen_rainbow"
  },
  "skin-amen-storm": {
    shortName: "\u843D\u96F7\u5929\u7F5A",
    skillDesc: "\u7A7A\u8DF3\u7535\u5F27 \xB7 \u65E0\u654C\u53CC\u9053\u843D\u96F7",
    passiveDesc: "\u5E73\u65F6\uFF1A\u4E8C\u6BB5\u8DF3\u811A\u5E95\u7535\u5F27\u9707\u98DE\u8D34\u8EAB\u5C0F\u602A",
    invDesc: "\u65E0\u654C\uFF1A\u5B9A\u65F6\u7CBE\u51C6\u5288\u843D\u5782\u76F4\u95EA\u7535\uFF08\u81F3\u591A2\u9053\uFF09",
    accessory: "crown",
    slug: "amen_storm"
  },
  "crown-palette": {
    shortName: "",
    skillDesc: "\u5168\u89D2\u8272\u91D1\u51A0\u793C\u670D \xB7 \u4FDD\u7559\u539F\u7279\u6280",
    passiveDesc: "\u5916\u89C2\uFF1A\u5168\u89D2\u8272\u4E13\u5C5E\u91D1\u51A0\u793C\u670D\u8D34\u56FE",
    invDesc: "\u7279\u6280\uFF1A\u5B8C\u6574\u4FDD\u7559\u5404\u89D2\u8272\u539F\u7248\u7279\u6280",
    accessory: "crown"
  }
};
var DEFAULT_POWER_DESC = [
  "\u65E0\u654C\u65F6\u53EF\u4EE5\u4E09\u6BB5\u8DF3",
  "\u65E0\u654C\u65F6\u4ECE\u4E91\u4E0A\u8D77\u8DF3\u66F4\u9AD8",
  "\u65E0\u654C\u65F6\u81EA\u52A8\u5438\u6765\u5C4F\u5E55\u91CC\u7684\u661F\u661F",
  "\u65E0\u654C\u65F6\u81EA\u52A8\u653E\u5149\u5F39\u51FB\u98DE\u654C\u4EBA",
  "\u65E0\u654C\u65F6\u53EC\u5524\u5C0F\u96F7\u9635\u96E8\u5288\u98DE\u5C0F\u602A"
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
    const m = /^(?:p([1-4])_(.+)|ui_char_([0-4])$|cheer_([0-4])_([0-3]))$/.exec(key);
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
function drawWindmill(ctx, s2) {
  const lw = Math.max(1.4, s2 * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.45;
  ctx.beginPath();
  ctx.moveTo(0, s2 * 0.25);
  ctx.lineTo(0, -s2 * 0.42);
  ctx.stroke();
  ctx.strokeStyle = "#f4cf7a";
  ctx.lineWidth = lw * 0.65;
  ctx.stroke();
  const blades = ["#66c4ff", "#ffe875", "#ff9ec4", "#8ce8c4"];
  ctx.save();
  ctx.translate(0, -s2 * 0.48);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 2 + 0.35);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s2 * 0.36, -s2 * 0.14, s2 * 0.56, -s2 * 0.42);
    ctx.quadraticCurveTo(s2 * 0.12, -s2 * 0.54, 0, -s2 * 0.16);
    ctx.closePath();
    ctx.fillStyle = blades[i];
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }
  circle(ctx, 0, 0, s2 * 0.15, "#fff29a", lw);
  ctx.restore();
}
function drawGrape(ctx, s2) {
  const lw = Math.max(1.4, s2 * 0.11);
  ctx.save();
  ctx.translate(s2 * 0.18, -s2 * 0.08);
  ctx.rotate(0.18);
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.52, -s2 * 0.05);
  ctx.lineTo(s2 * 0.44, -s2 * 0.05);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.6;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = "#ffd66b";
  ctx.lineWidth = lw * 0.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.06, -s2 * 0.22);
  ctx.quadraticCurveTo(s2 * 0.34, -s2 * 0.58, s2 * 0.44, -s2 * 0.18);
  ctx.quadraticCurveTo(s2 * 0.18, -s2 * 0.06, -s2 * 0.06, -s2 * 0.22);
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
    circle(ctx, bx * s2, by * s2, s2 * 0.21, col, lw);
    circle(ctx, (bx - 0.06) * s2, (by - 0.06) * s2, s2 * 0.055, "#f5eaff");
  }
  ctx.restore();
}
function drawMintCap(ctx, s2) {
  const lw = Math.max(1.4, s2 * 0.11);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.62, s2 * 0.08);
  ctx.quadraticCurveTo(-s2 * 0.3, -s2 * 0.68, s2 * 0.36, -s2 * 0.56);
  ctx.quadraticCurveTo(s2 * 0.72, -s2 * 0.46, s2 * 0.76, -s2 * 0.04);
  ctx.quadraticCurveTo(s2 * 0.28, -s2 * 0.18, -s2 * 0.62, s2 * 0.08);
  ctx.closePath();
  ctx.fillStyle = "#76e3b8";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.24, -s2 * 0.16);
  ctx.quadraticCurveTo(s2 * 0.12, -s2 * 0.42, s2 * 0.48, -s2 * 0.3);
  ctx.strokeStyle = "#c8ffea";
  ctx.lineWidth = lw * 0.65;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.64, s2 * 0.08);
  ctx.quadraticCurveTo(0, -s2 * 0.12, s2 * 0.56, s2 * 0.04);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.9;
  ctx.stroke();
  ctx.strokeStyle = "#e6fff4";
  ctx.lineWidth = lw * 0.95;
  ctx.stroke();
  circle(ctx, s2 * 0.78, -s2 * 0.02, s2 * 0.19, "#fff6cc", lw);
}
function drawPeachLeaf(ctx, s2) {
  const lw = Math.max(1.4, s2 * 0.11);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, s2 * 0.12);
  ctx.quadraticCurveTo(-s2 * 0.04, -s2 * 0.16, 0, -s2 * 0.3);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 1.3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s2 * 0.18);
  ctx.quadraticCurveTo(-s2 * 0.52, -s2 * 0.56, -s2 * 0.6, -s2 * 0.12);
  ctx.quadraticCurveTo(-s2 * 0.3, s2 * 0.04, 0, -s2 * 0.18);
  ctx.fillStyle = "#76d96a";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -s2 * 0.22);
  ctx.quadraticCurveTo(s2 * 0.48, -s2 * 0.66, s2 * 0.62, -s2 * 0.22);
  ctx.quadraticCurveTo(s2 * 0.32, -s2 * 0.02, 0, -s2 * 0.22);
  ctx.fillStyle = "#9cf089";
  ctx.fill();
  ctx.stroke();
  circle(ctx, 0, -s2 * 0.28, s2 * 0.17, "#ff9eb8", lw);
  circle(ctx, -s2 * 0.05, -s2 * 0.33, s2 * 0.05, "#fff0f5");
}
function drawCrown(ctx, s2) {
  const lw = Math.max(1.4, s2 * 0.11);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.56, s2 * 0.06);
  ctx.lineTo(-s2 * 0.64, -s2 * 0.44);
  ctx.lineTo(-s2 * 0.24, -s2 * 0.18);
  ctx.lineTo(0, -s2 * 0.62);
  ctx.lineTo(s2 * 0.24, -s2 * 0.18);
  ctx.lineTo(s2 * 0.64, -s2 * 0.44);
  ctx.lineTo(s2 * 0.56, s2 * 0.06);
  ctx.closePath();
  ctx.fillStyle = "#ffd34d";
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s2 * 0.54, s2 * 0.04);
  ctx.lineTo(s2 * 0.54, s2 * 0.04);
  ctx.strokeStyle = "#e89c24";
  ctx.lineWidth = lw * 1.1;
  ctx.stroke();
  circle(ctx, 0, -s2 * 0.14, s2 * 0.1, "#ff6b8b");
  circle(ctx, -s2 * 0.32, -s2 * 0.1, s2 * 0.075, "#6dd5ff");
  circle(ctx, s2 * 0.32, -s2 * 0.1, s2 * 0.075, "#6dd5ff");
  circle(ctx, 0, -s2 * 0.64, s2 * 0.09, "#fff4ad", lw * 0.75);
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
  const s2 = w * ACCESSORY_WIDTH_RATIO * anchor.scale;
  ctx.save();
  ctx.translate(left + w * anchor.nx, top + h * anchor.ny);
  if (anchor.rot) ctx.rotate(anchor.rot);
  drawer(ctx, s2);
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

// minigame/src/skins/atlases.ts
var ROOT = "subpkg_skins";
var MAX_ACTION_CACHE = 3;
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
function skinSlugFor(skinId, character = 0) {
  var _a, _b;
  if (!skinId) return null;
  if (skinId === "crown-palette") return `crown_${character}`;
  return (_b = (_a = SKIN_META[skinId]) == null ? void 0 : _a.slug) != null ? _b : null;
}
function ensurePortraits() {
  if (portraits) return Promise.resolve();
  if (portraitsPending) return portraitsPending;
  portraitsPending = loadAtlasFile("atlas_skin_portraits").then((loaded) => {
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
    const oldest = actionOrder.find((s2) => !keep || !keep.has(s2));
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
function ensureSkinAtlas(skinId, character = 0) {
  if (character === 4) {
    const am = globalThis.__amenPack;
    return am ? am.ensureSkin(skinId) : Promise.resolve();
  }
  const jobs = [ensurePortraits()];
  const slug = skinSlugFor(skinId, character);
  if (slug && !actionAtlases.has(slug)) {
    let pending = actionPending.get(slug);
    if (!pending) {
      pending = loadAtlasFile(`atlas_skin_${slug}`).then((loaded) => {
        actionAtlases.set(slug, loaded);
        touchSlug(slug);
        actionPending.delete(slug);
        evictExcess();
      }, () => {
        actionPending.delete(slug);
      });
      actionPending.set(slug, pending);
    }
    jobs.push(pending);
  } else if (slug) {
    touchSlug(slug);
  }
  return Promise.all(jobs).then(() => void 0);
}
function releaseUnusedSkinAtlases(keepSlugs = []) {
  const keep = new Set(keepSlugs);
  for (const slug of [...actionAtlases.keys()]) {
    if (keep.has(slug)) continue;
    const entry = actionAtlases.get(slug);
    if (entry) entry.image.src = "";
    actionAtlases.delete(slug);
    const idx = actionOrder.indexOf(slug);
    if (idx >= 0) actionOrder.splice(idx, 1);
  }
}
var CHEER_POSES = ["land", "dbl_0", "fall_0", "dbl_2"];
function parseSpriteKey(key) {
  if (key === "player_inv" || key === "ui_char_locked") return null;
  if (key.startsWith("player_")) return { character: 0, pose: key.slice(7), portrait: false };
  const m = /^(?:p([1-3])_(.+)|ui_char_([0-3])|cheer_([0-3])_([0-3]))$/.exec(key);
  if (!m) return null;
  if (m[1]) return { character: Number(m[1]), pose: m[2], portrait: false };
  if (m[4]) return { character: Number(m[4]), pose: CHEER_POSES[Number(m[5])], portrait: false };
  return { character: Number(m[3]), pose: "portrait", portrait: true };
}
function resolveSkinFrame(skinId, key) {
  const parsed = parseSpriteKey(key);
  if (!parsed) return null;
  if (parsed.portrait) {
    if (!portraits) {
      void ensurePortraits();
      return null;
    }
    const pKey = skinId === "crown-palette" ? `crown_${parsed.character}` : skinId;
    const frame2 = portraits.frames[pKey];
    return frame2 ? { image: portraits.image, frame: frame2 } : null;
  }
  const slug = skinSlugFor(skinId, parsed.character);
  if (!slug) return null;
  const atlas = actionAtlases.get(slug);
  if (!atlas) {
    void ensureSkinAtlas(skinId, parsed.character);
    return null;
  }
  touchSlug(slug);
  const frame = atlas.frames[parsed.pose];
  return frame ? { image: atlas.image, frame } : null;
}
function resolvePortraitFrame(skinId, character = 0) {
  if (character === 4) {
    const am = globalThis.__amenPack;
    return am ? am.resolvePortrait(skinId) : null;
  }
  if (!portraits) {
    void ensurePortraits();
    return null;
  }
  const pKey = skinId === "crown-palette" ? `crown_${character}` : skinId;
  const frame = portraits.frames[pKey];
  return frame ? { image: portraits.image, frame } : null;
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
function playerBox(player) {
  const frames = PLAYER_BOX_PIXELS[player.state];
  const [width, height] = frames[player.age % frames.length];
  return { width: Math.trunc(width * VIEW / ORIGINAL_WIDTH), height: Math.trunc(height * VIEW / ORIGINAL_HEIGHT) };
}

// minigame/src/skins/fx.ts
var SX = 768 / VIEW;
var SY = 1024 / VIEW;
function starPath(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + i * Math.PI / 4;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
function drawSkinFx(ctx, world, x, y, dir, camera, _alpha) {
  var _a;
  const p = world.player;
  if (p.state === "dead") return;
  const tick = world.tick;
  const cy = y - 48 * dir;
  if (p.sleepShield) drawSleepShield(ctx, x, y, dir, tick);
  if (p.skin === "skin-white-mage" && p.mageCharge) {
    const a = tick * 0.16;
    const sx = x + Math.cos(a) * 52;
    const sy = cy + Math.sin(a) * 34;
    ctx.save();
    starPath(ctx, sx, sy, 12, a);
    ctx.fillStyle = "#ffe978";
    ctx.strokeStyle = "#3a3276";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (p.skin === "skin-lazy-milk" && p.invincible > 0) {
    const pulse = 58 + Math.sin(tick * 0.25) * 6;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, cy, pulse, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(240, 192, 128, 0.55)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  if (p.skin === "skin-egg-mecha") {
    if (p.state === "boost") {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, cy, SKIN_SKILLS.mechaAuraRadius * SX, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(104, 232, 255, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(88, 224, 255, 0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (p.invincible > 0) {
      const baseAngle = (_a = p.orbitAngle) != null ? _a : tick * SKIN_SKILLS.mechaOrbitSpeed;
      const bodyCy = (p.y - playerBox(p).height / 2 * dir - camera) * SY;
      const rx = SKIN_SKILLS.mechaOrbitRadius * SX;
      const ry = SKIN_SKILLS.mechaOrbitRadius * SY;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, bodyCy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(102, 232, 255, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const a = baseAngle + i * Math.PI;
        const ox = x + Math.cos(a) * rx;
        const oy = bodyCy + Math.sin(a) * ry;
        ctx.beginPath();
        ctx.arc(ox, oy, 16, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(120, 240, 255, 0.35)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ox, oy, 10, 0, Math.PI * 2);
        ctx.fillStyle = "#e8ffff";
        ctx.strokeStyle = "#2684b8";
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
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
    if (fx.kind === "shockwave") {
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, 44 + t * 145, 16 + t * 44, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#b586ff";
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.stroke();
    } else if (fx.kind === "grape_ripple") {
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, 26 + t * 62, 10 + t * 20, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#d5a6ff";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (fx.kind === "mage_blast" || fx.kind === "mage_save") {
      ctx.beginPath();
      ctx.arc(fxX, fxY, 24 + t * 100, 0, Math.PI * 2);
      ctx.strokeStyle = fx.kind === "mage_save" ? "#ffe375" : "#9ba7ff";
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + t * 1.4;
        const r = 18 + t * 72;
        starPath(ctx, fxX + Math.cos(a) * r, fxY + Math.sin(a) * r, 9 * (1 - t * 0.4), a);
        ctx.fillStyle = "#fff19b";
        ctx.fill();
      }
    } else if (fx.kind === "ninja_afterimage") {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + fx.age * 0.25;
        const px = fxX + Math.cos(a) * (14 + t * 34);
        const py = fxY - 36 * dir + Math.sin(a) * (14 + t * 26);
        ctx.beginPath();
        ctx.ellipse(px, py, 8, 5, a, 0, Math.PI * 2);
        ctx.fillStyle = "#ffb5d2";
        ctx.fill();
      }
    } else if (fx.kind === "pilot_wind") {
      ctx.strokeStyle = "#92e4ff";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(fxX - p.facing * 12, fxY - 40 * dir);
      ctx.lineTo(fxX - p.facing * (54 + t * 48), fxY - 26 * dir);
      ctx.stroke();
    } else if (fx.kind === "peach_pop") {
      ctx.beginPath();
      ctx.arc(fxX, fxY - 28 * dir, 14 + t * 38, 0, Math.PI * 2);
      ctx.strokeStyle = "#ff9bb5";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// minigame/src/skins/trails.ts
var SX2 = 768 / VIEW;
var SY2 = 1024 / VIEW;
var INK = "#25234a";
var MAX_POINTS = 14;
var MAX_JUMP_DIST = 28;
var LIFE_STEP = 1 / MAX_POINTS;
var trackedWorld = null;
var trackedTick = -1;
var trackedTrailId = "";
var points = [];
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
function smoothCurve(raw) {
  if (raw.length <= 2) return [...raw];
  const out = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = raw[i - 1], cur = raw[i], next = raw[i + 1];
    const m0x = (prev.x + cur.x) * 0.5, m0y = (prev.y + cur.y) * 0.5;
    const m1x = (cur.x + next.x) * 0.5, m1y = (cur.y + next.y) * 0.5;
    for (let s2 = 1; s2 <= 2; s2++) {
      const t = s2 / 2;
      const mt = 1 - t;
      out.push({
        x: mt * mt * m0x + 2 * mt * t * cur.x + t * t * m1x,
        y: mt * mt * m0y + 2 * mt * t * cur.y + t * t * m1y
      });
    }
  }
  out.push(raw[raw.length - 1]);
  return out;
}
function drawFourStar(ctx, x, y, r, rot, fill, stroke, lw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, r * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawDiamond(ctx, x, y, r, rot, fill, stroke, lw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.65, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.65, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}
function drawTaperedRibbon(ctx, pts, width, color, baseAlpha, offsetX = 0, offsetY = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n;
    const fade = Math.pow(t, 0.72);
    const p0 = pts[i], p1 = pts[i + 1];
    ctx.globalAlpha = baseAlpha * fade;
    ctx.lineWidth = Math.max(1.6, width * (0.24 + 0.76 * t));
    ctx.beginPath();
    ctx.moveTo(p0.x + offsetX, p0.y + offsetY);
    ctx.lineTo(p1.x + offsetX, p1.y + offsetY);
    ctx.stroke();
  }
  ctx.restore();
}
function sampleAlong(pts, u) {
  const maxIdx = pts.length - 1;
  const pos = Math.max(0, Math.min(maxIdx, u * maxIdx));
  const i = Math.min(maxIdx - 1, Math.floor(pos));
  const f = pos - i;
  const a = pts[i], b = pts[i + 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + dx * f, y: a.y + dy * f, nx: -dy / len, ny: dx / len };
}
function drawMiniCloud(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#4b6296";
  ctx.lineWidth = Math.max(1.4, r * 0.22);
  ctx.beginPath();
  ctx.arc(x - r * 0.65, y + r * 0.14, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x, y - r * 0.14, r * 0.82, 0, Math.PI * 2);
  ctx.arc(x + r * 0.68, y + r * 0.12, r * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
function drawSoftSpark(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const rad = i % 2 === 0 ? r : r * 0.24;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function renderTrailCurve(ctx, trail, rawPts, phase, scale = 1) {
  if (rawPts.length < 2) return;
  const pts = smoothCurve(rawPts);
  const lw = Math.max(1.6, 2 * scale);
  ctx.save();
  if (trail.id === "trail-rainbow") {
    const cols = ["#ff5c7a", "#ff9b42", "#ffe047", "#52d68a", "#3ed4e8", "#4da6ff", "#a67bff"];
    const spread = 2.85 * scale;
    drawTaperedRibbon(ctx, pts, 26 * scale, "#3d4c7a", 0.22);
    for (let b = 0; b < cols.length; b++) {
      const off = (b - (cols.length - 1) / 2) * spread;
      drawTaperedRibbon(ctx, pts, 4.1 * scale, cols[b], 0.92, off * 0.52, off * 0.85);
    }
    drawTaperedRibbon(ctx, pts, 2.2 * scale, "#ffffff", 0.42);
    const cloudSpecs = [
      [0.64, -7, 7.6],
      [0.8, 6, 9.2],
      [0.93, -3, 7]
    ];
    for (let i = 0; i < cloudSpecs.length; i++) {
      const [u, lat, baseR] = cloudSpecs[i];
      const s2 = sampleAlong(pts, u);
      const drift = Math.sin(phase * 1.8 + i * 2.1) * 3.2 * scale;
      drawMiniCloud(ctx, s2.x + s2.nx * (lat * scale + drift), s2.y + s2.ny * (lat * scale + drift), baseR * scale, 0.92 - i * 0.14);
    }
    for (let i = 0; i < 4; i++) {
      const u = (phase * 0.45 + i * 0.25) % 1 * 0.68 + 0.08;
      const s2 = sampleAlong(pts, u);
      const lat = Math.sin(phase * 2.4 + i * 2.6) * 10 * scale;
      const twinkle = 0.65 + 0.35 * Math.sin(phase * 6.5 + i * 1.7);
      drawSoftSpark(ctx, s2.x + s2.nx * lat, s2.y + s2.ny * lat, (4.2 + (1 - u) * 3.2) * scale * twinkle, (1 - u) * 0.9);
    }
  } else if (trail.id === "trail-rain") {
    drawTaperedRibbon(ctx, pts, 11 * scale, "#62c4ff", 0.34);
    drawTaperedRibbon(ctx, pts, 4.2 * scale, "#dcf7ff", 0.62);
    ctx.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const u = (phase * 0.72 + i / 11) % 1 * 0.92 + 0.04;
      const s2 = sampleAlong(pts, u);
      const lat = Math.sin(i * 2.9 + phase * 1.4) * (10 + u * 16) * scale;
      const rx = s2.x + s2.nx * lat;
      const ry = s2.y + s2.ny * lat;
      const len = (11 + i % 3 * 5.5) * scale * (0.65 + 0.35 * (1 - u));
      const dx = -0.34 * len, dy = 0.94 * len;
      ctx.globalAlpha = Math.pow(1 - u, 0.6) * (i % 2 === 0 ? 0.9 : 0.74);
      ctx.strokeStyle = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#c6f2ff" : "#5ac4ff";
      ctx.lineWidth = (i % 3 === 0 ? 2.1 : 1.7) * scale;
      ctx.beginPath();
      ctx.moveTo(rx - dx * 0.45, ry - dy * 0.45);
      ctx.lineTo(rx + dx * 0.55, ry + dy * 0.55);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const cycle = (phase * 0.48 + i / 3) % 1;
      const u = 0.24 + cycle * 0.66;
      const s2 = sampleAlong(pts, u);
      const lat = (i - 1) * 7 * scale;
      const rx = (5.5 + cycle * 11.5) * scale;
      const ry = rx * 0.46;
      const alpha = (1 - cycle) * 0.78;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.4, (2.3 - cycle * 1) * scale);
      ctx.beginPath();
      ctx.ellipse(s2.x + s2.nx * lat, s2.y + s2.ny * lat, rx, ry, -0.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = "#48b6ff";
      ctx.lineWidth = Math.max(1.1, 1.4 * scale);
      ctx.beginPath();
      ctx.ellipse(s2.x + s2.nx * lat, s2.y + s2.ny * lat, rx + 2.2 * scale, ry + 1 * scale, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (trail.id === "crown-trail") {
    drawTaperedRibbon(ctx, pts, 21 * scale, "#8a5314", 0.32);
    drawTaperedRibbon(ctx, pts, 15 * scale, "#ffbe3b", 0.78);
    drawTaperedRibbon(ctx, pts, 6.2 * scale, "#fff6c2", 0.9);
    for (let i = 0; i < 8; i++) {
      const u = (phase * 0.5 + i / 8) % 1 * 0.9 + 0.04;
      const s2 = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.3 + i * 2.1) * (7 + u * 14) * scale;
      const sx = s2.x + s2.nx * sway;
      const sy = s2.y + s2.ny * sway;
      const twinkle = 0.82 + 0.18 * Math.sin(phase * 6 + i * 1.7);
      const r = (6.5 + (1 - u) * 7.2) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.96;
      if (i % 3 === 2) {
        drawDiamond(ctx, sx, sy, r * 0.78, phase * 1.5 + i, "#ffe785", "#7a4712", lw);
      } else {
        drawFourStar(ctx, sx, sy, r, phase * 1.2 + i, i % 2 === 0 ? "#ffd447" : "#fff5b8", "#6e4010", lw);
      }
    }
  } else if (trail.id === "crown-trail-comet") {
    drawTaperedRibbon(ctx, pts, 26 * scale, "#3a2570", 0.36);
    drawTaperedRibbon(ctx, pts, 20 * scale, "#8d63f5", 0.74);
    drawTaperedRibbon(ctx, pts, 11.5 * scale, "#ffc842", 0.88);
    drawTaperedRibbon(ctx, pts, 4.8 * scale, "#fffdf2", 0.94);
    const head = pts[0];
    ctx.globalAlpha = 0.95;
    drawFourStar(ctx, head.x, head.y, 13.5 * scale, phase * 2.2, "#fff4a8", "#3a2570", lw);
    for (let i = 0; i < 9; i++) {
      const u = (phase * 0.6 + i / 9) % 1 * 0.88 + 0.08;
      const s2 = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.7 + i * 2.4) * (7 + u * 16) * scale;
      const sx = s2.x + s2.nx * sway;
      const sy = s2.y + s2.ny * sway;
      const twinkle = 0.8 + 0.2 * Math.sin(phase * 7 + i * 2);
      const r = (6 + (1 - u) * 7.5) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.95;
      const fill = i % 3 === 0 ? "#c3a1ff" : i % 3 === 1 ? "#ffd447" : "#fff7c7";
      drawFourStar(ctx, sx, sy, r, -phase * 1.6 + i * 0.9, fill, "#332263", lw);
    }
  } else {
    drawTaperedRibbon(ctx, pts, 18 * scale, "#3f4a8a", 0.3);
    drawTaperedRibbon(ctx, pts, 13 * scale, "#8998ff", 0.68);
    drawTaperedRibbon(ctx, pts, 5.2 * scale, "#fff2a8", 0.86);
    const starCols = ["#ffd94a", "#fff29c", "#bfa8ff"];
    for (let i = 0; i < 8; i++) {
      const u = (phase * 0.54 + i / 8) % 1 * 0.9 + 0.05;
      const s2 = sampleAlong(pts, u);
      const sway = Math.sin(phase * 2.2 + i * 2.2) * (6 + u * 14) * scale;
      const sx = s2.x + s2.nx * sway;
      const sy = s2.y + s2.ny * sway;
      const twinkle = 0.82 + 0.18 * Math.sin(phase * 6 + i * 1.7);
      const r = (6 + (1 - u) * 6.8) * scale * twinkle;
      ctx.globalAlpha = Math.pow(1 - u, 0.65) * 0.95;
      if (i % 4 === 3) {
        ctx.fillStyle = "#fff4a8";
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1.4, 1.6 * scale);
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        drawFourStar(ctx, sx, sy, r, phase * 1.1 + i * 0.7, starCols[i % starCols.length], INK, lw);
      }
    }
  }
  ctx.restore();
}
function drawArchedTrail(ctx, trail, world, camera, alpha, hidePlayer) {
  if (trackedWorld !== world || trackedTrailId !== trail.id || world.tick < trackedTick) {
    trackedWorld = world;
    trackedTrailId = trail.id;
    trackedTick = world.tick;
    points = [];
  }
  const p = world.player;
  const dir = p.flip ? p.flip.direction : 1;
  const active = !hidePlayer && p.state !== "standing" && p.state !== "dead" && p.state !== "hurt";
  const curWx = p.px + (p.x - p.px) * alpha;
  const curWy = p.py + (p.y - p.py) * alpha - 2.8 * dir;
  if (world.tick !== trackedTick) {
    trackedTick = world.tick;
    const decay = p.landed || !active ? LIFE_STEP * 2.2 : LIFE_STEP;
    for (const pt of points) pt.life -= decay;
    points = points.filter((pt) => pt.life > 0.05);
    if (active) {
      const prev = points[0];
      if (prev && Math.hypot(curWx - prev.wx, curWy - prev.wy) > MAX_JUMP_DIST) {
        points = [];
      }
      if (!prev || Math.hypot(curWx - prev.wx, curWy - prev.wy) >= 0.35) {
        points.unshift({ wx: curWx, wy: curWy, life: 1 });
        if (points.length > MAX_POINTS) points.pop();
      }
    }
  }
  if (points.length < 2) return;
  const screenPts = points.map((pt, i) => ({
    x: (i === 0 && active ? curWx : pt.wx) * SX2,
    y: ((i === 0 && active ? curWy : pt.wy) - camera) * SY2
  }));
  renderTrailCurve(ctx, trail, screenPts, (world.tick + alpha) * 0.16, 1);
}
function drawScenicBackdrop(ctx, trailId, x, y, w, h, phase) {
  const night = trailId === "trail-stars" || trailId === "crown-trail" || trailId === "crown-trail-comet";
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 18);
  const grad = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y + h) : null;
  if (grad) {
    if (trailId === "crown-trail-comet") {
      grad.addColorStop(0, "#241d4d");
      grad.addColorStop(1, "#4c3b85");
    } else if (trailId === "crown-trail") {
      grad.addColorStop(0, "#2a2d5c");
      grad.addColorStop(1, "#544c8a");
    } else if (night) {
      grad.addColorStop(0, "#2b366e");
      grad.addColorStop(1, "#5265ab");
    } else if (trailId === "trail-rain") {
      grad.addColorStop(0, "#4ca6e8");
      grad.addColorStop(1, "#9edaff");
    } else {
      grad.addColorStop(0, "#62c0ff");
      grad.addColorStop(1, "#bceaff");
    }
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = night ? "#353f7a" : "#7fd2ff";
  }
  ctx.fill();
  ctx.clip();
  if (night) {
    ctx.fillStyle = "#fff7c8";
    const stars = [[0.14, 0.24], [0.28, 0.72], [0.76, 0.22], [0.86, 0.68], [0.54, 0.82]];
    for (let i = 0; i < stars.length; i++) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(phase * 2.5 + i * 1.9);
      ctx.beginPath();
      ctx.arc(x + stars[i][0] * w, y + stars[i][1] * h, 1.8 + i % 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    const puffs = [[0.18, 0.78, 20], [0.27, 0.81, 14], [0.82, 0.3, 18], [0.89, 0.33, 13]];
    for (const [rx, ry, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x + rx * w, y + ry * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
function drawShopTrail(ctx, trail, cx, cy, width, height) {
  const phase = Date.now() % 12e3 / 650;
  const winW = Math.max(160, Math.min(264, width + 36));
  const winH = Math.max(82, Math.min(138, height + 26));
  const wx = cx - winW / 2;
  const wy = cy - winH / 2;
  drawScenicBackdrop(ctx, trail.id, wx, wy, winW, winH, phase);
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.clip();
  const pts = [];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = cx + (0.38 - t * 0.76) * winW;
    const arch = Math.sin(t * Math.PI) * winH * 0.26;
    const slope = (t - 0.45) * winH * 0.5;
    const wave = Math.sin(phase * 1.5 - t * 3) * 3;
    const y = cy + slope - arch + wave;
    pts.push({ x, y });
  }
  renderTrailCurve(ctx, trail, pts, phase, Math.max(0.76, winW / 250));
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.strokeStyle = "#8ca2dc";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// minigame/src/skins/index.ts
var INK2 = "#171c44";
var MUTED = "#495678";
var PASSIVE_COLOR = "#2e6d8e";
var INV_COLOR = "#6f49a8";
function drawText(ctx, label, x, y, size, color, maxW) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (maxW) ctx.fillText(label, x, y, maxW);
  else ctx.fillText(label, x, y);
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
    resolveFrame: resolveSkinFrame,
    ensureSkin: ensureSkinAtlas,
    releaseUnused: releaseUnusedSkinAtlases,
    drawSkinBar(ctx, art, active, equip, owned, bar) {
      var _a, _b, _c;
      const cur = equippedSkinFor(equip, active);
      const multi = characterSkinOptions(active, owned).length > 1;
      art.panel(ctx, bar.x, bar.y, bar.w, bar.h, "ui_btn_secondary");
      if (multi) {
        drawText(ctx, "\u2039", bar.x + 28, bar.y + 24, 30, INK2);
        drawText(ctx, "\u203A", bar.x + bar.w - 28, bar.y + 24, 30, INK2);
      }
      const cx = bar.x + bar.w / 2;
      drawText(ctx, cur ? `\u76AE\u80A4\uFF1A${cur.name}` : "\u76AE\u80A4\uFF1A\u9ED8\u8BA4", cx, bar.y + 15, 19, INK2, bar.w - 86);
      const desc = cur ? (_b = (_a = SKIN_META[cur.id]) == null ? void 0 : _a.skillDesc) != null ? _b : "" : (_c = DEFAULT_POWER_DESC[active]) != null ? _c : "";
      if (desc) drawText(ctx, desc, cx, bar.y + 35, 17, MUTED, bar.w - 86);
    },
    drawShopSkin(ctx, item, box, activeChar = 0, fallback) {
      var _a;
      const x = box.x + box.w / 2;
      const big = box.h > 200;
      const sz = big ? 104 : 58;
      const py = box.y + Math.round((box.h - (big ? 136 : 74)) * 0.44);
      const c = (_a = item.character) != null ? _a : activeChar;
      const hit = resolvePortraitFrame(item.id, c);
      if (hit) {
        const { rect } = hit.frame;
        ctx.drawImage(hit.image, rect.x, rect.y, rect.w, rect.h, x - sz / 2, py - sz / 2, sz, sz);
      } else {
        if (fallback) fallback();
        drawSkinAccessory(ctx, `ui_char_${c}`, x - sz / 2, py - sz / 2, sz, sz, item.id);
      }
      const maxW = box.w - 24;
      const m = SKIN_META[item.id];
      if (big) {
        drawText(ctx, item.name, x, box.y + box.h - 140, 24, INK2, maxW);
        if (m) {
          drawText(ctx, m.passiveDesc, x, box.y + box.h - 108, 17, PASSIVE_COLOR, maxW);
          drawText(ctx, m.invDesc, x, box.y + box.h - 82, 17, INV_COLOR, maxW);
        }
      } else {
        drawText(ctx, item.name, x, box.y + box.h - 94, 21, INK2, maxW);
        if (m) drawText(ctx, m.skillDesc, x, box.y + box.h - 68, 16, MUTED, maxW);
      }
    },
    introInfo(id, skin, baseLines) {
      const m = skin ? SKIN_META[skin.id] : void 0;
      if (skin && m && m.shortName) {
        return { lines: [skin.name, m.passiveDesc, m.invDesc], sub: "\u5E73\u65F6\u8F7B\u7279\u6280 + \u65E0\u654C\u5F3A\u7279\u6280" };
      }
      return { lines: baseLines, sub: skin ? `${skin.name} \xB7 \u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548` : "\u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548" };
    },
    drawAccessory: drawSkinAccessory,
    drawSleepShield,
    drawSkinFx,
    drawTrail: drawArchedTrail,
    drawShopTrail
  };
}
