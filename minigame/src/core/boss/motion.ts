// l.java:93–195 uses 1/1024 units and a quarter-degree lookup for direction.
const FIXED = 1024;
const sin = (quarterDegrees: number) => {
  const radians = quarterDegrees * Math.PI / 720;
  return Math.sign(Math.sin(radians)) * Math.floor(Math.abs(Math.sin(radians)) * FIXED);
};
const tangent = Array.from({ length: 360 }, (_, i) => Math.floor(Math.tan(i * Math.PI / 720) * FIXED));

function angle(dx: number, dy: number) {
  if (dx === 0) return dy >= 0 ? 360 : 1080;
  const slope = Math.floor(Math.abs(dy * FIXED / dx));
  let low = 0;
  let high = 360;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (tangent[middle] > slope) high = middle;
    else low = middle;
  }
  if (dx < 0) return dy < 0 ? 720 + low : 720 - low;
  return dy < 0 ? 1440 - low : low;
}

export class Motion {
  private xFixed: number;
  private yFixed: number;
  private targetX: number;
  private targetY: number;
  private vx = 0;
  private vy = 0;

  constructor(x: number, y: number) {
    this.xFixed = this.targetX = x * FIXED;
    this.yFixed = this.targetY = y * FIXED;
  }

  get x() { return Math.floor(this.xFixed / FIXED); }
  get y() { return Math.floor(this.yFixed / FIXED); }

  aim(x: number, y: number, speed: number) {
    this.targetX = x * FIXED;
    this.targetY = y * FIXED;
    const heading = angle(this.targetX - this.xFixed, this.targetY - this.yFixed);
    this.vx = Math.floor(speed * sin(360 - heading));
    this.vy = Math.floor(speed * sin(heading));
    if (this.vx === 0) this.xFixed = this.targetX;
    if (this.vy === 0) this.yFixed = this.targetY;
  }

  // The source reports arrival on the update after the final move.
  step() {
    if (this.xFixed === this.targetX && this.yFixed === this.targetY) return true;
    this.xFixed = this.vx < 0 ? Math.max(this.targetX, this.xFixed + this.vx)
      : Math.min(this.targetX, this.xFixed + this.vx);
    this.yFixed = this.vy < 0 ? Math.max(this.targetY, this.yFixed + this.vy)
      : Math.min(this.targetY, this.yFixed + this.vy);
    return false;
  }
}

export function randomInt(random: () => number, min: number, max: number) {
  return min + Math.floor(random() * (max - min + 1));
}
