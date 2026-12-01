import { loadObservedSubpackage } from "../platform/diagnostics.ts";
import main from "../../assets/atlas_main.json" with { type: "json" };
import enemies from "../../assets/atlas_enemies.json" with { type: "json" };
import ui from "../../assets/atlas_ui.json" with { type: "json" };
import characters from "../../assets/atlas_chars.json" with { type: "json" };
import fx from "../../assets/atlas_fx.json" with { type: "json" };
import perks from "../../assets/atlas_perks.json" with { type: "json" };
import parallax from "../../assets/atlas_parallax.json" with { type: "json" };
import parallaxM2 from "../../assets/atlas_parallax_m2.json" with { type: "json" };
import { BOSS_ORDER } from "../core/boss/animation.ts";
import type { BossId } from "../core/boss/animation.ts";
import type { Appearance, Tint } from "../core/shop.ts";
import { platform } from "../platform/wx.ts";
import { sideChapter, sideSky } from "../core/sideChapters.ts";
import type { SIDE_CHAPTER_DEFS, SideChapter } from "../core/sideChapters.ts";
import type { SideModule } from "../platform/side.ts";
import { getSkinPack } from "./skinPack.ts";
import { getAmenPack } from "./amenPack.ts";

interface Frame {
  rect: { x: number; y: number; w: number; h: number };
  anchor: { x: number; y: number };
  slice?: { left: number; top: number; right: number; bottom: number };
}
interface Atlas { image: string; frames: Record<string, Frame> }

const TONES = ["morning", "day", "dusk", "night", "cloudtop", "skysea", "desert", "storm"] as const;
export type Tone = typeof TONES[number];
export const DESIGN_WIDTH = 768;
export const DESIGN_HEIGHT = 1024;
const ATLASES: Atlas[] = [main, enemies, parallax, parallaxM2, ui, characters, fx, perks];
export type Background = Tone | "title" | typeof SIDE_CHAPTER_DEFS[number]["art"]["backgrounds"][number][0];
export const STARTUP_BACKGROUNDS: readonly Background[] = ["title", "morning"];
export const MAX_TONE_BACKGROUNDS = 2;
export const TINT_CACHE_LIMIT = 64;
const BOSS_PACKAGE = "subpkg_boss";

function isTone(name: Background): name is Tone {
  return (TONES as readonly string[]).includes(name);
}

function disposeCanvas(canvas: HTMLCanvasElement | undefined) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

export function backgroundTone(name: string): Tone {
  return TONES.find(tone => tone === name) ?? "morning";
}


function image(path: string, timeout = 0): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const sprite = platform.createImage();
    const fail = () => reject(new Error(`素材加载失败 ${path}`));
    const timer = timeout ? setTimeout(fail, timeout) : undefined;
    sprite.onload = () => { clearTimeout(timer); resolve(sprite); };
    sprite.onerror = () => { clearTimeout(timer); fail(); };
    sprite.src = path;
  });
}

interface LoadedSideResources {
  frames: string[];
  atlasImages: HTMLImageElement[];
  backgrounds: Background[];
  windImages: HTMLImageElement[];
  fxImages: HTMLImageElement[];
  mod?: SideModule;
  disposed: boolean;
}

export class Artwork {
  windImages: HTMLImageElement[] = [];
  appearance: Appearance = {};
  private frames = new Map<string, { image: HTMLImageElement; frame: Frame }>();
  private backgrounds = new Map<Background, HTMLImageElement>();
  private highlights = new Map<string, HTMLCanvasElement>();
  private grays = new Map<string, HTMLCanvasElement>();
  private colors = new Map<string, HTMLCanvasElement>();
  private toneOrder: Tone[] = [];
  private toneLoads = new Map<Tone, Promise<void>>();
  private bossPackageLoad: Promise<void> | undefined;
  private bossSharedLoad: Promise<void> | undefined;
  private bossAtlases = new Map<string, { frames: string[]; image: HTMLImageElement }>();
  private bossAtlasLoads = new Map<string, Promise<void>>();
  private sideLoads = new Map<SideChapter, Promise<void>>();
  private sideResources = new Map<SideChapter, LoadedSideResources>();
  private platformSkin: Map<string, { image: HTMLImageElement; frame: Frame }> | null = null;

