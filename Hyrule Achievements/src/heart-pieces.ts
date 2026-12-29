import type { Store } from "longshot";
import { DistinctLedger } from "./progress.ts";

// The canonical loose overworld receipts in Research/Distinct-Reward-Receipts.md.
export const LOOSE_HEART_PIECE_IDS = [
  "09ecb6a0150fee97", "0a564328faf93c71", "8f5f3d3321aeb7cd",
  "1df0dbf50c1732b7", "3a23b59eaedc0510", "9efabd5b0516c341",
  "6f736fc80f7b0aca", "ac2e26b5ec7da3a2", "88358af5b5300aa9",
  "baec91d6ed8dd96b", "92feab9a9810c619", "b9d0070b468f26d2",
  "f8c7601da7dd887e",
] as const;

// One identity per reward, not per age, flag alias or playthrough.
// Map family scopes keep normal sampling small (usually 1–4 reads/update).
type Receipt = { id: string; map: string; flag: string; placement?: true; handover?: true };
const looseMaps = ["DeathMountainTrail", "DeathMountainCrater", "DeathMountainCrater",
  "Graveyard", "ZoraRiver", "ZoraRiver", "ZoraFountain", "ZoraFountain",
  "HyruleField", "HyruleField", "DesertColossus", "KakarikoVillage", "KakarikoVillage"];
const named = (id: string, map: string, flag = id, handover = false): Receipt => ({id,map,flag, ...(handover ? {handover: true as const} : {})});
export const HEART_PIECES: readonly Receipt[] = [
  ...LOOSE_HEART_PIECE_IDS.map((id,i) => ({id,map:looseMaps[i],flag:id,placement:true as const})),
  {id:"dfd66c63357cdea7",map:"GerudoValley",flag:"dfd66c63357cdea7",placement:true},
  named("292e3ed6acacbe44","HyruleField","IsTreasureBoxOpen.2967378296224661060"),
  named("2b702a67d25f1421","ZoraDomain","IsTreasureBoxOpen.3130048366421939233"),
  named("4ccffbd5778b67e2","Graveyard","UnderTheGrave_DampeRace_HeartGeted"),
  named("8588aaeeac14eed7","Graveyard","IsTreasureBoxOpen.9622128545943056087"),
  named("ab4dd26b0113ac53","GerudoFortress","IsTreasureBoxOpen.12343753510713797715"),
  named("dc0cbd0ac9f0b18a","GerudoValley","IsTreasureBoxOpen.15856256242099990922"),
  named("DeathMountain_Enemy_Scrub_Business_HeartPiece_01","DeathMountainCrater"),
  named("GoronLargePot_IsGetHeartPiece","GoronCity"),
  named("GraveYard_DiggingHoleTour_Drop_HeartPiece","Graveyard"),
  named("HyruleField_Enemy_Scrub_Business_HeartPiece_01","HyruleField"),
  named("KakarikoVillage_GatheringTokenGold_GetReward50","KakarikoVillage"),
  named("MiniGame_BombchuBowling_ClearThirdTime","Market"),
  named("MiniGame_ChoiceTreasure_IsClear","Market"),
  named("MiniGame_Fishing_GetHeartPiece","HyruleField"),
  // The saved first-prize flag is written after handover; the clear counter also tracks repeat rupee prizes.
  named("MiniGame_FrogTenors_InsectRepellent","ZoraRiver"),
  named("MiniGame_FrogTenors_StormSong","ZoraRiver",undefined,true),
  named("MiniGame_HorsebackArchery_GotaHeart","GerudoFortress"),
  named("Minigame_SkullKidSession_IsGetHeartPiece","LostWood"),
  named("Npc_Hylia_001_IsGetHeartPiece","KakarikoVillage",undefined,true),
  named("Npc_Hylia_045_HasDived","HyruleField"),
  named("Npc_SkullKid_Child_IsGetHeartPiece","LostWood"),
  named("SubEvent_FindRichard_GetHeartPiece","Market"),
];
export const HEART_PIECE_AWARDS = ["heart_piece_1","heart_of_the_wild","heart_pieces_24","heart_pieces_all"] as const;
export const HEART_PIECE_LEDGER = "collection_v1:heart_pieces";
export function heartPieceAwards(ledger: Pick<DistinctLedger,"has" | "size">): string[] {
  return HEART_PIECE_AWARDS.filter(id => id === "heart_piece_1" ? ledger.size >= 1
    : id === "heart_of_the_wild" ? LOOSE_HEART_PIECE_IDS.every(key => ledger.has(key))
    : id === "heart_pieces_24" ? ledger.size >= 24 : ledger.size === HEART_PIECES.length);
}
export function heartPieceLedger(store: Pick<Store,"get" | "set">): DistinctLedger {
  return new DistinctLedger(store, HEART_PIECE_LEDGER, HEART_PIECES.map(({id})=>id));
}
export class HeartPieceObservation {
  private previous = new Map<string,number>();
  private pending = new Set<string>();
  private map?: string;
  reset(): void { this.previous.clear(); this.pending.clear(); this.map = undefined; }
  // Fresh positive receipts are enough for ordinary acquisitions. The two
  // authored pre-handover markers require an actual Piece grant in the
  // same scripted sequence; they must not count a mere dialogue or song flag.
  sample(map: string, mode: string, read: (receipt: Receipt) => number | undefined, grant: boolean): string[] {
    if (this.map !== map) { this.reset(); this.map = map; }
    const found: string[] = [];
    const next = new Map<string,number>();
    for (const receipt of HEART_PIECES) {
      if (map !== receipt.map && !map.startsWith(receipt.map + "_")) continue;
      const value = read(receipt);
      if (value === undefined || !Number.isSafeInteger(value) || value < 0) continue;
      next.set(receipt.id,value);
      if (this.previous.get(receipt.id) === 0 && value > 0) {
        if (receipt.handover) this.pending.add(receipt.id);
        else found.push(receipt.id);
      }
    }
    this.previous = next;
    if (grant && this.pending.size === 1 && found.length === 0) found.push(...this.pending);
    // A completed/abandoned scripted handover may not attribute a later unrelated pickup.
    if (grant || mode === "play") this.pending.clear();
    return found;
  }
}
