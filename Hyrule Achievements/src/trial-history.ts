// Complete Hall Trial, not a standalone rematch. Expected map
// loads preserve health history; all other lifecycle gaps discard the attempt.
export const STONES_CLEAN = "trial_stones_clean";
export const SAGES_CLEAN = "trial_sages_clean";
export const SAGES_NO_RECOVERY = "trial_no_recovery";
export const TIME_CLEAN = "trial_time_clean";
export const TIME_NO_SHOPPING = "trial_no_shopping";
export const TIME_WALLET = "PlayerStatus.CurrentRupee";
export const STONES_BOSS = "Enemy_DungeonBoss_Barinade";
export const STONES_MAPS = new Set(["EnemyMuseum", "BossRushIntervalRoom", "GohmaStage", "DodongoStage", "BarinadeStage"]);
export const STONES_FLAGS = ["DreamWorld_BossRush", "DreamWorld_BossRush_Mode", "DreamWorld_BossRushBossCount", "PlayerStatus.Life", "PlayerStatus.MaxLife"] as const;
export const STONES_RESULT_FLAGS = ["Npc_Dream_BossRush_Cleared_01", "DreamWorld_ResultMinute", "DreamWorld_ResultSecond", "DreamWorld_ResultMilliSecond"] as const;
export const SAGES_RESULT_FLAGS = ["Npc_Dream_BossRush_Cleared_02", ...STONES_RESULT_FLAGS.slice(1)] as const;
export const TIME_RESULT_FLAGS = ["Npc_Dream_BossRush_Cleared", ...STONES_RESULT_FLAGS.slice(1)] as const;
export type TrialSample = { age?: "child" | "adult" | null; wallet?: number; rush: number; trial: number; count: number; life: number; max: number; result?: readonly number[] };
type TrialDefinition = { mode: number; arenas: readonly string[]; deathFile?: string };
const STONES_TRIAL: TrialDefinition = { mode: 1, arenas: ["GohmaStage", "DodongoStage", "BarinadeStage"], deathFile: STONES_BOSS };
const SAGES_TRIAL: TrialDefinition = { mode: 2, arenas: ["PhantomGanonStage", "VolvagiaStage", "MorphaStage", "BongoBongoStage", "TwinrovaStage"] };
const TIME_TRIAL: TrialDefinition = { mode: 0, arenas: [...STONES_TRIAL.arenas, ...SAGES_TRIAL.arenas, "GanondorfStage", "GanonStage"] };
const trialRoute = (definition: TrialDefinition) => ["EnemyMuseum", ...definition.arenas.flatMap(map => ["BossRushIntervalRoom", map]), "EnemyMuseum"];
export const SAGES_MAPS = new Set(trialRoute(SAGES_TRIAL));
export const TIME_MAPS = new Set(trialRoute(TIME_TRIAL));
const validResult = (r: readonly number[] | undefined): r is readonly number[] => !!r && r.length === 4 && [0,1].includes(r[0]) && r.slice(1).every(v => Number.isInteger(v) && v >= 0);
const valid = (v: TrialSample, allowZero = false) => [0,1].includes(v.rush) && [0,1,2].includes(v.trial) && Number.isInteger(v.count) && v.count >= 0 && Number.isInteger(v.life) && Number.isInteger(v.max) && v.max > 0 && v.life >= (allowZero ? 0 : 1) && v.life <= v.max;
export class TrialHistory {
  private readonly route: readonly string[];
  private readonly terminal: number;
  constructor(private readonly definition: TrialDefinition, private readonly restriction: "damage" | "recovery" | "shopping") {
    this.route = trialRoute(definition);
    this.terminal = this.route.length - 2;
  }
  private violates(before: TrialSample, after: TrialSample, mode: string): boolean {
    if (this.restriction === "shopping") return false;
    if (this.restriction === "recovery") return after.life > before.life || after.max > before.max;
    if (after.life >= before.life) return false;
    // Hero of Time's Barinade outro exchanges the child pouch/state for
    // the adult one. Only an exact capacity clamp at that authored handoff
    // is exempt; never forgive earlier damage or ordinary play-mode loss.
    const ageHandoff = this.definition.mode === 0 && after.count === 4 && after.age === "adult"
      && (this.phase === 6 && (mode === "movie" || this.loadingMap !== undefined)
        || this.phase === 7 && this.frame !== undefined && this.firstInMap);
    return !(ageHandoff && after.max < before.max && after.life === after.max);
  }
  private firstInMap = false;
  private intervalWallet?: number;
  private shopSample(map: string, v: TrialSample): boolean {
    if (this.restriction !== "shopping" || map !== "BossRushIntervalRoom") return true;
    // All paid Dream shop offers audited debit CurrentRupee, including
    // bottle contents. A free bottle, a cancelled offer, and stale buy
    // success flags do not debit it. Compare only within this rest stop;
    // never compare campaign restoration or the child/adult pouch exchange.
    if (v.wallet === undefined || !Number.isInteger(v.wallet) || v.wallet < 0) return false;
    if (this.intervalWallet !== undefined && v.wallet < this.intervalWallet) return false;
    this.intervalWallet = v.wallet;
    return true;
  }
  private baseline?: readonly number[];
  private previous?: TrialSample;
  private frame?: number;
  private phase = -1;
  private loadingMap?: string;
  private terminalDeath = false;
  private resultConfirmed = false;
  private receipt?: readonly number[];
  private advanced = false;
  private cleaned = false;
  reset(): void {
    this.baseline = undefined; this.previous = undefined; this.frame = undefined; this.phase = -1;
    this.loadingMap = undefined; this.receipt = undefined; this.firstInMap = false; this.intervalWallet = undefined; this.terminalDeath = this.resultConfirmed = this.advanced = this.cleaned = false;
  }
  loading(from: string | null): void {
    if (this.phase < 0 || this.phase > this.terminal || from !== this.route[this.phase] || this.loadingMap || !this.previous) { this.reset(); return; }
    if (this.phase === 0 && ((this.restriction !== "shopping" && this.previous.life !== this.previous.max) || this.previous.rush !== 1)) { this.reset(); return; }
    if (this.phase > 0 && this.phase < this.terminal && this.phase % 2 === 0 && !this.advanced) { this.reset(); return; }
    if (this.phase === this.terminal && (!this.resultConfirmed || !this.cleaned)) { this.reset(); return; }
    this.loadingMap = from; this.frame = undefined; this.intervalWallet = undefined;
  }
  loaded(map: string, from: string | null): void {
    if (!this.loadingMap || from !== this.loadingMap || map !== this.route[this.phase+1]) { this.reset(); return; }
    this.phase++; this.loadingMap = undefined; this.advanced = false; this.firstInMap = true;
  }
  death(map: string, file: string, frame: number, v: TrialSample): void {
    if (!this.definition.deathFile || this.phase !== this.terminal || this.loadingMap || map !== this.route[this.terminal] || file !== this.definition.deathFile) return;
    if (!this.previous || this.frame === undefined || frame < this.frame || frame > this.frame+1 || !valid(v) || v.rush !== 1 || v.trial !== this.definition.mode || ![this.definition.arenas.length,this.definition.arenas.length+1].includes(v.count) || this.violates(this.previous,v,"play")) { this.reset(); return; }
    this.terminalDeath = true;
  }
  sample(map: string, frame: number, mode: string, v: TrialSample | undefined): boolean {
    if (!v || !valid(v, this.restriction === "shopping") || !["play","movie","paused"].includes(mode)) { this.reset(); return false; }
    // Native update can publish the destination snapshot before mapLoaded in
    // the same frame. It cannot establish a transition on its own.
    if (this.loadingMap) {
      if (map !== this.route[this.phase+1] || (!this.resultConfirmed && this.previous && this.violates(this.previous,v,mode)) || !this.shopSample(map,v)) this.reset();
      return false;
    }
    if (this.frame !== undefined && frame !== this.frame+1) { this.reset(); return false; }
    const before = this.previous;
    this.frame = frame;
    if (this.phase === -1) {
      if (map !== "EnemyMuseum" || !validResult(v.result)) { this.reset(); return false; }
      if (v.rush === 0 && v.count === 0) { this.baseline = [...v.result]; this.previous = v; return false; }
      if (before?.rush !== 0 || v.rush !== 1 || v.trial !== this.definition.mode || v.count !== 1 || mode !== "movie" || !this.baseline) { this.reset(); return false; }
      this.phase = 0;
    }
    if (map !== this.route[this.phase]) { this.reset(); return false; }
    if (this.phase === this.terminal+1) {
      const ok = this.resultConfirmed && this.cleaned && v.rush === 0 && v.count === 0 && validResult(v.result)
        && v.result[0] === 1 && this.receipt !== undefined && v.result.every((x,i) => x === this.receipt![i]);
      this.reset(); return ok;
    }
    if (this.phase === 0) {
      // Museum movie swaps campaign pouch for the temporary Trial loadout.
      if (v.rush !== 1 || v.trial !== this.definition.mode || v.count !== 1 || (before && this.restriction === "damage" && v.life < before.life && !(mode === "movie" && v.max < before.max && v.life === v.max))) { this.reset(); return false; }
      this.previous = v; return false;
    }
    // A witnessed result precedes campaign restoration, which can change Life
    // and MaxLife. Before that, all losses (including at handoffs) invalidate.
    if (!this.resultConfirmed && before && this.violates(before,v,mode)) { this.reset(); return false; }
    this.firstInMap = false;
    if (!this.resultConfirmed && !this.shopSample(map,v)) { this.reset(); return false; }
    if (this.phase === this.terminal && this.resultConfirmed && v.rush === 0 && v.count === 0) {
      if (!validResult(v.result) || v.result[0] !== 1 || !this.receipt || !v.result.every((x,i) => x === this.receipt![i])) { this.reset(); return false; }
      this.cleaned = true; this.previous = v; return false;
    }
    if (v.rush !== 1 || v.trial !== this.definition.mode || this.cleaned) { this.reset(); return false; }
    const n = Math.ceil(this.phase / 2);
    const arena = this.phase % 2 === 0;
    if ((v.count !== n && (!arena || v.count !== n+1)) || (this.advanced && v.count !== n+1)) { this.reset(); return false; }
    if (v.count === n+1) this.advanced = true;
    if (this.phase === this.terminal) {
      if (!validResult(v.result)) { this.reset(); return false; }
      const b = this.baseline!;
      const fresh = (b[0] === 0 && v.result[0] === 1) || v.result.slice(1).some((value,i) => value !== b[i+1]);
      if (fresh) {
        // Stones retains the native-qualified death/count gate. Sages has
        // a source-backed success-only ResultBossrush writer after Twinrova's
        // final outro; Time uses the equivalent final Ganon branch. No
        // intermediate actor death can substitute for these result writers.
        if (this.definition.deathFile && (!this.terminalDeath || !this.advanced)) { this.reset(); return false; }
        this.resultConfirmed = true;
        this.receipt = [...v.result];
      }
    }
    this.previous = v;
    return false;
  }
}

export class StonesTrialHistory extends TrialHistory {
  constructor() { super(STONES_TRIAL, "damage"); }
}
export class SagesTrialHistory extends TrialHistory {
  constructor(restriction: "damage" | "recovery") { super(SAGES_TRIAL, restriction); }
}

export class TimeTrialHistory extends TrialHistory {
  constructor(restriction: "damage" | "shopping") { super(TIME_TRIAL, restriction); }
}
