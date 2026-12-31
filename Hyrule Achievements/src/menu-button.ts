import type { PadButtons } from "longshot";
/** The controller buttons that open the menu together, or null when there are none. */
export type Chord = readonly (keyof PadButtons)[] | null;
const BUTTONS: readonly (keyof PadButtons)[] = ["a", "b", "x", "y", "l", "r", "zl", "zr", "plus", "minus", "ls", "rs", "dpadLeft", "dpadUp", "dpadRight", "dpadDown"];
/** A keybind setting's controller part, "ls" or "L+R". A button the controller's state does not name gives null: then only the setting's own action can tell. */
export function readChord(value: unknown): Chord {
  if (typeof value !== "string" || !value.trim()) return null;
  const found = value.split("+").map(name => BUTTONS.find(button => button.toLowerCase() === name.trim().toLowerCase()));
  return found.every(button => button !== undefined) ? found : null;
}
export function chordHeld(chord: Chord, input: { readonly connected: boolean; readonly buttons: PadButtons }): boolean {
  return chord !== null && input.connected && chord.every(button => input.buttons[button]);
}
