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
  mainlineCheckpointTip: () => mainlineCheckpointTip,
  mainlineDjumpTip: () => mainlineDjumpTip,
  mainlineEnemyTip: () => mainlineEnemyTip,
  mainlineMoveTip: () => mainlineMoveTip,
  mainlineRingTip: () => mainlineRingTip,
  mainlineSpringTip: () => mainlineSpringTip,
  mainlineStarTip: () => mainlineStarTip,
  onEnterStage: () => onEnterStage,
  onLeaveStage: () => onLeaveStage,
  onWorldTick: () => onWorldTick,
  resetSeen: () => resetSeen,
  sanitizeTutorialSeen: () => sanitizeTutorialSeen,
  saveTutorialSeenToStorage: () => saveTutorialSeenToStorage,
  sideEntryTip: () => sideEntryTip,
  tutorialBannerAlpha: () => tutorialBannerAlpha,
  tutorialModule: () => tutorialModule,
  tutorialSkipRect: () => tutorialSkipRect,
  version: () => version
});
module.exports = __toCommonJS(index_exports);

// minigame/src/core/constants.ts
var VIEW = 128;
var CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3, amen: 4 };
var SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  magePortalCooldown: 10,
  mageMaxExtraJumps: 3,
  mageBlastRx: 22,
  mageBlastRy: 20,
  grapeMoveRiseSpeed: -9.8,
  shockwaveRiseSpeed: -10,
  shockwaveHalfW: 1.8,
  shockwaveHalfH: 1.25,
  ninjaTurnTicks: 6,
  ninjaMoveScale: 1.22,
  ninjaDashSpeed: 7,
  ninjaDashVy: -2,
  ninjaDashTicks: 6,
  ninjaDashRadius: 18,
  mintPassiveMagnetRadius: 24,
  mintPassiveMagnetStep: 3,
  sleepShieldBlinkTicks: 50,
  milkSpringHangTicks: 2,
  milkSlowRatio: 0.6,
  milkStarExtendTicks: 4,
  milkMaxExtendTicks: 40,
  scatterInterval: 20,
  scatterSpeed: 6,
  scatterMaxShots: 12,
  scatterAngles: [-Math.PI / 4, 0, Math.PI / 4],
  mechaAuraRadius: 20,
  mechaOrbitRadius: 22,
  mechaOrbitSpeed: 0.32,
  mechaOrbHitRadius: 8
};
var CURSE_VIEW = { top: VIEW / 10, bottom: 0 };
var JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 };
var RUN = 4;
var AUTO_RISE_CAMERA_END = VIEW / 4;
var OBJECT = {
  platform: 0,
  vanish: 1,
  spike: 2,
  spring: 3,
  boost: 4,
  ring: 5,
  checkpointFlag: 6,
  medal: 7,
  orb: 9,
  firstEnemy: 10,
  lastEnemy: 16,
  finishFlag: 17,
  thinCloud: 19,
  flipCloud: 20
};
var MARKER = { start: -1, checkpoint: -2, upperCheckpoint: -3, autoRise: -4, goal: -5 };
var CLOUD_BOX_PIXELS = [46, 18];
var OBJECT_BOX_PIXELS = {
  0: CLOUD_BOX_PIXELS,
  1: [46, 18],
  2: [46, 18],
  3: CLOUD_BOX_PIXELS,
  4: [67, 20],
  5: [70, 20],
  7: [21, 21],
  9: [22, 22],
  10: [41, 38],
  11: [41, 35],
  12: [28, 26],
  13: [59, 37],
  14: [26, 52],
  15: [32, 37],
  16: [31, 47],
  17: [56, 68],
  [OBJECT.thinCloud]: CLOUD_BOX_PIXELS,
  [OBJECT.flipCloud]: CLOUD_BOX_PIXELS
};
var INVINCIBLE_TICKS = 160;
var HURT_RUN = RUN / 2;
var MEDAL_LOSS = 10;
var JOYSTICK = {
  area: 136,
  radius: 55,
  knob: 22,
  horizontal: 0.35,
  jump: -0.55,
  rearm: -0.35,
  angle: Math.PI / 6
};
var ENDLESS_CLOUD = {
  startMeters: 200,
  maxBelowCamera: VIEW,
  catcherDrop: VIEW / 2,
  reviveDrop: VIEW,
  warningDistance: VIEW / 2
};
var PERKS = {
  firstOfferHeight: 1e3,
  // TODO(verify): world units
  offerGapIncrease: 500,
  // TODO(verify): world units
  maxOfferGap: 2500,
  // TODO(verify): DEV_SPEC M2.12, world units
  maxChoices: 3,
  // TODO(verify)
  maxOwned: 5,
  // TODO(verify)
  consumableMaxCharges: 3,
  // TODO(verify): DEV_SPEC M2.10c
  maxRerolls: 1,
  // TODO(verify): per run
  shieldBlinkTicks: 50,
  // TODO(verify)
  frenzyMedalLossMultiplier: 2,
  // TODO(verify)
  cards: {
    shield: { name: "\u4E91\u62A4\u76FE", category: "consumable", effect: "\u62B5\u4F24" },
    keeper: { name: "\u661F\u661F\u4FDD\u7BA1", category: "defense", values: [MEDAL_LOSS, 7, 5, 3] },
    // TODO(verify)
    catcher: { name: "\u515C\u5E95\u4E91", category: "consumable", effect: "\u6258\u56DE" },
    invTime: { name: "\u65E0\u654C\u5EF6\u957F", category: "defense", values: [INVINCIBLE_TICKS, 200, 250, 300] },
    // TODO(verify)
    spring: { name: "\u5F39\u529B\u4E91", category: "movement", values: [JUMP.spring, -14, -15, -16] },
    // TODO(verify)
    airJump: { name: "\u7A7A\u4E2D\u8865\u8DF3", category: "consumable", effect: "\u8865\u8DF3" },
    light: { name: "\u8F7B\u76C8", category: "movement", values: [1, 1.1, 1.2, 1.3] },
    // TODO(verify)
    magnet: { name: "\u661F\u661F\u78C1\u94C1", category: "score", values: [0, 6, 12, 18] },
    // TODO(verify)
    ringCore: { name: "\u73AF\u5FC3\u5438\u9644", category: "score", values: [0, 1, 2, 3] },
    // TODO(verify): offset from RING_POINTS
    bounty: { name: "\u649E\u602A\u5956\u91D1", category: "score", values: [1, 1.5, 2, 2.5] },
    // TODO(verify)
    frenzy: { name: "\u9AD8\u7A7A\u72C2\u70ED", category: "tradeoff", values: [1, 1.3, 1.6, 2] },
    // TODO(verify)
    allIn: { name: "\u5B64\u6CE8\u4E00\u63B7", category: "tradeoff", values: [0, 2] },
    // TODO(verify): one-time shield charges
    fbStars: { name: "\u661F\u661F\u8865\u7ED9", category: "fallback", values: [10] },
    // TODO(verify)
    fbScore: { name: "\u79EF\u5206\u5956\u52B1", category: "fallback", values: [1e3] }
    // TODO(verify)
  }
};

