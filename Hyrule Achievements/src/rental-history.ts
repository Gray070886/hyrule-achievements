// Native gallery round stage, ammo and target count. The same ammo scalar is
// shared by other rentals, but the gallery lifecycle must be freshly observed.
export const GALLERY_PERFECT = "gallery_perfect";
export const GALLERY_EXPERT = "gallery_expert_clean";
export const GALLERY_FLAGS = [
  "Step_MiniGame_HitTarget", "PlayerStatus.OverwriteItemNum", "MiniGame_Score",
  "MiniGame_ScoreMax", "MiniGame_HitTarget_IsHardMode",
] as const;
export const GALLERY_PLAYING = 4289256035;
const READY = 398436934, RETRY = 2398081356, FINISH = 787186999, COMPLETE = 1275749364;
const terminal = (stage: number): boolean => stage === RETRY || stage === FINISH || stage === COMPLETE;

export class GalleryHistory {
  private previous?: readonly number[];
  private active = false;
  private pending = false;

  reset(): void {
    this.previous = undefined;
    this.active = false;
    this.pending = false;
  }

  sample(values: readonly number[]): string[] {
    if (values.length !== GALLERY_FLAGS.length || !values.every(Number.isSafeInteger)) {
      this.reset(); return [];
    }
    const [stage, ammo, score, max, hard] = values;
    const before = this.previous;
    this.previous = values;
    if (this.pending) {
      this.pending = false;
      this.active = false;
      if (before && terminal(stage) && ammo === 5 && score === 10 && max === 10 && hard === before[4]) {
        return hard === 1 ? [GALLERY_PERFECT, GALLERY_EXPERT] : [GALLERY_PERFECT];
      }
    }
    if (before && (before[0] === READY || terminal(before[0])) && stage === GALLERY_PLAYING
        && ammo === 15 && score === 0 && max === 10 && (hard === 0 || hard === 1)) {
      this.active = true;
      return [];
    }
    if (!this.active || !before) return [];
    if ((stage !== GALLERY_PLAYING && !terminal(stage)) || max !== 10 || hard !== before[4]
        || ammo < 5 || ammo > before[1] || score < before[2] || score > 10) {
      this.active = false; return [];
    }
    // The live retry stage precedes the final score increment by one update.
    // Require the actual terminal stage and current full target count, not a
    // saved best or reward. Native cleanup happens after the result dialogue.
    if (terminal(stage) && score === 10 && ammo === 5) this.pending = true;
    return [];
  }
}

export const BOWLING_FIRST_TRY = "bowling_first_try";
export const BOWLING_MAP = "Market_Child";
export const BOWLING_FLAGS = [
  "PlayerStatus.OverwriteItemNum", "MiniGame_BombchuBowling_Progress",
  "MiniGame_BombchuBowling_CuccoDucking",
] as const;

// Progress is the active target number, not the hit count. The third-target
// success entry sets CuccoDucking before the finish movie and ammo rollback.
export class BowlingHistory {
  private previous?: readonly number[];
  private active = false;
  private pending = false;

  reset(): void {
    this.previous = undefined;
    this.active = false;
    this.pending = false;
  }

  sample(values: readonly number[]): boolean {
    if (values.length !== BOWLING_FLAGS.length || !values.every(Number.isSafeInteger)) {
      this.reset(); return false;
    }
    const [ammo, target, finish] = values;
    if (ammo < 0 || ammo > 10 || target < 0 || target > 3 || (finish !== 0 && finish !== 1)) {
      this.reset(); return false;
    }
    const before = this.previous;
    this.previous = values;
    if (this.pending) {
      this.pending = false;
      this.active = false;
      return ammo === 7 && target === 3 && finish === 1;
    }
    if (before && before[1] === 0 && before[2] === 0 && target === 1 && ammo === 10 && finish === 0) {
      this.active = true;
      return false;
    }
    if (!this.active || !before) return false;
    if (ammo < 7 || ammo > before[0] || target < before[1] || target > before[1] + 1 || target === 0) {
      this.active = false; return false;
    }
    if (finish === 1) {
      this.pending = before[2] === 0 && target === 3 && before[1] === 3 && ammo === 7;
      this.active = false;
    }
    return false;
  }
}
