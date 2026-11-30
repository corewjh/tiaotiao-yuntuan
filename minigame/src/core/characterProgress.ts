import { CHARACTER } from "./constants.ts";
import type { CampaignProgress } from "./progress.ts";
import type { CharacterId } from "./types.ts";

export const CHARACTER_IDS: readonly CharacterId[] = Object.values(CHARACTER);
// x.java:3840–3853,3878–3894. Original world 1/4/7 bosses map to these stage IDs in the 24-stage campaign.
const CHARACTER_UNLOCKS = [
  { character: CHARACTER.pink, level: 3 },
  { character: CHARACTER.lazy, level: 12 },
  { character: CHARACTER.egg, level: 21 },
] as const;

export interface CharacterProgress {
  character: CharacterId;
  unlockedCharacters: boolean[];
}

export function restoreCharacters(progress: CampaignProgress, selected?: unknown, unlocked?: unknown): CharacterProgress {
  const unlockedCharacters = CHARACTER_IDS.map(id => id === CHARACTER.white
    || (Array.isArray(unlocked) && unlocked[id] === true));
  for (const entry of CHARACTER_UNLOCKS) {
    if (progress[entry.level]?.cleared) unlockedCharacters[entry.character] = true;
  }
  const character = CHARACTER_IDS.find(id => selected === id && unlockedCharacters[id]) ?? CHARACTER.white;
  return { character, unlockedCharacters };
}

export function selectCharacter(progress: CharacterProgress, id: CharacterId) {
  if (!progress.unlockedCharacters[id]) return false;
  progress.character = id;
  return true;
}

export function unlockCharacter(progress: CharacterProgress, clearedLevel: number): CharacterId | undefined {
  const entry = CHARACTER_UNLOCKS.find(unlock => unlock.level === clearedLevel);
  if (!entry || progress.unlockedCharacters[entry.character]) return undefined;
  progress.unlockedCharacters[entry.character] = true;
  return entry.character;
}

export function unlockAmen(progress: CharacterProgress) {
  if (progress.unlockedCharacters[CHARACTER.amen]) return false;
  progress.unlockedCharacters[CHARACTER.amen] = true;
  return true;
}