// minigame/src/core/objects.ts
var isEnemy = (type) => type >= OBJECT.firstEnemy && type <= OBJECT.lastEnemy;

// minigame/src/core/runModifiers.ts
var { cards } = PERKS;
var DEFAULT_RUN_MODIFIERS = Object.freeze({
  medalLoss: cards.keeper.values[0],
  invincibleTicks: cards.invTime.values[0],
  springSpeed: cards.spring.values[0],
  airJumpCharges: 0,
  movementScale: cards.light.values[0],
  medalReach: cards.magnet.values[0],
  ringReach: cards.ringCore.values[0],
  enemyScoreScale: cards.bounty.values[0],
  finalScoreScale: cards.frenzy.values[0],
  shieldBlinkTicks: 0,
  consumeShield: () => false,
  consumeCatcher: () => false,
  consumeAirJump: () => {
  }
});

// minigame/src/core/player.ts
function canUseInvincibleJump(p) {
  if (p.character !== CHARACTER.white || p.invincible <= 0) return false;
  return p.skin === "skin-white-mage" ? p.extraJumps >= 1 && p.extraJumps < SKIN_SKILLS.mageMaxExtraJumps : p.extraJumps === 1 && p.skin !== "palette-white";
}
function canDoubleJump(p, m = DEFAULT_RUN_MODIFIERS) {
  return p.state !== "standing" && p.state !== "autoRise" && p.state !== "hurt" && p.state !== "dead" && p.vy * (p.flip ? p.flip.direction : 1) > JUMP.double && (p.extraJumps === 0 || canUseInvincibleJump(p) || m.airJumpCharges > 0);
}

