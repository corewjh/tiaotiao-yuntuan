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

// minigame/src/worldTheme/worldSkins.ts
var worldSkins_exports = {};
__export(worldSkins_exports, {
  createWorldSkins: () => createWorldSkins
});
module.exports = __toCommonJS(worldSkins_exports);

// minigame/src/worldTheme/constants.ts
var WORLD_THUMBNAIL = {
  /** Native pixel size of subpkg_story/story_w1..w8.jpg. TODO(verify) */
  sourceWidth: 750,
  sourceHeight: 420,
  /** Top illustration fraction of story_w1..w8.jpg (excluding bottom caption band at y >= 314). TODO(verify) */
  artHeightRatio: 314 / 420,
  /** Per-world vertical crop offsets (source px from art-band center) for worlds 1..8. TODO(verify) */
  bannerOffsets: [0, -20, -18, -8, -10, 10, -25, -15],
  /** Dark overlay opacity for locked worlds on top of grayscale banner. TODO(verify) */
  lockedDimAlpha: 0.45,
  lockedDimColor: "rgba(23,28,68,0.45)",
  /** Max decoded world banners retained in level-select LRU cache. TODO(verify) */
  maxCachedBanners: 3,
  /** Max grayscale offscreen canvases retained in LRU cache. TODO(verify) */
  maxGrayCache: 8
};
var WORLD_PLATFORMS = {
  subpackageName: "worlds",
  subpackageRoot: "subpkg_worlds",
  worldCount: 8,
  frameWidth: 144,
  frameHeight: 48,
  anchorX: 72,
  springAnchorY: 9,
  defaultAnchorY: 0,
  maxPackageBytes: 4e5,
  frameNames: [
    "plat_normal",
    "plat_move",
    "plat_vanish",
    "plat_vanish_0",
    "plat_vanish_1",
    "plat_vanish_2",
    "plat_spike",
    "plat_spring_0",
    "plat_spring_1",
    "plat_spring_2",
    "plat_goal"
  ],
  themes: [
    "\u82B1\u6D77\xB7\u82B1\u74E3",
    "\u591C\u6797\xB7\u661F\u661F",
    "\u8377\u5858\xB7\u8377\u53F6",
    "\u6D77\u6EE9\xB7\u8D1D\u58F3",
    "\u4E91\u7AEF\xB7\u91D1\u8FB9\u5F69\u4E91",
    "\u5929\u7A7A\u6D77\xB7\u6CE1\u6CE1",
    "\u6C99\u6F20\xB7\u7802\u5CA9",
    "\u96F7\u5CF0\xB7\u96F7\u4E91\u77F3"
  ]
};

// minigame/src/worldTheme/worldSkins.ts
var ENEMY_TYPES = [10, 11, 12, 13, 14, 15, 16];
function createWorldSkins(host) {
  let currentWorld = null;
  let currentImg = null;
  let currentEnemyImg = null;
  let currentMap = null;
  let gen = 0;
  function dropCurrent() {
    if (currentImg) currentImg.src = "";
    if (currentEnemyImg) currentEnemyImg.src = "";
    currentImg = null;
    currentEnemyImg = null;
    currentMap = null;
    currentWorld = null;
  }
  function loadImg(src) {
    return new Promise((resolve) => {
      const sprite = host.createImage();
      sprite.onload = () => resolve(sprite);
      sprite.onerror = () => resolve(null);
      sprite.src = src;
    });
  }
  return {
    activeWorld() {
      return currentWorld;
    },
    release() {
      gen++;
      dropCurrent();
    },
    async loadWorld(world) {
      var _a, _b, _c;
      if (!Number.isInteger(world) || world < 1 || world > WORLD_PLATFORMS.worldCount) return null;
      if (currentWorld === world && currentMap) return currentMap;
      const token = ++gen;
      try {
        const root = WORLD_PLATFORMS.subpackageRoot;
        const atlas = JSON.parse(host.readFileSync(`${root}/atlas_world_${world}.json`, "utf8"));
        if (!(atlas == null ? void 0 : atlas.image) || !atlas.frames) return null;
        for (const name of WORLD_PLATFORMS.frameNames) {
          const f = atlas.frames[name];
          if (!(f == null ? void 0 : f.rect) || f.rect.w !== WORLD_PLATFORMS.frameWidth || f.rect.h !== WORLD_PLATFORMS.frameHeight) return null;
        }
        let enemyAtlas = null;
        try {
          const parsed = JSON.parse(host.readFileSync(`${root}/atlas_enemy_w${world}.json`, "utf8"));
          if ((parsed == null ? void 0 : parsed.image) && ((_a = parsed.frames) == null ? void 0 : _a.enemy_0) && ((_b = parsed.frames) == null ? void 0 : _b.enemy_1) && ((_c = parsed.frames) == null ? void 0 : _c.enemy_hit)) {
            enemyAtlas = parsed;
          }
        } catch {
        }
        const [img, enemyImg] = await Promise.all([
          loadImg(`${root}/${atlas.image}`),
          enemyAtlas ? loadImg(`${root}/${enemyAtlas.image}`) : Promise.resolve(null)
        ]);
        if (!img) {
          if (enemyImg) enemyImg.src = "";
          return null;
        }
        if (token !== gen) {
          img.src = "";
          if (enemyImg) enemyImg.src = "";
          return null;
        }
        dropCurrent();
        const map = /* @__PURE__ */ new Map();
        for (const name of WORLD_PLATFORMS.frameNames) map.set(name, { image: img, frame: atlas.frames[name] });
        if (enemyAtlas && enemyImg) {
          for (const t of ENEMY_TYPES) {
            map.set(`enemy${t}_0`, { image: enemyImg, frame: enemyAtlas.frames.enemy_0 });
            map.set(`enemy${t}_1`, { image: enemyImg, frame: enemyAtlas.frames.enemy_1 });
            map.set(`enemy${t}_hit`, { image: enemyImg, frame: enemyAtlas.frames.enemy_hit });
          }
        }
        currentWorld = world;
        currentImg = img;
        currentEnemyImg = enemyImg;
        currentMap = map;
        return map;
      } catch {
        return null;
      }
    }
  };
}
