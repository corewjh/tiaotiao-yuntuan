import { ENDLESS, ENDLESS_GEN as GEN, ENDLESS_TIERS, OBJECT, VIEW } from "./constants.ts";
import { objectBox } from "./objects.ts";
import { seededRandom } from "./seededRandom.ts";

type Row = readonly [x: number, y: number, type: number, param: number];
type Tier = typeof ENDLESS_TIERS[number];
type Special = "boost" | "spring" | "double";
type Leg = { kind: Special | "normal"; gap: number };
type Budget = Record<Special | "enemy" | "score", number>;

const SPECIALS = ["boost", "spring", "double"] as const;
const STREAM_SALT = 0x636c696d; // Separate from layout and perk draws.
const WIDTH = objectBox(OBJECT.platform).width;
const MAX_X = VIEW - WIDTH;
const BOOST_WIDTH = objectBox(OBJECT.boost).width;
const MEDAL_MAX_X = VIEW - objectBox(OBJECT.medal).width;
const ORB_X_OFFSET = Math.floor((WIDTH - objectBox(OBJECT.orb).width) / 2);
export const ENDLESS_ROUTE_START: Row = [ENDLESS.spawnX, 0, OBJECT.platform, 0];

export interface GeneratedEndlessPiece {
  readonly tier: number;
  readonly world: number;
  readonly bottom: number;
  readonly top: number;
  readonly path: readonly Row[];
  readonly rows: readonly Row[];
  readonly attempts: number;
  readonly fallback: boolean;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function effectiveEndlessTier(heightMeters: number, chosenCards: number) {
  return Math.min(ENDLESS_TIERS.length, 1 + Math.floor(heightMeters / GEN.heightPerTier)
    + Math.floor(chosenCards / GEN.cardsPerTier));
}

export function endlessWorldAtHeight(height: number) {
  return 1 + Math.floor(Math.max(0, height) / ENDLESS.worldStep) % ENDLESS.worldCount;
}

function patrolRange([x, , type, param]: Row) {
  const end = type === OBJECT.platform && param > 0 ? param : x;
  return [Math.min(x, end), Math.max(x, end)] as const;
}

function horizontalGap(a: Row, b: Row) {
  const [aLeft, aRight] = patrolRange(a);
  const [bLeft, bRight] = patrolRange(b);
  return Math.max(aRight - bLeft, bRight - aLeft);
}

function blocksRoute(spike: Row, route: readonly Row[]) {
  const [x, y] = spike;
  const margin = WIDTH + ENDLESS.spikeHorizontalPadding;
  return route.some(point => {
    const [left, right] = patrolRange(point);
    return point[1] > y && point[1] - y <= ENDLESS.spikeClearance && x > left - margin && x < right + margin;
  });
}

/** The design_climb checker adapted to seams, patrol endpoints, and explicit boost rings. */
export function checkEndlessPiece(piece: GeneratedEndlessPiece, previousPath: readonly Row[]): string[] {
  const errors: string[] = [];
  const previous = previousPath[previousPath.length - 1];
  const height = piece.bottom - piece.top;
  if (height < GEN.pieceHeight[0] || height > GEN.pieceHeight[1]) errors.push(`piece height ${height}`);
  if (!previous || previous[1] !== piece.bottom || piece.path[piece.path.length - 1]?.[1] !== piece.top) {
    errors.push("route does not meet both piece boundaries");
    return errors;
  }
  const route = [previous, ...piece.path];
  const boosts = piece.rows.filter(row => row[2] === OBJECT.boost);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const gap = a[1] - b[1];
    const center = a[0] + WIDTH / 2;
    const ring = boosts.some(([x, y]) => y === a[1] - GEN.boostOffset && center >= x && center <= x + BOOST_WIDTH);
    const limit = i === 1 ? ENDLESS.seamRise : a[2] === OBJECT.spring ? GEN.jumpLimit.spring
      : ring ? GEN.jumpLimit.boost : ENDLESS.seamRise;
    if (gap <= 0 || gap > limit) errors.push(`vertical gap ${gap} at ${b[1]}`);
    const distance = horizontalGap(a, b);
    if (distance > ENDLESS.seamRun) errors.push(`horizontal gap ${distance} at ${b[1]}`);
    if (b[2] > OBJECT.spring || b[2] === OBJECT.spike || !piece.rows.some(row => row.every((value, field) => value === b[field]))) {
      errors.push(`missing route platform at ${b[1]}`);
    }
  }
  for (const row of piece.rows) {
    if (row[1] < piece.top || row[1] >= piece.bottom) errors.push(`row outside piece at ${row[1]}`);
    if (row[2] === OBJECT.spike && blocksRoute(row, [...previousPath, ...piece.path])) {
      errors.push(`spike obstructs the route at ${row[1]}`);
    }
  }
  return errors;
}

