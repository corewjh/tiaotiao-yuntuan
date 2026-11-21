import { DIFFICULTY, VIEW, WEATHER } from "../constants.ts";
import type { Difficulty, World } from "../types.ts";
import { Weather } from "../weather.ts";
import { HorizontalBoss } from "./horizontalBoss.ts";
import { randomInt } from "./motion.ts";
import { LIGHTNING_RADIUS, LIGHTNING_SPEED, Projectile } from "./projectile.ts";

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

export class ThunderCloud extends HorizontalBoss {
  private activePhase = 0;
  private rainTimer: number | null = null;

  constructor(difficulty: Difficulty = "normal") { super("thunder_cloud", 48, difficulty); }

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
    world.weather = phase ? new Weather({ mode: phase === 1 ? "rain" : phase === 2 ? "wind" : "lightning" }) : null;
    this.activePhase = phase;
    this.rainTimer = null;
    this.play("idle");
  }

  protected onPatrol(world: World) {
    if (this.activePhase !== 1) return;
    const { minWait, maxWait, warningTicks } = WEATHER.bossRain;
    this.rainTimer ??= randomInt(world.random, this.wait(minWait), this.wait(maxWait)) + warningTicks;
    if (--this.rainTimer === warningTicks) this.play("attack");
  }

  protected update(world: World) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.update(world);
    if (this.rainTimer === 0) {
      this.projectiles.push(new WeatherShot(this.x, this.y, 0, this.difficulty));
      this.rainTimer = null;
      this.play("idle");
    }
    const weather = world.weather;
    if (this.activePhase !== 2 || !weather?.gust) return;
    const tick = weather.tick % WEATHER.wind.interval;
    if (tick === WEATHER.wind.interval - WEATHER.wind.warningTicks) this.play("attack");
    else if (tick === 0 && !weather.gust.warning) {
      this.projectiles.push(new WeatherShot(this.x, this.y, weather.gust.direction, this.difficulty));
      this.play("idle");
    }
  }

  protected onHit(world: World) { this.syncWeather(world); }

  protected updateDefeat(world: World, age: number) {
    this.syncWeather(world);
    this.updateProjectiles(world);
    super.updateDefeat(world, age);
  }
}
