// A standalone major-boss rematch, independent of the temporary Trial state.
export const HALL_NO_DAMAGE = "hall_rematch_no_damage";
// Exact authored arena/actor pairs. Use the final warp receipt for phase-sensitive
// bosses whose standalone outro explicitly writes it. Final bosses remain unmapped.
export const HALL_DEATHS: Readonly<Record<string, string>> = {
  GohmaStage: "Enemy_DungeonBoss_Gohma",
  DodongoStage: "Enemy_DungeonBoss_Dodongo",
  BarinadeStage: "Enemy_DungeonBoss_Barinade",
  VolvagiaStage: "Enemy_DungeonBoss_Volvagia",
  BongoBongoStage: "Enemy_DungeonBoss_BongoBongo",
};
export const HALL_WARPS = new Set(["PhantomGanonStage", "MorphaStage", "TwinrovaStage"]);
export const HALL_COUNTS: Readonly<Record<string, number>> = {
  GohmaStage: 1, DodongoStage: 4, BarinadeStage: 6, PhantomGanonStage: 9,
  VolvagiaStage: 11, MorphaStage: 14, BongoBongoStage: 17, TwinrovaStage: 21,
};
export const HALL_BOSS_MAPS = new Set(Object.keys(HALL_COUNTS));
export type HallSample = { rush: number; count: number; appear: number; life: number; max: number; warp?: number };

export class HallRematchHistory {
  private arena?: string;
  private before?: HallSample;
  private frame?: number;
  private active = false;
  private terminal = false;
  private exitReady = false;
  private returning = false;
  private arrived = false;

  constructor(private readonly requireClean = true) {}

  reset(): void {
    this.arena = undefined; this.before = undefined; this.frame = undefined;
    this.active = this.terminal = this.exitReady = this.returning = this.arrived = false;
  }
  loading(from: string | null): void {
    if (this.exitReady && from === this.arena && !this.returning && !this.arrived) this.returning = true;
    else this.reset();
  }
  loaded(map: string, from: string | null): void {
    if (this.returning && from === this.arena && map === "EnemyMuseum") {
      this.arrived = true;
      return;
    }
    this.reset();
    if (from === "EnemyMuseum" && HALL_BOSS_MAPS.has(map)) this.arena = map;
  }
  interested(map: string): boolean { return map === this.arena || (this.arrived && map === "EnemyMuseum"); }
  private valid(v: HallSample): boolean {
    return v.rush === 0 && (v.count === 0 || v.count === HALL_COUNTS[this.arena ?? ""]) && [0, 1].includes(v.appear)
      && Number.isInteger(v.life) && Number.isInteger(v.max) && v.life > 0 && v.life <= v.max
      && (this.arrived || !HALL_WARPS.has(this.arena ?? "") || [0, 1].includes(v.warp ?? -1));
  }
  death(map: string, file: string, frame: number, v: HallSample): void {
    if (map !== this.arena || HALL_DEATHS[map] !== file || !this.active || this.terminal) return;
    if (!this.before || this.frame === undefined || frame < this.frame || frame > this.frame + 1
        || !this.valid(v) || v.count !== HALL_COUNTS[map] || v.appear !== 1 || v.max !== this.before.max || (this.requireClean && v.life < this.before.life)) {
      this.reset(); return;
    }
    this.terminal = true;
  }
  sample(map: string, frame: number, mode: string, v: HallSample): boolean {
    if (!this.interested(map)) return false;
    if (!this.valid(v)) { this.reset(); return false; }
    if (this.arrived) {
      const ok = v.count === 0 && v.appear === 0;
      this.reset(); return ok;
    }
    if (this.returning || (this.frame !== undefined && frame !== this.frame + 1)) { this.reset(); return false; }
    const before = this.before;
    this.before = v; this.frame = frame;
    if (!before) {
      if (v.count !== HALL_COUNTS[map] || v.appear !== 0 || (HALL_WARPS.has(map) && v.warp !== 0)) this.reset();
      return false;
    }
    if (this.exitReady) {
      if (v.count !== 0) this.reset();
      return false;
    }
    if (!this.active && before.appear === 0 && v.appear === 1 && v.count === HALL_COUNTS[map]) this.active = true;
    if (!this.active) {
      if (v.count !== HALL_COUNTS[map] || v.appear !== 0 || (HALL_WARPS.has(map) && v.warp !== 0)) this.reset();
      return false;
    }
    // The native victory outro restores the campaign loadout before count=0.
    // Until terminal evidence, even a capacity change is not a qualified attempt.
    if (v.max !== before.max ? !this.terminal || mode !== "movie" : this.requireClean && v.life < before.life) {
      this.reset(); return false;
    }
    if (HALL_WARPS.has(map) && before.warp === 0 && v.warp === 1 && v.count === HALL_COUNTS[map] && v.appear === 1) this.terminal = true;
    if (v.count === 0) {
      if (this.terminal) this.exitReady = true;
      else this.reset();
    } else if (v.appear !== 1 && !this.terminal) this.reset();
    return false;
  }
}
