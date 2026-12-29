// Directed Wasteland traversal. The saved completion bit alone is not a
// receipt for this visit; the native guide and goal edges precede arrival.
export const DESERT_CROSSING = "desert_crossing";
export const FORTRESS_MAP = "GerudoFortress_Adult";
export const WASTELAND_MAP = "HountedWasteland_Adult";
export const COLOSSUS_MAP = "DesertColossus_Adult";
export const DESERT_FLAGS = [
  "GuidePoe_IsGuiding", "GuidePoe_IsComplete", "GuidePoe_IsTookGoalAction",
  "GuidePoe_IsGoalandRestart", "HountedWasteland_ApproachedGoal",
  "HountedWasteland_ArrivedFromColossus", "HountedWasteland_GuidePoe_Adult_IsMissing",
] as const;

export class DesertHistory {
  private phase: "idle" | "route" | "arrival" = "idle";
  private fortressObserved = false;
  private pending?: { from: string; to: string };
  private previous?: readonly number[];
  private frame?: number;
  private guiding = false;
  private completed = false;

  reset(): void {
    this.phase = "idle";
    this.fortressObserved = false;
    this.pending = undefined;
    this.previous = undefined;
    this.frame = undefined;
    this.guiding = this.completed = false;
  }

  loading(from: string | null): void {
    const start = !this.pending && from === FORTRESS_MAP && this.fortressObserved;
    const finish = !this.pending && from === WASTELAND_MAP && this.phase === "route" && this.completed;
    this.reset();
    if (start) this.pending = { from: FORTRESS_MAP, to: WASTELAND_MAP };
    else if (finish) this.pending = { from: WASTELAND_MAP, to: COLOSSUS_MAP };
  }

  loaded(map: string, from: string | null): void {
    const expected = this.pending;
    this.reset();
    if (expected && from === expected.from && map === expected.to) {
      this.phase = map === WASTELAND_MAP ? "route" : "arrival";
    }
  }

  get tracking(): boolean { return this.phase === "route"; }

  sample(map: string, frame: number, mode: string, values?: readonly number[]): boolean {
    if (!["play", "movie", "paused"].includes(mode)) { this.reset(); return false; }
    // The destination snapshot may be published before the mapLoaded notice.
    // Only a matched lifecycle notice can establish either transition.
    if (this.pending) {
      if (map !== this.pending.to) this.reset();
      return false;
    }
    if (this.phase === "arrival") {
      if (map !== COLOSSUS_MAP) { this.reset(); return false; }
      if (mode !== "play") return false;
      this.reset(); return true;
    }
    if (this.phase === "idle") {
      this.fortressObserved = map === FORTRESS_MAP && mode !== "paused";
      return false;
    }
    if (map !== WASTELAND_MAP || (this.frame !== undefined && frame !== this.frame + 1)
        || values?.length !== DESERT_FLAGS.length || !values.every(v => v === 0 || v === 1)) {
      this.reset(); return false;
    }
    const [guide, complete, goal, restart, approached, reverse, missing] = values;
    if (restart || reverse || missing) { this.reset(); return false; }
    const before = this.previous;
    this.previous = [...values]; this.frame = frame;
    if (!before) return false;
    if (before[0] === 0 && guide === 1 && complete === 0) this.guiding = true;
    if (this.completed) {
      // A restart or a new guide attempt must not borrow the previous result.
      if (complete !== 1 || (before[0] === 0 && guide === 1)) this.reset();
      return false;
    }
    if (this.guiding && before[1] === 0 && complete === 1 && goal === 1 && approached === 1) {
      this.completed = true;
    } else if (this.guiding && guide === 0) {
      this.reset();
    }
    return false;
  }
}
