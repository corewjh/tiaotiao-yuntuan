import { ENDLESS, VIEW } from "./constants.ts";
import { EndlessLayout } from "./endless.ts";
import { LEVELS } from "./levels.ts";
import { createObjects, isEnemy } from "./objects.ts";
import type { World } from "./types.ts";

interface PiecePosition { world: number; bottom: number; top: number }
const enemyByWorld = LEVELS.filter(level => level.stage === 1).map(level => level.enemyType);

export interface EndlessSettlement {
  readonly seed: number;
  readonly score: number;
  readonly height: number;
  readonly medals: number;
}

export function endlessHeight(y: number) {
  return Math.floor(Math.max(0, -y) / ENDLESS.unitsPerMeter);
}

export class EndlessRun {
  readonly seed: number;
  private readonly layout: EndlessLayout;
  private readonly onEndlessDeath?: (result: EndlessSettlement) => void;
  private readonly pieces: PiecePosition[] = [];
  private highestY = 0;
  world = 1;
  result: EndlessSettlement | null = null;

  constructor(seed: number, onEndlessDeath?: (result: EndlessSettlement) => void) {
    this.seed = seed;
    this.layout = new EndlessLayout(seed);
    this.onEndlessDeath = onEndlessDeath;
  }

  sync(world: World) {
    const camera = world.camera;
    const keepUntil = camera + VIEW + ENDLESS.keepBelow;
    this.highestY = Math.min(this.highestY, world.player.y);

    // Reclaim objects independently of their original off-screen collision cutoff.
    const kept = world.objects.filter(obj => {
      if (obj.y <= keepUntil) return true;
      obj.consumed = true; // Releases any curse shots that may still reference it.
      return false;
    });
    world.objects = kept;

    while (this.pieces.length && this.pieces[0].top > keepUntil) this.pieces.shift();
    while (this.pieces.length < ENDLESS.aheadPieces
      || this.pieces[this.pieces.length - ENDLESS.aheadPieces].bottom > camera) {
      const { world: theme, bottom, top, rows } = this.layout.append();
      if (top > keepUntil) continue;
      this.pieces.push({ world: theme, bottom, top });
      kept.push(...createObjects(rows.filter(([, y]) => y <= keepUntil)));
    }
    const center = camera + VIEW / 2;
    this.world = this.pieces.find(piece => piece.top < center && piece.bottom >= center)?.world
      ?? this.pieces[0].world;
    const enemyType = enemyByWorld[this.world - 1];
    for (const obj of kept) {
      if (isEnemy(obj.type)) obj.type = enemyType;
    }
  }

  get height() { return endlessHeight(this.highestY); }

  score(processScore: number) {
    return processScore + this.height * ENDLESS.unitsPerMeter;
  }

  finish(world: Readonly<World>) {
    if (this.result) return;
    this.result = { seed: this.seed, score: this.score(world.score), height: this.height, medals: world.medals };
    this.onEndlessDeath?.(this.result);
  }
}
