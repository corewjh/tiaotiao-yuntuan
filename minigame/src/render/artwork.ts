import main from "../../assets/atlas_main.json";
import enemies from "../../assets/atlas_enemies.json";
import ui from "../../assets/atlas_ui.json";
import parallax from "../../assets/atlas_parallax.json";
import parallaxM2 from "../../assets/atlas_parallax_m2.json";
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
const ATLASES: Atlas[] = [main, enemies, parallax, parallaxM2, ui];
type Background = Tone | "title";
const BACKGROUNDS: Background[] = [...TONES, "title"];

export function backgroundTone(name: string): Tone {
  return TONES.find(tone => tone === name) ?? "morning";
}

function image(path: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const sprite = platform.createImage();
    sprite.onload = () => resolve(sprite);
    sprite.onerror = () => reject(new Error(`素材加载失败 ${path}`));
    sprite.src = `assets/${path}`;
  });
}

export class Artwork {
  private frames = new Map<string, { image: HTMLImageElement; frame: Frame }>();
  private backgrounds = new Map<Background, HTMLImageElement>();

  async load() {
    const atlasJobs = ATLASES.map(async atlas => {
      const img = await image(atlas.image);
      for (const [name, frame] of Object.entries(atlas.frames)) this.frames.set(name, { image: img, frame });
    });
    const backgroundJobs = BACKGROUNDS.map(async name => {
      const file = name === "title" ? "ui_title_bg.jpg" : `bg_${name}_sky.jpg`;
      this.backgrounds.set(name, await image(file));
    });
    await Promise.all([...atlasJobs, ...backgroundJobs]);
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

  sprite(ctx: CanvasRenderingContext2D, key: string, x: number, y: number, width?: number, height?: number) {
    const { frame, image: img } = this.frames.get(key)!;
    const { rect, anchor } = frame;
    const w = width ?? rect.w;
    const h = height ?? rect.h * w / rect.w;
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h,
      x - anchor.x * w / rect.w, y - anchor.y * h / rect.h, w, h);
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
