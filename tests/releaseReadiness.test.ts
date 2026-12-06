import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { showsDevTools } from "../minigame/src/platform/devTools.ts";
import { canvasMock } from "./helpers/canvas.ts";

Object.defineProperty(globalThis, "wx", { configurable: true, value: {} });
const {
  actionAt, AGE_BADGE, AGE_PANEL, CONTROL_BUBBLE, DIFFICULTY_BUBBLE, drawAgeBadge, drawAgeRatingPanel,
  drawLoading, drawMenu, HEALTH_NOTICE_LINES, MUSIC_BUBBLE, PAUSE_BUBBLE, STORY_BUBBLE,
} = await import("../minigame/src/scenes/menu.ts");
Reflect.deleteProperty(globalThis, "wx");

test("launch compliance: Health Game Notice renders on both loading and title screens", () => {
  const art = { sprite() {}, panel() {}, hasSprite: () => true } as never;
  const loadLabels: string[] = [];
  drawLoading(canvasMock({ fillText: s => loadLabels.push(String(s)) }), art, "loading");
  for (const line of HEALTH_NOTICE_LINES) assert.ok(loadLabels.includes(line), `loading missing: ${line}`);

  const titleLabels: string[] = [];
  const titleSprites: string[] = [];
  const titleArt = { sprite: (_c: unknown, key: string) => { titleSprites.push(key); }, panel() {}, hasSprite: () => true } as never;
  drawMenu(canvasMock({ fillText: s => titleLabels.push(String(s)) }), titleArt, "title", 0, null, "drag", true);
  for (const line of HEALTH_NOTICE_LINES) assert.ok(titleLabels.includes(line), `title missing: ${line}`);
  assert.ok(titleSprites.includes("txt_collect"));
  assert.ok(!titleSprites.includes("txt_collect_detail"), "title card must not draw old extra-life sprite");
  assert.ok(titleLabels.includes("赢取王冠"), "title card 3rd column must show 赢取王冠");
});

test("launch compliance: 8+ age rating badge sits clear of title controls and opens/closes its modal", () => {
  const bubbles = {
    music: MUSIC_BUBBLE, control: CONTROL_BUBBLE, story: STORY_BUBBLE, pause: PAUSE_BUBBLE,
    difficulty: DIFFICULTY_BUBBLE, ageBadge: AGE_BADGE,
  };
  // Even when capsule pushes difficulty onto the top row (left edge = 494 - 42 - 12 - 292 = 148), age badge stays clear.
  const shiftedDiffLeft = STORY_BUBBLE.x - STORY_BUBBLE.size / 2 - 12 - DIFFICULTY_BUBBLE.w;
  assert.ok(AGE_BADGE.x + AGE_BADGE.w / 2 + 20 < shiftedDiffLeft, "8+ badge must stay clear of shifted difficulty pill");

  assert.equal(actionAt("title", AGE_BADGE.x, AGE_BADGE.y, bubbles, false), "ageRating");
  assert.equal(actionAt("title", AGE_PANEL.x + 20, AGE_PANEL.y + 20, bubbles, false, false, null, "drag", false, false, false, false, false, true), undefined);
  assert.equal(actionAt("title", 20, 20, bubbles, false, false, null, "drag", false, false, false, false, false, true), "closeAge");

  const badgeLabels: string[] = [];
  drawAgeBadge(canvasMock({ fillText: s => badgeLabels.push(String(s)) }), AGE_BADGE);
  assert.ok(badgeLabels.includes("8+"));
  assert.ok(badgeLabels.includes("适龄提示"));

  const modalLabels: string[] = [];
  const art = { panel() {} } as never;
  drawAgeRatingPanel(canvasMock({ fillText: s => modalLabels.push(String(s)) }), art);
  assert.ok(modalLabels.includes("适龄提示"));
  assert.ok(modalLabels.some(l => l.includes("8 周岁")));
  assert.ok(modalLabels.includes("点面板外关闭"));
});

test("dual-mode release build: compile-time releaseBuild strips devTools across all envVersions", () => {
  for (const env of ["develop", "trial", "release", undefined] as const) {
    assert.equal(showsDevTools(env, false, true), false, `releaseBuild must hide devTools in ${String(env)}`);
    assert.equal(showsDevTools(env, true, true), false, `releaseBuild must hide devTools even with devKeyboard in ${String(env)}`);
  }
  assert.equal(showsDevTools("develop", false, false), true);
  assert.equal(showsDevTools("trial", false, false), true);
  assert.equal(showsDevTools("release", false, false), false);

  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    scripts: Record<string, string>;
  };
  assert.ok(pkg.scripts["build:release"]?.includes("--minify"), "build:release must minify");
  assert.ok(pkg.scripts["build:release"]?.includes("__RELEASE_BUILD__=true"), "build:release must set __RELEASE_BUILD__=true");
  assert.ok(pkg.scripts["build:release"]?.includes("--release"), "build:release must pass --release to subpackage builder");
});
