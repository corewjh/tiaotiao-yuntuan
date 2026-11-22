// M3.2b: offline generator for the side-chapter effect textures (no ImageGen, no randomness).
// Run: node tools/gen_fx_textures.ts   (writes minigame/subpkg_side1 and minigame/subpkg_side2)
// Palette follows art/style/icon_1024.png: soft rounded shapes, deep navy and light indigo.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

type Rgb = readonly [number, number, number];
// Per-pixel shader: u, v in 0..1 (cell centre) -> alpha 0..1.
type Shader = (u: number, v: number, w: number, h: number) => number;
interface Texture { file: string; w: number; h: number; color: Rgb; alpha: Shader }

const INDIGO: Rgb = [150, 164, 255];
const PALE: Rgb = [226, 233, 255];
const DEEP_INDIGO: Rgb = [98, 110, 226];
const WARM: Rgb = [255, 232, 150];
const COOL: Rgb = [214, 240, 255];

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const radial = (u: number, v: number) => Math.hypot(u - 0.5, v - 0.5) * 2;

const glow: Shader = (u, v) => (1 - smooth(radial(u, v))) ** 1.6;
// Vertical streak: pointed head at the top (v = 0), soft tail towards the bottom.
const streak: Shader = (u, v) => {
  const width = 0.15 + 0.85 * smooth(v * 4) * (1 - 0.55 * v);
  const across = 1 - smooth(Math.abs(u - 0.5) * 2 / width);
  return across * (1 - smooth(v)) ** 0.8;
};
const ring: Shader = (u, v) => {
  const d = radial(u, v);
  return smooth(1 - Math.abs(d - 0.78) / 0.16) * 0.95 + smooth(1 - Math.abs(d - 0.7) / 0.3) * 0.18;
};
const edge: Shader = (_u, v) => (1 - smooth(v)) ** 1.4;
// Soft rounded chevron pointing down.
const chevron: Shader = (u, v) => {
  const centre = 0.18 + 0.52 * (1 - Math.abs(u - 0.5) * 2);
  const distance = Math.abs(v - centre);
  return smooth(1 - distance / 0.2) * smooth((1 - Math.abs(u - 0.5) * 2) * 6 + 0.6);
};
const ellipse: Shader = (u, v) => (1 - smooth(Math.hypot((u - 0.5) * 2, (v - 0.5) * 2.2))) ** 1.3;
// Four-point sparkle.
const spark: Shader = (u, v) => {
  const x = Math.abs(u - 0.5) * 2, y = Math.abs(v - 0.5) * 2;
  const arms = Math.max(1 - smooth(x / 0.14 + y / 1.0), 1 - smooth(y / 0.14 + x / 1.0));
  return clamp(arms * 1.15 + (1 - smooth(Math.hypot(x, y) / 0.34)) * 0.7);
};
// Splash crown: three small arcs of droplets above a flat ripple.
const splash: Shader = (u, v) => {
  const x = (u - 0.5) * 2, y = 1 - v;
  const ripple = (1 - smooth(Math.abs(y - 0.12) / 0.1)) * (1 - smooth(Math.abs(x) / 0.95));
  let drops = 0;
  for (const dx of [-0.62, -0.3, 0, 0.3, 0.62]) {
    const top = 0.78 - Math.abs(dx) * 0.62;
    drops = Math.max(drops, 1 - smooth(Math.hypot((x - dx) / 0.1, (y - top) / 0.16)));
  }
  return clamp(ripple * 0.8 + drops);
};

const TEXTURES = {
  side2: [
    { file: "fx_flip_ring.png", w: 160, h: 160, color: INDIGO, alpha: ring },
    { file: "fx_flip_mote.png", w: 32, h: 32, color: PALE, alpha: glow },
    { file: "fx_flip_streak.png", w: 12, h: 96, color: INDIGO, alpha: streak },
    { file: "fx_flip_edge.png", w: 8, h: 128, color: DEEP_INDIGO, alpha: edge },
    { file: "fx_flip_chevron.png", w: 96, h: 48, color: PALE, alpha: chevron },
    { file: "fx_flip_glow.png", w: 192, h: 96, color: INDIGO, alpha: ellipse },
  ],
  side1: [
    { file: "fx1_rain_far.png", w: 8, h: 64, color: [118, 155, 201], alpha: streak },
    { file: "fx1_rain_near.png", w: 12, h: 96, color: [210, 239, 255], alpha: streak },
    { file: "fx1_splash.png", w: 64, h: 32, color: [229, 247, 255], alpha: splash },
    { file: "fx1_glow_warm.png", w: 128, h: 128, color: WARM, alpha: glow },
    { file: "fx1_glow_cool.png", w: 128, h: 128, color: COOL, alpha: glow },
    { file: "fx1_spark.png", w: 32, h: 32, color: [255, 245, 190], alpha: spark },
  ],
} satisfies Record<string, Texture[]>;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Buffer) {
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

export function encode(texture: Texture) {
  const { w, h, color, alpha } = texture;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const a = Math.round(255 * clamp(alpha((x + 0.5) / w, (y + 0.5) / h, w, h)));
      const at = row + 1 + x * 4;
      raw[at] = color[0]; raw[at + 1] = color[1]; raw[at + 2] = color[2]; raw[at + 3] = a;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

if (import.meta.main) {
  for (const [side, list] of Object.entries(TEXTURES)) {
    const directory = new URL(`../minigame/subpkg_${side}/`, import.meta.url);
    mkdirSync(directory, { recursive: true });
    let total = 0;
    for (const texture of list as Texture[]) {
      const png = encode(texture);
      writeFileSync(new URL(texture.file, directory), png);
      total += png.length;
      console.log(`${side}/${texture.file} ${texture.w}x${texture.h} ${png.length} B`);
    }
    console.log(`${side} total ${total} B`);
  }
}
export { TEXTURES };
