import type { ActorAnimation, ActorDamage, ActorEvent } from "longshot";
import { lethalHit } from "./combat-damage.ts";

export const FLOORMASTER_FAMILY = "floormaster_family";
export const FLOORMASTER = "Enemy_Floormaster";
export const FLOORMASTER_LITTLE = "Enemy_Floormaster_Little";
type Notice = Pick<ActorEvent, "file" | "type" | "key" | "frame">;
type Hit = Pick<ActorDamage, "file" | "type" | "key" | "frame" | "amount" | "life" | "sourceKind" | "ownerType">;
type Child = { spawn: number; death?: number; hit?: number; removal?: number };
type Family = { original: string; frame: number; death: boolean; hit: boolean; originalRemoved: boolean;
  parent?: string; split?: number; parentRemoved?: number; children: Map<string, Child> };

// Both native traces show the defeated actor replaced in the same registry slot
// with the next generation. This is an observed key format, not a public holder
// relationship; unknown formats or ambiguous concurrent splits do not qualify.
function successor(original: string, replacement: string): boolean {
  const a = /^(\d+)\.(\d+)$/.exec(original), b = /^(\d+)\.(\d+)$/.exec(replacement);
  return !!a && !!b && a[1] === b[1] && Number(b[2]) === Number(a[2]) + 1;
}

export class FloormasterFamily {
  private family?: Family;
  reset(): void { this.family = undefined; }

  private original(a: Notice): Family | undefined {
    if (a.file !== FLOORMASTER || a.type !== FLOORMASTER) return;
    const f = this.family;
    if (f?.original === a.key && f.frame === a.frame) return f;
    // Another full-size death during an unresolved split makes attribution
    // ambiguous. Do not transfer any children into a new candidate.
    if (f) { this.reset(); return; }
    return this.family = { original: a.key, frame: a.frame, death: false, hit: false,
      originalRemoved: false, children: new Map() };
  }

  spawned(a: Notice): void {
    const f = this.family;
    if (!f || a.frame < f.frame) return;
    if (a.file === FLOORMASTER && a.type === FLOORMASTER && successor(f.original, a.key)) {
      if (f.parent && f.parent !== a.key) { this.reset(); return; }
      f.parent = a.key;
    }
    if (a.file !== FLOORMASTER_LITTLE || a.type !== FLOORMASTER_LITTLE) return;
    if (f.children.has(a.key)) return;
    if (!f.parent || f.split === undefined || a.frame < f.split || f.children.size === 3) {
      this.reset(); return;
    }
    f.children.set(a.key, { spawn: a.frame });
  }

  animated(a: Pick<ActorAnimation, "file" | "key" | "slot" | "name" | "result" | "frame">): void {
    const f = this.family;
    if (!f || a.frame < f.frame || a.slot !== 0 || a.result !== "played") return;
    if (a.file === FLOORMASTER && a.name === "Grow_Wait") {
      if (a.key !== f.parent || !f.death || !f.hit || !f.originalRemoved) { this.reset(); return; }
      f.split ??= a.frame;
    } else if (a.file === FLOORMASTER && a.key === f.parent && a.name === "Grow") {
      this.reset();
    } else if (a.file === FLOORMASTER_LITTLE && f.children.has(a.key) && a.name === "Grow_Fuse") {
      this.reset();
    }
  }

  private child(a: Notice): Child | undefined {
    if (a.file !== FLOORMASTER_LITTLE || a.type !== FLOORMASTER_LITTLE) return;
    const child = this.family?.children.get(a.key);
    return child && a.frame >= child.spawn ? child : undefined;
  }
  died(a: Notice, otherLittleAlive = false): void {
    if (a.file === FLOORMASTER) {
      if (otherLittleAlive) { this.reset(); return; }
      const f = this.original(a); if (f) f.death = true;
    } else { const c = this.child(a); if (c) c.death ??= a.frame; }
  }
  damaged(a: Hit): void {
    if (!lethalHit(a) || (a.sourceKind !== "player" && a.ownerType !== "Player")) return;
    if (a.file === FLOORMASTER) { const f = this.original(a); if (f) f.hit = true; }
    else { const c = this.child(a); if (c) c.hit ??= a.frame; }
  }
  removed(a: Notice): void {
    const f = this.family;
    if (!f || a.frame < f.frame) return;
    if (a.file === FLOORMASTER && a.key === f.original) f.originalRemoved = true;
    if (a.file === FLOORMASTER && a.key === f.parent) f.parentRemoved ??= a.frame;
    const c = this.child(a); if (c) c.removal ??= a.frame;
  }
  advance(frame: number): boolean {
    const f = this.family;
    if (!f) return false;
    if (f.frame < frame && (!f.death || !f.hit)) { this.reset(); return false; }
    for (const c of f.children.values()) {
      if ((c.death !== undefined && c.death < frame && c.hit !== c.death) ||
          (c.removal !== undefined && c.removal < frame &&
            (c.death === undefined || c.hit !== c.death || c.death > c.removal))) {
        this.reset(); return false;
      }
    }
    const complete = f.split !== undefined && f.children.size === 3 &&
      [...f.children.values()].every(c => c.death !== undefined && c.death < frame && c.hit === c.death &&
        (f.parentRemoved === undefined || c.death <= f.parentRemoved));
    if (complete) { this.reset(); return true; }
    if (f.parentRemoved !== undefined && f.parentRemoved < frame) this.reset();
    return false;
  }
}