  async load() {
    const backgroundJobs = STARTUP_BACKGROUNDS.map(async name => {
      if (isTone(name)) return this.loadTone(name);
      this.backgrounds.set(name, await image("assets/ui_title_bg.jpg"));
    });
    await Promise.all([this.loadAtlases("assets", ATLASES), ...backgroundJobs]);
  }

  private touchTone(tone: Tone) {
    const idx = this.toneOrder.indexOf(tone);
    if (idx >= 0) this.toneOrder.splice(idx, 1);
    this.toneOrder.push(tone);
  }

  private releaseBackground(name: Background) {
    const img = this.backgrounds.get(name);
    if (isTone(name)) {
      const idx = this.toneOrder.indexOf(name);
      if (idx >= 0) this.toneOrder.splice(idx, 1);
    }
    if (!img) return;
    this.backgrounds.delete(name);
    img.src = "";
  }

  loadTone(tone: Tone, timeout = 0): Promise<void> {
    if (this.backgrounds.has(tone)) {
      this.touchTone(tone);
      return Promise.resolve();
    }
    let pending = this.toneLoads.get(tone);
    if (pending) return pending;
    pending = image(`assets/bg_${tone}_sky.jpg`, timeout).then(img => {
      this.backgrounds.set(tone, img);
      this.touchTone(tone);
      while (this.toneOrder.length > MAX_TONE_BACKGROUNDS) {
        const oldest = this.toneOrder.shift()!;
        this.releaseBackground(oldest);
      }
      this.toneLoads.delete(tone);
    }, (error: unknown) => {
      this.toneLoads.delete(tone);
      throw error;
    });
    this.toneLoads.set(tone, pending);
    return pending;
  }

  releaseUnusedTones(keep?: Tone) {
    for (const tone of [...this.toneOrder]) {
      if (tone !== keep) this.releaseBackground(tone);
    }
  }

  hasBackground(name: Background) {
    return this.backgrounds.has(name);
  }

  loadedBackgrounds(): Background[] {
    return [...this.backgrounds.keys()];
  }

  clearTintCaches() {
    for (const cache of [this.highlights, this.grays, this.colors]) {
      for (const canvas of cache.values()) disposeCanvas(canvas);
      cache.clear();
    }
  }

  tintCacheSizes() {
    return { highlights: this.highlights.size, grays: this.grays.size, colors: this.colors.size };
  }

  private async loadAtlas(directory: string, atlas: Atlas, timeout?: number) {
    const img = await image(`${directory}/${atlas.image}`, timeout);
    const keys = Object.keys(atlas.frames);
    for (const [name, frame] of Object.entries(atlas.frames)) this.frames.set(name, { image: img, frame });
    return { frames: keys, image: img };
  }

  private async loadAtlases(directory: string, atlases: readonly Atlas[], timeout?: number) {
    const loaded = await Promise.all(atlases.map(atlas => this.loadAtlas(directory, atlas, timeout)));
    return loaded;
  }

  /** Downloads the boss subpackage file without decoding any atlas images. */
  preloadBossPackage() {
    this.bossPackageLoad ??= new Promise<void>((resolve, reject) => {
      const fail = () => reject(new Error("Boss 分包加载失败"));
      if (platform.loadSubpackage) loadObservedSubpackage({ name: "boss", success: resolve, fail });
      else fail();
    }).catch((error: unknown) => {
      this.bossPackageLoad = undefined;
      throw error;
    });
    return this.bossPackageLoad;
  }

  private loadBossShared() {
    this.bossSharedLoad ??= Promise.resolve().then(() => {
      const fs = platform.getFileSystemManager();
      const atlas: Atlas = JSON.parse(fs.readFileSync(`${BOSS_PACKAGE}/atlas_boss_shared.json`, "utf8"));
      return this.loadAtlas(BOSS_PACKAGE, atlas);
    }).then(() => undefined).catch((error: unknown) => {
      this.bossSharedLoad = undefined;
      throw error;
    });
    return this.bossSharedLoad;
  }