/** Each accepted piece commits its seed draws, route endpoint, and rate budgets. */
export class EndlessGenerator {
  private readonly random: () => number;
  private readonly enemyByWorld: readonly number[];
  private top = 0;
  private previousPath: readonly Row[] = [ENDLESS_ROUTE_START];
  private budget: Budget = { boost: 0, spring: 0, double: 0, enemy: 0, score: 0 };
  private lastOrbHeight = 0;

  constructor(seed: number, enemyByWorld: readonly number[]) {
    this.random = seededRandom(seed, STREAM_SALT);
    this.enemyByWorld = enemyByWorld;
  }

  private get entry() { return this.previousPath[this.previousPath.length - 1]; }

  private integer(low: number, high: number) {
    return low + Math.floor(this.random() * (high - low + 1));
  }

  private shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.integer(0, i);
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  private accrue(height: number, tier: Tier, world: number): Budget {
    return {
      boost: tier.boosts ? this.budget.boost + tier.boosts * height : 0,
      spring: this.budget.spring + tier.springs * height,
      double: tier.doubles ? this.budget.double + tier.doubles * height : 0,
      enemy: this.budget.enemy + tier.enemies * height,
      score: this.budget.score + GEN.scoreRingsByWorld[world - 1] * height,
    };
  }

  private plan(height: number, tier: Tier, budget: Budget) {
    const [min, max] = tier.gap;
    const specials: Leg[] = [];
    let ordinary = height;
    // Pack due specials only when there is enough room for normal rows around them.
    while (true) {
      const due = SPECIALS.filter(kind => budget[kind] >= GEN.rateUnits)
        .sort((a, b) => budget[b] - budget[a]);
      let placed = false;
      for (const kind of due) {
        const gap = kind === "boost" ? GEN.boostGap : kind === "spring"
          ? this.integer(...GEN.springGap) : this.integer(...GEN.doubleGap);
        const left = ordinary - gap;
        const minNormals = 2 * (specials.length + 1);
        if (Math.max(minNormals, Math.ceil(left / max)) > Math.floor(left / min)) continue;
        specials.push({ kind, gap });
        ordinary = left;
        budget[kind] -= GEN.rateUnits;
        placed = true;
        break;
      }
      if (!placed) break;
    }

    const low = Math.max(2 * specials.length, Math.ceil(ordinary / max));
    const high = Math.floor(ordinary / min);
    if (low > high) return [];
    const count = clamp(Math.round(2 * ordinary / (min + max)), low, high);
    const insertion = new Map<number, Leg>();
    let slot = -1;
    for (const [i, leg] of this.shuffle(specials).entries()) {
      slot = this.integer(slot + 2, count - 1 - 2 * (specials.length - i - 1));
      insertion.set(slot, leg);
    }

    const legs: Leg[] = [];
    for (let i = 0; i < count; i++) {
      const special = insertion.get(i);
      if (special) legs.push(special);
      const remaining = count - i - 1;
      const gap = this.integer(Math.max(min, ordinary - remaining * max), Math.min(max, ordinary - remaining * min));
      legs.push({ kind: "normal", gap });
      ordinary -= gap;
    }
    return legs;
  }

  private pathAndBoosts(start: Row, legs: readonly Leg[], tier: Tier) {
    const route: Row[] = [start];
    const boosts: Row[] = [];
    for (const [i, { kind, gap }] of legs.entries()) {
      const [x, y] = route[i];
      const launch = legs[i + 1]?.kind;
      const fixed = i === legs.length - 1 || kind === "boost" || launch === "boost";
      const type = launch === "spring" ? OBJECT.spring : !fixed && kind !== "spring" && this.random() < tier.pathVanish
        ? OBJECT.vanish : OBJECT.platform;
      const nx = this.integer(Math.max(0, x - GEN.pathShift), Math.min(MAX_X, x + GEN.pathShift));
      route.push([nx, y - gap, type, 0]);
      if (kind === "boost") {
        const left = clamp(x - (BOOST_WIDTH - WIDTH) / 2, 0, VIEW - BOOST_WIDTH);
        boosts.push([Math.round(left), y - GEN.boostOffset, OBJECT.boost, 0]);
      }
    }
    for (let i = 1; i < route.length - 1; i++) {
      const [x, y, type] = route[i];
      if (type !== OBJECT.platform || legs[i - 1].kind === "boost" || legs[i].kind === "boost"
        || this.random() >= tier.pathMove) continue;
      const span = this.integer(...GEN.pathPatrol);
      for (const direction of this.shuffle([-1, 1])) {
        const end = x + direction * span;
        if (end <= 0 || end > MAX_X) continue;
        const moving: Row = [x, y, type, end];
        if (horizontalGap(route[i - 1], moving) > ENDLESS.seamRun || horizontalGap(moving, route[i + 1]) > ENDLESS.seamRun) continue;
        route[i] = moving;
        break;
      }
    }
    return { route, boosts };
  }

