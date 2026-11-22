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
import type { Appearance, Tint } from "../core/shop.ts";
import { platform } from "../platform/wx.ts";
import type { SideChapter } from "../core/sideProgress.ts";
import { SIDE1_ROOT, SIDE2_ROOT, SIDE3_ROOT } from "../platform/side1.ts";
import { FX1_FILES, FX2_FILES } from "../fx/files.ts";
import type { Side1Fx, Side2Fx, SideFxModule } from "../fx/types.ts";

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
const WEATHER_SKIES = ["weather", "weatherSun", "weatherStorm"] as const;
type Background = Tone | "title" | "flip" | "portal" | typeof WEATHER_SKIES[number];
const BACKGROUNDS: Background[] = [...TONES, "title"];
const BOSS_PACKAGE = "subpkg_boss";

export function backgroundTone(name: string): Tone {
  return TONES.find(tone => tone === name) ?? "morning";
}

export function weatherSky(stage: number) { return WEATHER_SKIES[Math.min(stage, 3) - 1]; }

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

export class Artwork {
  windImages: HTMLImageElement[] = [];
  // M3.2b: side-package effects; stay undefined when the textures or fx.js fail to load (the game then draws no extra effect).
  fx1?: Side1Fx;
  fx2?: Side2Fx;
  appearance: Appearance = {};
  private frames = new Map<string, { image: HTMLImageElement; frame: Frame }>();
  private backgrounds = new Map<Background, HTMLImageElement>();
  private highlights = new Map<string, HTMLCanvasElement>();
  private grays = new Map<string, HTMLCanvasElement>();
  private colors = new Map<string, HTMLCanvasElement>();
  private bossLoad: Promise<void> | undefined;
  private sideLoad: Promise<void> | undefined;
  private flipLoad: Promise<void> | undefined;

  async load() {
    const backgroundJobs = BACKGROUNDS.map(async name => {
      const file = name === "title" ? "ui_title_bg.jpg" : `bg_${name}_sky.jpg`;
      this.backgrounds.set(name, await image(`assets/${file}`));
    });
    await Promise.all([this.loadAtlases("assets", ATLASES), ...backgroundJobs]);
  }

  private async loadAtlases(directory: string, atlases: readonly Atlas[], timeout?: number) {
    const images = await Promise.all(atlases.map(atlas => image(`${directory}/${atlas.image}`, timeout)));
    for (const [index, atlas] of atlases.entries()) {
      for (const [name, frame] of Object.entries(atlas.frames)) this.frames.set(name, { image: images[index], frame });
    }
  }

  loadBoss() {
    this.bossLoad ??= new Promise<void>((resolve, reject) => {
      const fail = () => reject(new Error("Boss 分包加载失败"));
      if (platform.loadSubpackage) loadObservedSubpackage({ name: "boss", success: resolve, fail });
      else fail();
    }).then(() => {
      const fs = platform.getFileSystemManager();
      const atlases: Atlas[] = [...BOSS_ORDER, "shared"].map(id =>
        JSON.parse(fs.readFileSync(`${BOSS_PACKAGE}/atlas_boss_${id}.json`, "utf8")));
      return this.loadAtlases(BOSS_PACKAGE, atlases);
    }).catch((error: unknown) => {
      this.bossLoad = undefined;
      throw error;
    });
    return this.bossLoad;
  }

  private loadFx<T>(root: string, files: readonly string[], timeout: number): Promise<T | undefined> {
    return Promise.all(files.map(name => image(`${root}/${name}.png`, timeout))).then(images => {
      const load = typeof require === "function" ? require : undefined;
      return (load?.(`./${root}/fx.js`) as SideFxModule<T> | undefined)?.create(images);
    }).catch(() => undefined);
  }

  loadSide1(timeout: number) {
    this.sideLoad ??= Promise.resolve().then(async () => {
      const fs = platform.getFileSystemManager();
      const atlas: Atlas = JSON.parse(fs.readFileSync(`${SIDE1_ROOT}/atlas_boss_thunder_cloud.json`, "utf8"));
      if (!["idle", "attack", "hurt"].every(pose => atlas.frames?.[`boss_thunder_cloud_${pose}`]?.rect)) {
        throw new Error("外传 Boss 图集不完整");
      }
      await Promise.all([
        Promise.all(["wind_far", "wind_near", "wind_tuft", "wind_leaf_mint", "wind_leaf_gold"]
          .map(name => image(`${SIDE1_ROOT}/${name}.png`, timeout))).then(images => { this.windImages = images; }),
        ...["bg_weather_sky.jpg", "bg_weather_sun.jpg", "bg_weather_storm.jpg"].map(async (file, index) =>
          this.backgrounds.set(WEATHER_SKIES[index], await image(`${SIDE1_ROOT}/${file}`, timeout))),
        this.loadAtlases(SIDE1_ROOT, [atlas, { image: "plat_thin.png", frames: {
          plat_thin: { rect: { x: 0, y: 0, w: 144, h: 56 }, anchor: { x: 72, y: 0 } },
        } }], timeout),
      ]);
      // Not awaited: effects never delay or fail the chapter.
      void this.loadFx<Side1Fx>(SIDE1_ROOT, FX1_FILES, timeout).then(fx => { this.fx1 = fx; });
    }).catch((error: unknown) => {
      this.sideLoad = undefined;
      throw error;
    });
    return this.sideLoad;
  }

