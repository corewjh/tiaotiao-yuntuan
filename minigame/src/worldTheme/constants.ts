// M3.10 World Differentiation centralized constants (all numeric values TODO(verify)).

export const WORLD_THUMBNAIL = {
  /** Native pixel size of subpkg_story/story_w1..w8.jpg. TODO(verify) */
  sourceWidth: 750,
  sourceHeight: 420,
  /** Top illustration fraction of story_w1..w8.jpg (excluding bottom caption band at y >= 314). TODO(verify) */
  artHeightRatio: 314 / 420,
  /** Per-world vertical crop offsets (source px from art-band center) for worlds 1..8. TODO(verify) */
  bannerOffsets: [0, -20, -18, -8, -10, 10, -25, -15] as readonly number[],
  /** Dark overlay opacity for locked worlds on top of grayscale banner. TODO(verify) */
  lockedDimAlpha: 0.45,
  lockedDimColor: "rgba(23,28,68,0.45)",
  /** Max decoded world banners retained in level-select LRU cache. TODO(verify) */
  maxCachedBanners: 3,
  /** Max grayscale offscreen canvases retained in LRU cache. TODO(verify) */
  maxGrayCache: 8,
} as const;
