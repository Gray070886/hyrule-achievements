export const THOUGHT_READ = "fairy_thought_read";
export const THOUGHT_SONG = "fairy_thought_song";
// Common authored post-dialogue writers. Custom notes 11/12 are not mapped.
export const THOUGHT_FLAGS = [0,1,2,4,6,7,8,9,10,13,14,15,16,19,20,21,22,23,24,25,26]
  .map(n => `HaveReadHrlField_Note${String(n).padStart(2, "0")}`);
export const RANCH_READ = "HaveReadHrlField_Note15";
export const RANCH_MAP = "HyruleField_Child";
export const RANCH_POINT = { x: -152.819, y: 151.224, z: 259.119 };
export const RANCH_MARKERS = ["FairySpirit_AppearPoint_SunSong", "FairySpirit_AppearPoint_SunSong_FairyMemo"] as const;
export const SPIRIT_FILE = "Obj_FairySpirit";

type Vector = { x: number; y: number; z: number };
export function nearRanchNote(position: Vector | null | undefined): boolean {
  return !!position && Math.hypot(position.x - RANCH_POINT.x, position.y - RANCH_POINT.y,
    position.z - RANCH_POINT.z) <= 6;
}

// A saved flag already true on load is not a new read. Each unknown value
// breaks only that note's baseline. Confirm a fresh receipt on the next sample.
export class ThoughtReadHistory {
  private prior: readonly (number | undefined)[] = [];
  private pending = new Set<number>();
  reset(): void { this.prior = []; this.pending.clear(); }
  sample(values: readonly (number | undefined)[]): boolean {
    const confirmed = [...this.pending].some(i => values[i] === 1);
    this.pending.clear();
    values.forEach((v, i) => { if (v === 1 && this.prior[i] === 0) this.pending.add(i); });
    this.prior = [...values];
    return confirmed;
  }
}

// Same authored wall/movement/receipt family as TombSongHistory, with a
// specific read/marker pairing and a fresh local spirit instance. The live
// Ranch cleanup completes one frame after play resumes; do not discard it
// merely because the movie ended while the native movement is still active.
export class ThoughtSongHistory {
  private reserved?: Set<string>;
  private spirit?: string;
  private moved = false;
  reset(): void { this.reserved = undefined; this.spirit = undefined; this.moved = false; }
  begin(values: readonly number[], read: number, scoped: boolean, existing: readonly string[]): void {
    this.reset();
    if (read === 1 && scoped && valid(values) && values[0] === 1 && values[1] === 0)
      this.reserved = new Set(existing);
  }
  get active(): boolean { return this.reserved !== undefined; }
  sample(values: readonly number[], movie: boolean, spirits: readonly string[]): boolean {
    if (!this.reserved || !valid(values)) { this.reset(); return false; }
    if (movie && !this.spirit) this.spirit = spirits.find(key => !this.reserved!.has(key));
    if (movie && this.spirit && spirits.includes(this.spirit) && values[0] === 0 && values[1] === 1)
      this.moved = true;
    if (this.moved && values[0] === 0 && values[1] === 0 && values[2] === 1) {
      this.reset(); return true;
    }
    if ((!movie && !this.moved) || (this.moved && (values[1] !== 1 || !this.spirit || !spirits.includes(this.spirit))))
      this.reset();
    return false;
  }
}
function valid(values: readonly number[]): boolean {
  return values.length === 3 && values.every(v => v === 0 || v === 1);
}
