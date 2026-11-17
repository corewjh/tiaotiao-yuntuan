import type { InputSnapshot, JumpDirection, Player } from "../core/types.ts";
import type { KeyEvent, TouchPoint } from "../platform/wx.ts";
import { Drag } from "./drag.ts";
import type { TouchScale } from "./drag.ts";
import { Joystick } from "./joystick.ts";
import { Keyboard } from "./keyboard.ts";

export type ControlScheme = "drag" | "wheel";

export class Controller {
  readonly joystick = new Joystick();
  private drag = new Drag();
  private keyboard = new Keyboard();
  private pressL = false;
  private pressR = false;
  private pressJump: JumpDirection | null = null;
  private controlScheme: ControlScheme;

  constructor(controlScheme: ControlScheme = "drag") {
    this.controlScheme = controlScheme;
  }

  get scheme() { return this.controlScheme; }
  get targetX() { return this.drag.targetX; }

  setScheme(scheme: ControlScheme) {
    if (scheme === this.controlScheme) return;
    this.reset();
    this.controlScheme = scheme;
  }

  private get heldL() {
    return (this.scheme === "drag" ? this.drag.direction === "L" : this.joystick.heldL) || this.keyboard.heldL;
  }
  private get heldR() {
    return (this.scheme === "drag" ? this.drag.direction === "R" : this.joystick.heldR) || this.keyboard.heldR;
  }

  private latch(update: () => JumpDirection | null) {
    const left = this.heldL;
    const right = this.heldR;
    const jump = update();
    this.pressL ||= !left && this.heldL;
    this.pressR ||= !right && this.heldR;
    this.pressJump = jump ?? this.pressJump;
  }

  start({ identifier, clientX, clientY }: TouchPoint, time: number, playerX: number, scale: TouchScale) {
    if (this.scheme === "drag") this.drag.start(identifier, clientX, time, playerX, scale);
    else this.joystick.start(identifier, clientX, clientY);
  }

  move({ identifier, clientX, clientY }: TouchPoint) {
    if (this.scheme === "drag") this.drag.move(identifier, clientX);
    else this.latch(() => this.joystick.move(identifier, clientX, clientY));
  }

  end({ identifier, clientX }: TouchPoint, time: number) {
    if (this.scheme === "wheel") this.joystick.end(identifier);
    else if (this.drag.end(identifier, clientX, time)) this.pressJump = this.heldR ? "R" : this.heldL ? "L" : "M";
  }

  cancel(identifier: number) {
    if (this.scheme === "drag") this.drag.cancel(identifier);
    else this.joystick.end(identifier);
  }

  keyDown(event: KeyEvent) { this.latch(() => this.keyboard.press(event)); }
  keyUp(event: KeyEvent) { this.keyboard.release(event); }

  take(player: Readonly<Pick<Player, "x" | "vx" | "coast">>, nextTick: number): InputSnapshot {
    if (this.scheme === "drag") {
      this.latch(() => {
        this.drag.update(player, nextTick);
        return null;
      });
    }
    const snapshot = {
      heldL: this.heldL, heldR: this.heldR,
      pressL: this.pressL, pressR: this.pressR, pressJump: this.pressJump,
    };
    this.clearPresses();
    return snapshot;
  }

  reset() {
    this.joystick.end();
    this.drag.reset();
    this.keyboard.reset();
    this.clearPresses();
  }

  private clearPresses() {
    this.pressL = this.pressR = false;
    this.pressJump = null;
  }
}
