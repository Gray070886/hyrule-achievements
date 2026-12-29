// HA-0096: adult Magic Bean motion, measured in Death Mountain Crater.
export const BEAN_RIDE = "bean_ride";
export const BEAN_FILE = "Obj_Plant_MagicBeanLeaf_A_01";
export const BEAN_INTERVAL = 20;
type Point = { x: number; y: number; z: number };
type Leaf = { key: string; file: string; position: Point | null; visible: boolean | null };
const valid = (p: Point | null | undefined): p is Point => !!p && [p.x,p.y,p.z].every(Number.isFinite);
const diff = (a: Point, b: Point): Point => ({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const length = (p: Point) => Math.hypot(p.x,p.y,p.z);
type Sample = { frame: number; key: string; position: Point; offset: Point };

// In normal play the authored leaf carries the grounded player along its rail.
// This is a motion inference, not a native support-contact query. Require a
// close above-leaf position, matched motion and substantial new displacement.
export class BeanHistory {
  private first: Sample | undefined;
  private previous: Sample | undefined;
  reset(): void { this.first = this.previous = undefined; }
  sample(frame: number, position: Point | null | undefined, grounded: boolean | null | undefined, leaves: readonly Leaf[]): boolean {
    if (!Number.isSafeInteger(frame) || grounded !== true || !valid(position)) { this.reset(); return false; }
    const candidates = leaves.filter(a => a.file === BEAN_FILE && a.visible === true && valid(a.position))
      .map(a => ({key:a.key, position:a.position!, offset:diff(position,a.position!)}))
      .filter(a => a.key.length > 0 && Math.hypot(a.offset.x,a.offset.z) <= 1 && a.offset.y >= 0.05 && a.offset.y <= 0.65);
    if (candidates.length !== 1) { this.reset(); return false; }
    const current = {frame,...candidates[0]};
    const prior = this.previous;
    if (!prior || !this.first || prior.key !== current.key || frame-prior.frame !== BEAN_INTERVAL
        || length(diff(current.offset,prior.offset)) > 0.16
        || length(diff(current.offset,this.first.offset)) > 0.35
        || length(diff(current.position,prior.position)) > 3) {
      this.first = this.previous = current;
      return false;
    }
    this.previous = current;
    if (frame-this.first.frame >= 3*BEAN_INTERVAL && length(diff(current.position,this.first.position)) >= 2) {
      this.reset(); return true;
    }
    return false;
  }
}
