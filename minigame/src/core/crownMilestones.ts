import type { CampaignProgress } from "./progress.ts";

// DEV_SPEC M2.11 §2 [本作] TODO(verify). These IDs are also used by the shop catalog.
export const CROWN_MILESTONES = [
  { crowns: 10, id: "crown-frame", label: "王冠头像框" },
  { crowns: 30, id: "crown-trail", label: "王冠拖尾" },
  { crowns: 50, id: "crown-trail-comet", label: "王冠彗星拖尾" },
  { crowns: 72, id: "crown-palette", label: "王冠配色" },
] as const;

export function grantCrownMilestones(progress: CampaignProgress, owned: string[]) {
  const total = Object.values(progress).reduce((sum, entry) => sum + entry.bestCrowns, 0);
  const grants = CROWN_MILESTONES.filter(reward => total >= reward.crowns && !owned.includes(reward.id));
  owned.push(...grants.map(reward => reward.id));
  return grants;
}
