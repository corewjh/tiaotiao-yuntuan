// M3.10 Block 78: World banner thumbnail loader & renderer bundled into subpkg_story/game.js.
import { WORLD_THUMBNAIL } from "./constants.ts";

export interface CropRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

export interface WorldThumbHost {
  createImage(): HTMLImageElement;
  createCanvas(): HTMLCanvasElement;
}

export interface WorldThumbHook {
  load(world: number): Promise<void>;
  draw(ctx: CanvasRenderingContext2D, world: number, x: number, y: number, w: number, h: number, unlocked: boolean): boolean;
  release(): void;
}

export function worldBannerCropRect(
  imgWidth: number,
  imgHeight: number,
  targetWidth: number,
  targetHeight: number,
  worldIndex: number,
): CropRect {
  const sw = imgWidth > 0 ? imgWidth : WORLD_THUMBNAIL.sourceWidth;
  const fullH = imgHeight > 0 ? imgHeight : WORLD_THUMBNAIL.sourceHeight;
  const sh = Math.min(fullH, sw * targetHeight / targetWidth);
  const usableH = Math.max(sh, Math.min(fullH, fullH * WORLD_THUMBNAIL.artHeightRatio));
  const maxSy = Math.max(0, usableH - sh);
  const offset = WORLD_THUMBNAIL.bannerOffsets[worldIndex] ?? 0;
  const sy = Math.max(0, Math.min(maxSy, (usableH - sh) / 2 + offset));
  return { sx: 0, sy, sw, sh };
}

function disposeCanvas(canvas: HTMLCanvasElement | undefined) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

export function createWorldThumbs(host: WorldThumbHost): WorldThumbHook {
  const banners = new Map<number, HTMLImageElement>();
  const pending = new Map<number, Promise<void>>();
  const grays = new Map<string, HTMLCanvasElement>();
  let gen = 0;

  function touchBanner(world: number, img: HTMLImageElement) {
    banners.delete(world);
    banners.set(world, img);
    while (banners.size > WORLD_THUMBNAIL.maxCachedBanners) {
      const oldest = banners.keys().next().value!;
      const evicted = banners.get(oldest);
      banners.delete(oldest);
      if (evicted) evicted.src = "";
    }
  }

  function grayBanner(key: string, img: HTMLImageElement, crop: CropRect, dw: number, dh: number) {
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
      if (oldest !== undefined) {
        disposeCanvas(grays.get(oldest));
        grays.delete(oldest);
      }
    }
    return variant;
  }

  return {
    load(world: number): Promise<void> {
      if (world < 1 || world > 8) return Promise.resolve();
      const existing = banners.get(world);
      if (existing) {
        touchBanner(world, existing);
        return Promise.resolve();
      }
      const inFlight = pending.get(world);
      if (inFlight) return inFlight;
      const token = gen;
      const job = new Promise<void>(resolve => {
        const img = host.createImage();
        img.onload = () => {
          if (token !== gen) { img.src = ""; resolve(); return; }
          touchBanner(world, img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = `subpkg_story/story_w${world}.jpg`;
      }).finally(() => { pending.delete(world); });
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
    },
  };
}
