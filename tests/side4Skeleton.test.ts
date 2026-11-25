import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { TICK_MS } from "../minigame/src/core/constants.ts";
import { restoreProgress } from "../minigame/src/core/progress.ts";
import {
  buySide, canEnterSide, isDevOnlySideStage, isSideLevel, recordSideClear, restoreSideProgress, sideChapter,
  sideChapterForLevel, sideMusic, sideSky, sideStageIds, visibleSideStageIds,
} from "../minigame/src/core/sideChapters.ts";
import { localWalletDay, WALLET_DAILY_CAP } from "../minigame/src/core/starWallet.ts";
import type { TouchEvent } from "../minigame/src/platform/wx.ts";
import { canvasMock } from "./helpers/canvas.ts";

const root = new URL("../minigame/", import.meta.url);
const wallet = { balance: 3500, day: localWalletDay(), bankedToday: WALLET_DAILY_CAP, adBonusToday: 0 };
const mockWx: Record<string, unknown> = {};
Object.defineProperty(globalThis, "wx", { value: mockWx, configurable: true });
const { drawSideHub, sideHubActionAt, visibleSideChapters } = await import("../minigame/src/scenes/side.ts");

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectTsFiles(full));
    else if (entry.name.endsWith(".ts")) out.push(full);
  }
  return out;
}

test("Side 4 row uses generic devOnly and boss:false flags with ids 401-403 (403 devOnlyStages) and excludes 403 from saves", () => {
  const def = sideChapter(4);
  assert.equal(def.devOnly, true);
  assert.equal(def.boss, false);
  assert.deepEqual([...sideStageIds(4)], [401, 402, 403]);
  assert.deepEqual([...visibleSideStageIds(4, false)], [401, 402]);
  assert.deepEqual([...visibleSideStageIds(4, true)], [401, 402, 403]);
  assert.deepEqual([...def.stageNames], ["音阶天梯", "茉莉花", "音乐盒"]);
  assert.equal(sideChapterForLevel(401), 4);
  assert.equal(sideChapterForLevel(402), 4);
  assert.equal(sideChapterForLevel(403), 4);
  assert.equal(isSideLevel(401), true);
  assert.equal(isSideLevel(403), true);
  assert.equal(isDevOnlySideStage(401), false);
  assert.equal(isDevOnlySideStage(402), false);
  assert.equal(isDevOnlySideStage(403), true);
  assert.equal(def.unlockKey, undefined);
  assert.equal(def.mainlineGate, undefined);
  assert.equal(sideMusic(4), null);
  assert.equal(sideSky(4, 1), "morning");
  assert.equal(canEnterSide(4, restoreProgress(), false), true);
  assert.equal(buySide(4, wallet, false), null);

  // Demo stage 403 must never be restored into saved progress or counted by recordSideClear.
  const progress = restoreSideProgress({
    401: { cleared: true, crowns: 2, best: 1200 },
    403: { cleared: true, crowns: 3, best: 9999 },
  }, 4);
  assert.deepEqual(Object.keys(progress), ["401", "402"]);
  assert.equal(progress[401].unlocked, true);
  assert.equal(progress[401].cleared, true);
  assert.equal(progress[402].unlocked, true);
  assert.equal(progress[403], undefined);
  recordSideClear(progress, 403, { crowns: 3, total: 9999 });
  assert.deepEqual(Object.keys(progress), ["401", "402"]);
});

