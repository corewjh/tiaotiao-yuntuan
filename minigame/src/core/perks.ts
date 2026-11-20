import { ENDLESS, PERKS } from "./constants.ts";
import { seededRandom } from "./seededRandom.ts";

type Cards = typeof PERKS.cards;
export type PerkId = keyof Cards;
type FallbackId = { [Id in PerkId]: Cards[Id]["category"] extends "fallback" ? Id : never }[PerkId];
export type UpgradePerkId = Exclude<PerkId, FallbackId>;
export interface PerkLayer { readonly id: UpgradePerkId; readonly layer: number }
export interface PerkRunOptions {
  readonly startingPerk?: UpgradePerkId;
  readonly rerollTickets?: number;
}

export function perkDefinition(id: PerkId) {
  const card = PERKS.cards[id];
  return { id, ...card, maxLayers: card.values.length - 1 };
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
  private choicesMade = 0;
  private shieldRemaining = 0;
  private allInRemaining = 0;
  private catcherRemaining = 0;
  private airJumpRemaining = 0;
  private remainingRerolls: number;

  constructor(seed: number, options: PerkRunOptions = {}) {
    this.random = seededRandom(seed, PERK_RANDOM_SALT);
    const tickets = options.rerollTickets ?? 0;
    this.remainingRerolls = Number.isSafeInteger(tickets) ? Math.min(PERKS.maxRerolls, Math.max(0, tickets)) : 0;
    if (options.startingPerk) this.addLayer(options.startingPerk);
  }

  get offers() { return this.pending; }
  get nextOfferHeight() { return this.offerHeight; }
  get selectedCount() { return this.choicesMade; }
  get build(): readonly PerkLayer[] {
    return Array.from(this.owned, ([id, layer]) => ({ id, layer }));
  }
  get shieldCharges() { return this.shieldRemaining; }
  get allInCharges() { return this.allInRemaining; }
  get catcherCharges() { return this.catcherRemaining; }
  get airJumpCharges() { return this.airJumpRemaining; }
  get rerollTickets() { return this.remainingRerolls; }
  get canReroll() { return this.rerollCandidates().length > 0; }

  layer(id: UpgradePerkId) { return this.owned.get(id) ?? 0; }

  value(id: UpgradePerkId) { return PERKS.cards[id].values[this.layer(id)]; }

  /** Height is the living player's feet above the spawn row, in world units. */
  observeHeight(height: number) {
    if (this.pending.length || height <= this.highestHeight) return;
    if (Math.floor(height / ENDLESS.worldStep) > Math.floor(this.highestHeight / ENDLESS.worldStep)) {
      this.shieldRemaining = this.value("shield");
      this.airJumpRemaining = this.value("airJump");
    }
    this.highestHeight = height;
    if (height < this.offerHeight) return;

    do {
      this.offerHeight += this.offerGap;
      this.offerGap += PERKS.offerGapIncrease;
    } while (height >= this.offerHeight);
    this.pending = this.draw();
  }

  private eligibleCards() {
    const candidates: PerkId[] = upgrades.filter(id => {
      const layer = this.layer(id);
      return layer < perkDefinition(id).maxLayers && (layer > 0 || this.owned.size < PERKS.maxOwned);
    });
    const fill: PerkId[] = candidates.length < PERKS.maxChoices
      ? fallbacks.filter(id => id !== "fbShield" || this.owned.has("shield")) : [];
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

  private addLayer(id: UpgradePerkId) {
    const previous = this.layer(id);
    this.owned.set(id, previous + 1);
    if (id === "shield") this.shieldRemaining += this.value(id) - PERKS.cards[id].values[previous];
    if (id === "catcher") this.catcherRemaining += this.value(id) - PERKS.cards[id].values[previous];
    if (id === "allIn") this.allInRemaining = this.value(id);
    if (id === "airJump") this.airJumpRemaining = this.value(id);
  }

  choose(id: PerkId): boolean {
    if (!this.pending.includes(id)) return false;
    this.pending = [];
    this.choicesMade++;
    if (isUpgrade(id)) {
      this.addLayer(id);
    } else if (id === "fbShield") {
      this.shieldRemaining = Math.min(this.value("shield"), this.shieldRemaining + PERKS.cards[id].values[0]);
    }
    return true;
  }

  consumeShield(): boolean {
    if (this.allInRemaining > 0) {
      this.allInRemaining--;
      return true;
    }
    if (this.shieldRemaining === 0) return false;
    this.shieldRemaining--;
    return true;
  }

  consumeCatcher(): boolean {
    if (this.catcherRemaining === 0) return false;
    this.catcherRemaining--;
    return true;
  }

  consumeAirJump(): void {
    if (this.airJumpRemaining > 0) this.airJumpRemaining--;
  }
}
