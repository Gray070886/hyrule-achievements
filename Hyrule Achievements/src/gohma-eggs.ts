import type { ActorAnimation, ActorDamage, ActorEvent } from "longshot";
import { lethalHit } from "./combat-damage.ts";

export const GOHMA_EGGS = "gohma_eggs";
export const GOHMA_MAP = "InsideTheDekuTree";
export const GOHMA_BOSS = "Enemy_DungeonBoss_Gohma";
export const GOHMA_EGG = "Enemy_DungeonBoss_Gohma_Egg";
const EGG_TYPE = "Enemy_Gohma_Egg";
type Notice = Pick<ActorEvent, "file" | "type" | "key" | "frame">;
type Egg = { spawn: number; death?: number; hit?: number; removal?: number };
type Batch = { boss: string; start: number; end?: number; eggs: Map<string, Egg> };

// The native story encounter emits a body-slot Spawn ... Spawn_End cycle,
// with three separate boss egg generations. Do not count intro eggs, and do
// not close a group just because no eggs are currently alive. A hatch removes
// the still-living egg; destruction instead publishes lethal damage and death.
export class GohmaEggGroup {
  private batch?: Batch;
  reset(): void { this.batch = undefined; }

  animated(a: Pick<ActorAnimation, "file" | "key" | "slot" | "name" | "result" | "frame">): void {
    if (a.file !== GOHMA_BOSS || a.slot !== 0 || a.result !== "played") return;
    if (a.name === "Spawn") {
      if (this.batch?.boss === a.key && this.batch.start === a.frame) return;
      this.batch = { boss: a.key, start: a.frame, eggs: new Map() };
    } else if (a.name === "Spawn_End" && this.batch?.boss === a.key && a.frame >= this.batch.start) {
      this.batch.end ??= a.frame;
    }
  }

  spawned(a: Notice): void {
    const b = this.batch;
    if (!b || a.file !== GOHMA_EGG || a.type !== EGG_TYPE || a.frame < b.start) return;
    if (b.eggs.has(a.key)) return;
    if ((b.end !== undefined && a.frame > b.end) || b.eggs.size === 3) { this.reset(); return; }
    b.eggs.set(a.key, { spawn: a.frame });
  }

  private egg(a: Notice): Egg | undefined {
    if (a.file !== GOHMA_EGG || a.type !== EGG_TYPE) return;
    const egg = this.batch?.eggs.get(a.key);
    return egg && a.frame >= egg.spawn ? egg : undefined;
  }
  died(a: Notice): void { const egg = this.egg(a); if (egg) egg.death ??= a.frame; }
  damaged(a: Pick<ActorDamage, "file" | "type" | "key" | "frame" | "amount" | "life" | "sourceKind" | "ownerType">): void {
    const egg = this.egg(a);
    if (egg && lethalHit(a) && (a.sourceKind === "player" || a.ownerType === "Player")) egg.hit ??= a.frame;
  }
  removed(a: Notice): void {
    if (a.file === GOHMA_BOSS && this.batch?.boss === a.key) { this.reset(); return; }
    const egg = this.egg(a);
    if (egg) egg.removal ??= a.frame;
  }

  advance(frame: number): boolean {
    const b = this.batch;
    if (!b) return false;
    // Lifecycle and damage notices can arrive in either order on the same frame.
    // Settle only on the next update, including any map/save invalidation.
    for (const egg of b.eggs.values()) {
      if (egg.removal !== undefined && egg.removal < frame &&
          (egg.death === undefined || egg.hit !== egg.death || egg.death > egg.removal)) {
        this.reset(); return false;
      }
      if (egg.death !== undefined && egg.death < frame && egg.hit !== egg.death) {
        this.reset(); return false;
      }
    }
    if (b.end === undefined || b.end >= frame || b.eggs.size !== 3) return false;
    if (![...b.eggs.values()].every(e => e.death !== undefined && e.death < frame && e.death === e.hit)) return false;
    this.reset(); return true;
  }
}
