// M3.3b-E: offline generator for the Side 3 (portal) effect textures. No ImageGen, no randomness.
// Run: node tools/gen_side3_fx.ts   (writes minigame/subpkg_side3/fx3_*.png)
// Style follows art/style/icon_1024.png and the side-3 sky: soft, rounded, pastel glow on a purple-teal night,
// using the three portal colours (PORTAL.colors) with white cores and a deep-navy shadow.
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

type Rgb = readonly [number, number, number];
type Rgba = readonly [number, number, number, number];
/** Per-pixel shader: x, y in -1..1 (cell centre), returns straight (non-premultiplied) RGBA 0..1 / 0..255. */
type Shader = (x: number, y: number) => Rgba;
export interface Side3Texture { readonly file: string; readonly w: number; readonly h: number; readonly shader: Shader }

// PORTAL.colors in side3/portal.ts: cyan, pink, yellow.
export const PORTAL_RGB: readonly Rgb[] = [[61, 224, 212], [255, 119, 200], [255, 212, 71]];
const WHITE: Rgb = [255, 255, 255];
const PALE: Rgb = [236, 240, 255];
const NAVY: Rgb = [43, 47, 107];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * clamp(t)) as unknown as Rgb;
const rgba = (c: Rgb, a: number): Rgba => [c[0], c[1], c[2], clamp(a)];

/** Three soft spiral arms around a bright core; fades out before the cell edge so nothing is clipped. */
const swirl = (color: Rgb): Shader => (x, y) => {
  const r = Math.hypot(x, y);
  const theta = Math.atan2(y, x);
  const arm = (Math.cos(3 * theta + 7.5 * r) + 1) / 2;
  const band = smooth((r - 0.08) / 0.18) * (1 - smooth((r - 0.62) / 0.3));
  const core = (1 - smooth(r / 0.34)) * 0.75;
  const a = Math.max(arm ** 2.2 * band, core);
  const c = mix(mix(WHITE, color, smooth(r / 0.42)), mix(color, NAVY, 0.25), smooth((r - 0.55) / 0.35));
  return rgba(c, a);
};

const halo = (color: Rgb): Shader => (x, y) => {
  const r = Math.hypot(x, y);
  return rgba(mix(WHITE, color, smooth(r / 0.45)), (1 - smooth(r)) ** 1.8 * 0.9);
};

/** Thin ring with a white inner rim and a soft outer bloom. */
const ring = (color: Rgb): Shader => (x, y) => {
  const r = Math.hypot(x, y);
  const line = smooth(1 - Math.abs(r - 0.78) / 0.1);
  const bloom = smooth(1 - Math.abs(r - 0.78) / 0.24) * 0.3;
  return rgba(mix(WHITE, color, smooth((r - 0.7) / 0.12)), Math.max(line, bloom) * (1 - smooth((r - 0.95) / 0.05)));
};

/** Rounded chevron pointing up, white along its spine. */
const arrow = (color: Rgb): Shader => (x, y) => {
  const spine = -0.5 + 0.95 * Math.abs(x);
  const distance = Math.abs(y - spine);
  const body = smooth(1 - distance / 0.3) * (1 - smooth((Math.abs(x) - 0.62) / 0.2));
  const glow = smooth(1 - distance / 0.6) * 0.25 * (1 - smooth((Math.abs(x) - 0.7) / 0.25));
  const edge = (1 - smooth((Math.abs(y) - 0.84) / 0.14)) * (1 - smooth((Math.abs(x) - 0.84) / 0.14));
  return rgba(mix(WHITE, color, smooth(distance / 0.2)), Math.max(body, glow) * edge);
};

const mote: Shader = (x, y) => {
  const r = Math.hypot(x, y);
  return rgba(mix(WHITE, PALE, r), (1 - smooth(r)) ** 1.4);
};

/** Four-point star like the sparkles painted into bg_portal_sky.jpg. */
const spark: Shader = (x, y) => {
  const ax = Math.abs(x), ay = Math.abs(y);
  const arms = Math.max(1 - smooth(ax / 0.12 + ay), 1 - smooth(ay / 0.12 + ax));
  return rgba(WHITE, clamp(arms * 1.15 + (1 - smooth(Math.hypot(ax, ay) / 0.32)) * 0.6));
};

/** Vertical streak: bright head at the top, soft tail towards the bottom. */
const streak: Shader = (x, y) => {
  const v = (y + 1) / 2;
  const width = 0.25 + 0.75 * smooth(v * 4) * (1 - 0.5 * v);
  return rgba(PALE, (1 - smooth(Math.abs(x) / width)) * (1 - smooth(v)) ** 0.8 * smooth(v * 10));
};

/** Soft navy ellipse for the Boss door-shadow telegraph. */
const shadow: Shader = (x, y) => rgba(NAVY, (1 - smooth(Math.hypot(x, y * 1.05))) ** 1.2 * 0.85);

const per = (name: string, size: number, make: (color: Rgb) => Shader): Side3Texture[] =>
  PORTAL_RGB.map((color, index) => ({ file: `fx3_${name}_${index}.png`, w: size, h: size, shader: make(color) }));

export const SIDE3_TEXTURES: readonly Side3Texture[] = [
  ...per("swirl", 128, swirl),
  ...per("halo", 96, halo),
  ...per("ring", 96, ring),
  ...per("arrow", 48, arrow),
  { file: "fx3_mote.png", w: 24, h: 24, shader: mote },
  { file: "fx3_spark.png", w: 32, h: 32, shader: spark },
  { file: "fx3_streak.png", w: 16, h: 64, shader: streak },
  { file: "fx3_shadow.png", w: 128, h: 48, shader: shadow },
];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes: Buffer) {
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Raw RGBA rows (filter byte 0) — also what the test compares, since zlib bytes differ between Node builds. */
export function pixelRows(texture: Side3Texture) {
  const { w, h, shader } = texture;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = shader(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1);
      const alpha = Math.round(255 * a);
      const at = row + 1 + x * 4;
      // Fully transparent pixels store black so the PNG compresses well and no colour bleeds when scaled.
      raw[at] = alpha ? Math.round(r) : 0; raw[at + 1] = alpha ? Math.round(g) : 0; raw[at + 2] = alpha ? Math.round(b) : 0;
      raw[at + 3] = alpha;
    }
  }
  return raw;
}

export function encodeSide3(texture: Side3Texture) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(texture.w, 0);
  header.writeUInt32BE(texture.h, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixelRows(texture), { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

if (import.meta.main) {
  let total = 0;
  for (const texture of SIDE3_TEXTURES) {
    const png = encodeSide3(texture);
    writeFileSync(new URL(`../minigame/subpkg_side3/${texture.file}`, import.meta.url), png);
    total += png.length;
    console.log(`subpkg_side3/${texture.file} ${texture.w}x${texture.h} ${png.length} B`);
  }
  console.log(`total ${total} B`);
}
