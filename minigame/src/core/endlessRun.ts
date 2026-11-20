import { ENDLESS, ENDLESS_CLOUD, ENDLESS_TIERS, LAND_BASE, PERKS, TICK_MS, VIEW } from "./constants.ts";
import { EndlessLayout } from "./endless.ts";
import { effectiveEndlessTier, EndlessGenerator, endlessWorldAtHeight } from "./endlessGen.ts";
import type { GeneratedEndlessPiece } from "./endlessGen.ts";
import { LEVELS } from "./levels.ts";
import { createObjects, isEnemy, objectBox } from "./objects.ts";
import { PerkRun } from "./perks.ts";
import type { PerkId, PerkRunOptions } from "./perks.ts";
import { createRunModifiers } from "./runModifiers.ts";
import type { World } from "./types.ts";

interface PiecePosition { world: number; bottom: number; top: number; route?: GeneratedEndlessPiece["path"] }
interface CloudSea { readonly y: number; readonly previousY: number }
const enemyByWorld = LEVELS.filter(level => level.stage === 1).map(level => level.enemyType);

export interface EndlessSettlement {
  readonly seed: number;
  readonly score: number;
  readonly height: number;
  readonly medals: number;
}

export interface EndlessRunOptions extends PerkRunOptions {
  readonly perks?: boolean;
  readonly runtimeLayout?: boolean;
}

export function endlessHeight(y: number) {
  return Math.floor(Math.max(0, -y) / ENDLESS.unitsPerMeter);
}

export class EndlessRun {
  readonly seed: number;
  private readonly layout: EndlessLayout | EndlessGenerator;
  private readonly onEndlessDeath?: (result: EndlessSettlement) => void;
  private readonly pieces: PiecePosition[] = [];
  private highestY = 0;
  private sea: CloudSea | null = null;
  private announcedTier = 1;
  private tierBannerUntil = 0;
  readonly perks: PerkRun | null;
  world = 1;
  result: EndlessSettlement | null = null;

  constructor(seed: number, onEndlessDeath?: (result: EndlessSettlement) => void, options?: EndlessRunOptions) {
    this.seed = seed;
    this.layout = options?.runtimeLayout ? new EndlessGenerator(seed, enemyByWorld) : new EndlessLayout(seed);
    this.onEndlessDeath = onEndlessDeath;
    this.perks = options?.perks || options?.startingPerk || (options?.rerollTickets ?? 0) > 0
      ? new PerkRun(seed, options) : null;
  }

  sync(world: World) {
    const camera = world.camera;
    const keepUntil = camera + VIEW + ENDLESS.keepBelow;
    this.highestY = Math.min(this.highestY, world.player.y);
    this.perks?.observeHeight(-this.highestY);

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
      const piece = this.layout.append(this.tier);
      const { world: theme, bottom, top, rows } = piece;
      if (top > keepUntil) continue;
      this.pieces.push({ world: theme, bottom, top, route: "tier" in piece ? piece.path : undefined });
      kept.push(...createObjects(rows.filter(([, y]) => y <= keepUntil)));
    }
    const center = camera + VIEW / 2;
    this.world = this.layout instanceof EndlessGenerator ? endlessWorldAtHeight(-center)
      : this.pieces.find(piece => piece.top < center && piece.bottom >= center)?.world ?? this.pieces[0].world;
    const enemyType = enemyByWorld[this.world - 1];
    for (const obj of kept) {
      if (isEnemy(obj.type)) obj.type = enemyType;
    }
  }

  get height() { return endlessHeight(this.highestY); }
  get tier() { return effectiveEndlessTier(this.height, this.perks?.selectedCount ?? 0); }
  get cloudSea() { return this.sea; }

  difficultyBanner(tick: number) {
    return tick < this.tierBannerUntil ? this.announcedTier : null;
  }

  advanceCloudSea(world: Readonly<World>) {
    if (!(this.layout instanceof EndlessGenerator) || world.paused || this.perks?.offers.length) return false;
    const tier = this.tier;
    if (tier > this.announcedTier) {
      this.announcedTier = tier;
      this.tierBannerUntil = world.tick + Math.ceil(ENDLESS_CLOUD.tierBannerMs / TICK_MS);
    }
    if (this.height < ENDLESS_CLOUD.startMeters) return false;

    const limit = world.camera + VIEW + ENDLESS_CLOUD.maxBelowCamera;
    const advanced = this.sea ? this.sea.y - ENDLESS_TIERS[tier - 1].cloudSpeed : limit;
    const y = Math.min(advanced, limit);
    this.sea = { y, previousY: this.sea && advanced <= limit ? this.sea.y : y };
    return world.player.y > y;
  }

  catchAboveCloudSea(world: Readonly<World>) {
    if (!this.sea) return null;
    this.lowerCloudSea(ENDLESS_CLOUD.catcherDrop);
    let nearest: { x: number; y: number } | null = null;
    let bestDistance = Infinity;
    for (const platform of world.objects) {
      if (platform.consumed || platform.vanish > 0 || platform.y - LAND_BASE >= this.sea.y) continue;
      const onRoute = this.pieces.some(piece => piece.route?.some(([x, y, type, param]) =>
        x === platform.startX && y === platform.y && type === platform.type && param === platform.param));
      if (!onRoute) continue;
      const x = platform.x + Math.floor(objectBox(platform.type).width / 2);
      const y = platform.y - LAND_BASE;
      const distance = (x - world.player.x) ** 2 + (y - world.player.y) ** 2;
      if (distance < bestDistance) {
        nearest = { x, y };
        bestDistance = distance;
      }
    }
    return nearest;
  }

  /** Reserved for the ad revival flow in M2.9. */
  lowerCloudSeaForRevive() {
    this.lowerCloudSea(ENDLESS_CLOUD.reviveDrop);
  }

  private lowerCloudSea(distance: number) {
    if (!this.sea) return;
    const y = this.sea.y + distance;
    this.sea = { y, previousY: y };
  }

  score(processScore: number) {
    return processScore + this.height * ENDLESS.unitsPerMeter;
  }

  choosePerk(world: World, id: PerkId) {
    if (world.endless !== this || !this.perks?.choose(id)) return false;
    if (id === "allIn") world.medals = 0;
    if (id === "fbStars") world.medals += PERKS.cards.fbStars.values[0];
    if (id === "fbScore") world.score += PERKS.cards.fbScore.values[0];
    world.modifiers = createRunModifiers(this.perks);
    return true;
  }

  finish(world: Readonly<World>) {
    if (this.result) return;
    // Every base score is a multiple of 10, so the final multiplier should yield an integer.
    const baseScore = this.score(world.score);
    const scale = world.modifiers.finalScoreScale;
    const score = scale === 1 ? baseScore : Math.round(baseScore * scale);
    this.result = { seed: this.seed, score, height: this.height, medals: world.medals };
    this.onEndlessDeath?.(this.result);
  }
}
