import type { ActorAnimation, ActorDamage, ActorInfo } from "longshot";
import type { ReflectionGuard } from "./octorok-reflection.ts";

export const DEKU_REFLECT = "deku_reflect";
export const MAD_SCRUB = "Enemy_Scrub_Mad";
export const DEKU_NUT = "ScrubDeku_DekuNut";
type Identity = Pick<ActorInfo, "key" | "file" | "type">;
type Notice = Identity & { frame: number };
type Animation = Pick<ActorAnimation, "key" | "file" | "type" | "frame" | "name" | "slot" | "result">;
type Damage = Pick<ActorDamage, "key" | "file" | "type" | "frame" | "amount" | "life" | "sourceKind" | "ownerType">;
type Attempt = { nut: string; start: number; reaction?: number; returned?: number; confirmed: boolean; death?: number; lethal?: number; gone?: number };
const RETURN_WINDOW = 180;
const isScrub = (a: Identity) => a.file === MAD_SCRUB && a.type === MAD_SCRUB;
const isNut = (a: Identity) => a.file === DEKU_NUT && a.type === DEKU_NUT;

// 1312: the reflected nut causes SmallHit/InterruptSmallHit then Escape/Flee,
// without an ActorDamage notice or loss of life. Correlate the applied reaction
// and removal of the exact blocked nut; a guard alone is not a return hit.
// Only the return correlation is bounded. Once confirmed, no chase timer.
export class MadScrubReflection {
  private readonly attempts = new Map<string, Attempt>();
  constructor(private readonly trace: (message: string) => void = () => {}) {}
  get active(): boolean { return this.attempts.size > 0; }
  reset(): void { this.attempts.clear(); }

  begin(event: ReflectionGuard, nut: Identity | null): boolean {
    if (event.type !== "Player" || event.reaction !== "held" || event.nayrusLove !== false
        || event.sourceKind !== "other" || event.sourceType !== DEKU_NUT || event.ownerType !== MAD_SCRUB
        || !event.ownerKey || !event.sourceKey || !nut || nut.key !== event.sourceKey || !isNut(nut)) return false;
    const existing = this.attempts.get(event.ownerKey);
    if (existing?.confirmed || existing?.reaction !== undefined) return false;
    this.attempts.set(event.ownerKey, { nut: nut.key, start: event.frame, confirmed: false });
    this.trace(`guard armed; nut ${nut.key}; shooter ${event.ownerKey}; frame ${event.frame}`);
    return true;
  }

  animated(event: Animation): void {
    const t = this.attempts.get(event.key);
    if (!t || t.confirmed || !isScrub(event) || event.slot !== 0 || event.name !== "SmallHit" || event.result !== "played"
        || event.frame < t.start || event.frame - t.start > RETURN_WINDOW) return;
    t.reaction ??= event.frame;
  }

  damaged(event: Damage): void {
    const t = this.attempts.get(event.key);
    if (!t || !isScrub(event) || event.frame < t.start || event.amount <= 0) return;
    // A normal weapon hit before/on SmallHit can itself explain the animation.
    if (!t.confirmed && (t.reaction === undefined || event.frame <= t.reaction)) {
      this.attempts.delete(event.key); return;
    }
    if (event.life === 0 && (event.sourceKind === "player" || event.ownerType === "Player")) t.lethal = event.frame;
  }

  died(event: Notice): void {
    const t = this.attempts.get(event.key);
    if (t && isScrub(event) && event.frame >= t.start) t.death = event.frame;
  }

  removed(event: Notice): void {
    if (isNut(event)) {
      for (const t of this.attempts.values()) if (t.nut === event.key && event.frame >= t.start) t.returned = event.frame;
    } else if (isScrub(event)) {
      const t = this.attempts.get(event.key);
      if (t && event.frame >= t.start) t.gone = event.frame;
    }
  }

  advance(frame: number): boolean {
    for (const [key, t] of this.attempts) {
      if (frame < t.start) { this.attempts.delete(key); continue; }
      if (!t.confirmed && t.reaction !== undefined && t.returned !== undefined
          && t.reaction < frame && t.returned < frame
          && t.reaction - t.start <= RETURN_WINDOW && t.returned - t.start <= RETURN_WINDOW
          && Math.abs(t.returned - t.reaction) <= 30) {
        t.confirmed = true;
        this.trace(`return reaction confirmed; shooter ${key}; frame ${frame}`);
      }
      if (t.death !== undefined && t.death < frame) {
        this.attempts.delete(key);
        if (t.confirmed && t.lethal === t.death && t.reaction !== undefined && t.death > t.reaction) {
          this.trace(`qualified; shooter ${key}; frame ${frame}`);
          return true;
        }
      } else if ((t.gone !== undefined && t.gone < frame) || (!t.confirmed && frame - t.start > RETURN_WINDOW)) {
        this.attempts.delete(key);
      }
    }
    return false;
  }
}
