import { canDoubleJump } from "../core/player.ts";
import { DEFAULT_RUN_MODIFIERS } from "../core/runModifiers.ts";
import type { InputSnapshot, JumpDirection, Player } from "../core/types.ts";
import type { KeyEvent, TouchPoint } from "../platform/wx.ts";
import { DEFAULT_DRAG_SENSITIVITY, Drag } from "./drag.ts";
import type { DragSensitivity, TouchScale } from "./drag.ts";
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
  private autoJumpEnabled: boolean;
  private sensitivity: DragSensitivity;

  constructor(controlScheme: ControlScheme = "drag", autoDoubleJump = true,
              dragSensitivity: DragSensitivity = DEFAULT_DRAG_SENSITIVITY) {
    this.controlScheme = controlScheme;
    this.autoJumpEnabled = autoDoubleJump;
    this.sensitivity = dragSensitivity;
  }

  get scheme() { return this.controlScheme; }
  get targetX() { return this.drag.targetX; }
  get autoDoubleJump() { return this.autoJumpEnabled; }
  get dragSensitivity() { return this.sensitivity; }

  setDragSensitivity(sensitivity: DragSensitivity) {
    this.sensitivity = sensitivity;
  }

  setScheme(scheme: ControlScheme) {
    if (scheme === this.controlScheme) return;
    this.reset();
    this.controlScheme = scheme;
  }

  setAutoDoubleJump(enabled: boolean) {
    if (enabled === this.autoJumpEnabled) return;
    this.reset();
    this.autoJumpEnabled = enabled;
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
    if (this.scheme === "drag") this.drag.start(identifier, clientX, clientY, time, playerX, scale, this.sensitivity);
    else this.joystick.start(identifier, clientX, clientY);
  }

  move({ identifier, clientX, clientY }: TouchPoint) {
    if (this.scheme === "drag") this.drag.move(identifier, clientX, clientY);
    else this.latch(() => {
      const jump = this.joystick.move(identifier, clientX, clientY);
      return this.autoDoubleJump ? null : jump;
    });
  }

  end({ identifier, clientX, clientY }: TouchPoint, time: number) {
    if (this.scheme === "wheel") this.joystick.end(identifier);
    else if (this.drag.end(identifier, clientX, clientY, time)) {
      this.pressJump = this.heldR ? "R" : this.heldL ? "L" : "M";
    }
  }

  cancel(identifier: number) {
    if (this.scheme === "drag") this.drag.cancel(identifier);
    else this.joystick.end(identifier);
  }

  keyDown(event: KeyEvent) { this.latch(() => this.keyboard.press(event)); }
  keyUp(event: KeyEvent) { this.keyboard.release(event); }

  take(player: Readonly<Player>, nextTick: number, modifiers = DEFAULT_RUN_MODIFIERS): InputSnapshot {
    if (this.scheme === "drag") {
      this.latch(() => {
        this.drag.update(player, nextTick, undefined, modifiers.movementScale);
        return null;
      });
    }
    // stepPlayer consumes this window by advancing extraJumps and changing vy.
    // Latching at the touch event would lose an up push made before the window opens.
    const heldJump = this.autoDoubleJump && canDoubleJump(player, modifiers)
      ? (this.scheme === "drag" ? this.drag.heldJump : this.joystick.heldJump) : null;
    const snapshot = {
      heldL: this.heldL, heldR: this.heldR,
      pressL: this.pressL, pressR: this.pressR, pressJump: this.pressJump ?? heldJump,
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
