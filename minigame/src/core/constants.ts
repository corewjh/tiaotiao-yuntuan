// GAME_RULES §1 and DEV_SPEC §2.
export const TICK_MS = 60;
export const MAX_FRAME_STEPS = 5;
export const VIEW = 128;
export const CAMERA_LINE = 0.41;
// 240 × 320 reference version, ac.java:94–95. Art uses its own design size.
export const ORIGINAL_WIDTH = 240;
export const ORIGINAL_HEIGHT = 320;

export const CHARACTER = { white: 0, pink: 1, lazy: 2, egg: 3, amen: 4 } as const; // q.java:161, 331–346; CHARACTERS §2; M3.15 [本作] amen=4.
export const PINK_INVINCIBLE_JUMP = -11; // q.java:158–163; TODO(verify) CHARACTERS §2.
// [本作] TODO(verify): M3.11 / M3.14 / M3.15 skin dual-tier skill & Amen power constants.
export const SKIN_SKILLS = {
  pilotPassiveFallScale: 0.88,
  glideFallScale: 0.5,
  pilotDashVx: 6,
  pilotDashVy: -6,
  pilotDashTicks: 6,
  pilotDashRadius: 16,
  mageInvBonusTicks: 33,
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
  mechaOrbHitRadius: 8,
} as const;
// a.java:121–136, c.java:63–66,270–275 and q.java:346–361; TODO(verify) reference-screen conversion in CHARACTERS §3.
export const MAGNET_STEP = 9;
export const MAGNET_VIEW = { top: 12, bottom: 4 } as const;
export const CURSE_VIEW = { top: VIEW / 10, bottom: 0 } as const;
export const POWER_VIEW_PADDING = 2;

// GAME_RULES §2, PROTOTYPE_DIFFS B3. Default role, ac.java:112 and q.java:474–555.
const RISE_BOXES = [[28, 27], [28, 29], [29, 27]] as const;
export const PLAYER_BOX_PIXELS = {
  standing: [[28, 36]], // q.java:472–476 and ac.java:112, default role's first frame.
  rise: RISE_BOXES, spring: RISE_BOXES, double: RISE_BOXES, autoRise: RISE_BOXES,
  boost: [[29, 36]], fall: [[29, 33]], hurt: [[35, 37]], dead: [[31, 33]],
} as const;

// GAME_RULES §3–4. Boost advances gravity immediately (q.java:211–223).
export const GRAVITY = 1;
export const FALL_CAP = 7;
export const JUMP = { rise: -9, spring: -13, boost: -19, double: -5, triple: -7 } as const;
export const TAKEOFF_SPEED_FRAMES = 2;
export const WALK = 2;
export const RUN = 4;
export const COAST_DECAY = 1;
export const COAST_INTERVAL = 2;
export const LAND_WINDOW = 8;
export const LAND_BASE = 2;
export const PLATFORM_OFFSET = 3; // B4, c.java:143,157,169,183,707.
export const PLATFORM_SINK_FRAMES = 3; // Contact (2), then q.java state 2 and state 1 updates (130–138, 122–129).
export const FINISH_LAND_OFFSET = 1; // c.java:134–139.
export const AUTO_RISE_STEP = -5; // q.java:297–303, state 13.
export const AUTO_RISE_CAMERA_END = VIEW / 4;
export const UNDERSIDE_BUFFER = 10;

