export const TALON_CLEAN = "cucco_first_picks";
export const TALON_MAP = "HyruleField_Child";
export const SUPER_CUCCO = "Animal_SuperCucco";
export const ORDINARY_CUCCO = "Animal_Cucco_FindOutCucco";
export const TALON_FLAGS = ["Step_Minigame_FindOutCucco", "Minigame_FindOutCucco_Counter",
  "LiftUp_SuperCucco1", "LiftUp_SuperCucco2", "LiftUp_SuperCucco3",
  "MiniGame_FindOutCucco_GameOver", "Minigame_FindOutCucco_Counter_Navi"] as const;
// Observed stage values in the native successful round. The third hit takes
// Event203 -> Event425 -> Event46, leaving the ordinary count at two.
export const TALON_READY = 2406623880;
export const TALON_PLAYING = 4289256035;
export const TALON_FINISH = 787186999;

export class TalonHistory {
  private previous?: { frame: number; stage: number };
  private active = false;
  private failed = false;
  private birds = new Set<string>();
  private lifts = 0;

  reset(): void {
    this.previous = undefined;
    this.active = this.failed = false;
    this.birds.clear(); this.lifts = 0;
  }

  lift(frame: number, file: string, type: string, key: string, lifter: string | undefined): void {
    if (!this.active) return;
    if (file !== SUPER_CUCCO && file !== ORDINARY_CUCCO && type !== "Animal_Cucco") return;
    if (lifter && lifter !== "Player_Child") return;
    if (!this.previous || (frame !== this.previous.frame && frame !== this.previous.frame + 1)
        || !lifter || !key || file !== SUPER_CUCCO || type !== "Animal_Cucco") {
      this.failed = true; return;
    }
    this.lifts++;
    if (this.birds.has(key) || this.lifts > 3) this.failed = true;
    this.birds.add(key);
  }

  sample(frame: number, mode: string, v?: readonly number[]): boolean {
    if (!["play", "movie", "paused"].includes(mode) || !v || v.length !== TALON_FLAGS.length
        || !v.every(Number.isInteger) || v[1] < 0 || v[1] > 3 || v[6] < 0 || v[6] > 3
        || !v.slice(2, 6).every(x => x === 0 || x === 1)) {
      this.reset(); return false;
    }
    const [stage, count, a, b, c, gameOver, navi] = v;
    if (this.previous && frame !== this.previous.frame + 1) this.reset();
    const prior = this.previous;
    if (stage === TALON_PLAYING && prior?.stage === TALON_READY) {
      this.active = count === 0 && a === 0 && b === 0 && c === 0 && gameOver === 0 && navi === 0;
      this.failed = false; this.birds.clear(); this.lifts = 0;
    }
    const won = this.active && !this.failed && !gameOver && prior?.stage === TALON_PLAYING
      && stage === TALON_FINISH && count === 2 && a === 1 && b === 1 && c === 1 && navi === 3
      && this.lifts === 3 && this.birds.size === 3;
    if (stage !== TALON_PLAYING || gameOver) {
      this.active = false; this.failed = false; this.birds.clear(); this.lifts = 0;
    }
    this.previous = { frame, stage };
    return won;
  }
}
