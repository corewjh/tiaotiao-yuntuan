#!/usr/bin/env node
/** M3.4: Offline designer for Side 4 levels (401 = verbatim copy of mainline 1-1; 402 built in Chunk 4). */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const LEVELS24 = new URL("../../data/levels24.json", import.meta.url);
const OUT_LEVELS = new URL("../../minigame/subpkg_side4/levels.json", import.meta.url);

export function buildLevel401() {
  const data = JSON.parse(readFileSync(LEVELS24, "utf8")) as {
    levels: { id: number; rows: number[][] }[];
  };
  const stage1 = data.levels.find(entry => entry.id === 1);
  if (!stage1) throw new Error("Missing mainline level 1-1 in data/levels24.json");
  return {
    id: 401,
    stage: 1,
    kind: "climb" as const,
    rows: stage1.rows.map(row => [...row]),
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const current = JSON.parse(readFileSync(OUT_LEVELS, "utf8")) as {
    version: number;
    levels: { id: number; stage: number; kind: string; rows: number[][] }[];
  };
  const level401 = buildLevel401();
  const level402 = current.levels.find(entry => entry.id === 402);
  if (!level402) throw new Error("Missing 402 placeholder in subpkg_side4/levels.json");
  writeFileSync(OUT_LEVELS, JSON.stringify({ version: 1, levels: [level401, level402] }, null, 2) + "\n");
  console.log(`Wrote 401 (${level401.rows.length} rows, exact copy of mainline 1-1) to minigame/subpkg_side4/levels.json`);
}
