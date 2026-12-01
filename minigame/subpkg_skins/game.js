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
var GRAVITY = 1;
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
var PRICES = { skin: 1500, trail: 1200, frame: 800, starter: 300, reroll: 100, character: 2500 };
var SKIN_TIER2_PRICE = 1800;
var CHARACTER_UNLOCK_PRICE = PRICES.character;
var [crownFrame, crownTrail, crownComet, crownSkin] = CROWN_MILESTONES;
var s = (id, character, name, tint, price) => price !== void 0 ? { id, kind: "skin", character, name, tint, price } : { id, kind: "skin", character, name, tint };
var tr = (id, name, shape, colors) => ({ id, kind: "trail", name, shape, colors });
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
  tr("trail-rainbow", "\u5F69\u8679\u62D6\u5C3E", "dots", ["#ff9eb0", "#ffde8c", "#9deacb", "#92c8ff", "#c9b5ff"]),
  tr("trail-stars", "\u661F\u5C51\u62D6\u5C3E", "stars", ["#fff8ca", "#ffe493", "#e1d6ff"]),
  tr("trail-rain", "\u96E8\u6EF4\u62D6\u5C3E", "rain", ["#a3e8f9", "#a5c6ff", "#effaff"]),
  tr("trail-sakura", "\u6A31\u82B1\u62D6\u5C3E", "dots", ["#ffb4ce", "#ffdbe9", "#ff8eb4"]),
  tr("trail-lightning", "\u95EA\u7535\u62D6\u5C3E", "stars", ["#ffe64d", "#6ce6ff", "#fff9c2"]),
  tr("trail-notes", "\u97F3\u7B26\u62D6\u5C3E", "stars", ["#ff9ab8", "#ffe066", "#7cd4ff"]),
  tr("trail-aurora", "\u6781\u5149\u62D6\u5C3E", "dots", ["#52f2bd", "#5cd6ff", "#a982ff"]),
  tr("trail-snow", "\u96EA\u82B1\u62D6\u5C3E", "rain", ["#eaf9ff", "#b8ecff", "#ffffff"]),
  tr("trail-heart", "\u7231\u5FC3\u62D6\u5C3E", "dots", ["#ff7ea8", "#ffb3c6", "#ffd6e4"]),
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
    skillDesc: "\u661F\u95E8\u7A7F\u5C4F \xB7 \u65E0\u654C4\u6BB5\u661F\u7206",
    passiveDesc: "\u5E73\u65F6\uFF1A\u5DE6\u53F3\u8FB9\u7F18\u5F00\u4F20\u9001\u95E8\u7A7F\u5C4F\u5E76\u8FD41\u6B21\u7A7A\u8DF3",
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
  if (p.skin === "skin-white-mage" && !p.portalRefreshUsed && p.extraJumps > 0) {
    const a = tick * 0.18;
    const sx = x + Math.cos(a) * 50;
    const sy = cy + Math.sin(a) * 32;
    ctx.save();
    starPath(ctx, sx, sy, 10, a);
    ctx.fillStyle = "#d8b4ff";
    ctx.strokeStyle = "#4d3699";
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
    } else if (fx.kind === "mage_blast") {
      ctx.beginPath();
      ctx.arc(fxX, fxY, 24 + t * 100, 0, Math.PI * 2);
      ctx.strokeStyle = "#9ba7ff";
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + t * 1.4;
        const r = 18 + t * 72;
        starPath(ctx, fxX + Math.cos(a) * r, fxY + Math.sin(a) * r, 9 * (1 - t * 0.4), a);
        ctx.fillStyle = "#fff19b";
        ctx.fill();
      }
    } else if (fx.kind === "mage_portal") {
      const rx = 18 + Math.sin(t * Math.PI) * 14;
      const ry = 54 + Math.sin(t * Math.PI) * 26;
      ctx.fillStyle = "rgba(130, 88, 255, 0.34)";
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, rx * 1.15, ry * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(240, 224, 255, 0.42)";
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, rx * 0.56, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a370ff";
      ctx.lineWidth = 5 * (1 - t * 0.45);
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe87a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(fxX, fxY, rx * 0.78, ry * 0.84, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + t * 2.8;
        const sx = fxX + Math.cos(a) * (rx + 10 + t * 18);
        const sy = fxY + Math.sin(a) * (ry * 0.8 + t * 12);
        starPath(ctx, sx, sy, 8.5 * (1 - t * 0.45), a);
        ctx.fillStyle = i % 2 === 0 ? "#ffe978" : "#d9b8ff";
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
var RAINBOW_7 = ["#ff4f6e", "#ff962e", "#ffe033", "#3ed47c", "#2ac9ec", "#4895ff", "#9e6eff"];
var RAINBOW_PHANTOMS = ["#ffd0db", "#ffebb8", "#c5f6e8", "#cfe5ff", "#e2d4ff"];
var AURORA_BANDS = ["#38f0b8", "#42d4ff", "#76a4ff", "#a874ff"];
var NOTE_COLORS = ["#ff6e98", "#ffbe3b", "#45c4ff", "#a57cff", "#52d99a"];
var MAX_JUMP_DIST = 26;
var MAX_ACTIVE_NODES = 22;
var MAX_DETACHED_STRANDS = 2;
var MAX_PHANTOMS = 4;
var MAX_MOTES = 24;
var BODY_CENTER_OFFSET = 5.2;
var NODE_MAX_AGE = 9;
var trackedWorld = null;
var trackedTrailId = "";
var lastTime = -1;
var lastSampleWx = 0;
var lastSampleWy = 0;
var lastPhantomDist = 0;
var lastMoteDist = 0;
var prevVy = 0;
var spawnCounter = 0;
var activeStrand = [];
var detachedStrands = [];
var phantoms = [];
var motes = [];
function clearAllVisuals() {
  activeStrand = [];
  detachedStrands = [];
  phantoms = [];
  motes = [];
  lastPhantomDist = 0;
  lastMoteDist = 0;
}
function pseudoRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
function buildSmoothCurve(raw, subdiv = 3) {
  const n = raw.length;
  if (n < 2) return [];
  const pts = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = raw[Math.max(0, i - 1)];
    const p1 = raw[i];
    const p2 = raw[i + 1];
    const p3 = raw[Math.min(n - 1, i + 2)];
    for (let s2 = 0; s2 < subdiv; s2++) {
      const t = s2 / subdiv;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const life = p1.life + (p2.life - p1.life) * t;
      pts.push({ x, y, life });
    }
  }
  pts.push(raw[n - 1]);
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    out.push({ x: pts[i].x, y: pts[i].y, life: pts[i].life, nx: -dy / len, ny: dx / len });
  }
  return out;
}
function cloudSilhouettePath(ctx, r) {
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, r * 0.54, 0, Math.PI * 2);
  ctx.arc(-r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(r * 0.46, -r * 0.02, r * 0.44, 0, Math.PI * 2);
  ctx.arc(-r * 0.28, r * 0.28, r * 0.4, 0, Math.PI * 2);
  ctx.arc(r * 0.28, r * 0.28, r * 0.4, 0, Math.PI * 2);
  ctx.arc(0, r * 0.14, r * 0.48, 0, Math.PI * 2);
}
function drawSubtleCloudPhantom(ctx, x, y, r, sx, sy, alpha, haloColor, bodyColor) {
  if (alpha <= 0.015 || r <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  if (typeof ctx.scale === "function") ctx.scale(sx, sy);
  ctx.globalAlpha = alpha * 0.11;
  ctx.fillStyle = haloColor;
  cloudSilhouettePath(ctx, r * 1.15);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.22;
  ctx.fillStyle = bodyColor;
  cloudSilhouettePath(ctx, r);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.14;
  ctx.fillStyle = "#ffffff";
  ctx.save();
  ctx.translate(-r * 0.08, -r * 0.1);
  cloudSilhouettePath(ctx, r * 0.62);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}
function phantomPalette(trailId, tintIdx) {
  switch (trailId) {
    case "trail-rainbow":
      return [RAINBOW_7[tintIdx * 2 % RAINBOW_7.length], RAINBOW_PHANTOMS[tintIdx % RAINBOW_PHANTOMS.length]];
    case "trail-rain":
      return ["#5cc6ff", "#d4f4ff"];
    case "trail-sakura":
      return ["#ff95bc", "#ffe0ec"];
    case "trail-lightning":
      return ["#ffe34d", "#d8f5ff"];
    case "trail-notes":
      return [NOTE_COLORS[tintIdx % NOTE_COLORS.length], "#f0e8ff"];
    case "trail-aurora":
      return [AURORA_BANDS[tintIdx % AURORA_BANDS.length], "#d4fff2"];
    case "trail-snow":
      return ["#8ce0ff", "#effaff"];
    case "trail-heart":
      return ["#ff7ea8", "#ffe0eb"];
    case "crown-trail":
      return ["#ffbe42", "#fff2bd"];
    case "crown-trail-comet":
      return tintIdx % 2 === 0 ? ["#8e66ff", "#e8d6ff"] : ["#ffc845", "#fff3bd"];
    default:
      return ["#8b9dff", "#e4e8ff"];
  }
}
function drawSmoothBand(ctx, pts, baseWidth, color, baseAlpha, normalOffset = 0, swell = 0.16, waveAmp = 0, wavePhase = 0) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const u0 = i / n, u1 = (i + 1) / n;
    const u = (u0 + u1) * 0.5;
    const t = 1 - u;
    const life = Math.min(p0.life, p1.life);
    const headSoft = Math.min(1, u / 0.1);
    const tailFade = Math.pow(t, 1.25);
    const alpha = baseAlpha * life * tailFade * (0.42 + 0.58 * headSoft);
    if (alpha <= 0.01) continue;
    const w0 = normalOffset + (waveAmp ? Math.sin(u0 * 7.5 - wavePhase) * waveAmp * (0.3 + 0.7 * u0) : 0);
    const w1 = normalOffset + (waveAmp ? Math.sin(u1 * 7.5 - wavePhase) * waveAmp * (0.3 + 0.7 * u1) : 0);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.8, baseWidth * (0.92 + swell * u));
    ctx.beginPath();
    ctx.moveTo(p0.x + p0.nx * w0, p0.y + p0.ny * w0);
    ctx.lineTo(p1.x + p1.nx * w1, p1.y + p1.ny * w1);
    ctx.stroke();
  }
  ctx.restore();
}
function drawFourStar(ctx, x, y, r, rot, fill, stroke, lw, alpha) {
  if (alpha <= 0.02 || r <= 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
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
  ctx.arc(0, 0, Math.max(1.1, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawDiamond(ctx, x, y, r, rot, fill, stroke, lw, alpha) {
  if (alpha <= 0.02 || r <= 0.8) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.62, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.62, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}
function drawSoftSpark(ctx, x, y, r, alpha, color = "#ffffff") {
  if (alpha <= 0.02 || r <= 0.6) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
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
function drawWaterDroplet(ctx, x, y, r, rot, alpha) {
  if (alpha <= 0.02 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.35);
  ctx.quadraticCurveTo(r * 0.92, -r * 0.15, r * 0.78, r * 0.45);
  ctx.arc(0, r * 0.42, r * 0.78, 0.04, Math.PI - 0.04);
  ctx.quadraticCurveTo(-r * 0.92, -r * 0.15, 0, -r * 1.35);
  ctx.closePath();
  ctx.fillStyle = "#8ce0ff";
  ctx.fill();
  ctx.strokeStyle = "#2b78b8";
  ctx.lineWidth = Math.max(1.1, r * 0.2);
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "#e6faff";
  ctx.beginPath();
  ctx.arc(0, r * 0.46, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(-r * 0.24, r * 0.02, r * 0.18, r * 0.3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawSakuraPetal(ctx, x, y, r, rot, colorIdx, alpha) {
  if (alpha <= 0.02 || r <= 1.2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (colorIdx % 3 === 2) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.75);
    ctx.quadraticCurveTo(-r * 0.44, r * 0.1, -r * 0.26, -r * 0.62);
    ctx.lineTo(0, -r * 0.46);
    ctx.lineTo(r * 0.28, -r * 0.66);
    ctx.quadraticCurveTo(r * 0.48, r * 0.12, 0, r * 0.75);
    ctx.closePath();
    ctx.fillStyle = "#ffc4dc";
    ctx.fill();
    ctx.strokeStyle = "#d95c8c";
    ctx.lineWidth = Math.max(0.9, r * 0.11);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const fill = colorIdx % 2 === 0 ? "#ffd4e6" : "#ffbdd8";
  const stroke = "#d95c8c";
  const lw = Math.max(1, r * 0.1);
  const step = Math.PI * 2 / 5;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate(i * step);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.12);
    ctx.quadraticCurveTo(-r * 0.4, -r * 0.48, -r * 0.24, -r * 0.96);
    ctx.quadraticCurveTo(-r * 0.1, -r * 1.06, 0, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.1, -r * 1.06, r * 0.24, -r * 0.96);
    ctx.quadraticCurveTo(r * 0.4, -r * 0.48, 0, -r * 0.12);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = "#ff78a8";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe36e";
  for (let i = 0; i < 5; i++) {
    const a = i * step + step * 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, Math.max(0.9, r * 0.095), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff6c2";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.1, r * 0.13), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawMiniBolt(ctx, x, y, len, rot, colorIdx, alpha) {
  if (alpha <= 0.02 || len <= 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-len * 0.45, -len * 0.65);
  ctx.lineTo(len * 0.16, -len * 0.12);
  ctx.lineTo(-len * 0.18, len * 0.06);
  ctx.lineTo(len * 0.46, len * 0.68);
  ctx.strokeStyle = colorIdx % 2 === 0 ? "#48d8ff" : "#ffae24";
  ctx.lineWidth = Math.max(3.6, len * 0.26);
  ctx.stroke();
  ctx.strokeStyle = "#ffe94d";
  ctx.lineWidth = Math.max(2.2, len * 0.15);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1, len * 0.07);
  ctx.stroke();
  ctx.restore();
}
function drawMusicNote(ctx, x, y, r, rot, colorIdx, alpha) {
  if (alpha <= 0.02 || r <= 1.5) return;
  const fill = NOTE_COLORS[colorIdx % NOTE_COLORS.length];
  const doubled = colorIdx % 2 === 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot * 0.3);
  ctx.fillStyle = fill;
  ctx.strokeStyle = "#28285c";
  ctx.lineWidth = Math.max(1.2, r * 0.17);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (doubled) {
    const dx = r * 0.56;
    ctx.beginPath();
    ctx.moveTo(-dx + r * 0.34, r * 0.35);
    ctx.lineTo(-dx + r * 0.34, -r * 0.85);
    ctx.lineTo(dx + r * 0.34, -r * 1.05);
    ctx.lineTo(dx + r * 0.34, r * 0.18);
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = Math.max(2.2, r * 0.28);
    ctx.beginPath();
    ctx.moveTo(-dx + r * 0.34, -r * 0.82);
    ctx.lineTo(dx + r * 0.34, -r * 1.02);
    ctx.stroke();
    ctx.strokeStyle = "#28285c";
    ctx.lineWidth = Math.max(1.1, r * 0.15);
    for (const [nx, ny] of [[-dx, r * 0.42], [dx, r * 0.24]]) {
      ctx.beginPath();
      ctx.ellipse(nx, ny, r * 0.4, r * 0.29, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(r * 0.28, r * 0.38);
    ctx.lineTo(r * 0.28, -r * 0.96);
    ctx.quadraticCurveTo(r * 1.05, -r * 0.62, r * 0.85, -r * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.44, r * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
function drawSnowflake(ctx, x, y, r, rot, alpha) {
  if (alpha <= 0.02 || r <= 1.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  const drawArms = () => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(0, 0);
      ctx.lineTo(ca * r, sa * r);
      const bx = ca * r * 0.58, by = sa * r * 0.58;
      const br = r * 0.3;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.72) * br, by + Math.sin(a + 0.72) * br);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.72) * br, by + Math.sin(a - 0.72) * br);
    }
    ctx.stroke();
  };
  ctx.strokeStyle = "#48a6e8";
  ctx.lineWidth = Math.max(2.4, r * 0.28);
  drawArms();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.3, r * 0.15);
  drawArms();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, r * 0.18), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function drawHeart(ctx, x, y, r, rot, colorIdx, alpha) {
  if (alpha <= 0.02 || r <= 1.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot * 0.35);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.92);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.12, -r * 0.92, -r * 0.44);
  ctx.quadraticCurveTo(-r * 0.65, -r * 0.98, 0, -r * 0.42);
  ctx.quadraticCurveTo(r * 0.65, -r * 0.98, r * 0.92, -r * 0.44);
  ctx.quadraticCurveTo(r * 1.15, r * 0.12, 0, r * 0.92);
  ctx.closePath();
  ctx.fillStyle = colorIdx % 3 === 0 ? "#ff6b9d" : colorIdx % 3 === 1 ? "#ff99b8" : "#ffb5a8";
  ctx.fill();
  ctx.strokeStyle = "#b83666";
  ctx.lineWidth = Math.max(1.2, r * 0.17);
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-r * 0.36, -r * 0.36, Math.max(1, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function renderRibbonStrand(ctx, trailId, raw, scale = 1, phase = 0) {
  if (raw.length < 2) return;
  const pts = buildSmoothCurve(raw, 3);
  if (pts.length < 2) return;
  if (trailId === "trail-rainbow") {
    drawSmoothBand(ctx, pts, 30 * scale, "#ffffff", 0.24, 0, 0.08);
    const spread = 3.85 * scale;
    for (let b = 0; b < RAINBOW_7.length; b++) {
      const off = (b - 3) * spread;
      drawSmoothBand(ctx, pts, 4.1 * scale, RAINBOW_7[b], 0.9, off, 0.04);
    }
  } else if (trailId === "trail-rain") {
    drawSmoothBand(ctx, pts, 18 * scale, "#5cc4ff", 0.2, 0, 0.22);
    drawSmoothBand(ctx, pts, 7 * scale, "#e3f8ff", 0.36, 0, 0.12);
  } else if (trailId === "trail-sakura") {
    drawSmoothBand(ctx, pts, 20 * scale, "#ff9ec2", 0.22, 0, 0.22);
    drawSmoothBand(ctx, pts, 7 * scale, "#fff0f6", 0.36, 0, 0.1);
  } else if (trailId === "trail-lightning") {
    drawSmoothBand(ctx, pts, 18 * scale, "#48c8ff", 0.22, 0, 0.15);
    drawSmoothBand(ctx, pts, 6 * scale, "#ffe95c", 0.44, 0, 0.05);
  } else if (trailId === "trail-notes") {
    drawSmoothBand(ctx, pts, 16 * scale, "#b8a8ff", 0.18, 0, 0.18);
    drawSmoothBand(ctx, pts, 2 * scale, "#ffffff", 0.42, -5.5 * scale, 0);
    drawSmoothBand(ctx, pts, 2 * scale, "#ffe89e", 0.42, 5.5 * scale, 0);
  } else if (trailId === "trail-aurora") {
    drawSmoothBand(ctx, pts, 32 * scale, "#38f0b8", 0.18, 0, 0.24, 5 * scale, phase * 1.4);
    for (let b = 0; b < AURORA_BANDS.length; b++) {
      const off = (b - 1.5) * 5.2 * scale;
      drawSmoothBand(ctx, pts, 6.2 * scale, AURORA_BANDS[b], 0.68, off, 0.16, 4.5 * scale, phase * 1.6 + b * 0.7);
    }
    drawSmoothBand(ctx, pts, 4 * scale, "#e8fff8", 0.56, 0, 0.08, 3 * scale, phase * 1.8);
  } else if (trailId === "trail-snow") {
    drawSmoothBand(ctx, pts, 18 * scale, "#7cd8ff", 0.18, 0, 0.24);
    drawSmoothBand(ctx, pts, 7 * scale, "#ffffff", 0.36, 0, 0.14);
  } else if (trailId === "trail-heart") {
    drawSmoothBand(ctx, pts, 20 * scale, "#ff87b2", 0.2, 0, 0.2);
    drawSmoothBand(ctx, pts, 7 * scale, "#ffe6ef", 0.36, 0, 0.1);
  } else if (trailId === "crown-trail") {
    drawSmoothBand(ctx, pts, 24 * scale, "#ffbe3b", 0.28, 0, 0.16);
    drawSmoothBand(ctx, pts, 10 * scale, "#fff3b8", 0.56, 0, 0.08);
  } else if (trailId === "crown-trail-comet") {
    drawSmoothBand(ctx, pts, 30 * scale, "#8258f2", 0.34, 0, 0.18);
    drawSmoothBand(ctx, pts, 15 * scale, "#ffc942", 0.66, 0, 0.08);
    drawSmoothBand(ctx, pts, 6 * scale, "#fffef0", 0.78, 0, 0.04);
  } else {
    drawSmoothBand(ctx, pts, 22 * scale, "#7d8eff", 0.24, 0, 0.18);
    drawSmoothBand(ctx, pts, 8 * scale, "#fff2ad", 0.48, 0, 0.08);
  }
}
function renderMote(ctx, trailId, m, sx, sy, scale, phase) {
  const u = Math.max(0, Math.min(1, m.age / m.maxAge));
  const fade = Math.min(1, u / 0.12) * Math.pow(1 - u, 1.05);
  if (fade <= 0.02) return;
  const lw = Math.max(1.2, 1.55 * scale);
  const twinkle = 0.84 + 0.16 * Math.sin(phase * 6.5 + m.rot * 2.1);
  if (m.kind === "spark") {
    const col = trailId === "trail-aurora" ? m.colorIdx % 2 === 0 ? "#c8fff2" : "#ffffff" : trailId === "trail-lightning" ? "#fff078" : "#ffffff";
    drawSoftSpark(ctx, sx, sy, m.size * scale * twinkle * (1 - u * 0.22), fade * 0.92, col);
  } else if (m.kind === "droplet") {
    drawWaterDroplet(ctx, sx, sy, m.size * scale * (0.9 + 0.12 * (1 - u)), m.rot * 0.15, fade * 0.96);
  } else if (m.kind === "rain") {
    const len = m.size * scale * (0.78 + 0.22 * (1 - u));
    const dx = -0.3 * len, dy = 0.95 * len;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalAlpha = fade * (m.colorIdx % 2 === 0 ? 0.92 : 0.76);
    ctx.strokeStyle = m.colorIdx % 3 === 0 ? "#ffffff" : m.colorIdx % 3 === 1 ? "#c6f2ff" : "#56c2ff";
    ctx.lineWidth = (m.colorIdx % 3 === 0 ? 2.1 : 1.6) * scale;
    ctx.beginPath();
    ctx.moveTo(sx - dx * 0.45, sy - dy * 0.45);
    ctx.lineTo(sx + dx * 0.55, sy + dy * 0.55);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "ripple") {
    const rx = (5 + u * 13) * scale;
    const ry = rx * 0.42;
    ctx.save();
    ctx.globalAlpha = fade * 0.72;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.2, (2.1 - u * 0.9) * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.46;
    ctx.strokeStyle = "#4cb8ff";
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx + 2.2 * scale, ry + 1 * scale, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (m.kind === "sakura") {
    drawSakuraPetal(ctx, sx, sy, m.size * scale, m.rot, m.colorIdx, fade * 0.95);
  } else if (m.kind === "bolt") {
    drawMiniBolt(ctx, sx, sy, m.size * scale, m.rot, m.colorIdx, fade * 0.96);
  } else if (m.kind === "note") {
    drawMusicNote(ctx, sx, sy, m.size * scale, Math.sin(phase * 3 + m.colorIdx) * 0.4, m.colorIdx, fade * 0.96);
  } else if (m.kind === "snow") {
    drawSnowflake(ctx, sx, sy, m.size * scale, m.rot, fade * 0.95);
  } else if (m.kind === "heart") {
    const pulse = 0.92 + 0.12 * Math.sin(phase * 5 + m.colorIdx);
    drawHeart(ctx, sx, sy, m.size * scale * pulse, Math.sin(phase * 2.5 + m.colorIdx) * 0.35, m.colorIdx, fade * 0.96);
  } else if (m.kind === "diamond") {
    drawDiamond(ctx, sx, sy, m.size * scale * twinkle, m.rot, "#ffe888", "#7a4a14", lw, fade * 0.95);
  } else {
    let fill = "#ffd94a";
    let stroke = INK;
    if (trailId === "crown-trail") {
      fill = m.colorIdx % 2 === 0 ? "#ffd447" : "#fff5b8";
      stroke = "#724312";
    } else if (trailId === "crown-trail-comet") {
      fill = m.colorIdx % 3 === 0 ? "#c6a4ff" : m.colorIdx % 3 === 1 ? "#ffd447" : "#fff7c7";
      stroke = "#352468";
    } else {
      fill = m.colorIdx % 3 === 0 ? "#ffda42" : m.colorIdx % 3 === 1 ? "#fff49e" : "#c4abff";
      stroke = "#313775";
    }
    drawFourStar(ctx, sx, sy, m.size * scale * twinkle, m.rot, fill, stroke, lw, fade * 0.96);
  }
}
function spawnThemeMote(trailId, wx, wy, pvx, pvy, dir) {
  spawnCounter++;
  const r1 = pseudoRand(spawnCounter * 3.1) - 0.5;
  const r2 = pseudoRand(spawnCounter * 7.7);
  if (trailId === "trail-rainbow") {
    motes.push({
      kind: "spark",
      wx: wx + r1 * 7.5,
      wy: wy + (r2 - 0.5) * 4.5,
      vx: pvx * 0.1 + r1 * 0.35,
      vy: pvy * 0.08 - 0.24 * dir,
      age: 0,
      maxAge: 7.5 + r2 * 2.5,
      size: 5 + r2 * 3.5,
      rot: r2 * Math.PI,
      vrot: 0.15,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-rain") {
    const mod = spawnCounter % 5;
    const kind = mod === 0 || mod === 2 ? "droplet" : mod === 4 ? "ripple" : "rain";
    motes.push({
      kind,
      wx: wx + r1 * 8.5,
      wy: wy + (r2 - 0.3) * 4.5,
      vx: kind === "ripple" ? pvx * 0.06 : pvx * 0.08 - (kind === "rain" ? 0.42 : 0.1),
      vy: kind === "ripple" ? 0.04 * dir : (kind === "droplet" ? 0.45 : 1.05) * dir,
      age: 0,
      maxAge: kind === "ripple" ? 8 : kind === "droplet" ? 8.2 + r2 * 2 : 6.4 + r2 * 2.2,
      size: kind === "droplet" ? 5.8 + r2 * 2.4 : kind === "rain" ? 11 + r2 * 5 : 1,
      rot: kind === "droplet" ? r1 * 0.4 : 0,
      vrot: 0,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-sakura") {
    motes.push({
      kind: "sakura",
      wx: wx + r1 * 8.5,
      wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.1 + r1 * 0.65 + 0.18,
      vy: pvy * 0.06 + 0.18 * dir,
      age: 0,
      maxAge: 10.5 + r2 * 3,
      size: 10.2 + r2 * 4,
      rot: r2 * Math.PI * 2,
      vrot: (r1 >= 0 ? 1 : -1) * (0.22 + r2 * 0.15),
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-lightning") {
    const isBolt = spawnCounter % 3 !== 2;
    motes.push({
      kind: isBolt ? "bolt" : "spark",
      wx: wx + r1 * 7.2,
      wy: wy + (r2 - 0.5) * 5,
      vx: pvx * 0.08 + r1 * 0.55,
      vy: pvy * 0.08 + (r2 - 0.5) * 0.4,
      age: 0,
      maxAge: isBolt ? 4.8 + r2 * 2 : 6 + r2 * 2,
      size: isBolt ? 15 + r2 * 7 : 5.5 + r2 * 3,
      rot: (r2 - 0.5) * 1.4,
      vrot: 0,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-notes") {
    motes.push({
      kind: "note",
      wx: wx + r1 * 8.2,
      wy: wy + (r2 - 0.5) * 4.4,
      vx: pvx * 0.09 + r1 * 0.45,
      vy: pvy * 0.06 - 0.36 * dir,
      age: 0,
      maxAge: 10 + r2 * 2.8,
      size: 9 + r2 * 3.2,
      rot: 0,
      vrot: 0,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-aurora") {
    motes.push({
      kind: "spark",
      wx: wx + r1 * 8.5,
      wy: wy + (r2 - 0.5) * 5,
      vx: pvx * 0.09 + r1 * 0.35,
      vy: pvy * 0.07 - 0.22 * dir,
      age: 0,
      maxAge: 8.5 + r2 * 2.8,
      size: 5.5 + r2 * 3.8,
      rot: r2 * Math.PI,
      vrot: 0.16,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-snow") {
    const isFlake = spawnCounter % 4 !== 3;
    motes.push({
      kind: isFlake ? "snow" : "spark",
      wx: wx + r1 * 9,
      wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.07 + r1 * 0.45,
      vy: pvy * 0.05 + 0.22 * dir,
      age: 0,
      maxAge: 11 + r2 * 3,
      size: isFlake ? 7.8 + r2 * 3.8 : 4.6 + r2 * 2.4,
      rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.2,
      colorIdx: spawnCounter
    });
  } else if (trailId === "trail-heart") {
    const isHeart = spawnCounter % 4 !== 3;
    motes.push({
      kind: isHeart ? "heart" : "spark",
      wx: wx + r1 * 8.2,
      wy: wy + (r2 - 0.5) * 4.4,
      vx: pvx * 0.08 + r1 * 0.42,
      vy: pvy * 0.06 - 0.38 * dir,
      age: 0,
      maxAge: 9.8 + r2 * 2.6,
      size: isHeart ? 7.8 + r2 * 3.4 : 4.8 + r2 * 2.2,
      rot: 0,
      vrot: 0,
      colorIdx: spawnCounter
    });
  } else if (trailId === "crown-trail") {
    motes.push({
      kind: spawnCounter % 3 === 0 ? "diamond" : "star",
      wx: wx + r1 * 8,
      wy: wy + (r2 - 0.5) * 4.6,
      vx: pvx * 0.12 + r1 * 0.48,
      vy: pvy * 0.1 - 0.18 * dir,
      age: 0,
      maxAge: 9 + r2 * 3,
      size: 7.4 + r2 * 4.6,
      rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.24,
      colorIdx: spawnCounter
    });
  } else {
    const big = spawnCounter % 3 === 0;
    motes.push({
      kind: "star",
      wx: wx + r1 * 8.2,
      wy: wy + (r2 - 0.5) * 4.8,
      vx: pvx * 0.13 + r1 * 0.52,
      vy: pvy * 0.09 - 0.16 * dir,
      age: 0,
      maxAge: 9 + r2 * 3.5,
      size: (trailId === "crown-trail-comet" ? 8.2 : 7.4) + (big ? 3.8 : 0) + r2 * 3,
      rot: r2 * Math.PI,
      vrot: (r1 >= 0 ? 1 : -1) * 0.28,
      colorIdx: spawnCounter
    });
  }
  if (motes.length > MAX_MOTES) motes.shift();
}
function advanceStrand(strand, dt, dir, decayMul) {
  const drag = Math.exp(-0.28 * dt);
  for (const n of strand) {
    n.age += dt * decayMul;
    n.vx *= drag;
    n.vy = n.vy * drag - 0.025 * dir * dt;
    n.wx += n.vx * dt;
    n.wy += n.vy * dt;
  }
  return strand.filter((n) => n.age < n.maxAge);
}
function drawArchedTrail(ctx, trail, world, camera, alpha, hidePlayer) {
  const tNow = world.tick + alpha;
  if (trackedWorld !== world || trackedTrailId !== trail.id || tNow < lastTime - 1e-3) {
    trackedWorld = world;
    trackedTrailId = trail.id;
    lastTime = tNow;
    clearAllVisuals();
  }
  const p = world.player;
  const dir = p.flip ? p.flip.direction : 1;
  const active = !hidePlayer && p.state !== "standing" && p.state !== "dead" && p.state !== "hurt";
  const curWx = p.px + (p.x - p.px) * alpha;
  const airborne = active && !p.landed && p.state !== "autoRise";
  const gEff = dir * (p.flip ? p.flip.gravityScale : 1) * GRAVITY;
  const subArc = airborne ? 0.5 * gEff * alpha * (1 - alpha) : 0;
  const curWy = p.py + (p.y - p.py) * alpha - subArc - BODY_CENTER_OFFSET * dir;
  const dt = Math.max(0, Math.min(1.5, tNow - lastTime));
  lastTime = tNow;
  if (active && activeStrand.length > 0 && Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) > MAX_JUMP_DIST) {
    clearAllVisuals();
  }
  if (dt > 0) {
    activeStrand = advanceStrand(activeStrand, dt, dir, active ? 1 : 2);
    detachedStrands = detachedStrands.map((s2) => advanceStrand(s2, dt, dir, 1.85)).filter((s2) => s2.length >= 2);
    const phantomDrag = Math.exp(-0.28 * dt);
    for (const ph of phantoms) {
      ph.age += dt;
      ph.vx *= phantomDrag;
      ph.vy = ph.vy * phantomDrag - 0.036 * dir * dt;
      ph.wx += ph.vx * dt;
      ph.wy += ph.vy * dt;
    }
    phantoms = phantoms.filter((ph) => ph.age < ph.maxAge);
    const moteDrag = Math.exp(-0.18 * dt);
    for (const m of motes) {
      m.age += dt;
      m.rot += m.vrot * dt;
      if (m.kind === "rain" || m.kind === "droplet") {
        m.vy += (m.kind === "droplet" ? 0.16 : 0.24) * dir * dt;
      } else if (m.kind === "sakura" || m.kind === "snow") {
        m.vx = m.vx * moteDrag + Math.sin(tNow * 0.45 + m.colorIdx * 1.7) * 0.06 * dt;
        m.vy = m.vy * moteDrag + 0.04 * dir * dt;
      } else if (m.kind === "heart" || m.kind === "note") {
        m.vx = m.vx * moteDrag + Math.sin(tNow * 0.5 + m.colorIdx * 2.1) * 0.05 * dt;
        m.vy = m.vy * moteDrag - 0.05 * dir * dt;
      } else {
        m.vx *= moteDrag;
        m.vy = m.vy * moteDrag - 0.025 * dir * dt;
      }
      m.wx += m.vx * dt;
      m.wy += m.vy * dt;
    }
    motes = motes.filter((m) => m.age < m.maxAge);
  }
  const bounced = p.landed || prevVy * dir > 0.6 && p.vy * dir < -1.5;
  prevVy = p.vy;
  if (bounced && activeStrand.length >= 2) {
    detachedStrands.push(activeStrand);
    if (detachedStrands.length > MAX_DETACHED_STRANDS) detachedStrands.shift();
    activeStrand = [];
  }
  if (active) {
    const pvx = p.x - p.px;
    const pvy = p.y - p.py;
    const stepDist = activeStrand.length > 0 ? Math.hypot(curWx - lastSampleWx, curWy - lastSampleWy) : 0;
    if (activeStrand.length === 0 || stepDist >= 1.15 || dt > 0 && activeStrand[0].age >= 0.45) {
      activeStrand.unshift({
        wx: curWx,
        wy: curWy,
        vx: pvx * 0.05,
        vy: pvy * 0.04,
        age: 0,
        maxAge: NODE_MAX_AGE
      });
      if (activeStrand.length > MAX_ACTIVE_NODES) activeStrand.pop();
      lastSampleWx = curWx;
      lastSampleWy = curWy;
    }
    if (stepDist > 0 && stepDist < MAX_JUMP_DIST) {
      lastPhantomDist += stepDist;
      lastMoteDist += stepDist;
      if (lastPhantomDist >= 5.4) {
        lastPhantomDist = 0;
        spawnCounter++;
        const lat = (pseudoRand(spawnCounter * 5.3) - 0.5) * 1.8;
        phantoms.push({
          wx: curWx - pvx * 0.25 + lat,
          wy: curWy - pvy * 0.25,
          vx: pvx * 0.14 + lat * 0.1,
          vy: pvy * 0.12 - 0.12 * dir,
          age: 0,
          maxAge: 6.8,
          radius: 18.5 + pseudoRand(spawnCounter * 9.1) * 3.5,
          stretchX: 1.04,
          stretchY: 0.96,
          tintIdx: spawnCounter
        });
        if (phantoms.length > MAX_PHANTOMS) phantoms.shift();
      }
      const moteGap = trail.id === "trail-rainbow" || trail.id === "trail-aurora" ? 3.6 : trail.id === "trail-rain" || trail.id === "trail-stars" ? 2.1 : 2.4;
      if (lastMoteDist >= moteGap) {
        lastMoteDist = 0;
        spawnThemeMote(trail.id, curWx, curWy, pvx, pvy, dir);
      }
    }
  }
  const phase = tNow * 0.16;
  for (const ph of phantoms) {
    const u = Math.max(0, Math.min(1, ph.age / ph.maxAge));
    const bloom = Math.min(1, u / 0.14);
    const alphaPh = bloom * Math.pow(1 - u, 1.7);
    const swell = 0.88 + 0.3 * u;
    const [halo, body] = phantomPalette(trail.id, ph.tintIdx);
    drawSubtleCloudPhantom(ctx, ph.wx * SX2, (ph.wy - camera) * SY2, ph.radius * swell, ph.stretchX, ph.stretchY, alphaPh, halo, body);
  }
  for (const strand of detachedStrands) {
    const raw = strand.map((n) => ({ x: n.wx * SX2, y: (n.wy - camera) * SY2, life: Math.max(0, 1 - n.age / n.maxAge) }));
    renderRibbonStrand(ctx, trail.id, raw, 1, phase);
  }
  if (activeStrand.length >= 2) {
    const raw = activeStrand.map((n, i) => ({
      x: (i === 0 && active ? curWx : n.wx) * SX2,
      y: ((i === 0 && active ? curWy : n.wy) - camera) * SY2,
      life: Math.max(0, 1 - n.age / n.maxAge)
    }));
    renderRibbonStrand(ctx, trail.id, raw, 1, phase);
  }
  for (const m of motes) {
    renderMote(ctx, trail.id, m, m.wx * SX2, (m.wy - camera) * SY2, 1, phase);
  }
}
function drawPreviewCloudHead(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.8, r * 0.13);
  ctx.lineJoin = "round";
  cloudSilhouettePath(ctx, r);
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = "#171c44";
  ctx.beginPath();
  ctx.arc(-r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.arc(r * 0.24, -r * 0.02, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-r * 0.27, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.arc(r * 0.21, -r * 0.06, r * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff9eb0";
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.4, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#171c44";
  ctx.lineWidth = Math.max(1.2, r * 0.08);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, r * 0.07, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}
function scenicTheme(trailId) {
  switch (trailId) {
    case "crown-trail-comet":
      return ["#241d4d", "#4c3b85", true];
    case "crown-trail":
      return ["#2a2d5c", "#544c8a", true];
    case "trail-stars":
      return ["#2b366e", "#5265ab", true];
    case "trail-aurora":
      return ["#182d52", "#28587a", true];
    case "trail-lightning":
      return ["#242a57", "#48528e", true];
    case "trail-notes":
      return ["#4b4c92", "#8e84cf", true];
    case "trail-snow":
      return ["#4b8fc9", "#9cd8fa", false];
    case "trail-rain":
      return ["#459ce0", "#9ad6ff", false];
    case "trail-sakura":
      return ["#77b6f2", "#ffd6e6", false];
    case "trail-heart":
      return ["#ff9dc0", "#ffe0cc", false];
    default:
      return ["#5ab9fc", "#b8e8ff", false];
  }
}
function drawScenicBackdrop(ctx, trailId, x, y, w, h, phase) {
  const [topCol, botCol, night] = scenicTheme(trailId);
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 18);
  const grad = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y + h) : null;
  if (grad) {
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = topCol;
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
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    const puffs = [[0.18, 0.78, 18], [0.27, 0.81, 13], [0.82, 0.3, 16], [0.89, 0.33, 12]];
    for (const [rx, ry, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x + rx * w, y + ry * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
function shopMoteKind(trailId, i) {
  switch (trailId) {
    case "trail-rainbow":
    case "trail-aurora":
      return "spark";
    case "trail-rain":
      return i % 3 === 0 ? "droplet" : i % 3 === 1 ? "rain" : "ripple";
    case "trail-sakura":
      return "sakura";
    case "trail-lightning":
      return i % 3 === 2 ? "spark" : "bolt";
    case "trail-notes":
      return "note";
    case "trail-snow":
      return i % 4 === 3 ? "spark" : "snow";
    case "trail-heart":
      return i % 4 === 3 ? "spark" : "heart";
    case "crown-trail":
      return i % 3 === 2 ? "diamond" : "star";
    default:
      return "star";
  }
}
function drawShopTrail(ctx, trail, cx, cy, width, height) {
  const phase = Date.now() % 12e3 / 650;
  const winW = Math.max(160, Math.min(264, width + 36));
  const winH = Math.max(82, Math.min(138, height + 26));
  const wx = cx - winW / 2;
  const wy = cy - winH / 2;
  const sc = Math.max(0.66, winW / 290);
  drawScenicBackdrop(ctx, trail.id, wx, wy, winW, winH, phase);
  ctx.save();
  roundRectPath(ctx, wx, wy, winW, winH, 18);
  ctx.clip();
  const raw = [];
  const bob = Math.sin(phase * 2.1) * 3;
  const count = 11;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const x = cx + (0.31 - u * 0.68) * winW;
    const para = u * u * winH * 0.62 - u * winH * 0.2;
    const y = cy - winH * 0.14 + para + bob * (1 - u * 0.5);
    raw.push({ x, y, life: 1 - u * 0.12 });
  }
  const smooth = buildSmoothCurve(raw, 2);
  for (const [idx, u] of [0.28, 0.56, 0.8].entries()) {
    const pt = smooth[Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)))];
    const [halo, body] = phantomPalette(trail.id, idx + 1);
    drawSubtleCloudPhantom(ctx, pt.x, pt.y - u * 3 * sc, (11.5 + u * 4.5) * sc, 1.04, 0.96, (1 - u) * 0.95, halo, body);
  }
  renderRibbonStrand(ctx, trail.id, raw, sc, phase);
  const moteCount = trail.id === "trail-rainbow" || trail.id === "trail-aurora" ? 5 : 8;
  for (let i = 0; i < moteCount; i++) {
    const cycle = (phase * 0.42 + i / moteCount) % 1;
    const u = 0.14 + cycle * 0.78;
    const pt = smooth[Math.min(smooth.length - 1, Math.round(u * (smooth.length - 1)))];
    const lat = Math.sin(phase * 2 + i * 2.5) * (9 + u * 11) * sc;
    const kind = shopMoteKind(trail.id, i);
    const size = kind === "droplet" ? 6.8 : kind === "rain" ? 11.5 : kind === "bolt" ? 16 : kind === "note" ? 9.5 : kind === "sakura" ? 12.2 : kind === "snow" || kind === "heart" ? 8.6 : kind === "spark" ? 5.6 : 8.5;
    renderMote(ctx, trail.id, {
      kind,
      wx: 0,
      wy: 0,
      vx: 0,
      vy: 0,
      age: cycle * 10,
      maxAge: 10,
      size,
      rot: phase * 1.2 + i * 0.9,
      vrot: 0,
      colorIdx: i
    }, pt.x + pt.nx * lat, pt.y + pt.ny * lat, sc, phase);
  }
  drawPreviewCloudHead(ctx, raw[0].x, raw[0].y, 17.5 * sc);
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
      const midY = bar.y + bar.h / 2;
      if (multi) {
        drawText(ctx, "\u2039", bar.x + 32, midY, 34, INK2);
        drawText(ctx, "\u203A", bar.x + bar.w - 32, midY, 34, INK2);
      }
      const cx = bar.x + bar.w / 2;
      const title = cur ? `\u76AE\u80A4\uFF1A${cur.name}` : "\u76AE\u80A4\uFF1A\u9ED8\u8BA4";
      const desc = cur ? (_b = (_a = SKIN_META[cur.id]) == null ? void 0 : _a.skillDesc) != null ? _b : "" : (_c = DEFAULT_POWER_DESC[active]) != null ? _c : "";
      const maxW = bar.w - (multi ? 96 : 48);
      if (desc) {
        drawText(ctx, title, cx, bar.y + Math.round(bar.h * 0.34), 24, INK2, maxW);
        drawText(ctx, desc, cx, bar.y + Math.round(bar.h * 0.7), 20, MUTED, maxW);
      } else {
        drawText(ctx, title, cx, midY, 24, INK2, maxW);
      }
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
