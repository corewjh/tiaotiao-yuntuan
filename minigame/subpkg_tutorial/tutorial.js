"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// minigame/src/tutorial/index.ts
var index_exports = {};
__export(index_exports, {
  TUTORIAL_BANNER: () => TUTORIAL_BANNER,
  TUTORIAL_SEEN_KEY: () => TUTORIAL_SEEN_KEY,
  TUTORIAL_TIMING: () => TUTORIAL_TIMING,
  TutorialManager: () => TutorialManager,
  advance: () => advance,
  clearTutorialSeenInStorage: () => clearTutorialSeenInStorage,
  draw: () => draw,
  drawTutorialBanner: () => drawTutorialBanner,
  enqueueTip: () => enqueueTip,
  getSnapshot: () => getSnapshot,
  handleTap: () => handleTap,
  loadTutorialSeenFromStorage: () => loadTutorialSeenFromStorage,
  onEnterStage: () => onEnterStage,
  onLeaveStage: () => onLeaveStage,
  onWorldTick: () => onWorldTick,
  resetSeen: () => resetSeen,
  sanitizeTutorialSeen: () => sanitizeTutorialSeen,
  saveTutorialSeenToStorage: () => saveTutorialSeenToStorage,
  tutorialBannerAlpha: () => tutorialBannerAlpha,
  tutorialModule: () => tutorialModule,
  tutorialSkipRect: () => tutorialSkipRect,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/tutorial/manager.ts
var TUTORIAL_SEEN_KEY = "tutorialSeen";
function clearTutorialSeenInStorage() {
  var _a, _b;
  try {
    (_b = (_a = wxStorage()) == null ? void 0 : _a.setStorageSync) == null ? void 0 : _b.call(_a, TUTORIAL_SEEN_KEY, {});
  } catch {
  }
}
function wxStorage() {
  return globalThis.wx;
}
function sanitizeTutorialSeen(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v === true && k.length > 0 && k.length <= 40) out[k] = true;
  }
  return out;
}
function loadTutorialSeenFromStorage(hasClearedMainline) {
  var _a, _b;
  try {
    const parsed = sanitizeTutorialSeen((_b = (_a = wxStorage()) == null ? void 0 : _a.getStorageSync) == null ? void 0 : _b.call(_a, TUTORIAL_SEEN_KEY));
    if (parsed) return { seen: parsed, veteranMainlineBlocked: false };
    return { seen: {}, veteranMainlineBlocked: hasClearedMainline };
  } catch {
    return { seen: {}, veteranMainlineBlocked: hasClearedMainline };
  }
}
function saveTutorialSeenToStorage(seen) {
  var _a, _b;
  try {
    (_b = (_a = wxStorage()) == null ? void 0 : _a.setStorageSync) == null ? void 0 : _b.call(_a, TUTORIAL_SEEN_KEY, { ...seen });
  } catch {
  }
}
var TUTORIAL_TIMING = {
  maxDurationMs: 4e3,
  queueGapMs: 1e3,
  enterMs: 220,
  fadeOutMs: 260,
  startDelayMs: 500,
  cueVolume: 0.35
};
var TUTORIAL_BANNER = {
  x: 64,
  y: 276,
  w: 640,
  h: 102,
  skipW: 108,
  skipH: 52,
  skipPadRight: 18,
  skipTouchPad: 8
};
function tutorialSkipRect(bannerY = TUTORIAL_BANNER.y) {
  return {
    x: TUTORIAL_BANNER.x + TUTORIAL_BANNER.w - TUTORIAL_BANNER.skipPadRight - TUTORIAL_BANNER.skipW,
    y: bannerY + Math.floor((TUTORIAL_BANNER.h - TUTORIAL_BANNER.skipH) / 2),
    w: TUTORIAL_BANNER.skipW,
    h: TUTORIAL_BANNER.skipH
  };
}
function tutorialBannerAlpha(active) {
  if (active.fadingOut) {
    const t2 = Math.max(0, Math.min(1, active.fadeElapsedMs / TUTORIAL_TIMING.fadeOutMs));
    return { alpha: 1 - t2, slideY: -10 * t2 };
  }
  const t = Math.max(0, Math.min(1, active.elapsedMs / TUTORIAL_TIMING.enterMs));
  const ease = 1 - (1 - t) * (1 - t);
  return { alpha: ease, slideY: -16 * (1 - ease) };
}
var TutorialManager = class {
  constructor() {
    this.seen = {};
    this.veteranMainlineBlocked = false;
    this.onSaveSeen = null;
    this.onPlayCue = null;
    this.active = null;
    this.queue = [];
    this.gapRemainingMs = 0;
    this.stageCtx = null;
    this.controlScheme = "drag";
    this.autoDoubleJump = true;
  }
  get current() {
    return this.active;
  }
  get queuedCount() {
    return this.queue.length;
  }
  syncContext(ctx) {
    var _a, _b;
    if (ctx.seen !== void 0) {
      this.seen = { ...ctx.seen };
      this.veteranMainlineBlocked = Boolean(ctx.veteranMainlineBlocked);
    } else {
      const loaded = loadTutorialSeenFromStorage(ctx.hasClearedMainline);
      this.seen = loaded.seen;
      this.veteranMainlineBlocked = loaded.veteranMainlineBlocked;
    }
    this.onSaveSeen = (_a = ctx.onSaveSeen) != null ? _a : saveTutorialSeenToStorage;
    this.onPlayCue = (_b = ctx.onPlayCue) != null ? _b : null;
  }
  onEnterStage(ctx) {
    this.stageCtx = ctx;
    this.controlScheme = ctx.controlScheme;
    this.autoDoubleJump = ctx.autoDoubleJump;
    this.syncContext(ctx);
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
  }
  onLeaveStage() {
    this.stageCtx = null;
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
  }
  onWorldTick(_world, scheme, autoDoubleJump) {
    if (scheme !== void 0) this.controlScheme = scheme;
    if (autoDoubleJump !== void 0) this.autoDoubleJump = autoDoubleJump;
    void this.stageCtx;
    void this.controlScheme;
    void this.autoDoubleJump;
  }
  isEligible(tip) {
    if (this.seen[tip.id] === true) return false;
    if (tip.scope === "mainline" && (this.seen.skipped === true || this.veteranMainlineBlocked)) return false;
    return true;
  }
  enqueue(spec) {
    var _a;
    if (!this.isEligible(spec)) return false;
    if (((_a = this.active) == null ? void 0 : _a.spec.id) === spec.id) return false;
    if (this.queue.some((item) => item.id === spec.id)) return false;
    if (!this.active && this.gapRemainingMs <= 0) {
      this.activate(spec);
    } else {
      this.queue.push(spec);
    }
    return true;
  }
  activate(spec) {
    var _a, _b;
    this.active = { spec, elapsedMs: 0, fadingOut: false, fadeElapsedMs: 0 };
    if (!this.seen[spec.id]) {
      this.seen[spec.id] = true;
      (_a = this.onSaveSeen) == null ? void 0 : _a.call(this, { ...this.seen });
    }
    (_b = this.onPlayCue) == null ? void 0 : _b.call(this);
  }
  dismissActiveEarly(id) {
    if (!this.active || this.active.fadingOut) return false;
    if (id !== void 0 && this.active.spec.id !== id) return false;
    this.active.fadingOut = true;
    this.active.fadeElapsedMs = 0;
    return true;
  }
  skipActive() {
    var _a;
    if (!this.active) return false;
    const scope = this.active.spec.scope;
    const id = this.active.spec.id;
    this.seen[id] = true;
    if (scope === "mainline") {
      this.seen.skipped = true;
      for (let i = this.queue.length - 1; i >= 0; i--) {
        if (this.queue[i].scope === "mainline") this.queue.splice(i, 1);
      }
    }
    (_a = this.onSaveSeen) == null ? void 0 : _a.call(this, { ...this.seen });
    this.active = null;
    this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
    return true;
  }
  handleTap(x, y, bannerY = TUTORIAL_BANNER.y) {
    if (!this.active || this.active.fadingOut) return false;
    const rect = tutorialSkipRect(bannerY);
    const pad = TUTORIAL_BANNER.skipTouchPad;
    const hit = x >= rect.x - pad && x <= rect.x + rect.w + pad && y >= rect.y - pad && y <= rect.y + rect.h + pad;
    if (!hit) return false;
    return this.skipActive();
  }
  advance(elapsedMs, frozen) {
    var _a;
    if (frozen) return;
    const dt = Math.max(0, elapsedMs);
    if (this.active) {
      if (this.active.fadingOut) {
        this.active.fadeElapsedMs += dt;
        if (this.active.fadeElapsedMs >= TUTORIAL_TIMING.fadeOutMs) {
          this.active = null;
          this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
        }
        return;
      }
      this.active.elapsedMs += dt;
      const maxDur = (_a = this.active.spec.maxDurationMs) != null ? _a : TUTORIAL_TIMING.maxDurationMs;
      const fadeAt = Math.max(0, maxDur - TUTORIAL_TIMING.fadeOutMs);
      if (this.active.elapsedMs >= fadeAt) {
        this.active.fadingOut = true;
        this.active.fadeElapsedMs = Math.max(0, this.active.elapsedMs - fadeAt);
        if (this.active.fadeElapsedMs >= TUTORIAL_TIMING.fadeOutMs) {
          this.active = null;
          this.gapRemainingMs = TUTORIAL_TIMING.queueGapMs;
        }
      }
      return;
    }
    if (this.gapRemainingMs > 0) {
      this.gapRemainingMs = Math.max(0, this.gapRemainingMs - dt);
    }
    if (this.gapRemainingMs <= 0) {
      while (this.queue.length > 0) {
        const next = this.queue.shift();
        if (this.isEligible(next)) {
          this.activate(next);
          break;
        }
      }
    }
  }
  resetSeen() {
    var _a;
    this.seen = {};
    this.veteranMainlineBlocked = false;
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
    (_a = this.onSaveSeen) == null ? void 0 : _a.call(this, {});
  }
  getSnapshot() {
    var _a, _b, _c, _d, _e, _f, _g;
    return {
      activeId: (_b = (_a = this.active) == null ? void 0 : _a.spec.id) != null ? _b : null,
      activeText: (_d = (_c = this.active) == null ? void 0 : _c.spec.text) != null ? _d : null,
      activeScope: (_f = (_e = this.active) == null ? void 0 : _e.spec.scope) != null ? _f : null,
      fadingOut: Boolean((_g = this.active) == null ? void 0 : _g.fadingOut),
      queueIds: this.queue.map((item) => item.id),
      skipped: this.seen.skipped === true,
      veteranMainlineBlocked: this.veteranMainlineBlocked
    };
  }
};

