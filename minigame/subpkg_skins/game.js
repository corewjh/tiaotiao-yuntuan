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
      const x = box.x + box.w / 2;
      drawText(ctx, SKIN_KIND_LABEL, box.x + 56, box.y + 22, 16, MUTED);
      drawText(ctx, item.name, x, box.y + 74, 22, INK);
      const m = SKIN_META[item.id];
      if (m) drawText(ctx, m.skillDesc, x, box.y + 98, 17, MUTED);
    },
    introInfo(id, skin, baseLines) {
      const m = skin ? SKIN_META[skin.id] : void 0;
      if (skin && m && m.shortName) return { lines: [skin.name, m.skillDesc], sub: "\u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548" };
      return { lines: baseLines, sub: skin ? `${skin.name} \xB7 \u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548` : "\u5403\u5230\u65E0\u654C\u5149\u7403\u540E\u751F\u6548" };
    }
  };
}
