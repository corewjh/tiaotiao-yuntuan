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

/** Block 79: Character death SFX subpackage & synthesis spec. TODO(verify) */
export const DEATH_SFX = {
  subpackageName: "sfx",
  subpackageRoot: "subpkg_sfx",
  sampleRateHz: 44100,
  bitrateKbps: 96,
  minDurationSec: 0.7,
  maxDurationSec: 1.1,
  maxPeakDeltaDb: 1.0,
  characters: [
    { id: 0, name: "小白团", instrument: "samples", notes: [79, 76, 72, 67], stepMs: 90 },
    { id: 1, name: "粉粉团", instrument: "samples_harp", notes: [81, 77, 74, 69], stepMs: 80 },
    { id: 2, name: "懒懒团", instrument: "samples_marimba", notes: [72, 69, 65, 60], stepMs: 150 },
    { id: 3, name: "蛋蛋团", instrument: "samples_marimba+samples", notes: [84, 79, 76, 72, 60], stepMs: 70 },
  ],
} as const;