test("game.json declares subpkg_side4 and side4.js builds as CommonJS without violating layer imports", () => {
  const game = JSON.parse(readFileSync(new URL("game.json", root), "utf8")) as {
    subpackages: { name: string; root: string }[];
  };
  assert.ok(game.subpackages.some(entry => entry.name === "side4" && entry.root === "subpkg_side4"));
  const mod = { exports: {} as { version?: number; bossClass?: unknown; attach?: unknown } };
  new Function("module", "exports", readFileSync(new URL("subpkg_side4/side4.js", root), "utf8"))(mod, mod.exports);
  assert.equal(typeof mod.exports.version, "number");
  assert.equal(typeof mod.exports.bossClass, "function");
  assert.equal(typeof mod.exports.attach, "function");

  const coreDir = new URL("src/core/", root).pathname;
  for (const file of collectTsFiles(coreDir)) {
    const src = readFileSync(file, "utf8");
    assert.ok(!/import\b[^;\n]*from\s+["'][^"']*\/(?:side\d+|music)\//.test(src), `core file imports forbidden dir: ${file}`);
    assert.ok(!/from\s+["'][^"']*\/(?:side4|music)\//.test(src), `core file references side4/music: ${file}`);
  }
  const musicDir = new URL("src/music/", root).pathname;
  for (const file of collectTsFiles(musicDir)) {
    const src = readFileSync(file, "utf8");
    assert.ok(!/from\s+["'][^"']*\/side\d+\//.test(src), `music file imports side*: ${file}`);
    // Only type-only imports from core are allowed.
    for (const line of src.split("\n")) {
      if (/from\s+["'][^"']*\/core\//.test(line)) {
        assert.ok(/^\s*import\s+type\b/.test(line), `music file has runtime core import in ${file}: ${line}`);
      }
    }
  }
});

test("side hub hides devOnly chapters in release and shows them in develop/trial", () => {
  assert.deepEqual(visibleSideChapters(false).map(c => c.chapter), [1, 2, 3]);
  assert.deepEqual(visibleSideChapters(true).map(c => c.chapter), [1, 2, 3, 4]);
  assert.equal(sideHubActionAt(384, 681, false), undefined);
  assert.equal(sideHubActionAt(384, 681, true), 4);

  const releaseLabels: string[] = [];
  const devLabels: string[] = [];
  const art = { panel() {}, sprite() {} } as unknown as Parameters<typeof drawSideHub>[1];
  const state = (chapter: 1 | 2 | 3 | 4) => ({ unlocked: chapter === 4, progress: restoreSideProgress({}, chapter) });
  drawSideHub(canvasMock({ fillText: line => releaseLabels.push(line) }), art, state, false);
  drawSideHub(canvasMock({ fillText: line => devLabels.push(line) }), art, state, true);
  assert.ok(!releaseLabels.includes("外传 4 · 云之歌"));
  assert.ok(devLabels.includes("外传 4 · 云之歌"));
});

for (const envVersion of ["release", "trial", "develop"] as const) {
  test(`app ${envVersion} build enforces Side 4 visibility and retry on load failure`, async () => {
    const side4Bundle = { exports: {} as Record<string, unknown> };
    new Function("module", "exports", readFileSync(new URL("subpkg_side4/side4.js", root), "utf8"))(
      side4Bundle, side4Bundle.exports,
    );
    const originalRequire = (globalThis as Record<string, unknown>).require;
    let failRequire = true;
    Object.defineProperty(globalThis, "require", {
      configurable: true,
      value: (spec: string) => {
        if (spec === "./subpkg_side4/side4.js") {
          if (failRequire) throw new Error("side4.js failure");
          return side4Bundle.exports;
        }
        throw new Error(`unexpected require ${spec}`);
      },
    });

    const labels: string[] = [];
    const packages: string[] = [];
    const playing: string[] = [];
    let side4Downloads = 0;
    let tap!: (event: TouchEvent) => void;
    let render!: (now: number) => void;
    let now = 0;
    const ctx = canvasMock({
      fillText: line => labels.push(line),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4), width: w, height: h, colorSpace: "srgb" as const,
      }),
      putImageData() {},
    });
    for (const k of Object.keys(mockWx)) delete mockWx[k];
    Object.assign(mockWx, {
      createCanvas: () => ({ getContext: () => ctx }),
      createImage: () => ({
        onload: undefined as (() => void) | undefined,
        set src(_path: string) { this.onload?.(); },
      }),
      createInnerAudioContext: () => ({
        src: "", paused: true, play() { playing.push(this.src); }, pause() {}, stop() {}, onEnded() {}, onError() {},
      }),
      getStorageSync: () => undefined,
      setStorageSync() {},
      getSystemInfoSync: () => ({ windowWidth: 768, windowHeight: 1160, pixelRatio: 1, platform: "ios" }),
      getAccountInfoSync: () => ({ miniProgram: { envVersion } }),
      loadSubpackage: ({ name, success, fail }: { name: string; success(): void; fail(): void }) => {
        packages.push(name);
        if (name === "side4" && ++side4Downloads > 1) success();
        else fail();
      },
      getFileSystemManager: () => ({
        readFileSync: (path: string) => readFileSync(new URL(path, root), "utf8"),
      }),
      onTouchStart: (listener: typeof tap) => { tap = listener; },
      onTouchMove() {}, onTouchEnd() {}, onTouchCancel() {}, onHide() {}, onShow() {},
      showShareMenu() {}, onShareAppMessage() {}, onKeyDown() {}, onKeyUp() {},
    });
    Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true,
      value: (listener: typeof render) => { render = listener; } });
    const click = (x: number, y: number) => tap({ changedTouches: [{ identifier: 1, clientX: x, clientY: y }] });
    const flush = () => new Promise<void>(resolve => setImmediate(resolve));
    const frame = () => { labels.length = 0; render(now += TICK_MS); };
    try {
      await import(`../minigame/src/index.ts?side4=${envVersion}`);
      await flush();
      click(384, 640); // title -> select
      click(140, 838); // select -> side hub
      frame();
      if (envVersion === "release") {
        assert.ok(!labels.includes("外传 4 · 云之歌"));
        click(384, 681); // row 4 should do nothing
        frame();
        assert.ok(!labels.includes("1 · 自由谱曲"));
      } else {
        assert.ok(labels.includes("外传 4 · 云之歌"));
        click(384, 681); // hub -> chapter 4 menu
        frame();
        assert.ok(labels.includes("1 · 音阶天梯") && labels.includes("2 · 茉莉花") && labels.includes("3 · 音乐盒"));
        assert.ok(!labels.includes("3500 星星立即解锁"));

        if (envVersion === "trial") {
          // 1st click: subpkg_side4 download fails -> retry prompt
          click(384, 333);
          await flush();
          frame();
          assert.ok(packages.includes("side4"));
          assert.ok(labels.includes("加载失败，点此重试"));

          // 2nd click: download succeeds, side4.js require fails -> retry prompt
          click(384, 512);
          await flush();
          frame();
          assert.ok(labels.includes("加载失败，点此重试"));
        } else {
          // Cached package levels already loaded by trial; side4.js require failure still triggers retry.
          click(384, 333);
          await flush();
          frame();
          assert.ok(labels.includes("加载失败，点此重试"));
        }

        // Next click: succeeds and enters stage 401 with no BGM played
        failRequire = false;
        playing.length = 0;
        click(384, 512);
        await flush();
        frame();
        assert.ok(!labels.includes("加载失败，点此重试"));
        assert.ok(!playing.some(src => src.includes("bgm_")));
      }
    } finally {
      Reflect.deleteProperty(globalThis, "requestAnimationFrame");
      if (originalRequire === undefined) Reflect.deleteProperty(globalThis, "require");
      else Object.defineProperty(globalThis, "require", { configurable: true, value: originalRequire });
    }
  });
}