// GAME_RULES §5, §6, §9 and PROTOTYPE_DIFFS B5. ac.java:107; c.java:73–76.
export const OBJECT = {
  platform: 0, vanish: 1, spike: 2, spring: 3, boost: 4, ring: 5, checkpointFlag: 6, medal: 7, orb: 9,
  firstEnemy: 10, lastEnemy: 16, finishFlag: 17, thinCloud: 19, flipCloud: 20,
} as const;
export const MARKER = { start: -1, checkpoint: -2, upperCheckpoint: -3, autoRise: -4, goal: -5 } as const;
const CLOUD_BOX_PIXELS = [46, 18] as const;
export const OBJECT_BOX_PIXELS: Readonly<Record<number, readonly [number, number]>> = {
  0: CLOUD_BOX_PIXELS, 1: [46,18], 2: [46,18], 3: CLOUD_BOX_PIXELS, 4: [67,20], 5: [70,20],
  7: [21,21], 9: [22,22], 10: [41,38], 11: [41,35], 12: [28,26], 13: [59,37],
  14: [26,52], 15: [32,37], 16: [31,47], 17: [56,68], [OBJECT.thinCloud]: CLOUD_BOX_PIXELS,
  [OBJECT.flipCloud]: CLOUD_BOX_PIXELS,
};
// [本作] TODO(verify): GAME_RULES §15 / DEV_SPEC M3.1. Distances and fixed logic ticks.
export const WEATHER = {
  rain: { sink: 1.2, recover: 0.3, maxDepth: 90 },
  sun: { exposureTicks: 51, meltTicks: 17 },
  wind: { interval: 120, duration: 40, warningTicks: 25, speed: 1.2 },
  lightning: { interval: 75, warningTicks: 20, springTicks: 68, flickerTicks: 20 },
  bossRain: { minWait: 24, maxWait: 56, warningTicks: 16, spread: 48 },
  bossWind: { secondTick: 20, lowerOffset: 60 },
  bossBolt: { interval: 90, warningTicks: 24, radiusPx: 20 },
  bossGrace: 30,
} as const;
export const PATROL_SPEED = 1; // B6, c.java:79–99, including the turn after crossing an endpoint.
export const PATROL_ABOVE_PX = 65; // B6, c.java:63–71.
export const VANISH_TICKS = 49;
// [本作] TODO(verify): GAME_RULES §16 / DEV_SPEC M3.2, M3.3d, M3.3g. Movement magnitudes reuse the main campaign's constants.
export const FLIP = {
  switchTicks: 6,
  hoverTicks: 12,
  invertedDeathMargin: 20,
  vanishTicks: VANISH_TICKS,
  boss: {
    patrolY: 28,
    firstFlip: 64,
    flipIntervals: [180, 180, 150],
    flipWarning: 40,
    shotInterval: 90,
    shotSpacing: 15,
    grace: 30,
    pulse: { interval: 180, warning: 16, duration: 20, gravityScale: 2 },
  },
} as const;
export const VANISH_VISIBLE_TICKS = 3; // B10, c.java:430–441.
export const SPRING_PRESSED_TICKS = 3;
export const RING_BREAK_TICKS = 3;
export const RING_VERTICAL_PADDING = 6;
export const RING_POINTS = [[3,1000], [6,800], [9,600], [Infinity,400]] as const;
export const INVINCIBLE_TICKS = 160;
export const ENEMY_HIT_X = 3;
export const ENEMY_HIT_Y = -12;
export const ENEMY_HIT_GRAVITY = 2;
export const ENEMY_HIT_TURN = Math.PI; // c.java:357–361, two directions alternate.

// GAME_RULES §7–9b.
export const BLINK_TICKS = 50;
export const HURT_SPEED = -6;
export const DEATH_SPEED = -13;
export const DEATH_MARGIN = 20;
// TODO(verify): [本作] M2.6, GAME_RULES §7 / BOSSES §1.
export const HURT_RUN = RUN / 2;
export const ARENA_CLOUD_TICKS = 10;
export const BOSS_REVIVE_MEDALS = 10;
export const BOSS_REVIVE_MIN_SECONDS = 60;
// TODO(verify): [本作] M2.6, GAME_RULES §7 / BOSSES §1. Boss-only coefficients.
export const DIFFICULTY = {
  normal: { bossHp: 60, wait: 1, projectileSpeed: 1, hazardBox: 1, gloomSummonTicks: 160 },
  easy: { bossHp: 40, wait: 1.5, projectileSpeed: 0.75, hazardBox: 0.8, gloomSummonTicks: 240 },
} as const;
// TODO(verify): [本作] GAME_RULES §10b. Both difficulties, every stage.
export const PLAYER_DAMAGE_SCALE = 0.8;
export const DOUBLE_JUMP_BUFFER_TICKS = 2;
export const MEDAL_LOSS = 10;
export const SMALL_SCATTER = 4;
export const INITIAL_LIVES = 3;
export const EXTRA_LIFE_MEDALS = 50;
export const EXTRA_LIFE_FLASH_FRAMES = 19; // c.java:403–410, x.java:4988–4997.
export const HUD_FLASH_PERIOD = 4;
export const INVINCIBLE_FLASH_BELOW = 32; // x.java:4746–4752.
export const INITIAL_SECONDS = 300;
export const TICKS_PER_SECOND = 16;
export const WARNING_SECONDS = 10;
export const MEDAL_POINTS = 100;
export const ENEMY_POINTS = 2000;
export const TIME_BONUS_MAX = 12000;
export const TIME_BONUS_PER_SECOND = 100;
// TODO(verify): [本作] Crown rating thresholds and reveal interval (GAME_RULES §8).
export const CROWN_TIME_SECONDS = 120;
export const CROWN_TIME_SECONDS_BOSS = 180; // TODO(verify): [本作] Boss third crown (GAME_RULES §8).
export const CROWN_CLEAR_COUNT = 1;
export const CROWN_COLLECTION_COUNT = 2;
export const MAX_CROWNS = 3;
export const CROWN_REVEAL_TICKS = 4;
export const FINISH_FRAMES = 33; // x.java:2268–2278, case 15.

