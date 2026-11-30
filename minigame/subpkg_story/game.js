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

// minigame/src/worldTheme/thumbnails.ts
var thumbnails_exports = {};
__export(thumbnails_exports, {
  createWorldThumbs: () => createWorldThumbs,
  worldBannerCropRect: () => worldBannerCropRect
});
module.exports = __toCommonJS(thumbnails_exports);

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

// minigame/src/worldTheme/thumbnails.ts
function worldBannerCropRect(imgWidth, imgHeight, targetWidth, targetHeight, worldIndex) {
  var _a;
  const sw = imgWidth > 0 ? imgWidth : WORLD_THUMBNAIL.sourceWidth;
  const fullH = imgHeight > 0 ? imgHeight : WORLD_THUMBNAIL.sourceHeight;
  const sh = Math.min(fullH, sw * targetHeight / targetWidth);
  const usableH = Math.max(sh, Math.min(fullH, fullH * WORLD_THUMBNAIL.artHeightRatio));
  const maxSy = Math.max(0, usableH - sh);
  const offset = (_a = WORLD_THUMBNAIL.bannerOffsets[worldIndex]) != null ? _a : 0;
  const sy = Math.max(0, Math.min(maxSy, (usableH - sh) / 2 + offset));
  return { sx: 0, sy, sw, sh };
}
function disposeCanvas(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}
function createWorldThumbs(host) {
  const banners = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  const grays = /* @__PURE__ */ new Map();
  let gen = 0;
  function touchBanner(world, img) {
    banners.delete(world);
    banners.set(world, img);
    while (banners.size > WORLD_THUMBNAIL.maxCachedBanners) {
      const oldest = banners.keys().next().value;
      const evicted = banners.get(oldest);
      banners.delete(oldest);
      if (evicted) evicted.src = "";
    }
  }
  function grayBanner(key, img, crop, dw, dh) {
    let variant = grays.get(key);
    if (variant) {
      grays.delete(key);
      grays.set(key, variant);
      return variant;
    }
    variant = host.createCanvas();
    const cw = Math.max(1, Math.round(dw));
    const ch = Math.max(1, Math.round(dh));
    variant.width = cw;
    variant.height = ch;
    const g = variant.getContext("2d");
    if (g) {
      g.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cw, ch);
      if (typeof g.getImageData === "function" && typeof g.putImageData === "function") {
        const px = g.getImageData(0, 0, cw, ch);
        for (let i = 0; i < px.data.length; i += 4) {
          const d = px.data;
          d[i] = d[i + 1] = d[i + 2] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        }
        g.putImageData(px, 0, 0);
      }
    }
    grays.set(key, variant);
    while (grays.size > WORLD_THUMBNAIL.maxGrayCache) {
      const oldest = grays.keys().next().value;
      if (oldest !== void 0) {
        disposeCanvas(grays.get(oldest));
        grays.delete(oldest);
      }
    }
    return variant;
  }
  return {
    load(world) {
      if (world < 1 || world > 8) return Promise.resolve();
      const existing = banners.get(world);
      if (existing) {
        touchBanner(world, existing);
        return Promise.resolve();
      }
      const inFlight = pending.get(world);
      if (inFlight) return inFlight;
      const token = gen;
      const job = new Promise((resolve) => {
        const img = host.createImage();
        img.onload = () => {
          if (token !== gen) {
            img.src = "";
            resolve();
            return;
          }
          touchBanner(world, img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = `subpkg_story/story_w${world}.jpg`;
      }).finally(() => {
        pending.delete(world);
      });
      pending.set(world, job);
      return job;
    },
    draw(ctx, world, x, y, w, h, unlocked) {
      const img = banners.get(world);
      if (!img) return false;
      touchBanner(world, img);
      const crop = worldBannerCropRect(img.width, img.height, w, h, world - 1);
      if (unlocked) {
        ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, x, y, w, h);
      } else {
        const variant = grayBanner(`w${world}:${Math.round(w)}x${Math.round(h)}`, img, crop, w, h);
        ctx.drawImage(variant, x, y, w, h);
        ctx.fillStyle = WORLD_THUMBNAIL.lockedDimColor;
        ctx.fillRect(x, y, w, h);
      }
      return true;
    },
    release() {
      gen++;
      for (const img of banners.values()) img.src = "";
      banners.clear();
      pending.clear();
      for (const c of grays.values()) disposeCanvas(c);
      grays.clear();
    }
  };
}