  private loadSingleBoss(id: string) {
    if (this.bossAtlases.has(id)) return Promise.resolve();
    let pending = this.bossAtlasLoads.get(id);
    if (pending) return pending;
    pending = Promise.resolve().then(() => {
      const fs = platform.getFileSystemManager();
      const atlas: Atlas = JSON.parse(fs.readFileSync(`${BOSS_PACKAGE}/atlas_boss_${id}.json`, "utf8"));
      return this.loadAtlas(BOSS_PACKAGE, atlas);
    }).then(entry => {
      this.bossAtlases.set(id, entry);
      this.bossAtlasLoads.delete(id);
    }, (error: unknown) => {
      this.bossAtlasLoads.delete(id);
      throw error;
    });
    this.bossAtlasLoads.set(id, pending);
    return pending;
  }

  /** Decodes only the requested Boss atlas plus the resident shared atlas (M2.13 §3.2). */
  async loadBoss(id?: BossId) {
    await this.preloadBossPackage();
    const jobs: Promise<void>[] = [this.loadBossShared()];
    if (id) jobs.push(this.loadSingleBoss(id));
    else for (const bossId of BOSS_ORDER) jobs.push(this.loadSingleBoss(bossId));
    await Promise.all(jobs);
  }

  releaseBoss(id: string) {
    const entry = this.bossAtlases.get(id);
    this.bossAtlasLoads.delete(id);
    if (!entry) return;
    for (const key of entry.frames) this.frames.delete(key);
    entry.image.src = "";
    this.bossAtlases.delete(id);
  }

  releaseAllBosses(keep?: string) {
    for (const id of [...this.bossAtlases.keys()]) {
      if (id !== keep) this.releaseBoss(id);
    }
  }

  loadedBosses() {
    return [...this.bossAtlases.keys()];
  }

  // M3.2b: side-package effects. The module keeps them; if the textures fail the chapter simply draws no extra effect.
  private loadFx(root: string, files: readonly string[], timeout: number, mod: SideModule, record: LoadedSideResources) {
    return Promise.all(files.map(name => image(`${root}/${name}.png`, timeout))).then(images => {
      if (record.disposed) {
        for (const img of images) img.src = "";
        return;
      }
      record.fxImages = images;
      mod.create?.(images);
    }).catch(() => undefined);
  }

  private disposeSideRecord(record: LoadedSideResources) {
    record.disposed = true;
    for (const key of record.frames) this.frames.delete(key);
    for (const img of record.atlasImages) img.src = "";
    for (const bg of record.backgrounds) this.releaseBackground(bg);
    if (record.windImages.length) {
      for (const img of record.windImages) img.src = "";
      if (this.windImages === record.windImages) this.windImages = [];
    }
    if (record.mod && record.mod.dispose) record.mod.dispose();
    for (const img of record.fxImages) img.src = "";
    record.frames = [];
    record.atlasImages = [];
    record.backgrounds = [];
    record.windImages = [];
    record.fxImages = [];
  }

  /** Loads a side chapter's atlas, backgrounds and loose sprites from its package (core/sideChapters.ts). */
  loadSide(chapter: SideChapter, timeout: number, mod?: SideModule) {
    let load = this.sideLoads.get(chapter);
    if (load) return load;
    const { root, art } = sideChapter(chapter);
    const record: LoadedSideResources = {
      frames: [],
      atlasImages: [],
      backgrounds: [],
      windImages: [],
      fxImages: [],
      mod,
      disposed: false,
    };
    this.sideResources.set(chapter, record);
    load = Promise.resolve().then(async () => {
      const fs = platform.getFileSystemManager();
      const atlases: Atlas[] = [];
      if (art.atlas) {
        const atlas: Atlas = JSON.parse(fs.readFileSync(`${root}/${art.atlas}.json`, "utf8"));
        if (art.requiredFrames && !art.requiredFrames.every(f => atlas.frames && atlas.frames[f] && atlas.frames[f].rect)) throw new Error(`外传 ${chapter} 图集不完整`);
        atlases.push(atlas);
      }
      if (art.looseSprites) atlases.push(...art.looseSprites.map(({ image: im, name, frame }): Atlas => ({ image: im, frames: { [name]: frame } })));
      const wind = art.windImages;
      const [, , loadedAtlases] = await Promise.all([
        wind
          ? Promise.all(wind.map(name => image(`${root}/${name}.png`, timeout))).then(images => {
            record.windImages = images;
            if (!record.disposed) this.windImages = images;
          })
          : undefined,
        Promise.all(art.backgrounds.map(async ([key, file]) => {
          const bg = key as Background;
          const img = await image(`${root}/${file}`, timeout);
          if (record.disposed) {
            img.src = "";
            return;
          }
          this.backgrounds.set(bg, img);
          record.backgrounds.push(bg);
        })),
        atlases.length ? this.loadAtlases(root, atlases, timeout) : Promise.resolve([]),
      ]);
      for (const item of loadedAtlases) {
        record.frames.push(...item.frames);
        record.atlasImages.push(item.image);
      }
      if (record.disposed) {
        this.disposeSideRecord(record);
        return;
      }
      if (mod && mod.create && art.fxFiles) void this.loadFx(root, art.fxFiles, timeout, mod, record);
    }).catch((error: unknown) => {
      this.sideLoads.delete(chapter);
      if (this.sideResources.get(chapter) === record) this.sideResources.delete(chapter);
      this.disposeSideRecord(record);
      throw error;
    });
    this.sideLoads.set(chapter, load);
    return load;
  }

