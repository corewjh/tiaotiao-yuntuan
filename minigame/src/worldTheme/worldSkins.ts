// M3.10 Block 81: World platform skin loader bundled into subpkg_worlds/game.js.
import { WORLD_PLATFORMS } from "./constants.ts";

export interface PlatformFrame {
  readonly rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
}

export type PlatformSkinMap = Map<string, { image: HTMLImageElement; frame: PlatformFrame }>;

export interface WorldSkinHost {
  createImage(): HTMLImageElement;
  readFileSync(path: string, encoding: "utf8"): string;
}

export interface WorldSkinLoader {
  loadWorld(world: number): Promise<PlatformSkinMap | null>;
  release(): void;
  activeWorld(): number | null;
}

interface RawAtlas {
  image: string;
  frames: Record<string, PlatformFrame>;
}

const ENEMY_TYPES = [10, 11, 12, 13, 14, 15, 16] as const;

export function createWorldSkins(host: WorldSkinHost): WorldSkinLoader {
  let currentWorld: number | null = null;
  let currentImg: HTMLImageElement | null = null;
  let currentEnemyImg: HTMLImageElement | null = null;
  let currentMap: PlatformSkinMap | null = null;
  let gen = 0;

  function dropCurrent() {
    if (currentImg) currentImg.src = "";
    if (currentEnemyImg) currentEnemyImg.src = "";
    currentImg = null;
    currentEnemyImg = null;
    currentMap = null;
    currentWorld = null;
  }

  function loadImg(src: string): Promise<HTMLImageElement | null> {
    return new Promise<HTMLImageElement | null>(resolve => {
      const sprite = host.createImage();
      sprite.onload = () => resolve(sprite);
      sprite.onerror = () => resolve(null);
      sprite.src = src;
    });
  }

  return {
    activeWorld() { return currentWorld; },
    release() {
      gen++;
      dropCurrent();
    },
    async loadWorld(world: number): Promise<PlatformSkinMap | null> {
      if (!Number.isInteger(world) || world < 1 || world > WORLD_PLATFORMS.worldCount) return null;
      if (currentWorld === world && currentMap) return currentMap;
      const token = ++gen;
      try {
        const root = WORLD_PLATFORMS.subpackageRoot;
        const atlas = JSON.parse(host.readFileSync(`${root}/atlas_world_${world}.json`, "utf8")) as RawAtlas;
        if (!atlas?.image || !atlas.frames) return null;
        for (const name of WORLD_PLATFORMS.frameNames) {
          const f = atlas.frames[name];
          if (!f?.rect || f.rect.w !== WORLD_PLATFORMS.frameWidth || f.rect.h !== WORLD_PLATFORMS.frameHeight) return null;
        }
        let enemyAtlas: RawAtlas | null = null;
        try {
          const parsed = JSON.parse(host.readFileSync(`${root}/atlas_enemy_w${world}.json`, "utf8")) as RawAtlas;
          if (parsed?.image && parsed.frames?.enemy_0 && parsed.frames?.enemy_1 && parsed.frames?.enemy_hit) {
            enemyAtlas = parsed;
          }
        } catch {}

        const [img, enemyImg] = await Promise.all([
          loadImg(`${root}/${atlas.image}`),
          enemyAtlas ? loadImg(`${root}/${enemyAtlas.image}`) : Promise.resolve(null),
        ]);
        if (!img) { if (enemyImg) enemyImg.src = ""; return null; }
        if (token !== gen) { img.src = ""; if (enemyImg) enemyImg.src = ""; return null; }
        dropCurrent();
        const map: PlatformSkinMap = new Map();
        for (const name of WORLD_PLATFORMS.frameNames) map.set(name, { image: img, frame: atlas.frames[name] });
        if (enemyAtlas && enemyImg) {
          for (const t of ENEMY_TYPES) {
            map.set(`enemy${t}_0`, { image: enemyImg, frame: enemyAtlas.frames.enemy_0 });
            map.set(`enemy${t}_1`, { image: enemyImg, frame: enemyAtlas.frames.enemy_1 });
            map.set(`enemy${t}_hit`, { image: enemyImg, frame: enemyAtlas.frames.enemy_hit });
          }
        }
        currentWorld = world;
        currentImg = img;
        currentEnemyImg = enemyImg;
        currentMap = map;
        return map;
      } catch {
        return null;
      }
    },
  };
}
