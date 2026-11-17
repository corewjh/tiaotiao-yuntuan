import { JOYSTICK } from "../core/constants.ts";
import type { JumpDirection } from "../core/types.ts";

export class Joystick {
  id: number | null = null;
  x = 0;
  y = 0;
  dx = 0;
  dy = 0;
  armed = true;
  direction: JumpDirection | null = null;

  get heldL() { return this.dx < -JOYSTICK.horizontal; }
  get heldR() { return this.dx > JOYSTICK.horizontal; }

  private upDirection(): JumpDirection {
    const angle = Math.atan2(this.dx, -this.dy);
    return angle < -JOYSTICK.angle ? "L" : angle > JOYSTICK.angle ? "R" : "M";
  }

  get heldJump() { return this.armed ? null : this.upDirection(); }

  start(id: number, x: number, y: number) {
    if (this.id !== null) return;
    this.id = id;
    this.x = x;
    this.y = y;
  }

  move(id: number, x: number, y: number): JumpDirection | null {
    if (id !== this.id) return null;
    const dx = x - this.x;
    const dy = y - this.y;
    const range = Math.max(JOYSTICK.radius, Math.hypot(dx, dy));
    this.dx = dx / range;
    this.dy = dy / range;
    if (this.dy > JOYSTICK.rearm) {
      this.armed = true;
      this.direction = null;
    }
    if (!this.armed || this.dy >= JOYSTICK.jump) return null;
    this.armed = false;
    this.direction = this.upDirection();
    return this.direction;
  }

  end(id = this.id) {
    if (id !== this.id) return;
    this.id = null;
    this.dx = this.dy = 0;
    this.direction = null;
    this.armed = true;
  }
}
