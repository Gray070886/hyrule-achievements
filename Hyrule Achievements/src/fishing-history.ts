export const FISHING_STREAK = "fishing_no_escape";
export const LOACH = "loach";
export const REGULAR_LOACH = "fishing_regular_loach";
export const FISHING_AWARDS = [FISHING_STREAK, LOACH, REGULAR_LOACH] as const;
export const FISHING_SINKING_LURE = "MiniGame_Fishing_UseSinkingLure";
export const FISHING_MAPS = ["HyruleField_Adult", "HyruleField_Child"] as const;
export const FISH_FILES = ["Animal_Fish_Bass", "Animal_Fish_Loach"] as const;
export const FISHING_FLAGS = ["PlayCount", "AfterFinishFishing", "CatchFishSize", "IsCatchLoach", "KeepFishSize", "KeepFish", "KeepLoach"]
  .map(name => `MiniGame_Fishing_${name}`);
export type FishObservation = { key: string; file: string; behaviour: string | null };
type Cast = { hook?: string; loach: boolean; caught: boolean; loachCaught: boolean; keep: boolean; pendingRegular?: boolean; size: number; initialLoach: number; freshLoach: boolean };

// Only a fresh paid session and native cast/landing requests are counted.
// A struggle can temporarily disappear even during a successful catch.
export class FishingHistory {
  private count?: number;
  private session = false;
  private streak = 0;
  private cast?: Cast;
  private retained?: number;
  private reward = false;
  private cleared = false;
  regularLanding = false;
  get awaitingRegular(): boolean { return this.cast?.pendingRegular === true; }
  reset(): void { this.count = undefined; this.end(); }
  private end(): void { this.session = false; this.streak = 0; this.cast = undefined; this.retained = undefined; this.reward = false; this.cleared = false; this.regularLanding = false; }
  get activeCast(): boolean { return this.session && !!this.cast && !this.cast.caught; }
  get active(): boolean { return this.session; }
  get hasRetained(): boolean { return this.retained !== undefined; }
  private valid(v: readonly number[]): boolean {
    return v.length === 7 && v.every((n,i) => Number.isInteger(n) && n >= 0 && n <= ([0,2,4].includes(i) ? 0x7fffffff : 1));
  }
  sample(v: readonly number[], movie: boolean, fish: readonly FishObservation[] = [], sinkingLure?: number): boolean {
    this.regularLanding = false;
    if (!this.valid(v)) { this.reset(); return false; }
    const [count, finish, , isLoach, keepSize, keep, keepLoach] = v;
    if (this.count !== undefined && count !== this.count) {
      const fresh = count === this.count + 1 && finish === 0;
      this.end(); this.session = fresh;
    }
    this.count = count;
    if (!this.session) return false;
    const c = this.cast;
    if (c && !c.caught) {
      if (c.initialLoach === 0 && isLoach === 1) c.freshLoach = true;
      // A new bite after a confirmed hook means a new or ambiguous attempt,
      // not an uninterrupted success. Do not mistake a temporary absence for escape.
      if (c.hook && fish.some(f => f.behaviour === "Eat" && FISH_FILES.some(file => file === f.file))) { this.streak = 0; c.hook = undefined; c.loach = false; }
      for (const f of fish) {
        if (f.behaviour !== "Struggle" && f.behaviour !== "Tired") continue;
        if (!FISH_FILES.some(file => file === f.file)) continue;
        if (c.hook && c.hook !== f.key) this.streak = 0;
        c.hook = f.key; c.loach = f.file === FISH_FILES[1];
      }
    }
    if (c?.keep && c.loachCaught && keep === 1 && keepLoach === 1 && keepSize === c.size && !this.reward) {
      this.retained = c.size; c.keep = false;
    }
    if (this.retained !== undefined) {
      if (keep === 0 && keepSize === 0) {
        if (this.reward) this.cleared = true;
        else if (!movie) this.retained = undefined;
      } else if (keep === 1 && (keepLoach !== 1 || keepSize !== this.retained)
          && !(this.reward && movie && keepSize === 0 && keepLoach === 1)) {
        this.retained = undefined; this.reward = false; this.cleared = false;
      }
    }
    // SetKeepFishInfo queries the equipped lure during the native keep movie.
    // On return to play its retained catch fields are committed. No owner prize needed.
    if (c?.pendingRegular && !movie) {
      c.pendingRegular = false;
      this.regularLanding = c.loachCaught && keep === 1 && keepLoach === 1
        && keepSize === c.size && sinkingLure === 0;
    }
    const acknowledged = this.cleared && !movie;
    if (!movie && this.reward && !this.cleared) this.reward = false;
    if (acknowledged) { this.retained = undefined; this.reward = false; this.cleared = false; }
    if (finish === 1) this.end();
    return acknowledged;
  }
  animation(name: string, v: readonly number[]): boolean {
    if (!this.session || !this.valid(v) || v[0] !== this.count || v[1] !== 0) return false;
    if (name === "FishingShoot") {
      if (this.cast?.hook && !this.cast.caught) this.streak = 0;
      this.cast = { loach: false, caught: false, loachCaught: false, keep: false, size: 0, initialLoach: v[3], freshLoach: false };
    } else if (name === "EvtFishingCatch" && this.cast && !this.cast.caught) {
      const c = this.cast; c.caught = true; c.size = v[2];
      c.loachCaught = c.size > 0 && v[3] === 1 && (c.loach || c.freshLoach || c.initialLoach === 0);
      if (!c.hook || c.size <= 0) this.streak = 0;
      else ++this.streak;
      return this.streak === 3;
    } else if (name === "EvtFishingKeep" && this.cast?.caught) {
      // A different newly retained fish supersedes the previous candidate.
      this.retained = undefined; this.reward = false; this.cleared = false;
      this.cast.keep = true;
      this.cast.pendingRegular = this.cast.loachCaught;
    } else if (name === "EvtFishingRelease" && this.cast) {
      this.cast.keep = false; this.cast.pendingRegular = false;
    }
    return false;
  }
  purpleReward(v: readonly number[]): void {
    if (this.session && this.valid(v) && v[0] === this.count && this.retained !== undefined
        && v[4] === this.retained && v[5] === 1 && v[6] === 1) this.reward = true;
  }
}