// B1/B2/B9. These animation coordinates are in the original screen's pixel space.
export const CHECKPOINT_CAMERA_LINE = 0.9; // x.java:2185–2187.
export const COMBO_LABEL = { offset: 26, velocity: -20, gravity: 5, visible: 30 } as const; // q.java:625–653
export const SCATTER = { min: 5, max: 60, slow: 6, fast: 12, precision: 100, margin: 30 } as const; // g.java:24–60

// GAME_RULES §10. TODO(verify): confirm the joystick thresholds on a device.
export const JOYSTICK = { area: 136, radius: 55, knob: 22, horizontal: 0.35, jump: -0.55, rearm: -0.35,
  angle: Math.PI / 6 } as const;

// GAME_RULES §13 [本作] TODO(verify).
export const ENDLESS = {
  spawnXs: [4, 28, 52, 76, 100],
  spawnX: 52,
  worldStep: 4500,
  worldCount: 8,
  seamRise: 68,
  seamRun: 60,
  spikeClearance: 62,
  spikeHorizontalPadding: 4,
  orbInterval: 1000,
  orbOffset: 24,
  aheadPieces: 2,
  keepBelow: VIEW,
  lives: 1,
  unitsPerMeter: 10,
  unlockLevel: 3,
} as const;

// [本作] TODO(verify): DEV_SPEC M2.10b and GAME_RULES §13b. Counts are per 1000 world units.
export const ENDLESS_TIERS = [
  { gap: [24, 38], doubles: 0, pathVanish: .00, sideVanish: .05, spike: .00, sideMove: .00, pathMove: .00, enemies: 3, springs: 2, boosts: 1, width: [3, 4], orbInterval: 1000, cloudSpeed: 0 },
  { gap: [26, 40], doubles: 1, pathVanish: .05, sideVanish: .10, spike: .00, sideMove: .05, pathMove: .00, enemies: 4, springs: 2, boosts: 1, width: [2, 3], orbInterval: 1200, cloudSpeed: .6 },
  { gap: [26, 42], doubles: 1, pathVanish: .10, sideVanish: .15, spike: .05, sideMove: .10, pathMove: .05, enemies: 6, springs: 2, boosts: 1, width: [2, 3], orbInterval: 1400, cloudSpeed: .7 },
  { gap: [28, 44], doubles: 2, pathVanish: .15, sideVanish: .20, spike: .10, sideMove: .15, pathMove: .10, enemies: 8, springs: 1, boosts: 1, width: [1, 3], orbInterval: 1600, cloudSpeed: .8 },
  { gap: [28, 46], doubles: 2, pathVanish: .20, sideVanish: .25, spike: .12, sideMove: .15, pathMove: .15, enemies: 10, springs: 1, boosts: 1, width: [1, 2], orbInterval: 1800, cloudSpeed: .9 },
  { gap: [30, 48], doubles: 3, pathVanish: .30, sideVanish: .30, spike: .15, sideMove: .20, pathMove: .15, enemies: 12, springs: 1, boosts: 1, width: [1, 2], orbInterval: 2000, cloudSpeed: 1 },
  { gap: [30, 50], doubles: 3, pathVanish: .40, sideVanish: .35, spike: .18, sideMove: .20, pathMove: .20, enemies: 14, springs: 1, boosts: 0, width: [1, 2], orbInterval: 2200, cloudSpeed: 1.1 },
  { gap: [32, 52], doubles: 4, pathVanish: .50, sideVanish: .40, spike: .20, sideMove: .25, pathMove: .20, enemies: 16, springs: 1, boosts: 0, width: [1, 2], orbInterval: 2500, cloudSpeed: 1.2 },
] as const;