// minigame/src/tutorial/render.ts
var INK = "#171c44";
var ACCENT = "#3b7be5";
var WARM_BG = "rgba(255, 251, 238, 0.95)";
var BORDER = "#2b3566";
function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
function drawIcon(ctx, kind, cx, cy, elapsedMs) {
  const bob = Math.sin(elapsedMs / 240) * 3;
  ctx.save();
  ctx.strokeStyle = ACCENT;
  ctx.fillStyle = ACCENT;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (kind === "drag_x" || kind === "wheel_x") {
    const dx = Math.sin(elapsedMs / 220) * 6;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx - 14, cy - 6);
    ctx.lineTo(cx - 20, cy);
    ctx.lineTo(cx - 14, cy + 6);
    ctx.moveTo(cx + 14, cy - 6);
    ctx.lineTo(cx + 20, cy);
    ctx.lineTo(cx + 14, cy + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + dx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#ff9f43";
    ctx.fill();
  } else if (kind === "tap_up" || kind === "wheel_up" || kind === "spring" || kind === "ring") {
    const dy = Math.sin(elapsedMs / 200) * 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16 + dy);
    ctx.lineTo(cx, cy - 14 + dy);
    ctx.moveTo(cx - 10, cy - 4 + dy);
    ctx.lineTo(cx, cy - 15 + dy);
    ctx.lineTo(cx + 10, cy - 4 + dy);
    ctx.stroke();
    if (kind === "ring") {
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 16, 0, Math.PI * 2);
      ctx.strokeStyle = "#f2b705";
      ctx.stroke();
    }
  } else if (kind === "star") {
    ctx.fillStyle = "#f6b93b";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + bob * 0.5 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === "enemy") {
    ctx.fillStyle = "#e85d5d";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 16, cy + 13);
    ctx.lineTo(cx - 16, cy + 13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 2, cy - 6, 4, 10);
    ctx.fillRect(cx - 2, cy + 7, 4, 4);
  } else if (kind === "flag") {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 15);
    ctx.lineTo(cx - 8, cy - 15);
    ctx.stroke();
    ctx.fillStyle = "#2bb673";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 15);
    ctx.lineTo(cx + 14, cy - 7);
    ctx.lineTo(cx - 8, cy + 1);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#ff9f43";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15 + bob * 0.4);
    ctx.lineTo(cx + 12, cy + bob * 0.4);
    ctx.lineTo(cx, cy + 15 + bob * 0.4);
    ctx.lineTo(cx - 12, cy + bob * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function drawTutorialBanner(ctx, art, active, bannerY = TUTORIAL_BANNER.y) {
  var _a, _b;
  const { alpha, slideY } = tutorialBannerAlpha(active);
  if (alpha <= 0.01) return;
  const box = { x: TUTORIAL_BANNER.x, y: bannerY + slideY, w: TUTORIAL_BANNER.w, h: TUTORIAL_BANNER.h };
  const skip = tutorialSkipRect(bannerY + slideY);
  const artLike = art;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (((_a = artLike == null ? void 0 : artLike.hasSprite) == null ? void 0 : _a.call(artLike, "fx_ribbon")) && artLike.sprite) {
    artLike.sprite(ctx, "fx_ribbon", box.x + box.w / 2, box.y + box.h / 2, box.w + 18, box.h + 18);
  } else {
    roundRect(ctx, box.x, box.y, box.w, box.h, 24);
    ctx.fillStyle = WARM_BG;
    ctx.fill();
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const iconCx = box.x + 52;
  const centerY = box.y + box.h / 2;
  drawIcon(ctx, active.spec.icon, iconCx, centerY, active.elapsedMs);
  const textLeft = box.x + 92;
  const textRight = skip.x - 14;
  const textCx = (textLeft + textRight) / 2;
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  (_b = ctx.strokeText) == null ? void 0 : _b.call(ctx, active.spec.text, textCx, centerY);
  ctx.fillStyle = INK;
  ctx.fillText(active.spec.text, textCx, centerY);
  if (artLike == null ? void 0 : artLike.panel) {
    artLike.panel(ctx, skip.x, skip.y, skip.w, skip.h, "ui_btn_secondary");
  } else {
    roundRect(ctx, skip.x, skip.y, skip.w, skip.h, 14);
    ctx.fillStyle = "#e8effd";
    ctx.fill();
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.font = "bold 23px sans-serif";
  ctx.fillStyle = INK;
  ctx.fillText("\u8DF3\u8FC7", skip.x + skip.w / 2, skip.y + skip.h / 2);
  ctx.restore();
}

// minigame/src/tutorial/index.ts
var version = 1;
var shared = new TutorialManager();
function onEnterStage(ctx) {
  shared.onEnterStage(ctx);
}
function onLeaveStage() {
  shared.onLeaveStage();
}
function onWorldTick(world, scheme, autoDoubleJump) {
  shared.onWorldTick(world, scheme, autoDoubleJump);
}
function advance(elapsedMs, frozen) {
  shared.advance(elapsedMs, frozen);
}
function handleTap(x, y, bannerY) {
  return shared.handleTap(x, y, bannerY);
}
function draw(ctx, art, stage, bannerY) {
  var _a, _b;
  if ((_b = (_a = stage == null ? void 0 : stage.sideMod) == null ? void 0 : _a.isFrozen) == null ? void 0 : _b.call(_a)) return;
  const active = shared.current;
  if (!active) return;
  drawTutorialBanner(ctx, art, active, bannerY);
}
function resetSeen() {
  shared.resetSeen();
}
function getSnapshot() {
  return shared.getSnapshot();
}
function enqueueTip(spec) {
  return shared.enqueue(spec);
}
var tutorialModule = {
  version,
  onEnterStage,
  onLeaveStage,
  onWorldTick,
  advance,
  handleTap,
  draw,
  resetSeen,
  getSnapshot
};
