import { readFileSync, writeFileSync } from "node:fs";
import { objectBox } from "../minigame/src/core/objects.ts";
import { pngAlpha, alphaBounds } from "./png-alpha.ts";

const path = (file: string) => new URL(`../${file}`, import.meta.url);
const metadata = JSON.parse(readFileSync(path("minigame/assets/atlas_main.json"), "utf8"));
const image = pngAlpha(path("minigame/assets/atlas_main.png"));
const groups = [
  [0, ["plat_normal", "plat_move", "plat_goal"]],
  [1, ["plat_vanish", "plat_vanish_0", "plat_vanish_1", "plat_vanish_2"]],
  [2, ["plat_spike"]], [3, ["plat_spring_0", "plat_spring_1", "plat_spring_2"]],
  [4, ["ring_boost"]], [5, ["ring_score", "ring_score_break_0", "ring_score_break_1", "ring_score_break_2"]],
  [7, ["medal_0", "medal_1", "medal_2"]], [9, ["orb_inv"]], [17, ["flag_goal"]],
] as const;
const rows = groups.flatMap(([type, names]) => names.map(name => {
  const box = objectBox(type), frame = metadata.frames[name];
  const visible = alphaBounds(image, frame.rect);
  const hitbox = { width: box.width * 6, height: box.height * 8 };
  const widthPercent = Math.round((visible.width / hitbox.width - 1) * 1000) / 10;
  const heightPercent = Math.round((visible.height / hitbox.height - 1) * 1000) / 10;
  return { type, name, hitbox, visible, widthPercent, heightPercent,
    over20Percent: Math.abs(widthPercent) > 20 || Math.abs(heightPercent) > 20,
    decorative: type === 17 };
}));
writeFileSync(path("art/preview/object_size_audit.json"), JSON.stringify(rows, null, 2) + "\n");
for (const row of rows.filter(row => row.over20Percent)) {
  console.log(`| ${row.type} / ${row.name} | ${row.hitbox.width}×${row.hitbox.height} | ${row.visible.width}×${row.visible.height} | ${row.widthPercent}% / ${row.heightPercent}% |`);
}
console.log("Type 6 checkpoint flag: decorative, no objectBox. Types 8/18: ignored, no sprite or collision.");
