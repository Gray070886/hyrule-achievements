export const LIKE_LIKE_RECOVER = "like_like_recover";
export const LIKE_LIKE = "Enemy_LikeLike";
export const LIKE_SHIELD = "Obj_Shield_Hylian";
export const LIKE_STOCK = "PouchData.Weapon_Shield_Hylian.StockNum";
type Point = { x: number; y: number; z: number };
const near = (a: Point | null | undefined, b: Point | null | undefined, range: number) =>
  !!a && !!b && Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z) <= range;
// A bounded native sequence, not a direct drop-creator relationship. Only the
// observed Hylian Shield route is mapped. Normal retries are allowed.
export class LikeLikeHistory {
  private swallow?: { key: string; frame: number; released?: number };
  private theft?: { key: string; death?: {frame: number; position: Point}; drop?: {key: string; frame: number; position: Point}; grant?: number; removed?: number };
  get tracking(): boolean { return !!this.swallow || !!this.theft; }
  get awaitingLoss(): boolean { return !!this.swallow; }
  reset(): void { this.swallow = undefined; this.theft = undefined; }
  eat(key: string, frame: number, name: string, stock: unknown): void {
    if (this.theft) return;
    if (name === "EatSuccess") {
      this.swallow = stock === 1 ? {key,frame} : undefined;
    } else if (name === "Eat_End" && this.swallow?.key === key && frame >= this.swallow.frame && frame-this.swallow.frame <= 1800) {
      this.swallow.released = frame;
    } else if (name === "EatFail" && this.swallow?.key === key) this.swallow = undefined;
  }
  sample(frame: number, stock: unknown, nearbyThieves: readonly string[] = []): boolean {
    if (stock !== 0 && stock !== 1) { this.reset(); return false; }
    const s = this.swallow;
    if (s) {
      if (frame-s.frame > 1800 || (s.released !== undefined && frame-s.released > 120)) this.swallow = undefined;
      else if (stock === 0) {
        if (s.released !== undefined && frame >= s.released && nearbyThieves.includes(s.key)) this.theft = {key:s.key};
        this.swallow = undefined;
      }
    }
    const t = this.theft;
    if (!t) return false;
    if (t.grant !== undefined) {
      if (frame-t.grant > 60) { this.reset(); return false; }
      if (stock === 1 && t.removed !== undefined && frame >= t.removed) { this.reset(); return true; }
    } else if (stock === 1 || (t.death && !t.drop && frame-t.death.frame > 600)) this.reset();
    return false;
  }
  died(key: string, frame: number, position: Point | null | undefined): void {
    const t = this.theft;
    if (t?.key === key && !t.death) {
      if (position) t.death = {frame,position}; else this.reset();
    }
  }
  spawned(key: string, frame: number, position: Point | null | undefined): void {
    const t = this.theft;
    if (!t?.death || !position || frame < t.death.frame || frame-t.death.frame > 600 || !near(position,t.death.position,2)) return;
    if (t.drop) { this.reset(); return; }
    t.drop = {key,frame,position};
  }
  grant(frame: number, item: string, count: number, reason: string, mod: string | null, link: Point | null | undefined): void {
    const t = this.theft;
    if (!t?.drop || t.grant !== undefined || item !== LIKE_SHIELD || count !== 1 || reason !== "pickedUp" || mod !== null || frame < t.drop.frame || !near(link,t.drop.position,3)) return;
    t.grant = frame;
  }
  removed(file: string, key: string, frame: number): void {
    const t = this.theft;
    if (file === LIKE_LIKE) {
      if (this.swallow?.key === key) this.swallow = undefined;
      if (t?.key === key && !t.death) this.reset();
    } else if (file === LIKE_SHIELD && t?.drop?.key === key) {
      if (t.grant === undefined || frame < t.grant || frame-t.grant > 60) this.reset();
      else t.removed = frame;
    }
  }
}
