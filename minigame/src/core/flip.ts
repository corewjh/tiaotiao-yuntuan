import { FLIP } from "./constants.ts";

export class GravityFlip {
  direction: 1 | -1 = 1;
  gravityScale = 1;
  private switchAt: number | null = null;

  queue(tick: number) {
    this.switchAt ??= tick + FLIP.switchTicks;
  }

  cancel() {
    this.switchAt = null;
  }

  advance(tick: number) {
    if (this.switchAt !== null && tick >= this.switchAt) this.toggle();
  }

  toggle() {
    this.direction = this.direction === 1 ? -1 : 1;
    this.switchAt = null;
  }

  reset() {
    this.direction = 1;
    this.gravityScale = 1;
    this.switchAt = null;
  }
}