  releaseSide(chapter: SideChapter) {
    this.sideLoads.delete(chapter);
    const record = this.sideResources.get(chapter);
    if (!record) return;
    this.sideResources.delete(chapter);
    this.disposeSideRecord(record);
  }

  releaseAllSides(keep?: SideChapter) {
    const chapters = new Set<SideChapter>([...this.sideResources.keys(), ...this.sideLoads.keys()]);
    for (const chapter of chapters) {
      if (chapter !== keep) this.releaseSide(chapter);
    }
  }

  loadedSides(): SideChapter[] {
    return [...this.sideResources.keys()];
  }

  handleMemoryWarning(keep: { tone?: Tone; boss?: string; side?: SideChapter } = {}) {
    this.clearTintCaches();
    this.releaseUnusedTones(keep.tone);
    this.releaseAllBosses(keep.boss);
    this.releaseAllSides(keep.side);
  }

  loadSide1(timeout: number) { return this.loadSide(1, timeout); }

  background(ctx: CanvasRenderingContext2D, name: Background, x: number, y: number, w: number, h: number) {
    const img = this.backgrounds.get(name);
    if (img) {
      if (isTone(name)) this.touchTone(name);
      ctx.drawImage(img, x, y, w, h);
      return;
    }
    if (isTone(name)) void this.loadTone(name).catch(() => {});
    const fallback = this.backgrounds.get("morning") || this.backgrounds.get("title");
    if (fallback) ctx.drawImage(fallback, x, y, w, h);
    else {
      ctx.fillStyle = "#c8ebff";
      ctx.fillRect(x, y, w, h);
    }
  }

  sideStoryImage(chapter: SideChapter = 1) {
    return this.backgrounds.get(sideSky(chapter))!;
  }

