import data from "../../../data/endless_chunks.json" with { type: "json" };
import { ENDLESS, MARKER, OBJECT } from "./constants.ts";
import { objectBox } from "./objects.ts";
import type { LevelRows } from "./types.ts";

type PathPoint = { x: number; y: number };
type Chunk = Readonly<typeof data.chunks[number]>;

const chunksByTier = Array.from({ length: ENDLESS.maxTier }, (_, index) =>
  data.chunks.filter(chunk => chunk.tier === index + 1));
const platformWidth = objectBox(OBJECT.platform).width;
const orbXOffset = Math.floor((platformWidth - objectBox(OBJECT.orb).width) / 2);

export const ENDLESS_START_ROWS: LevelRows = ENDLESS.spawnXs.map(x =>
  [x, 0, OBJECT.platform, x === ENDLESS.spawnX ? MARKER.start : 0]);

export function endlessTier(height: number) {
  return Math.min(ENDLESS.maxTier, Math.floor(Math.max(0, height) / ENDLESS.tierStep) + 1);
}

function seededRandom(seed: number) {
  if (!Number.isSafeInteger(seed)) throw new RangeError("Endless seed must be a safe integer");
  // Mulberry32, mixing in the high bits of seeds larger than 32 bits.
  let state = (seed ^ Math.trunc(seed / 2 ** 32)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

export interface EndlessPiece {
  readonly world: number;
  readonly tier: number;
  readonly chunk: number;
  readonly bottom: number;
  readonly top: number;
  readonly path: readonly PathPoint[];
  readonly bridge: PathPoint | null;
  readonly rows: LevelRows;
}

/** Incremental layout, retaining only the last route and the random state. */
export class EndlessLayout {
  private readonly random: () => number;
  private previousChunk: Chunk | null = null;
  private previousPath: readonly PathPoint[] = [{ x: ENDLESS.spawnX, y: 0 }];
  private top = 0;
  private nextOrbHeight: number = ENDLESS.orbInterval;

  constructor(seed: number) {
    this.random = seededRandom(seed);
  }

  append(): EndlessPiece {
    const bottom = this.top;
    const tier = endlessTier(-bottom);
    const choices = chunksByTier[tier - 1].filter(chunk => chunk !== this.previousChunk);
    const chunk = choices[Math.floor(this.random() * choices.length)];
    const top = bottom - chunk.height;
    const path = chunk.path.map(([x, y]) => ({ x, y: top + y }));
    const from = this.previousPath[this.previousPath.length - 1];
    const to = path[0];

    // The generator cuts in an empty row, with each path endpoint at most
    // seamRise away. One platform on that row splits both gaps when needed.
    const bridge = from.y - to.y > ENDLESS.seamRise || Math.abs(from.x - to.x) > ENDLESS.seamRun
      ? { x: Math.round((from.x + to.x) / 2), y: bottom } : null;
    const lowerPath = bridge ? [...this.previousPath, bridge] : this.previousPath;
    const rows = chunk.rows.map(([x, y, type, param]) => [x, top + y, type, param])
      .filter(([x, y, type]) => type !== OBJECT.spike || !lowerPath.some(point =>
        point.y > y && point.y - y <= ENDLESS.spikeClearance &&
        Math.abs(x - point.x) < platformWidth + ENDLESS.spikeHorizontalPadding));
    if (bridge) rows.unshift([bridge.x, bridge.y, OBJECT.platform, 0]);

    if (-top >= this.nextOrbHeight) {
      // Pick the closest route platform whose orb sits inside this piece.
      const targetY = -this.nextOrbHeight;
      const platform = path.filter(point => point.y - ENDLESS.orbOffset >= top)
        .reduce((closest, point) => Math.abs(point.y - ENDLESS.orbOffset - targetY) <
          Math.abs(closest.y - ENDLESS.orbOffset - targetY) ? point : closest);
      rows.push([platform.x + orbXOffset, platform.y - ENDLESS.orbOffset, OBJECT.orb, 0]);
      this.nextOrbHeight += ENDLESS.orbInterval;
    }

    this.top = top;
    this.previousChunk = chunk;
    this.previousPath = path;
    return { world: chunk.world, tier, chunk: data.chunks.indexOf(chunk), bottom, top, path, bridge, rows };
  }
}
