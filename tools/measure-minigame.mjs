import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../minigame/", import.meta.url));
const config = JSON.parse(readFileSync(join(root, "project.config.json"), "utf8"));
const game = JSON.parse(readFileSync(join(root, "game.json"), "utf8"));
const rules = config.packOptions.ignore;
const subpackages = new Set(game.subpackages.map(entry => entry.root));
const ignored = path => rules.some(rule =>
  rule.type === "file" ? path === rule.value : path === rule.value || path.startsWith(rule.value + "/"));

function bytes(directory) {
  let size = 0;
  for (const name of readdirSync(directory)) {
    const full = join(directory, name);
    const path = relative(root, full);
    if (name.startsWith(".") || name === "project.private.config.json" || ignored(path) || subpackages.has(path)) continue;
    const file = statSync(full);
    size += file.isDirectory() ? bytes(full) : file.size;
  }
  return size;
}

const main = bytes(root);
console.log(`Main package files: ${main.toLocaleString("en-US")} bytes (${(main / 1024 / 1024).toFixed(2)} MiB)`);
for (const path of subpackages) console.log(`Subpackage ${path}: ${bytes(join(root, path)).toLocaleString("en-US")} bytes`);
if (main > 4_000_000) process.exitCode = 1;
