// Full native obstacle-course result, including the delayed penalty calculation.
export const COURSE_CLEAN = "horse_course_clean";
export const COURSE_BEST = "horse_course_best";
export const COURSE_MAP = "HyruleField_Adult";
export const COURSE_FLAGS = [
  "MiniGame_HorseRace_Establishing", "Minigame_HorseRace_MalonSayStart",
  "MiniGame_HorseRace_Goaled", "MiniGame_HorseRace_PenaltyCount",
  "MiniGame_HorseRace_ProgressRound", "MiniGame_HorseRace_Timeup",
  "MiniGame_HorseRace_UpdateBestTime", "MiniGame_TimerMinute",
  "MiniGame_TimerSecond", "MiniGame_TimerMilliSecond",
  "MiniGame_HorseRace_Result_Minutes", "MiniGame_HorseRace_Result_Second",
  "MiniGame_HorseRace_Result_MiliSecond",
] as const;

type Result = { elapsed: number; penalty: number; record: boolean };
function clock(m: number, s: number, f: number): number | undefined {
  if (![m,s,f].every(Number.isSafeInteger) || m < 0 || s < 0 || s >= 60 || f < 0 || f >= 100) return;
  return m * 6000 + s * 100 + f;
}

export class CourseHistory {
  private previous?: readonly number[];
  private active = false;
  private finish?: Result;
  private pending?: Result;
  private best?: number;

  reset(): void {
    this.previous = undefined;
    this.active = false;
    this.finish = undefined;
    this.pending = undefined;
    this.best = undefined;
  }

  // Only called during consecutive same-map updates. The host clears this on
  // save/load and other discontinuities, including the previous observed best.
  sample(values: readonly number[]): string[] {
    if (values.length !== COURSE_FLAGS.length || !values.every(Number.isSafeInteger)) {
      this.reset(); return [];
    }
    const [establish, start, goal, penalty, round, timeout, record, m,s,f,rm,rs,rf] = values;
    const raw = clock(m,s,f), elapsed = clock(rm,rs,rf);
    if (![establish,start,goal,timeout,record].every(v => v === 0 || v === 1)
        || penalty < 0 || round < 0 || round > 2 || raw === undefined || elapsed === undefined) {
      this.reset(); return [];
    }
    const before = this.previous;
    this.previous = values;
    const awards: string[] = [];
    if (this.pending) {
      const result = this.pending;
      this.pending = undefined;
      if (goal === 0 && timeout === 0) {
        if (result.penalty === 0) awards.push(COURSE_CLEAN);
        if (result.record && this.best !== undefined && result.elapsed < this.best) awards.push(COURSE_BEST);
        this.best = Math.min(this.best ?? result.elapsed, result.elapsed);
      }
    }
    if (!before) return awards;
    if (establish === 1 && before[1] === 0 && start === 1 && goal === 0 && round === 0 && timeout === 0) {
      this.active = true;
      this.finish = undefined;
    }
    if (!this.active) return awards;
    if (timeout === 1) { this.active = false; this.finish = undefined; return awards; }
    if (goal === 1 && start === 1 && establish === 1 && round === 2) {
      // Result tuple and penalty may still refer to the previous race at goal.
      // Keep the latest finalized native values until the authored cleanup.
      // The native penalty is five seconds per missed obstacle; allow one
      // centisecond of rounding between the two separately converted clocks.
      this.finish = raw > 0 && elapsed > 0 && Math.abs(elapsed - raw - penalty * 500) <= 1
        ? { elapsed, penalty, record: record === 1 } : undefined;
    } else if (before[2] === 1 && goal === 0) {
      this.pending = this.finish;
      this.active = false;
      this.finish = undefined;
    } else if (establish === 0 || start === 0 || goal === 1) {
      this.active = false;
      this.finish = undefined;
    }
    return awards;
  }
}
