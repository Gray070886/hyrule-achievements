export const LAB_DIVE = "lab_dive";
export const LAB_MAPS = ["HyruleField_Adult", "HyruleField_Child"] as const;
export const LAB_FLAGS = [
  "Npc_Hylia_045_DepthOfDiving",
  "Npc_Hylia_045_DivingChallenge_BottomTouched",
  "Npc_Hylia_045_DivingChallenge_SinkWithHeavyBoots",
  "Npc_Hylia_045_DivingChallenge_TouchtheBottom_Child",
  "Npc_Hylia_045_DivingChallenge_TouchtheBottom_Adult",
  "Npc_Hylia_045_DivingChallenge_IsOncedTouchtheBottom_Child",
  "Npc_Hylia_045_DivingChallenge_IsOncedTouchtheBottom_Adult",
] as const;

// Fresh maximum-depth bottom touch, then the native acknowledgement cleanup.
// Both ordinary dives briefly published the boots flag before the bottom edge;
// use the result context rather than treating that transient as gear history.
export class LabDiveHistory {
  private previous?: readonly number[];
  private fresh = false;
  private bottom = false;
  private pending = false;
  reset(): void {
    this.previous = undefined;
    this.fresh = this.bottom = this.pending = false;
  }
  sample(values: readonly number[], scale: number | null, movie: boolean, adult: boolean): boolean {
    if (scale !== 1 || values.length !== LAB_FLAGS.length ||
        !Number.isSafeInteger(values[0]) || values[0] < 0 ||
        !values.slice(1).every(v => v === 0 || v === 1)) {
      this.reset(); return false;
    }
    const [depth, bottom, boots] = values;
    const acknowledged = values[adult ? 4 : 3] === 1 && values[adult ? 6 : 5] === 1;
    const before = this.previous;
    this.previous = values;
    if (this.pending) {
      this.pending = false;
      if (depth === 0 && bottom === 0 && boots === 0 && acknowledged) return true;
    }
    if (!before) return false;
    if (!movie && before[0] === 0 && before[1] === 0 && depth > 0 && bottom === 0) {
      this.fresh = true; this.bottom = false;
    }
    if (this.fresh && !movie && before[1] === 0 && bottom === 1 && depth >= 9) this.bottom = true;
    if (depth === 0) {
      this.pending = this.bottom && movie && before[0] >= 9 && before[1] === 1 &&
        before[2] === 0 && bottom === 0 && boots === 0 && acknowledged;
      this.fresh = this.bottom = false;
    } else if (this.bottom && (depth < 9 || bottom === 0)) {
      this.fresh = this.bottom = false;
    }
    return false;
  }
}

export const MILK_COW_SONG = "milk_cow_song";
export const COW_MILK_RECEIPT = "Cow_IsGetMilkFromCow";

// The authored success path checks the empty bottle, sets its dedicated
// receipt and invokes the milk handover. Wait for the enclosing movie to end.
// A loaded receipt or an interruption is not a new handover.
export class HandoverHistory {
  private previous?: number;
  private pending = false;
  reset(): void { this.previous = undefined; this.pending = false; }
  sample(receipt: number, movie: boolean): boolean {
    if (receipt !== 0 && receipt !== 1) { this.reset(); return false; }
    const before = this.previous;
    this.previous = receipt;
    if (receipt === 0) this.pending = false;
    else if (before === 0 && movie) this.pending = true;
    if (this.pending && !movie) {
      this.pending = false;
      return true;
    }
    return false;
  }
}

// A source marker may be published before or after its container slot. Use
// one shared correlation for both shop gifts. No timer: dialogue can be slow.
// The enclosing movie (or a same-update play edge) is the reward boundary.
type BottleSample = { receipt: number; slots: readonly number[] };
export class BottleHandoverHistory {
  private previous?: BottleSample;
  private movieStart?: BottleSample;
  reset(): void { this.previous = this.movieStart = undefined; }
  sample(receipt: number, slots: readonly number[] | undefined, mode: string, prior: number, target: number): boolean {
    if (!Number.isSafeInteger(receipt) || receipt < 0 || slots === undefined) { this.reset(); return false; }
    if (mode === "paused") return false;
    if (mode !== "play" && mode !== "movie") { this.reset(); return false; }
    const current = { receipt, slots };
    const before = this.previous;
    this.previous = current;
    if (mode === "movie" && !this.movieStart) this.movieStart = before ?? current;
    const start = this.movieStart ?? before;
    if (mode === "play") this.movieStart = undefined;
    if (start?.receipt !== prior || receipt !== target || slots.length <= start.slots.length
        || !slots.some(slot => !start.slots.includes(slot))) return false;
    // This source award is global; consume the candidate on success.
    this.movieStart = mode === "movie" ? current : undefined;
    return true;
  }
}