  private sidePlatforms(row: Row, tier: Tier): Row[] {
    const [left, right] = patrolRange(row);
    const clearance = WIDTH + GEN.sideSpacing;
    const slots: number[] = [];
    for (let x = left - clearance; x >= 0; x -= clearance) slots.push(x);
    for (let x = right + clearance; x <= MAX_X; x += clearance) slots.push(x);
    const count = this.integer(tier.width[0], tier.width[1]) - 1;
    const chosen = this.shuffle(slots).slice(0, count);
    return chosen.map((slot, index) => {
      const others = chosen.filter((_, i) => i !== index);
      const free = (x: number) => (x <= left - clearance || x >= right + clearance)
        && others.every(other => Math.abs(x - other) >= clearance);
      const offset = this.integer(-GEN.sideSpacing, GEN.sideSpacing);
      const x = slot + offset >= 0 && slot + offset <= MAX_X && free(slot + offset) ? slot + offset : slot;
      chosen[index] = x;
      const roll = this.random();
      const type = roll < tier.spike && Math.abs(x - row[0]) > GEN.spikeSideDistance ? OBJECT.spike
        : roll < tier.spike + tier.sideVanish ? OBJECT.vanish : OBJECT.platform;
      const end = x + this.integer(...GEN.sidePatrol);
      const param = type === OBJECT.platform && end <= MAX_X && free(end) && this.random() < tier.sideMove ? end : 0;
      return [x, row[1], type, param];
    });
  }

  private addMedals(rows: Row[], route: readonly Row[], legs: readonly Leg[], boosts: readonly Row[]) {
    let ring = 0;
    for (const [i, { kind, gap }] of legs.entries()) {
      const [x, y] = route[i], [nextX] = route[i + 1];
      if (kind === "boost") {
        const [ringX, ringY] = boosts[ring++];
        for (let j = 1; j <= GEN.boostMedals.count; j++) {
          rows.push([ringX + GEN.boostMedals.centerOffset, ringY - j * GEN.boostMedals.spacing, OBJECT.medal, 0]);
        }
      } else if (kind === "spring") {
        for (let j = 1; j <= GEN.springMedals.count; j++) {
          rows.push([nextX + GEN.sideSpacing, y - GEN.springMedals.offset - j * GEN.springMedals.spacing, OBJECT.medal, 0]);
        }
      } else {
        // Keep the pair motif and a fixed density floor when rows get further apart.
        const pairs = Math.ceil(gap / GEN.medalPairSpacing);
        for (let j = 1; j <= pairs; j++) {
          const t = j / (pairs + 1);
          const mx = Math.floor(x + (nextX - x) * t) + GEN.medalCenterOffset;
          const my = Math.floor(y - gap * t);
          rows.push([clamp(mx - GEN.medalPairShift, 0, MEDAL_MAX_X), my, OBJECT.medal, 0]);
          rows.push([clamp(mx + GEN.medalPairShift, 0, MEDAL_MAX_X), my, OBJECT.medal, 0]);
        }
      }
    }
  }

