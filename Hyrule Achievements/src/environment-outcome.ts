export const CASTLE_WINDOW = "castle_window";
export const CASTLE_MAP = "HyruleCastle";
export const CASTLE_GUARD = "Npc_Hylia_ImperialSoldier_001_Child";
export const CASTLE_BOMB = "Npc_Hylia_ImperialSoldier_Bomb";
export const BUTTERFLY_FAIRY = "butterfly_fairy";
export const BUTTERFLY = "Animal_ButterflyToFairy";
export const FAIRY = "Obj_Fairy_FromButterfly";
export const STICKS = ["Item_DekuStick", "Weapon_DekuStick"] as const;
export const SUN_AT_GRAVE = "sun_at_grave";
export const TOMB_MAPS = ["Graveyard_Child", "Graveyard_Adult"] as const;
export const TOMB_POINT = { x: 142.397, y: 98.282, z: 5.683 };
export const TOMB_FLAGS = ["FairySpirit_AppearPoint_WallOn", "IsStart_FairySpiritMove", "FairySpiritAppear_HrlField_Note"] as const;

type Vector = { x: number; y: number; z: number };
type Bomb = { key: string; file: string; velocity: Vector | null; visible: boolean | null };

// A request alone does not prove a throw. A reserved bomb is already visible
// before the request; require a new exact projectile in actual launch motion.
export class CastleThrowHistory {
  private prior?: Set<string>;
  private reserved?: Set<string>;
  reset(): void { this.prior = undefined; this.reserved = undefined; }
  begin(): void { this.reserved = this.prior && new Set(this.prior); }
  sample(bombs: readonly Bomb[], movie: boolean): boolean {
    const exact = bombs.filter(a => a.file === CASTLE_BOMB);
    this.prior = new Set(exact.map(a => a.key));
    if (!movie) { this.reserved = undefined; return false; }
    if (this.reserved && exact.some(a => {
      const v = a.velocity;
      return !this.reserved!.has(a.key) && a.visible === true && v !== null
        && [v.x, v.y, v.z].every(Number.isFinite) && v.y > 0 && Math.hypot(v.x, v.z) > 0;
    })) { this.reserved = undefined; return true; }
    return false;
  }
}

// Baseline all exact fairy keys (not just the nearby subset) so approaching
// an existing fairy does not count as a new transformation. The resource
// audit establishes that both permitted attraction targets are Deku Sticks.
export class ButterflyHistory {
  private seen?: Set<string>;
  private context = false;
  reset(): void { this.seen = undefined; this.context = false; }
  sample(allFairies: readonly string[], nearbyFairies: readonly string[], butterfly: boolean, stick: boolean): boolean {
    const result = !!this.seen && this.context
      && nearbyFairies.some(key => allFairies.includes(key) && !this.seen!.has(key));
    this.seen ??= new Set();
    for (const key of allFairies) this.seen.add(key);
    this.context = butterfly && stick;
    return result;
  }
}

export function inTomb(position: Vector | null | undefined): boolean {
  // Broad vicinity of the authored marker, not an exact input coordinate.
  return !!position && Math.hypot(position.x - TOMB_POINT.x, position.y - TOMB_POINT.y,
    position.z - TOMB_POINT.z) <= 12;
}

// The wall flag identifies the recommended-song interaction. Its movement
// request is not completion: wait for cleanup and the authored post-effect receipt.
export class TombSongHistory {
  private armed = false;
  private moved = false;
  reset(): void { this.armed = false; this.moved = false; }
  begin(values: readonly number[], atTomb: boolean): void {
    this.reset();
    this.armed = atTomb && values.length === 3 && values.every(v => v === 0 || v === 1)
      && values[0] === 1 && values[1] === 0;
  }
  sample(values: readonly number[], movie: boolean): boolean {
    if (values.length !== 3 || !values.every(v => v === 0 || v === 1)) { this.reset(); return false; }
    if (!this.armed) return false;
    if (values[1] === 1 && movie) this.moved = true;
    if (this.moved && values[1] === 0 && values[2] === 1 && values[0] === 0) { this.reset(); return true; }
    if (!movie) this.reset();
    return false;
  }
}
