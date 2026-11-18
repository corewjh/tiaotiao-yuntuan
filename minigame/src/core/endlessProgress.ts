import { ENDLESS } from "./constants.ts";
import type { CampaignProgress } from "./progress.ts";

export interface EndlessBest {
  readonly score: number;
  readonly height: number;
}

export function canPlayEndless(progress: Readonly<CampaignProgress>) {
  return progress[ENDLESS.unlockLevel]?.cleared === true;
}

export function restoreEndlessBest(saved: unknown): EndlessBest | null {
  if (!saved || typeof saved !== "object") return null;
  const { score, height } = saved as Partial<EndlessBest>;
  if (typeof score !== "number" || !Number.isSafeInteger(score) || score < 0
    || typeof height !== "number" || !Number.isSafeInteger(height) || height < 0) return null;
  return { score, height };
}

export function newEndlessBest(best: EndlessBest | null, run: EndlessBest): EndlessBest | null {
  if (best && run.score <= best.score && run.height <= best.height) return null;
  return { score: Math.max(best?.score ?? 0, run.score), height: Math.max(best?.height ?? 0, run.height) };
}

export function nextEndlessSeed(previous: number | undefined, random = Math.random) {
  const seed = Math.floor(random() * 2 ** 32);
  return seed === previous ? (seed + 1) >>> 0 : seed;
}
