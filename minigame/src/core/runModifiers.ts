import { PERKS } from "./constants.ts";
import type { PerkRun } from "./perks.ts";

export interface RunModifiers {
  readonly medalLoss: number;
  readonly invincibleTicks: number;
  readonly springSpeed: number;
  readonly airJumpCharges: number;
  readonly movementScale: number;
  readonly medalReach: number;
  readonly ringReach: number;
  readonly enemyScoreScale: number;
  readonly finalScoreScale: number;
  readonly shieldBlinkTicks: number;
  readonly consumeShield: () => boolean;
  readonly consumeCatcher: () => boolean;
  readonly consumeAirJump: () => void;
}

const { cards } = PERKS;
export const DEFAULT_RUN_MODIFIERS: RunModifiers = Object.freeze({
  medalLoss: cards.keeper.values[0],
  invincibleTicks: cards.invTime.values[0],
  springSpeed: cards.spring.values[0],
  airJumpCharges: cards.airJump.values[0],
  movementScale: cards.light.values[0],
  medalReach: cards.magnet.values[0],
  ringReach: cards.ringCore.values[0],
  enemyScoreScale: cards.bounty.values[0],
  finalScoreScale: cards.frenzy.values[0],
  shieldBlinkTicks: 0,
  consumeShield: () => false,
  consumeCatcher: () => false,
  consumeAirJump: () => {},
});

export function createRunModifiers(perks: PerkRun): RunModifiers {
  return {
    medalLoss: perks.value("keeper") * (perks.layer("frenzy") ? PERKS.frenzyMedalLossMultiplier : 1),
    invincibleTicks: perks.value("invTime"),
    springSpeed: perks.value("spring"),
    get airJumpCharges() { return perks.airJumpCharges; },
    movementScale: perks.value("light"),
    medalReach: perks.value("magnet"),
    ringReach: perks.value("ringCore"),
    enemyScoreScale: perks.value("bounty"),
    finalScoreScale: perks.value("frenzy"),
    shieldBlinkTicks: PERKS.shieldBlinkTicks,
    consumeShield: () => perks.consumeShield(),
    consumeCatcher: () => perks.consumeCatcher(),
    consumeAirJump: () => perks.consumeAirJump(),
  };
}