  private addEnemies(rows: Row[], route: readonly Row[], world: number, budget: Budget) {
    const gaps = this.shuffle(route.slice(1).map((upper, i) => [route[i], upper] as const)
      .filter(([lower, upper]) => lower[1] - upper[1] >= GEN.enemyGap));
    const enemy = this.enemyByWorld[world - 1];
    for (const [a, b] of gaps) {
      if (budget.enemy < GEN.rateUnits) break;
      const y = Math.floor((a[1] + b[1]) / 2) - GEN.enemyVerticalOffset;
      const side = b[0] > ENDLESS.spawnX ? GEN.enemyLeft : GEN.enemyRight;
      for (let attempt = 0; attempt < GEN.enemyTries; attempt++) {
        const x = this.integer(side[0], side[1]);
        const end = Math.min(MAX_X, x + this.integer(...GEN.enemyPatrol));
        const blocked = rows.some(row => {
          if (row[2] === OBJECT.medal || Math.abs(row[1] - y) >= GEN.enemyClearance) return false;
          const [left, right] = patrolRange(row);
          return left < end + WIDTH && right + WIDTH > x;
        });
        if (blocked) continue;
        rows.push([x, y, enemy, end]);
        budget.enemy -= GEN.rateUnits;
        break;
      }
    }
  }

  private candidate(height: number, tier: number, world: number, budget: Budget, attempts: number): GeneratedEndlessPiece {
    const config = ENDLESS_TIERS[tier - 1];
    const top = this.top - height;
    const legs = this.plan(height, config, budget);
    const { route, boosts } = this.pathAndBoosts(this.entry, legs, config);
    const path = route.slice(1);
    const rows: Row[] = [...path, ...boosts];
    const allPath = [...this.previousPath, ...path];
    for (const platform of path) {
      for (const side of this.sidePlatforms(platform, config)) {
        if (side[2] === OBJECT.spike && blocksRoute(side, allPath)) rows.push([side[0], side[1], OBJECT.vanish, 0]);
        else rows.push(side);
      }
    }
    this.addMedals(rows, route, legs, boosts);
    for (const [x, y] of this.shuffle(path.filter(row => row[1] - GEN.scoreRingOffset >= top))) {
      if (budget.score < GEN.rateUnits) break;
      const left = clamp(x - GEN.scoreRingLeftOffset, 0, VIEW - objectBox(OBJECT.ring).width);
      rows.push([left, y - GEN.scoreRingOffset, OBJECT.ring, 0]);
      budget.score -= GEN.rateUnits;
    }
    this.addEnemies(rows, route, world, budget);
    return { tier, world, bottom: this.top, top, path, rows, attempts, fallback: false };
  }

  private fallback(tier: number, world: number): GeneratedEndlessPiece {
    let [x, y] = this.entry;
    const path: Row[] = [];
    for (let i = 0; i < GEN.fallbackRows; i++) {
      x = clamp(x + this.integer(-GEN.fallbackShift, GEN.fallbackShift), 0, MAX_X);
      y -= GEN.fallbackGap;
      path.push([x, y, OBJECT.platform, 0]);
    }
    const rows = [...path];
    const legs = path.map(() => ({ kind: "normal", gap: GEN.fallbackGap }) as const);
    this.addMedals(rows, [this.entry, ...path], legs, []);
    return { tier, world, bottom: this.top, top: y, path, rows, attempts: GEN.maxAttempts, fallback: true };
  }

  private accept(piece: GeneratedEndlessPiece, budget: Budget) {
    this.top = piece.top;
    this.previousPath = piece.path;
    this.budget = budget;
    const interval = ENDLESS_TIERS[piece.tier - 1].orbInterval;
    const target = this.lastOrbHeight + interval;
    if (-piece.top < target) return piece;
    const candidates = piece.path.filter(row => row[1] - ENDLESS.orbOffset >= piece.top);
    const distance = (row: Row) => Math.abs(target + row[1] - ENDLESS.orbOffset);
    const platform = candidates.reduce((closest, row) => distance(row) < distance(closest) ? row : closest);
    const orb: Row = [platform[0] + ORB_X_OFFSET, platform[1] - ENDLESS.orbOffset, OBJECT.orb, 0];
    this.lastOrbHeight = -orb[1];
    return { ...piece, rows: [...piece.rows, orb] };
  }

  append(tier: number): GeneratedEndlessPiece {
    const world = endlessWorldAtHeight(-this.top);
    const config = ENDLESS_TIERS[tier - 1];
    for (let attempt = 1; attempt <= GEN.maxAttempts; attempt++) {
      const height = this.integer(...GEN.pieceHeight);
      const budget = this.accrue(height, config, world);
      const piece = this.candidate(height, tier, world, budget, attempt);
      if (!checkEndlessPiece(piece, this.previousPath).length) return this.accept(piece, budget);
    }
    const piece = this.fallback(tier, world);
    return this.accept(piece, this.accrue(piece.bottom - piece.top, config, world));
  }
}
