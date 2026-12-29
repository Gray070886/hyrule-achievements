// Owner-approved full-race no-damage challenge; retain the original storage ID.
export const DAMPE_CLEAN = "dampe_no_fire";
export const DAMPE_MAP = "Graveyard_Adult";
export const DAMPE_FLAGS = ["Step_MiniGame_DampeRace", "PlayerStatus.Life",
  "MiniGame_DampeRace_ClearCount", "MiniGame_DampeRace_IsAppearTreasureBox",
  "MiniGame_TimerMinute", "MiniGame_TimerSecond", "MiniGame_TimerMilliSecond"] as const;
// Murmur3 enum values; Ready, PlayingSecond, Finish and FinishAfterTalk observed in HA-0092.
export const DAMPE_READY = 398436934, DAMPE_FIRST = 4289256035, DAMPE_REPEAT = 1535793379,
  DAMPE_FINISH = 787186999, DAMPE_TALK = 3026247029;

export class DampeHistory {
  private previous?: readonly number[];
  private active = 0;
  private clean = false;
  private finished = false;
  private pending?: {count: number; chest: number; clock: number};
  reset(): void {
    this.previous = undefined; this.active = 0; this.clean = this.finished = false; this.pending = undefined;
  }
  // Host invalidates on save, map, frame gaps and loading. Include movies and pause.
  sample(mode: string, v: readonly number[]): boolean {
    if (!["play", "movie", "paused"].includes(mode) || v.length !== DAMPE_FLAGS.length || !v.every(Number.isSafeInteger)) {
      this.reset(); return false;
    }
    const [stage,life,count,chest,m,s,cs] = v;
    if (stage < 0 || life <= 0 || count < 0 || ![0,1].includes(chest) || m < 0 || s < 0 || s >= 60 || cs < 0 || cs >= 100) {
      this.reset(); return false;
    }
    const clock = m*6000+s*100+cs;
    const before = this.previous;
    this.previous = v;
    if (this.pending) {
      const p = this.pending; this.pending = undefined;
      const ok = (stage === DAMPE_FINISH || stage === DAMPE_TALK) && count === p.count && chest === p.chest && clock === p.clock;
      this.active = 0; this.finished = this.clean = false;
      return ok;
    }
    if (!before) return false;
    if (before[0] === DAMPE_READY && (stage === DAMPE_FIRST || stage === DAMPE_REPEAT)) {
      this.active = stage; this.clean = life >= before[1]; this.finished = false;
    }
    if (!this.active) return false;
    if (!this.finished) {
      if (life < before[1]) this.clean = false;
      if (before[0] === this.active && stage === DAMPE_FINISH) this.finished = true;
      else if (stage !== this.active) { this.active = 0; this.clean = false; return false; }
    }
    if (this.finished && stage !== DAMPE_FINISH && stage !== DAMPE_TALK) {
      this.active = 0; this.finished = this.clean = false; return false;
    }
    if (this.finished && this.clean && clock > 0 &&
      ((this.active === DAMPE_REPEAT && count === before[2]+1) ||
       (this.active === DAMPE_FIRST && count === before[2] && before[3] === 0 && chest === 1))) {
      this.pending = {count,chest,clock};
    }
    return false;
  }
}
