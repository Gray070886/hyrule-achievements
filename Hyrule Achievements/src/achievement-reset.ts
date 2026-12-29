import type { Store } from "longshot";
import { LEGACY_CATALOG } from "./legacy-catalog.ts";
import { HEART_PIECE_LEDGER } from "./heart-pieces.ts";
import { HALL_COUNTS } from "./hall-history.ts";
import { hallBestKey } from "./hall-best.ts";
import { PURCHASES } from "./legacy-economy.ts";
import { GOSSIP_LEDGER, GROTTO_LEDGER } from "./hidden-places.ts";
import { MICROPHONE_LEDGER, WARP_LEDGER } from "./song-journeys.ts";

// The request is durable, separate from progress. No live detector is reset.
export const RESET_PENDING = "achievement_reset_v1:pending";
const retired = ["three_hearts_one_hero", "hall_twinrova_rematch", "hall_dark_link",
  "hall_iron_knuckle", "hall_rematch_no_damage", "hall_personal_best"];
const resetKeys = [...new Set([...LEGACY_CATALOG.map(row => row.id), ...retired,
  // Gems come from achievements, so what they bought goes with them.
  HEART_PIECE_LEDGER, MICROPHONE_LEDGER, WARP_LEDGER, GOSSIP_LEDGER, GROTTO_LEDGER, PURCHASES, ...Object.keys(HALL_COUNTS).map(hallBestKey)])];
type ResetStore = Pick<Store, "get" | "set">;
export function requestAchievementReset(store: ResetStore): void {
  store.set(RESET_PENDING, { version: 1, pending: true });
}

// Only called before locked IDs are hydrated and before observers are registered.
// If any write fails, keep the marker; the next startup retries idempotently.
// Never clear the whole store (theme and unrelated keys must survive).
export function applyAchievementReset(store: ResetStore): boolean {
  const request = store.get(RESET_PENDING);
  if (request === null) return false;
  if (typeof request !== "object" || Array.isArray(request)
      || !("version" in request) || request.version !== 1
      || !("pending" in request) || request.pending !== true) {
    throw new Error("Unrecognized achievement reset request; progress preserved.");
  }
  for (const id of resetKeys) {
    if (store.get(id) !== null) store.set(id, null);
  }
  store.set(RESET_PENDING, null);
  return true;
}
