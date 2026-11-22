// M3.1 Boss 雷雨云 (moved from core/boss in M3.3b; ships in subpkg_side1/side1.js).
import { DIFFICULTY, VIEW, WEATHER } from "../core/constants.ts";
import type { Difficulty, World } from "../core/types.ts";
import { Weather } from "./weather.ts";
import { hurt } from "../core/collide.ts";
import { BOSS_PIXELS_X, LIGHTNING_ANIMATION, registerBossPoses } from "../core/boss/animation.ts";
import type { AnimationData } from "../core/boss/animation.ts";
import { registerBossType } from "../core/boss/registry.ts";
import { HorizontalBoss } from "../core/boss/horizontalBoss.ts";
import { randomInt } from "../core/boss/motion.ts";
import { LIGHTNING_RADIUS, LIGHTNING_SPEED, Projectile } from "../core/boss/projectile.ts";
import { dropBossStars } from "../sideBossStars.ts";

class WeatherShot extends Projectile {
  readonly kind: "raindrop" | "whirlwind";
  readonly frame = 0;
  protected readonly radius = LIGHTNING_RADIUS;

  constructor(x: number, y: number, direction: -1 | 0 | 1, difficulty: Difficulty) {
    super(x, y, difficulty);
    this.kind = direction === 0 ? "raindrop" : "whirlwind";
    const edge = VIEW + LIGHTNING_RADIUS;
    const speed = LIGHTNING_SPEED * DIFFICULTY[difficulty].projectileSpeed;
    this.motion.aim(direction === 0 ? x : direction < 0 ? -LIGHTNING_RADIUS : edge,
      direction === 0 ? edge : y, speed);
  }

  protected update() { return this.motion.step(); }
}

// World steps weather before the Boss. Hold this phase's clock at zero during the transition.
class PhaseWeather extends Weather {
  private remaining: number = WEATHER.bossGrace;
  override step(objects: Parameters<Weather["step"]>[0], camera: number, random: () => number, playerY = camera + VIEW) {
    if (this.remaining > 0) { this.remaining--; return; }
    super.step(objects, camera, random, playerY);
  }
}

// Independent side-boss poses. Keep the approved contact rectangles while replacing the animation data.
const POSES: AnimationData = {
  actions: {
    idle: { loop: true, steps: [[0, 1]] },
    attack: { loop: true, steps: [[1, 1]] },
    hurt: { loop: true, steps: [[2, 1]] },
  },
  frames: [{ boxes: [[[-27, -41, 39, 40]]] }, { boxes: [[[-27, -42, 38, 41]]] }, { boxes: [] }],
  groups: { 0: "body" },
};
registerBossPoses("thunder_cloud", POSES);

export class ThunderCloud extends HorizontalBoss {
  override readonly ownsWeather = true;
  override readonly framesByAction = true;
  override readonly arenaFocus = [60, 0] as const;
  private activePhase = 0;
  private rainTimer: number | null = null;

  boltX = 0;
  boltAge = -1;

  constructor(difficulty: Difficulty = "normal") { super("thunder_cloud", 32, difficulty); }

  get phaseNumber() {
    if (this.hp <= 0) return 0;
    if (this.hp * 3 <= this.maxHp) return 3;
    return this.hp * 3 <= this.maxHp * 2 ? 2 : 1;
  }

  get rainWarning() {
    return this.rainTimer !== null && this.rainTimer <= WEATHER.bossRain.warningTicks;
  }

  private syncWeather(world: World) {
    const phase = this.phaseNumber;
    if (phase === this.activePhase) return;
    world.weather?.stop();
    world.weather = phase ? new PhaseWeather(phase === 1
      ? { mode: "rain", rainSinkMax: 20 }
      : { mode: phase === 2 ? "wind" : "lightning" }) : null;
    this.activePhase = phase;
    this.boltAge = -1;
    this.rainTimer = null;
    this.play("idle");
  }

  protected onPatrol(world: World) {
    if (this.activePhase !== 1 || !world.weather?.tick) return;
    const { minWait, maxWait, warningTicks } = WEATHER.bossRain;
    this.rainTimer ??= randomInt(world.random, this.wait(minWait), this.wait(maxWait)) + warningTicks;
    if (--this.rainTimer === warningTicks) this.play("attack");
  }

  protected update(world: World) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.update(world);
    if (this.rainTimer === 0) {
      for (const offset of [0, -WEATHER.bossRain.spread, WEATHER.bossRain.spread]) {
        this.projectiles.push(new WeatherShot(this.x + offset, this.y, 0, this.difficulty));
      }
      this.rainTimer = null;
      this.play("idle");
    }
    const weather = world.weather;
    if (this.activePhase === 3 && weather && weather.tick > 0) {
      if (weather.tick % this.wait(WEATHER.bossBolt.interval) === 0) {
        this.boltX = world.player.x;
        this.boltAge = 0;
      } else if (this.boltAge >= 0) {
        this.boltAge++;
        if (this.boltAge >= WEATHER.bossBolt.warningTicks + LIGHTNING_ANIMATION.frames * LIGHTNING_ANIMATION.ticks_per_frame) {
          this.boltAge = -1;
        }
      }
    }
    if (this.activePhase !== 2 || !weather?.gust) return;
    const tick = weather.tick % WEATHER.wind.interval;
    if (tick === WEATHER.wind.interval - WEATHER.wind.warningTicks) this.play("attack");
    else if (!weather.gust.warning && (tick === 0 || tick === WEATHER.bossWind.secondTick)) {
      const y = this.y + (tick === 0 ? 0 : WEATHER.bossWind.lowerOffset);
      this.projectiles.push(new WeatherShot(this.x, y, weather.gust.direction, this.difficulty));
      this.play("idle");
    }
  }

  protected override collide(world: World) {
    if (super.collide(world)) return true;
    const player = world.player;
    if (this.boltAge !== WEATHER.bossBolt.warningTicks || !this.canReceiveContact(player)) return false;
    const distance = Math.abs(player.x - this.boltX) * BOSS_PIXELS_X;
    if (distance > WEATHER.bossBolt.radiusPx * DIFFICULTY[this.difficulty].hazardBox) return false;
    hurt(world);
    return true;
  }

  protected onHit(world: World) {
    dropBossStars(world, this.x, this.y);
    this.syncWeather(world);
  }

  protected updateDefeat(world: World, age: number) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
}

registerBossType("thunder_cloud", ThunderCloud);
