export const CUCCO_REVENGE = "cucco_revenge";
export const CUCCO_ANGRY = "Cucco_IsAngry";
export const CUCCO_FLOCK = "Animal_FlockCucco";

// A fresh authored flag edge arms the corresponding observable reaction.
// The outcome may arrive well after the cue; no arbitrary time limit.
export class FlagReactionHistory {
  private previous?: number;
  private armed = false;
  reset(): void { this.previous = undefined; this.armed = false; }
  sample(cue: number, outcome: () => boolean): boolean {
    if (cue !== 0 && cue !== 1) { this.reset(); return false; }
    const before = this.previous;
    this.previous = cue;
    if (cue === 0) this.armed = false;
    else if (before === 0) this.armed = true;
    if (this.armed && outcome()) {
      this.armed = false;
      return true;
    }
    return false;
  }
}
