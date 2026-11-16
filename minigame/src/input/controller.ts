import type { InputSnapshot, JumpDirection } from "../core/types.ts";
import type { KeyEvent } from "../platform/wx.ts";
import { Joystick } from "./joystick.ts";
import { Keyboard } from "./keyboard.ts";

export class Controller {
  readonly joystick = new Joystick();
  private keyboard = new Keyboard();
  private pressL = false;
  private pressR = false;
  private pressJump: JumpDirection | null = null;

  private get heldL() { return this.joystick.heldL || this.keyboard.heldL; }
  private get heldR() { return this.joystick.heldR || this.keyboard.heldR; }

  private latch(update: () => JumpDirection | null) {
    const left = this.heldL;
    const right = this.heldR;
    const jump = update();
    this.pressL ||= !left && this.heldL;
    this.pressR ||= !right && this.heldR;
    this.pressJump = jump ?? this.pressJump;
  }

  move(id: number, x: number, y: number) { this.latch(() => this.joystick.move(id, x, y)); }
  keyDown(event: KeyEvent) { this.latch(() => this.keyboard.press(event)); }
  keyUp(event: KeyEvent) { this.keyboard.release(event); }

  take(): InputSnapshot {
    const snapshot = {
      heldL: this.heldL, heldR: this.heldR,
      pressL: this.pressL, pressR: this.pressR, pressJump: this.pressJump,
    };
    this.clearPresses();
    return snapshot;
  }

  reset() {
    this.joystick.end();
    this.keyboard.reset();
    this.clearPresses();
  }

  private clearPresses() {
    this.pressL = this.pressR = false;
    this.pressJump = null;
  }
}
