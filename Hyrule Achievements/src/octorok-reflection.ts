import type { ActorDamage, ActorGuard, ActorInfo } from "longshot";

export const OCTOROK_REFLECT = "octorok_reflect";
export const OCTOROK_FILE = "Enemy_Octorok";
export const OCTOROK_BULLET = "Octorok_Bullet";
const BULLET_TYPE = "ScrubDeku_DekuNut";
export const reflectionMode = (mode: string): boolean => mode === "play" || mode === "paused";
type Attribution = Pick<ActorDamage, "sourceKind" | "sourceKey" | "sourceType" | "ownerKey" | "ownerType">;
export type ReflectionGuard = Pick<ActorGuard, "type" | "reaction" | "nayrusLove" | "frame"> & Partial<Attribution>;
type Snapshot = Pick<ActorInfo, "key" | "file" | "type">;
type Hit = Pick<ActorDamage, "key" | "file" | "type" | "frame" | "amount" | "life" | "damageType"> & Attribution;
type ActorNotice = Pick<ActorInfo, "key" | "file" | "type" | "frame">;
type Shot = { bullet: string; owner: string; start: number; death?: number; hit?: number; removed?: number };
const WINDOW = 180;
const REMOVAL_WINDOW = 30;

// 1312 guard attribution + the observed Octorok reflection terminal signature.
// update runs BEFORE combat events; accumulate notices, then settle on a later update.
// No per-frame geometry, minimum distance or adjacency requirement. The damage API
// does not expose the actual projectile at the lethal hit; this is a bounded correlation.
export class OctorokReflection {
  private readonly shots = new Map<string, Shot>();
  constructor(private readonly trace: (message: string) => void = () => {}) {}
  get active(): boolean { return this.shots.size > 0; }
  reset(): void { this.shots.clear(); }

  begin(event: ReflectionGuard, bullet: Snapshot | null): boolean {
    if (event.type !== "Player" || event.reaction !== "held" || event.nayrusLove !== false
        || event.sourceKind !== "other" || event.sourceType !== BULLET_TYPE || event.ownerType !== OCTOROK_FILE
        || !event.sourceKey || !event.ownerKey || event.sourceKey === event.ownerKey
        || !bullet || bullet.key !== event.sourceKey || bullet.file !== OCTOROK_BULLET || bullet.type !== BULLET_TYPE) return false;
    this.shots.set(bullet.key, { bullet: bullet.key, owner: event.ownerKey, start: event.frame });
    this.trace(`guard armed; shot ${bullet.key}; shooter ${event.ownerKey}; frame ${event.frame}`);
    return true;
  }

  damage(hit: Hit): void {
    for (const [key, t] of this.shots) {
      if (hit.key !== t.owner || hit.frame < t.start || hit.life !== 0) continue;
      if (hit.frame - t.start > WINDOW || hit.file !== OCTOROK_FILE || hit.type !== OCTOROK_FILE
          || hit.damageType !== "body" || !Number.isFinite(hit.amount) || hit.amount <= 0
          || hit.sourceKind !== "other" || hit.sourceKey !== t.owner || hit.ownerKey !== t.owner
          || hit.sourceType !== OCTOROK_FILE || hit.ownerType !== OCTOROK_FILE) {
        this.shots.delete(key); continue;
      }
      t.hit = hit.frame;
      this.trace(`lethal return candidate; shooter ${t.owner}; frame ${hit.frame}`);
    }
  }

  died(event: ActorNotice): void {
    if (event.file !== OCTOROK_FILE || event.type !== OCTOROK_FILE) return;
    for (const t of this.shots.values()) {
      if (event.key === t.owner && event.frame >= t.start) t.death = event.frame;
    }
  }

  removed(event: ActorNotice): void {
    const t = this.shots.get(event.key);
    if (t && event.file === OCTOROK_BULLET && event.type === BULLET_TYPE && event.frame >= t.start) t.removed = event.frame;
  }

  advance(frame: number): boolean {
    for (const [key, t] of this.shots) {
      if (t.removed !== undefined && t.removed < frame) {
        this.shots.delete(key);
        if (t.hit !== undefined && t.death === t.hit && t.removed >= t.hit && t.removed - t.hit <= REMOVAL_WINDOW) {
          this.trace(`qualified; shot ${t.bullet}; shooter ${t.owner}; frame ${frame}`);
          return true;
        }
      } else if (frame < t.start || (t.hit === undefined ? frame - t.start > WINDOW : frame - t.hit > REMOVAL_WINDOW)) {
        this.shots.delete(key);
      }
    }
    return false;
  }
}
