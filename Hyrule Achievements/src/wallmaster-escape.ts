import type { ActorAnimation, ActorDamage, ActorEvent } from "longshot";
import { lethalHit } from "./combat-damage.ts";

export const WALLMASTER_ESCAPE = "wallmaster_escape";
export const WALLMASTER = "Enemy_Wallmaster";
type Notice = Pick<ActorEvent, "file" | "type" | "key" | "frame">;
type Descent = { start: number; landing?: number; death?: number; hit?: number };

// Authored non-rider fall branch requests Fall_Loop then Landing. The rider
// branch can also land, so never use Landing alone. Keep independent actor
// generations and close the cycle when it returns to the ceiling or captures.
export class WallmasterEscape {
  private descents = new Map<string, Descent>();
  reset(): void { this.descents.clear(); }

  animated(a: Pick<ActorAnimation, "file" | "key" | "slot" | "name" | "result" | "frame">): void {
    if (a.file !== WALLMASTER || a.slot !== 0 || a.result !== "played") return;
    const current = this.descents.get(a.key);
    if (a.name === "Fall_Loop") {
      if (current?.start === a.frame) return;
      this.descents.set(a.key, { start: a.frame });
    } else if (a.name === "Landing" && current && a.frame >= current.start) {
      current.landing ??= a.frame;
    } else if (a.name === "Appear" || a.name === "Return" || a.name === "Wait_Ceiling" ||
               a.name === "Fall_Loop_NoAttack" || a.name.startsWith("Hangup_")) {
      this.descents.delete(a.key);
    }
  }

  private landed(a: Notice): Descent | undefined {
    if (a.file !== WALLMASTER || a.type !== WALLMASTER) return;
    const d = this.descents.get(a.key);
    return d && d.landing !== undefined && a.frame >= d.landing ? d : undefined;
  }
  died(a: Notice): void {
    const d = this.landed(a);
    if (d) d.death ??= a.frame;
    else if (a.file === WALLMASTER) this.descents.delete(a.key);
  }
  damaged(a: Pick<ActorDamage, "file" | "type" | "key" | "frame" | "amount" | "life" | "sourceKind" | "ownerType">): void {
    const d = this.landed(a);
    if (d && lethalHit(a) && (a.sourceKind === "player" || a.ownerType === "Player")) d.hit ??= a.frame;
  }
  removed(a: Notice): void {
    if (a.file === WALLMASTER) this.descents.delete(a.key);
  }
  advance(frame: number): boolean {
    for (const [key, d] of this.descents) {
      if (d.death === undefined || d.death >= frame) continue;
      this.descents.delete(key);
      if (d.death === d.hit) { this.reset(); return true; }
    }
    return false;
  }
}