// minigame/src/tutorial/copy.ts
function mainlineMoveTip(scheme) {
  return {
    id: "move",
    scope: "mainline",
    text: scheme === "wheel" ? "\u5DE6\u53F3\u63A8\u8F6E\u76D8\u79FB\u52A8" : "\u6309\u4F4F\u5C4F\u5E55\u5DE6\u53F3\u62D6\u52A8",
    icon: scheme === "wheel" ? "wheel_x" : "drag_x"
  };
}
function mainlineDjumpTip(scheme, autoDoubleJump) {
  const text = scheme === "wheel" ? "\u5F80\u4E0A\u63A8\u8F6E\u76D8\uFF0C\u518D\u8DF3\u4E00\u6B21" : autoDoubleJump ? "\u624B\u6307\u4E0A\u63A8\uFF0C\u81EA\u52A8\u4E8C\u6BB5\u8DF3" : "\u8DF3\u5230\u9AD8\u5904\u70B9\u4E00\u4E0B\uFF0C\u518D\u8DF3\u4E00\u6B21";
  return {
    id: "djump",
    scope: "mainline",
    text,
    icon: scheme === "wheel" ? "wheel_up" : "tap_up"
  };
}
function mainlineStarTip(economyOpen) {
  return {
    id: "star",
    scope: "mainline",
    text: economyOpen ? "\u5403\u661F\u661F\uFF0C\u6512\u661F\u661F\u5E01" : "\u5403\u661F\u661F\uFF0C\u62FF\u9AD8\u5206",
    icon: "star"
  };
}
function mainlineSpringTip() {
  return {
    id: "spring",
    scope: "mainline",
    text: "\u8E29\u5F39\u7C27\u4E91\uFF0C\u8DF3\u5F97\u66F4\u9AD8",
    icon: "spring"
  };
}
function mainlineRingTip() {
  return {
    id: "ring",
    scope: "mainline",
    text: "\u5F80\u4E0A\u7A7F\u8FC7\u5149\u73AF\uFF0C\u52A0\u901F\u51B2",
    icon: "ring"
  };
}
function mainlineEnemyTip() {
  return {
    id: "enemy",
    scope: "mainline",
    text: "\u4E0A\u5347\u649E\u98DE\u654C\u4EBA\uFF0C\u4E0B\u843D\u522B\u8E29\u5230",
    icon: "enemy"
  };
}
function mainlineCheckpointTip() {
  return {
    id: "checkpoint",
    scope: "mainline",
    text: "\u6389\u4E0B\u53BB\u4F1A\u4ECE\u8FD9\u91CC\u91CD\u6765",
    icon: "flag"
  };
}
function sideEntryTip(mode) {
  switch (mode) {
    case "side1":
      return { id: "side1", scope: "side", text: "\u96E8\u6C89\u65E5\u5316\u98CE\u63A8\u4E91\uFF0C\u96F7\u51FB\u53D8\u5F39\u7C27", icon: "spark" };
    case "side2":
      return { id: "side2", scope: "side", text: "\u5012\u5760\u649E\u4E91\u5E95\u5F39\u8DF3\uFF0C\u8FC7\u5173\u9700\u7FFB\u56DE", icon: "spark" };
    case "side3":
      return { id: "side3", scope: "side", text: "\u843D\u4E0A\u6F29\u6DA1\u4E91\uFF0C\u4ECE\u540C\u8272\u51FA\u53E3\u5F39\u51FA", icon: "ring" };
    case "side4":
      return { id: "side4", scope: "side", text: "\u9009\u989C\u8272\u5F39\u97F3\uFF0C\u8E29\u53D1\u5149\u4E91\u6536\u4E50\u53E5", icon: "spark" };
    default:
      return null;
  }
}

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
  moveDismissDistance: 16,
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
    this.stageElapsedMs = 0;
    this.horizontalTravel = 0;
    this.landingCount = 0;
    this.prevMedals = 0;
    this.prevCheckpoint = MARKER.start;
    this.worldInitialized = false;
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
  resetStageRunState() {
    this.active = null;
    this.queue.length = 0;
    this.gapRemainingMs = 0;
    this.stageElapsedMs = 0;
    this.horizontalTravel = 0;
    this.landingCount = 0;
    this.prevMedals = 0;
    this.prevCheckpoint = MARKER.start;
    this.worldInitialized = false;
  }
  onEnterStage(ctx) {
    this.stageCtx = ctx;
    this.controlScheme = ctx.controlScheme;
    this.autoDoubleJump = ctx.autoDoubleJump;
    this.syncContext(ctx);
    this.resetStageRunState();
  }
  onLeaveStage() {
    this.stageCtx = null;
    this.resetStageRunState();
  }
  onWorldTick(world, scheme, autoDoubleJump) {
    if (scheme !== void 0) this.controlScheme = scheme;
    if (autoDoubleJump !== void 0) this.autoDoubleJump = autoDoubleJump;
    const ctx = this.stageCtx;
    if (!ctx) return;
    if (!this.worldInitialized) {
      this.worldInitialized = true;
      this.prevMedals = world.medals;
      this.prevCheckpoint = world.checkpoint;
    }
    this.horizontalTravel += Math.abs(world.player.x - world.player.px);
    if (this.horizontalTravel >= TUTORIAL_TIMING.moveDismissDistance) {
      this.dismissActiveEarly("move");
    }
    if (world.player.landed) this.landingCount++;
    if (world.sounds.includes("double_jump")) {
      this.dismissActiveEarly("djump");
    } else if (ctx.mode === "mainline" && this.landingCount >= 2 && canDoubleJump(world.player, world.modifiers)) {
      this.enqueue(mainlineDjumpTip(this.controlScheme, this.autoDoubleJump));
    }
    if (ctx.mode === "mainline" || ctx.mode === "boss" || ctx.mode === "endless") {
      if (world.sounds.includes("medal") || world.medals > this.prevMedals) {
        this.dismissActiveEarly("star");
      }
      if (world.sounds.includes("spring")) {
        this.dismissActiveEarly("spring");
      }
      if (world.sounds.includes("boost")) {
        this.dismissActiveEarly("ring");
      }
      const top = world.camera;
      const bottom = world.camera + VIEW;
      for (const obj of world.objects) {
        if (obj.consumed || obj.y < top || obj.y > bottom) continue;
        if (obj.type === OBJECT.medal) {
          this.enqueue(mainlineStarTip(ctx.economyOpen));
        } else if (obj.type === OBJECT.spring) {
          this.enqueue(mainlineSpringTip());
        } else if (obj.type === OBJECT.boost) {
          this.enqueue(mainlineRingTip());
        } else if (isEnemy(obj.type) && obj.hit === null) {
          this.enqueue(mainlineEnemyTip());
        }
      }
      if (world.checkpoint !== this.prevCheckpoint && world.checkpoint !== MARKER.start) {
        this.enqueue(mainlineCheckpointTip());
      }
    }
    this.prevMedals = world.medals;
    this.prevCheckpoint = world.checkpoint;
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
    if (this.stageCtx) {
      this.stageElapsedMs += dt;
      if (this.stageElapsedMs >= TUTORIAL_TIMING.startDelayMs) {
        if (this.stageCtx.mode === "mainline" && this.stageCtx.levelId === 1 && this.horizontalTravel < TUTORIAL_TIMING.moveDismissDistance) {
          this.enqueue(mainlineMoveTip(this.controlScheme));
        } else {
          const sideTip = sideEntryTip(this.stageCtx.mode);
          if (sideTip) this.enqueue(sideTip);
        }
      }
    }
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
