import type { ActorDamage, Vec3 } from "longshot";

export const FAIRY_COVER = "2c02e3c611573e3e";
export const FAIRY_COVER_FILE = "Land_HrlField_HidingHoleCover_A_02";
export const FAIRY_ENTRY = "fairy-grotto-entry";
export const FAIRY_MAPS = ["HyruleField_Child", "HyruleField_Adult"] as const;

export function lethalPlayerBomb(hit: Pick<ActorDamage, "file" | "sourceType" | "ownerType" | "amount" | "life">): boolean {
  return hit.file === FAIRY_COVER_FILE && hit.sourceType === "Item_Bomb" && hit.ownerType === "Player"
    && hit.amount > 0 && hit.life === 0;
}

export function sameReveal(frame: number, hitFrame: number | undefined): boolean {
  // Damage and placement checks are acquired on adjacent updates in the live trace.
  return hitFrame === frame || hitFrame === frame - 1;
}

export function fairyVisit(open: boolean | null, pos: Vec3 | null | undefined, prior: number | undefined): number | undefined {
  if (!open || !pos || ![pos.x, pos.y, pos.z].every(Number.isFinite)) return undefined;
  // Child/adult bank shaft centre and lower Area scale. Use the central metre of
  // the authored lower volume around its landing height, not the whole chamber.
  if (Math.hypot(pos.x + 13.23, pos.z - 169.513) > 0.85) return undefined;
  if (Math.abs(pos.y - 134.677) <= 1) return 1;
  // Arm from the upper shaft's Area at y=147.8 (scale y=0.5) or the surface
  // immediately above it. The intermediate shaft only preserves an existing arm.
  if (pos.y >= 147.3 && pos.y <= 151.0) return 0;
  return prior === 0 && pos.y > 135.677 && pos.y < 147.3 ? 0 : undefined;
}
