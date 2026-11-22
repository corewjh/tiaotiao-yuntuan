import { PERKS } from "./constants.ts";
import { seededRandom } from "./seededRandom.ts";

type Cards = typeof PERKS.cards;
export type PerkId = keyof Cards;
type CardsInCategory<Category> = { [Id in PerkId]: Cards[Id]["category"] extends Category ? Id : never }[PerkId];
type FallbackId = CardsInCategory<"fallback">;
export type UpgradePerkId = Exclude<PerkId, FallbackId>;
export type ConsumablePerkId = CardsInCategory<"consumable">;
type LayeredPerkId = Exclude<UpgradePerkId, ConsumablePerkId>;
export type PerkBuildEntry = { readonly id: LayeredPerkId; readonly layer: number }
  | { readonly id: ConsumablePerkId; readonly charges: number };
export interface PerkRunOptions {
  readonly startingPerk?: UpgradePerkId;
  readonly rerollTickets?: number;
}

export function perkDefinition(id: PerkId) {
  const card = PERKS.cards[id];
  return { id, ...card, maxLayers: "values" in card ? card.values.length - 1 : 0 };
}

export function isConsumable(id: PerkId): id is ConsumablePerkId {
  return PERKS.cards[id].category === "consumable";
}

function isUpgrade(id: PerkId): id is UpgradePerkId {
  return PERKS.cards[id].category !== "fallback";
}

const cardIds = Object.keys(PERKS.cards) as PerkId[];
const upgrades = cardIds.filter(isUpgrade);
const fallbacks = cardIds.filter(id => !isUpgrade(id));
// Keep perk draws independent from how many pieces the layout has generated.
const PERK_RANDOM_SALT = 0x7065726b;

export class PerkRun {
  private readonly random: () => number;
  private readonly owned = new Map<UpgradePerkId, number>();
  private highestHeight = 0;
  private offerHeight: number = PERKS.firstOfferHeight;
  private offerGap = PERKS.firstOfferHeight + PERKS.offerGapIncrease;
  private pending: readonly PerkId[] = [];
  private allInRemaining = 0;
  private remainingRerolls: number;

  constructor(seed: number, options: PerkRunOptions = {}) {
    this.random = seededRandom(seed, PERK_RANDOM_SALT);
    const tickets = options.rerollTickets ?? 0;
    this.remainingRerolls = Number.isSafeInteger(tickets) ? Math.min(PERKS.maxRerolls, Math.max(0, tickets)) : 0;
    if (options.startingPerk) this.addCard(options.startingPerk);
  }

  get offers() { return this.pending; }
  get nextOfferHeight() { return this.offerHeight; }
  get build(): readonly PerkBuildEntry[] {
    return Array.from(this.owned, ([id, count]) => isConsumable(id) ? { id, charges: count } : { id, layer: count });
  }
  get shieldCharges() { return this.charges("shield"); }
  get allInCharges() { return this.allInRemaining; }
  get catcherCharges() { return this.charges("catcher"); }
  get airJumpCharges() { return this.charges("airJump"); }
  get rerollTickets() { return this.remainingRerolls; }
  get canReroll() { return this.rerollCandidates().length > 0; }

  charges(id: ConsumablePerkId) { return this.owned.get(id) ?? 0; }

  layer(id: LayeredPerkId) { return this.owned.get(id) ?? 0; }

  value(id: LayeredPerkId) { return PERKS.cards[id].values[this.layer(id)]; }

  /** Height is the living player's feet above the spawn row, in world units. */
  observeHeight(height: number) {
    if (this.pending.length || height <= this.highestHeight) return;
    this.highestHeight = height;
    if (height < this.offerHeight) return;

    do {
      this.offerHeight += this.offerGap;
      this.offerGap = Math.min(this.offerGap + PERKS.offerGapIncrease, PERKS.maxOfferGap);
    } while (height >= this.offerHeight);
    this.pending = this.draw();
  }

  private eligibleCards() {
    const candidates: PerkId[] = upgrades.filter(id => {
      if (!this.owned.has(id) && this.owned.size >= PERKS.maxOwned) return false;
      const limit = isConsumable(id) ? PERKS.consumableMaxCharges : PERKS.cards[id].values.length - 1;
      return (this.owned.get(id) ?? 0) < limit;
    });
    const fill: PerkId[] = candidates.length < PERKS.maxChoices ? [...fallbacks] : [];
    return { candidates, fill };
  }

  private draw(required?: PerkId): PerkId[] {
    const { candidates, fill } = this.eligibleCards();
    const offers: PerkId[] = [];
    while (offers.length < PERKS.maxChoices) {
      const pool = candidates.length ? candidates : fill;
      if (!pool.length) break;
      const forcedIndex = required === undefined ? -1 : pool.indexOf(required);
      const index = forcedIndex < 0 ? Math.floor(this.random() * pool.length) : forcedIndex;
      const [id] = pool.splice(index, 1);
      offers.push(id);
    }
    return offers;
  }

  private rerollCandidates() {
    if (!this.remainingRerolls || !this.pending.length) return [];
    const { candidates, fill } = this.eligibleCards();
    return [...candidates, ...fill].filter(id => !this.pending.includes(id));
  }

  reroll(): boolean {
    const available = this.rerollCandidates();
    if (!available.length) return false;
    this.pending = this.draw(available[Math.floor(this.random() * available.length)]);
    this.remainingRerolls--;
    return true;
  }

  private addCard(id: UpgradePerkId) {
    this.owned.set(id, (this.owned.get(id) ?? 0) + 1);
    if (id === "allIn") this.allInRemaining = this.value(id);
  }

  choose(id: PerkId): boolean {
    if (!this.pending.includes(id)) return false;
    this.pending = [];
    if (isUpgrade(id)) this.addCard(id);
    return true;
  }

  consumeShield(): boolean {
    if (this.allInRemaining > 0) {
      this.allInRemaining--;
      return true;
    }
    return this.consumeCharge("shield");
  }

  consumeCatcher(): boolean {
    return this.consumeCharge("catcher");
  }

  consumeAirJump(): void {
    this.consumeCharge("airJump");
  }

  private consumeCharge(id: ConsumablePerkId): boolean {
    const charges = this.charges(id);
    if (charges === 0) return false;
    // A spent card still counts toward the limit on distinct cards held this run.
    this.owned.set(id, charges - 1);
    return true;
  }
}
