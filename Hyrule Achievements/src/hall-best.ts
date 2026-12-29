import { HallRematchHistory, HALL_COUNTS, type HallSample } from "./hall-history.ts";
import type { Store } from "longshot";

export const HALL_BEST = "hall_personal_best";
export const HALL_CLOCK = ["MiniGame_TimerMinute", "MiniGame_TimerSecond", "MiniGame_TimerMilliSecond"] as const;
export type HallTime = { map: string; centiseconds: number };

function clockValue(clock: readonly number[] | undefined): number | undefined {
  if (!clock || clock.length !== 3 || clock.some(n => !Number.isSafeInteger(n) || n < 0)) return undefined;
  const [m,s,c] = clock;
  const t = m * 6000 + s * 100 + c;
  return s < 60 && c < 100 && Number.isSafeInteger(t) ? t : undefined;
}

// Independent lifecycle: taking damage is allowed for a timed rematch.
// Never use the old museum terminal-time fields, or a timer without a victory.
export class HallBestHistory {
  private lifecycle = new HallRematchHistory(false);
  private arena?: string;
  private time?: number;
  private changedAt?: number;
  private result?: HallTime;
  reset(): void { this.lifecycle.reset(); this.clearClock(); }
  private clearClock(): void { this.arena = undefined; this.time = undefined; this.changedAt = undefined; this.result = undefined; }
  interested(map: string): boolean { return this.lifecycle.interested(map); }
  loading(from: string | null): void { this.lifecycle.loading(from); }
  loaded(map: string, from: string | null): void {
    this.lifecycle.loaded(map, from);
    if (map === "EnemyMuseum" && this.lifecycle.interested(map)) return;
    this.clearClock();
    if (this.lifecycle.interested(map)) this.arena = map;
  }
  death(map: string, file: string, frame: number, v: HallSample): void { this.lifecycle.death(map, file, frame, v); }
  sample(map: string, frame: number, mode: string, v: HallSample, clock?: readonly number[]): HallTime | undefined {
    if (!this.interested(map)) return;
    if (!["play", "movie", "paused"].includes(mode)) { this.reset(); return; }
    const completed = this.lifecycle.sample(map, frame, mode, v);
    if (map === "EnemyMuseum") {
      const result = completed ? this.result : undefined;
      this.reset(); return result;
    }
    if (!this.interested(map) || map !== this.arena) { this.reset(); return; }
    if (v.appear === 0 && v.count === HALL_COUNTS[map] && this.time === undefined) return;
    const t = clockValue(clock);
    if (t === undefined || (this.time === undefined && t !== 0) || (this.time !== undefined && t < this.time)) {
      this.reset(); return;
    }
    if (v.count === 0) {
      // Require the same nonzero clock through the authored exit, with at
      // least ten observed unchanged frames before the native count resets.
      if (t === 0 || t !== this.time || this.changedAt === undefined || frame - this.changedAt < 10) { this.reset(); return; }
      this.result = {map, centiseconds: t};
    } else if (this.result) { this.reset(); return; }
    if (t !== this.time) { this.time = t; this.changedAt = frame; }
  }
}

// Versioned namespace separate from the achievement record. One fixed native
// standalone ruleset per mapped arena; no cross-boss or Trial comparisons.
export function hallBestKey(map: string): string { return "hall_best_v1:" + map; }
export function beatsHallBest(store: Pick<Store,"get" | "set">, result: HallTime): boolean {
  const {map, centiseconds} = result;
  if (!Object.hasOwn(HALL_COUNTS,map) || !Number.isSafeInteger(centiseconds) || centiseconds <= 0) return false;
  const key = hallBestKey(map), previous = store.get(key);
  if (previous === null) { store.set(key, {version: 1, centiseconds}); return false; }
  if (typeof previous !== "object" || Array.isArray(previous) || !("version" in previous) || previous.version !== 1
      || !("centiseconds" in previous) || typeof previous.centiseconds !== "number"
      || !Number.isSafeInteger(previous.centiseconds) || previous.centiseconds <= 0) return false;
  // Preserve the first completed baseline until the achievement is saved;
  // an interrupted unlock write must not consume the improvement.
  return centiseconds < previous.centiseconds;
}