  cover(ctx: CanvasRenderingContext2D, name: Background, width: number, height: number) {
    const scale = Math.max(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    const w = DESIGN_WIDTH * scale;
    const h = DESIGN_HEIGHT * scale;
    this.background(ctx, name, (width - w) / 2, (height - h) / 2, w, h);
  }

  hasSprite(key: string) {
    return this.frames.has(key) || !!(this.platformSkin && this.platformSkin.has(key));
  }

  spriteMetrics(key: string) {
    const entry = this.frames.get(key);
    if (!entry) return null;
    const { rect, anchor } = entry.frame;
    return { offsetX: rect.w / 2 - anchor.x, offsetY: rect.h / 2 - anchor.y, topY: -anchor.y, width: rect.w, height: rect.h };
  }

  setPlatformSkin(skin: Map<string, { image: HTMLImageElement; frame: Frame }> | null) {
    this.platformSkin = skin;
  }

  hasPlatformSkin() {
    return this.platformSkin !== null;
  }

  private spriteSkin(key: string) {
    const skins = this.appearance.skins;
    if (!skins || key === "player_inv") return undefined;
    const ch = key.startsWith("player_") ? 0 : /^(?:p([1-4])_|(?:ui_char_|cheer_)([0-4])(?:_|$))/.exec(key);
    if (ch === null) return undefined;
    return skins[(ch === 0 ? 0 : Number(ch[1] || ch[2])) as 0 | 1 | 2 | 3 | 4];
  }

  sprite(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, width?: number, height?: number,
         effect: boolean | "gray" | "wet" | Tint = false) {
    const skin = effect ? undefined : this.spriteSkin(key);
    const isAmen = key === "ui_char_4" || key.startsWith("p4_") || key.startsWith("cheer_4_");
    const am = isAmen ? getAmenPack() : null, sp = !isAmen && skin ? getSkinPack() : null;
    const hit = am ? am.resolveFrame(skin ? skin.id : undefined, key)
      : skin && sp && sp.resolveFrame ? sp.resolveFrame(skin.id, key) : null;
    const fk = isAmen ? key.replace("p4_", "player_").replace("_4", "_0") : key;
    const { frame, image: img } = hit || (this.platformSkin && this.platformSkin.get(key)) || this.frames.get(fk)!;
    const { rect, anchor } = frame;
    const w = width !== undefined ? width : rect.w;
    const h = height !== undefined ? height : rect.h * w / rect.w;
    const left = x - anchor.x * w / rect.w;
    const top = y - anchor.y * h / rect.h;
    const color = hit ? undefined : typeof effect === "object" ? effect : skin ? skin.tint : undefined;
    if (hit || (!effect && !color)) {
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, left, top, w, h);
      return;
    }
    const variants = color ? this.colors : effect === "gray" ? this.grays : this.highlights;
    const variantKey = color ? `${key}:${color.join(",")}` : effect === "wet" ? `${key}:wet` : key;
    let variant = variants.get(variantKey);
    if (variant) {
      variants.delete(variantKey);
      variants.set(variantKey, variant);
    } else {
      variant = platform.createCanvas();
      variant.width = rect.w;
      variant.height = rect.h;
      const tint = variant.getContext("2d")!;
      tint.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
      if (effect === "gray" || color) {
        const pixels = tint.getImageData(0, 0, rect.w, rect.h);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const rgba = pixels.data;
          const light = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
          if (color) {
            // Preserve deep navy outlines and bright highlights while recoloring the lit body and its shadow.
            const weight = Math.min(0.82, Math.max(0, (light - 76) / 104)) * (1 - 0.45 * (light / 255) ** 6);
            for (let channel = 0; channel < 3; channel++) {
              rgba[i + channel] = rgba[i + channel] * (1 - weight) + color[channel] * light / 240 * weight;
            }
          } else rgba[i] = rgba[i + 1] = rgba[i + 2] = light;
        }
        tint.putImageData(pixels, 0, 0);
      } else {
        tint.globalCompositeOperation = "source-atop";
        tint.fillStyle = effect === "wet" ? "#3a3f4f" : "rgba(255,255,255,0.48)";
        tint.fillRect(0, 0, rect.w, rect.h);
      }
      variants.set(variantKey, variant);
      if (variants.size > TINT_CACHE_LIMIT) {
        const oldest = variants.keys().next().value;
        if (oldest !== undefined) {
          disposeCanvas(variants.get(oldest));
          variants.delete(oldest);
        }
      }
    }
    ctx.drawImage(variant, left, top, w, h);
    if (skin) {
      const sp = getSkinPack();
      if (sp && sp.drawAccessory) sp.drawAccessory(ctx, key, left, top, w, h, skin.id);
    }
  }

  panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, key = "ui_panel") {
    const { frame, image: img } = this.frames.get(key)!;
    const { rect, slice } = frame;
    const { left, right, top, bottom } = slice!;
    const sx = [0, left, rect.w - right, rect.w];
    const sy = [0, top, rect.h - bottom, rect.h];
    const dx = [0, left, w - right, w];
    const dy = [0, top, h - bottom, h];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.drawImage(img, rect.x + sx[c], rect.y + sy[r], sx[c+1] - sx[c], sy[r+1] - sy[r],
          x + dx[c], y + dy[r], dx[c+1] - dx[c], dy[r+1] - dy[r]);
      }
    }
  }
}