// [本作] TODO(verify): DEV_SPEC M2.10b. Placement ranges follow design_boss_levels.py's design_climb/check.
export const ENDLESS_GEN = {
  heightPerTier: 300, rateUnits: 1000,
  pieceHeight: [150, 260], maxAttempts: 20,
  jumpLimit: { spring: 96, boost: 170 },
  doubleGap: [58, 64], springGap: [78, 92], boostGap: 160, boostOffset: 22,
  pathShift: 52, sideSpacing: 6, spikeSideDistance: 34,
  pathPatrol: [18, 36], sidePatrol: [18, 30],
  fallbackGap: 34, fallbackShift: 30, fallbackRows: 6,
  medalPairSpacing: 38, medalPairShift: 8, medalCenterOffset: 4,
  springMedals: { count: 5, offset: 12, spacing: 13 },
  boostMedals: { count: 9, spacing: 16, centerOffset: 14 },
  enemyGap: 30, enemyVerticalOffset: 4, enemyClearance: 16, enemyTries: 20,
  enemyLeft: [0, 20], enemyRight: [70, 90], enemyPatrol: [16, 40],
  scoreRingsByWorld: [3, 4, 6, 3, 3, 4, 8, 10], scoreRingOffset: 30, scoreRingLeftOffset: 10,
} as const;

// [本作] TODO(verify): DEV_SPEC M2.10b §上升云海. Distances are in world units.
export const ENDLESS_CLOUD = {
  startMeters: 200,
  maxBelowCamera: VIEW,
  catcherDrop: VIEW / 2,
  reviveDrop: VIEW,
  warningDistance: VIEW / 2,
} as const;

// TODO(verify): GAME_RULES §14 and DEV_SPEC M2.10. Upgrade values start at layer 0.
export const PERKS = {
  firstOfferHeight: 1000, // TODO(verify): world units
  offerGapIncrease: 500, // TODO(verify): world units
  maxOfferGap: 2500, // TODO(verify): DEV_SPEC M2.12, world units
  maxChoices: 3, // TODO(verify)
  maxOwned: 5, // TODO(verify)
  consumableMaxCharges: 3, // TODO(verify): DEV_SPEC M2.10c
  maxRerolls: 1, // TODO(verify): per run
  shieldBlinkTicks: 50, // TODO(verify)
  frenzyMedalLossMultiplier: 2, // TODO(verify)
  cards: {
    shield: { name: "云护盾", category: "consumable", effect: "抵伤" },
    keeper: { name: "星星保管", category: "defense", values: [MEDAL_LOSS, 7, 5, 3] }, // TODO(verify)
    catcher: { name: "兜底云", category: "consumable", effect: "托回" },
    invTime: { name: "无敌延长", category: "defense", values: [INVINCIBLE_TICKS, 200, 250, 300] }, // TODO(verify)
    spring: { name: "弹力云", category: "movement", values: [JUMP.spring, -14, -15, -16] }, // TODO(verify)
    airJump: { name: "空中补跳", category: "consumable", effect: "补跳" },
    light: { name: "轻盈", category: "movement", values: [1, 1.1, 1.2, 1.3] }, // TODO(verify)
    magnet: { name: "星星磁铁", category: "score", values: [0, 6, 12, 18] }, // TODO(verify)
    ringCore: { name: "环心吸附", category: "score", values: [0, 1, 2, 3] }, // TODO(verify): offset from RING_POINTS
    bounty: { name: "撞怪奖金", category: "score", values: [1, 1.5, 2, 2.5] }, // TODO(verify)
    frenzy: { name: "高空狂热", category: "tradeoff", values: [1, 1.3, 1.6, 2] }, // TODO(verify)
    allIn: { name: "孤注一掷", category: "tradeoff", values: [0, 2] }, // TODO(verify): one-time shield charges
    fbStars: { name: "星星补给", category: "fallback", values: [10] }, // TODO(verify)
    fbScore: { name: "积分奖励", category: "fallback", values: [1000] }, // TODO(verify)
  },
} as const;
