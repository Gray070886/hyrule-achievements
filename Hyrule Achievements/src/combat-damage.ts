import type { ActorDamage } from "longshot";

export const BEAMOS_BOMB = "beamos_bomb";
export const BEAMOS_FILES = ["Enemy_Beamos", "Enemy_Beamos_For_High_Place"] as const;

export function lethalHit(hit: Pick<ActorDamage, "amount" | "life">): boolean {
  return Number.isFinite(hit.amount) && hit.amount > 0 && hit.life === 0;
}

export function lethalBeamosHit(hit: Pick<ActorDamage, "file" | "amount" | "life">): boolean {
  return BEAMOS_FILES.some((file) => file === hit.file) && lethalHit(hit);
}

export function playerBomb(hit: Pick<ActorDamage, "sourceType" | "ownerType">): boolean {
  // Native sourceKind classifies the hit itself. A Bomb can be "other" with a Player creator.
  return hit.sourceType === "Item_Bomb" && hit.ownerType === "Player";
}