  loadSide2(timeout: number) {
    this.flipLoad ??= Promise.resolve().then(async () => {
      const fs = platform.getFileSystemManager();
      const atlas: Atlas = JSON.parse(fs.readFileSync(`${SIDE2_ROOT}/atlas_boss_flip_beast.json`, "utf8"));
      if (!["boss_flip_beast_idle", "boss_flip_beast_attack", "boss_flip_beast_hurt", "boss_shot_flip_cloud_0",
        "plat_flip", "ui_side2_boss_hp_track", "ui_side2_boss_hp_icon", "ui_side2_boss_hp_fill"]
        .every(frame => atlas.frames?.[frame]?.rect)) throw new Error("重力翻转图集不完整");
      await Promise.all([
        this.loadAtlases(SIDE2_ROOT, [atlas], timeout),
        image(`${SIDE2_ROOT}/bg_flip_sky.jpg`, timeout).then(background => { this.backgrounds.set("flip", background); }),
      ]);
      void this.loadFx<Side2Fx>(SIDE2_ROOT, FX2_FILES, timeout).then(fx => { this.fx2 = fx; });
    }).catch((error: unknown) => {
      this.flipLoad = undefined;
      throw error;
    });
    return this.flipLoad;
  }

  private portalLoad?: Promise<void>;
  loadSide3(timeout: number) {
    this.portalLoad ??= Promise.resolve().then(async () => {
      const fs = platform.getFileSystemManager();
      const atlas: Atlas = JSON.parse(fs.readFileSync(`${SIDE3_ROOT}/atlas_boss_ring_beast.json`, "utf8"));
      if (!["boss_ring_beast_idle", "boss_ring_beast_attack", "boss_ring_beast_hurt", "boss_ring_beast_defeat",
        "boss_shot_ring_0", "ui_side3_boss_hp_track", "ui_side3_boss_hp_icon", "ui_side3_boss_hp_fill"]
        .every(frame => atlas.frames?.[frame]?.rect)) throw new Error("传送门图集不完整");
      await Promise.all([
        this.loadAtlases(SIDE3_ROOT, [atlas], timeout),
        image(`${SIDE3_ROOT}/bg_portal_sky.jpg`, timeout).then(bg => { this.backgrounds.set("portal", bg); }),
      ]);
    }).catch((error: unknown) => {
      this.portalLoad = undefined;
      throw error;
    });
    return this.portalLoad;
  }

  background(ctx: CanvasRenderingContext2D, name: Background, x: number, y: number, w: number, h: number) {
    ctx.drawImage(this.backgrounds.get(name)!, x, y, w, h);
  }

  sideStoryImage(chapter: SideChapter = 1) {
    return this.backgrounds.get(chapter === 3 ? "portal" : chapter === 2 ? "flip" : "weatherStorm")!;
  }

  cover(ctx: CanvasRenderingContext2D, name: Background, width: number, height: number) {
    const scale = Math.max(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    const w = DESIGN_WIDTH * scale;
    const h = DESIGN_HEIGHT * scale;
    this.background(ctx, name, (width - w) / 2, (height - h) / 2, w, h);
  }

  hasSprite(key: string) {
    return this.frames.has(key);
  }

  private spriteTint(key: string) {
    if (key === "plat_normal") return this.appearance.cloud?.tint;
    const palette = this.appearance.palette;
    if (!palette || key === "player_inv") return undefined;
    const character = key.startsWith("player_") ? 0 : /^(?:p([1-3])_|(?:ui_char_|cheer_)([0-3])(?:_|$))/.exec(key);
    if (character === null) return undefined;
    const id = character === 0 ? character : Number(character[1] ?? character[2]);
    return palette.character === undefined || palette.character === id ? palette.tint : undefined;
  }

  sprite(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, width?: number, height?: number,
         effect: boolean | "gray" | "wet" | Tint = false) {
    const { frame, image: img } = this.frames.get(key)!;
    const { rect, anchor } = frame;
    const w = width ?? rect.w;
    const h = height ?? rect.h * w / rect.w;
    const left = x - anchor.x * w / rect.w;
    const top = y - anchor.y * h / rect.h;
    const color = typeof effect === "object" ? effect : effect ? undefined : this.spriteTint(key);
    if (!effect && !color) {
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, left, top, w, h);
      return;
    }
    const variants = color ? this.colors : effect === "gray" ? this.grays : this.highlights;
    const variantKey = color ? `${key}:${color.join(",")}` : effect === "wet" ? `${key}:wet` : key;
    let variant = variants.get(variantKey);
    if (!variant) {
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
    }
    ctx.drawImage(variant, left, top, w, h);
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
