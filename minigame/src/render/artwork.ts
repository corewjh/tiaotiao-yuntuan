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
import { platform } from "../platform/wx.ts";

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
type Background = Tone | "title";
const BACKGROUNDS: Background[] = [...TONES, "title"];
const BOSS_PACKAGE = "subpkg_boss";

export function backgroundTone(name: string): Tone {
  return TONES.find(tone => tone === name) ?? "morning";
}

function image(path: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const sprite = platform.createImage();
    sprite.onload = () => resolve(sprite);
    sprite.onerror = () => reject(new Error(`素材加载失败 ${path}`));
    sprite.src = path;
  });
}

export class Artwork {
  private frames = new Map<string, { image: HTMLImageElement; frame: Frame }>();
  private backgrounds = new Map<Background, HTMLImageElement>();
  private highlights = new Map<string, HTMLCanvasElement>();
  private grays = new Map<string, HTMLCanvasElement>();
  private bossLoad: Promise<void> | undefined;

  async load() {
    const backgroundJobs = BACKGROUNDS.map(async name => {
      const file = name === "title" ? "ui_title_bg.jpg" : `bg_${name}_sky.jpg`;
      this.backgrounds.set(name, await image(`assets/${file}`));
    });
    await Promise.all([this.loadAtlases("assets", ATLASES), ...backgroundJobs]);
  }

  private async loadAtlases(directory: string, atlases: readonly Atlas[]) {
    const images = await Promise.all(atlases.map(atlas => image(`${directory}/${atlas.image}`)));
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

  background(ctx: CanvasRenderingContext2D, name: Background, x: number, y: number, w: number, h: number) {
    ctx.drawImage(this.backgrounds.get(name)!, x, y, w, h);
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

  sprite(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, width?: number, height?: number,
         effect: boolean | "gray" = false) {
    const { frame, image: img } = this.frames.get(key)!;
    const { rect, anchor } = frame;
    const w = width ?? rect.w;
    const h = height ?? rect.h * w / rect.w;
    const left = x - anchor.x * w / rect.w;
    const top = y - anchor.y * h / rect.h;
    if (!effect) {
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, left, top, w, h);
      return;
    }
    const variants = effect === "gray" ? this.grays : this.highlights;
    let variant = variants.get(key);
    if (!variant) {
      variant = platform.createCanvas();
      variant.width = rect.w;
      variant.height = rect.h;
      const tint = variant.getContext("2d")!;
      tint.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
      if (effect === "gray") {
        const pixels = tint.getImageData(0, 0, rect.w, rect.h);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const gray = 0.2126 * pixels.data[i] + 0.7152 * pixels.data[i + 1] + 0.0722 * pixels.data[i + 2];
          pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
        }
        tint.putImageData(pixels, 0, 0);
      } else {
        tint.globalCompositeOperation = "source-atop";
        tint.fillStyle = "rgba(255,255,255,0.48)";
        tint.fillRect(0, 0, rect.w, rect.h);
      }
      variants.set(key, variant);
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
