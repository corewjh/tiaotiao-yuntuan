import type { JumpDirection } from "../core/types.ts";
import type { KeyEvent } from "../platform/wx.ts";

const KEYS: Readonly<Record<string, "left" | "right" | JumpDirection>> = {
  KeyA: "left", ArrowLeft: "left", Digit4: "left", Numpad4: "left",
  KeyD: "right", ArrowRight: "right", Digit6: "right", Numpad6: "right",
  KeyQ: "L", Digit1: "L", Numpad1: "L",
  KeyW: "M", Digit2: "M", Numpad2: "M", Space: "M", ArrowUp: "M",
  KeyE: "R", Digit3: "R", Numpad3: "R",
};
const KEY_NUMBERS: Readonly<Record<number, string>> = {
  32: "Space", 37: "ArrowLeft", 38: "ArrowUp", 39: "ArrowRight", 65: "KeyA", 68: "KeyD",
  69: "KeyE", 81: "KeyQ", 87: "KeyW",
};

function code(event: KeyEvent) {
  if (event.code && KEYS[event.code]) return event.code;
  const key = event.key ?? "";
  if (key === " ") return "Space";
  if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[1-6]$/.test(key)) return `Digit${key}`;
  if (KEYS[key]) return key;
  const number = event.keyCode ?? 0;
  if (number >= 49 && number <= 54) return `Digit${number - 48}`;
  if (number >= 97 && number <= 102) return `Numpad${number - 96}`;
  return KEY_NUMBERS[number] ?? "";
}

export class Keyboard {
  private down = new Set<string>();
  get heldL() { return [...this.down].some(key => KEYS[key] === "left" || KEYS[key] === "L"); }
  get heldR() { return [...this.down].some(key => KEYS[key] === "right" || KEYS[key] === "R"); }

  press(event: KeyEvent): JumpDirection | null {
    const key = code(event);
    const action = KEYS[key];
    if (!action || this.down.has(key)) return null;
    this.down.add(key);
    return action === "left" || action === "right" ? null : action;
  }
  release(event: KeyEvent) { this.down.delete(code(event)); }
  reset() { this.down.clear(); }
}
