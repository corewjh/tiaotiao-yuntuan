#!/usr/bin/env node
/** M2.13 §4: Computes exact decoded RGBA image memory (width * height * 4) per scene state. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { BOSS_ORDER } from "../minigame/src/core/boss/animation.ts";
import { SIDE_CHAPTER_DEFS, sideChapter } from "../minigame/src/core/sideChapters.ts";

const ROOT = new URL("../minigame/", import.meta.url);
const MAIN_ATLASES = [
  "assets/atlas_main.png",
  "assets/atlas_enemies.png",
  "assets/atlas_parallax.png",
  "assets/atlas_parallax_m2.png",
  "assets/atlas_ui.png",
  "assets/atlas_chars.png",
  "assets/atlas_fx.png",
  "assets/atlas_perks.png",
] as const;

const PARALLAX_ATLASES = [
  "assets/atlas_parallax.png",
  "assets/atlas_parallax_m2.png",
] as const;

const STARTUP_SKIES = [
  "assets/ui_title_bg.jpg",
  "assets/bg_morning_sky.jpg",
] as const;

export const STARTUP_LIMIT_BYTES = 46 * 1024 * 1024;

export interface ImageEntry {
  readonly path: string;
  readonly width: number;
  readonly height: number;
  readonly decodedBytes: number;
}

export function imageDimensions(buf: Buffer, label: string): { width: number; height: number } {
  // PNG: signature 89 50 4E 47, IHDR width at offset 16, height at offset 20 (big-endian uint32).
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // JPEG: scan SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15 markers.
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 3 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      while (i < buf.length && buf[i] === 0xff) i++;
      if (i >= buf.length) break;
      const marker = buf[i++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker >= 0xd0 && marker <= 0xd7) continue;
      if (i + 1 >= buf.length) break;
      const segLen = buf.readUInt16BE(i);
      const isSof = (marker >= 0xc0 && marker <= 0xc3)
        || (marker >= 0xc5 && marker <= 0xc7)
        || (marker >= 0xc9 && marker <= 0xcb)
        || (marker >= 0xcd && marker <= 0xcf);
      if (isSof && i + 6 < buf.length) {
        return { height: buf.readUInt16BE(i + 3), width: buf.readUInt16BE(i + 5) };
      }
      i += segLen;
    }
  }
  throw new Error(`Unsupported image header: ${label}`);
}

function measure(relPath: string): ImageEntry {
  const buf = readFileSync(new URL(relPath, ROOT));
  const { width, height } = imageDimensions(buf, relPath);
  return { path: relPath, width, height, decodedBytes: width * height * 4 };
}

const sum = (entries: readonly ImageEntry[]) => entries.reduce((acc, e) => acc + e.decodedBytes, 0);

export function computeMemoryReport() {
  const mainAtlases = MAIN_ATLASES.map(measure);
  const parallaxAtlases = PARALLAX_ATLASES.map(measure);
  const startupSkies = STARTUP_SKIES.map(measure);
  const extraTone = measure("assets/bg_day_sky.jpg");
  const bossShared = measure("subpkg_boss/atlas_boss_shared.png");
  const bosses = BOSS_ORDER.map(id => ({ id, entry: measure(`subpkg_boss/atlas_boss_${id}.png`) }));
  const largestBoss = bosses.reduce((best, cur) => cur.entry.decodedBytes > best.entry.decodedBytes ? cur : best);
  const smallestBoss = bosses.reduce((best, cur) => cur.entry.decodedBytes < best.entry.decodedBytes ? cur : best);

  const startupBytes = sum(mainAtlases) + sum(startupSkies);
  const normalStageBytes = startupBytes + extraTone.decodedBytes; // max 2 tones + title
  const bossStageMaxBytes = normalStageBytes + bossShared.decodedBytes + largestBoss.entry.decodedBytes;
  const bossStageMinBytes = normalStageBytes + bossShared.decodedBytes + smallestBoss.entry.decodedBytes;

  const sides = SIDE_CHAPTER_DEFS.flatMap(raw => {
    const def = sideChapter(raw.chapter);
    const files: string[] = [
      ...(def.art.atlas ? [`${def.root}/${def.art.atlas}.png`] : []),
      ...def.art.backgrounds.map(([, file]) => `${def.root}/${file}`),
      ...(def.art.looseSprites ?? []).map(item => `${def.root}/${item.image}`),
      ...(def.art.windImages ?? []).map(name => `${def.root}/${name}.png`),
      ...(def.art.fxFiles ?? []).map(name => `${def.root}/${name}.png`),
    ];
    if (!files.length) return [];
    const entries = files.map(measure);
    const chapterBytes = sum(entries);
    return [{
      chapter: def.chapter,
      title: def.title,
      files: entries,
      chapterBytes,
      totalBytes: startupBytes + chapterBytes,
    }];
  });

  return {
    startup: { bytes: startupBytes, atlases: mainAtlases, skies: startupSkies },
    parallax: { bytes: sum(parallaxAtlases), entries: parallaxAtlases },
    normalStage: { bytes: normalStageBytes, extraTone },
    bossStage: {
      shared: bossShared,
      bosses,
      minBytes: bossStageMinBytes,
      maxBytes: bossStageMaxBytes,
      largestBoss: largestBoss.id,
      smallestBoss: smallestBoss.id,
    },
    sides,
  };
}

const fmtMiB = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(2)} MiB (${bytes.toLocaleString("en-US")} B)`;

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const r = computeMemoryReport();
  console.log("=== M2.13 Decoded RGBA Image Memory Report ===");
  console.log(`Startup (8 main atlases + title + morning): ${fmtMiB(r.startup.bytes)}  [limit <= 46.00 MiB]`);
  console.log(`  of which parallax atlases (2x 1536x2048): ${fmtMiB(r.parallax.bytes)}`);
  console.log(`Normal stage peak (Startup + 2nd tone):     ${fmtMiB(r.normalStage.bytes)}`);
  console.log(`Boss stage peak (min ${r.bossStage.smallestBoss} .. max ${r.bossStage.largestBoss} + shared):`);
  console.log(`  min: ${fmtMiB(r.bossStage.minBytes)}`);
  console.log(`  max: ${fmtMiB(r.bossStage.maxBytes)}`);
  for (const s of r.sides) {
    console.log(`Side ${s.chapter} (${s.title}): +${fmtMiB(s.chapterBytes)} -> total ${fmtMiB(s.totalBytes)}`);
  }
}
