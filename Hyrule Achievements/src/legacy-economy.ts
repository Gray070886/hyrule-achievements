import type { Store, Value } from "longshot";

// Gems are the shop's own currency. Nothing is ever "paid out": a balance is what the
// unlocked achievements are worth, less what the owned items cost. So a gem can neither
// be lost nor earned twice, and a value or price changed here applies to everyone.
//   1 the story hands it to you   5 a normal step of the adventure   10 a detour or a secret
//  20 takes real effort or skill  50 hard                            100 the rarest feats
const GEM_TIERS: Readonly<Record<number, readonly string[]>> = {
  1: [
    "learn_zeldas_lullaby", "learn_sarias_song", "obtain_kokiri_sword", "obtain_deku_shield", "obtain_fairy_slingshot",
    "collect_first_gold_skulltula_token", "collect_first_heart_container", "obtain_kokiri_emerald", "obtain_fairy_ocarina", "receive_zeldas_letter",
    "obtain_gorons_bracelet", "obtain_bomb_bag", "obtain_goron_ruby", "zora_sapphire", "ocarina_of_time", "master_sword", "light_medallion",
    "hylian_shield", "boomerang", "song_time", "heart_piece_1", "fish_for_jabu", "grotto_first", "hall_first_visit", "hall_statue_read",
  ],
  5: [
    "defeat_queen_gohma", "defeat_king_dodongo", "defeat_barinade", "defeat_phantom_ganon", "forest_medallion", "defeat_volvagia", "fire_medallion",
    "defeat_morpha", "water_medallion", "defeat_bongo_bongo", "shadow_medallion", "defeat_twinrova", "spirit_medallion", "song_epona", "song_sun",
    "song_storms", "bolero_fire", "serenade_water", "nocturne_shadow", "requiem_spirit", "prelude_light", "fairy_bow", "longshot", "hammer",
    "lens_truth", "mirror_shield", "iron_boots", "hover_boots", "goron_tunic", "zora_tunic", "silver_gauntlets", "golden_gauntlets", "light_arrows",
    "din_fire", "tokens_10", "first_bottle", "three_stones", "cucco_rescue", "potion_bug", "business_scrub", "gossip_rocket", "gossip_flatten",
    "cucco_revenge", "sinking_lure", "dead_hand", "four_poe_sisters", "fire_dancer_core", "beamos_bomb", "freezard_thaw", "deku_reflect",
    "octorok_reflect", "blue_fire_thaw", "milk_cow_song", "mask_skull_kid", "mask_forest_stage", "running_man_finish", "desert_crossing",
    "carpet_mystery", "redead_song", "grotto_discovery", "grotto_fairies", "defeat_stalfos", "defeat_lizalfos", "defeat_big_octo", "defeat_wolfos",
    "defeat_meg", "defeat_gerudo_thief", "silver_scale", "giants_knife", "hookshot", "minuet_forest", "grave_song_door", "bottle_ruto",
    "echo_gem", "richard_home", "gerudo_pass",
    "tektite_flip", "cucco_well",
    "rain_sprout", "mind_reader", "bug_gardener", "mask_gravekeeper",
    "daybreak_web",
    "link_bed", "shield_burn", "castle_caught",
  ],
  10: [
    "defeat_ganondorf", "defeat_ganon", "defeat_dark_link", "defeat_iron_knuckle", "defeat_dinolfos", "defeat_white_wolfos", "farore_wind",
    "nayru_love", "fire_arrows", "ice_arrows", "tokens_25", "bottle_talon", "bottle_potion_shop", "double_magic", "enhanced_defense", "seed_bag_max",
    "nut_capacity_max", "stick_capacity_max", "six_medallions", "carpenters", "child_fishing", "shooting_gallery", "bombchu_bowling", "bean_ride",
    "scarecrow", "castle_window", "butterfly_fairy", "gossip_mask_truth", "gossip_song_magic", "scarecrow_high_place", "cucco_glide", "anubis_fire",
    "like_like_recover", "wallmaster_escape", "floormaster_family", "gohma_eggs", "fairy_thought_read", "fairy_thought_song", "roof_owl_return",
    "time_block_move", "sun_at_grave", "giants_knife_break", "pond_hat", "pond_hat_return", "lab_dive", "largest_bomb_bag", "largest_quiver",
    "heart_of_the_wild", "epona",
    "chests_great_deku_tree", "chests_dodongos_cavern", "chests_jabu_jabu", "chests_ice_cavern", "thoughts_10", "wallet_full",
    "treasure_game", "skull_kid_duet", "dampe_dig", "goron_pot", "frog_choir", "six_trials",
    "song_microphone", "warps_all", "nayru_shelter",
    "repair_sign", "gossip_stretch",
    "epona_leap",
    "ruto_carry",
    "gohma_stick", "bomb_three", "stalchildren_ten", "guay_leader", "epona_shot", "pots_100", "steps_10000", "beehives_all", "fairy_revival", "gerudo_jailbreak", "talon_dream", "malon_mama", "owl_splash",
  ],
  20: [
    "story_complete", "biggoron_sword", "golden_scale", "largest_wallet", "tokens_50", "heart_pieces_24", "max_hearts", "bottle_poe", "big_poes",
    "all_bottles", "mask_truth", "mask_collection", "all_songs", "all_fairy_gifts", "loach", "dampe_fast", "gallery_perfect", "frog_flawless",
    "cucco_first_picks", "horse_course_clean", "horse_course_best", "bowling_first_try", "fishing_no_escape", "trial_stones", "trial_sages",
    "hall_collection", "volvagia_no_goron_tunic", "dodongo_three_hearts", "barinade_three_hearts", "stalfos_three_hearts", "lizalfos_three_hearts",
    "dinolfos_three_hearts", "wolfos_three_hearts", "white_wolfos_three_hearts", "big_octo_three_hearts", "gerudo_thief_three_hearts",
    "meg_three_hearts", "dead_hand_three_hearts", "flare_dancer_three_hearts", "stalfos_no_damage", "lizalfos_no_damage", "dinolfos_no_damage",
    "wolfos_no_damage", "white_wolfos_no_damage", "big_octo_no_damage", "gerudo_thief_no_damage", "meg_no_damage", "dead_hand_no_damage",
    "flare_dancer_no_damage", "gohma_no_damage", "dampe_no_fire",
    "chests_50", "chests_100", "chests_forest_temple", "chests_fire_temple", "chests_water_temple", "chests_shadow_temple",
    "chests_spirit_temple", "chests_bottom_of_the_well", "chests_gerudo_training_ground", "chests_ganons_castle", "thoughts_all", "beans_all",
    "big_poes_field", "map_visited", "side_quests_all", "bowling_third_prize", "archery_heart",
    "songs_microphone_all", "enemies_500",
    "grottos_all", "gossip_all",
    "volvagia_hammer", "dark_link_unfair", "dodongo_no_sword", "din_five", "link_cow", "castle_bribe", "bottle_phantom",
  ],
  50: [
    "tokens_75", "heart_pieces_all", "all_equipment", "ganon_no_healing", "gallery_expert_clean", "fishing_regular_loach", "trial_time",
    "hall_all_trials", "trial_no_shopping", "trial_no_recovery", "trial_stones_clean", "dodongo_no_damage", "barinade_no_damage",
    "phantom_no_damage", "volvagia_no_damage", "morpha_no_damage", "bongo_no_damage", "twinrova_no_damage", "ganondorf_no_damage",
    "iron_knuckle_no_damage", "dark_link_no_damage", "phantom_three_hearts", "volvagia_three_hearts", "morpha_three_hearts", "bongo_three_hearts",
    "twinrova_three_hearts", "ganondorf_three_hearts", "dark_link_three_hearts", "iron_knuckle_three_hearts",
    "archery_no_miss", "archery_all_targets",
    "bongo_no_lens", "bottle_ganondorf",
  ],
  100: [
    "tokens_100", "ganon_no_damage", "ganon_three_hearts", "trial_sages_clean", "trial_time_clean",
    "chests_all", "mastery_untouched", "mastery_courage", "mastery_legacy",
    "no_map_story",
  ],
};
export const GEM_VALUES: ReadonlyMap<string, number> = new Map(
  Object.entries(GEM_TIERS).flatMap(([value, ids]) => ids.map(id => [id, Number(value)] as const)));
export const gemValue = (id: string): number => GEM_VALUES.get(id) ?? 0;
export const GEM_TOTAL = [...GEM_VALUES.values()].reduce((sum, value) => sum + value, 0);

// Every gem has a purpose: the prices below and this reserve add up to GEM_TOTAL exactly.
// A new item takes its price out of the reserve, so nobody's earlier purchase gets dearer.
export const GEM_RESERVE = 2595;

const every = (match: (id: string) => boolean) => [...GEM_VALUES.keys()].filter(match);
export const THREE_HEARTS = every(id => id.endsWith("_three_hearts"));
export const DAMAGELESS = every(id => id.endsWith("_no_damage")
  || ["trial_stones_clean", "trial_sages_clean", "trial_time_clean", "dampe_no_fire"].includes(id));

export type Offer = { gems: number; rupees: number; need: string; ids: readonly string[] };
// Rupees stay within the largest wallet, 500.
export const OFFERS: Readonly<Record<string, Offer>> = {
  "glow": { gems: 350, rupees: 300, need: "Defeat Ganon without taking damage", ids: ["ganon_no_damage"] },
  "gold-sword": { gems: 400, rupees: 450, need: "Complete every damageless challenge", ids: DAMAGELESS },
  "dark-sword": { gems: 200, rupees: 200, need: "Defeat Dark Link without taking damage", ids: ["dark_link_no_damage"] },
  "gold-shield": { gems: 350, rupees: 400, need: "Complete every damageless challenge", ids: DAMAGELESS },
  "dark-shield": { gems: 200, rupees: 200, need: "Defeat Dark Link with only three hearts", ids: ["dark_link_three_hearts"] },
  "gold-tunic": { gems: 500, rupees: 500, need: "Complete every three-heart challenge", ids: THREE_HEARTS },
  "sheikah-tunic": { gems: 250, rupees: 250, need: "Defeat Bongo Bongo without taking damage", ids: ["bongo_no_damage"] },
  "gerudo-tunic": { gems: 250, rupees: 250, need: "Defeat Twinrova without taking damage", ids: ["twinrova_no_damage"] },
  "dark-link": { gems: 400, rupees: 400, need: "Complete all three Dark Link challenges",
    ids: ["defeat_dark_link", "dark_link_three_hearts", "dark_link_no_damage"] },
};

export const PURCHASES = "legacy.shop.purchases";
// `owed`: rupees spent in the menu and not taken from the wallet yet. The game only lets
// them be taken while it runs, so the bill is settled when play goes on.
// `bills`: the part of `owed` that belongs to one save, by its slot. Only that save pays it. What no save is
// named for comes from an earlier version and is paid by the next one that is played, as it was then.
export type Purchases = { owned: readonly string[]; owed: number; bills?: Readonly<Record<string, number>> };
const amount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
// Throws on unfamiliar data: the shop then stops selling and leaves it untouched.
export function readPurchases(value: Value): Purchases {
  if (value === null) return { owned: [], owed: 0 };
  if (typeof value !== "object" || Array.isArray(value) || !("version" in value) || value.version !== 1
      || !("owned" in value) || !Array.isArray(value.owned) || !value.owned.every(id => typeof id === "string")
      || !("owed" in value) || typeof value.owed !== "number" || !Number.isInteger(value.owed) || value.owed < 0) {
    throw new Error("Unrecognized shop purchases. Existing data was preserved.");
  }
  if (!("bills" in value)) return { owned: value.owned as string[], owed: value.owed };
  const bills = value.bills;
  if (typeof bills !== "object" || bills === null || Array.isArray(bills) || !Object.values(bills).every(amount)) {
    throw new Error("Unrecognized shop bills. Existing data was preserved.");
  }
  return { owned: value.owned as string[], owed: value.owed, bills: bills as Record<string, number> };
}
export function writePurchases(store: Pick<Store, "set">, purchases: Purchases): void {
  store.set(PURCHASES, { version: 1, owned: [...purchases.owned], owed: purchases.owed,
    ...(purchases.bills && Object.keys(purchases.bills).length ? { bills: { ...purchases.bills } } : {}) });
}
// A save that is not written yet has no slot.
export const saveKey = (slot: number | null): string => slot === null ? "new" : String(slot);
const billed = (purchases: Purchases): number => Object.values(purchases.bills ?? {}).reduce((sum, part) => sum + part, 0);
export const openBill = (purchases: Purchases, key: string): number =>
  (purchases.bills?.[key] ?? 0) + Math.max(0, purchases.owed - billed(purchases));
export const addBill = (purchases: Purchases, key: string, rupees: number): Purchases =>
  ({ ...purchases, owed: purchases.owed + rupees, bills: { ...purchases.bills, [key]: (purchases.bills?.[key] ?? 0) + rupees } });
export function payBill(purchases: Purchases, key: string, paid: number): Purchases {
  const bills = { ...purchases.bills }, own = Math.min(paid, bills[key] ?? 0);
  if (key in bills) { bills[key] -= own; if (!bills[key]) delete bills[key]; }
  return { owned: purchases.owned, owed: Math.max(0, purchases.owed - paid), bills };
}
export const spentGems = (owned: readonly string[]): number =>
  Object.entries(OFFERS).reduce((sum, [id, offer]) => sum + (owned.includes(id) ? offer.gems : 0), 0);

export type Need = { met: number; total: number; label: string };
export type Wallet = { gems: number; rupees: number | null; owned: readonly string[]; unlocked: ReadonlySet<string> };
export const offerNeed = (id: string, unlocked: ReadonlySet<string>): Need => {
  const offer = OFFERS[id];
  return { met: offer.ids.filter(need => unlocked.has(need)).length, total: offer.ids.length, label: offer.need };
};
export const makeWallet = (unlocked: ReadonlySet<string>, purchases: Purchases, purse: number | null): Wallet => ({
  gems: Math.max(0, [...unlocked].reduce((sum, id) => sum + gemValue(id), 0) - spentGems(purchases.owned)),
  rupees: purse === null ? null : Math.max(0, purse - purchases.owed), owned: purchases.owned, unlocked });
// Null: this can be bought now. Otherwise the reason, in the player's words.
export function refusal(id: string, wallet: Wallet): string | null {
  const offer = OFFERS[id], need = offerNeed(id, wallet.unlocked);
  if (need.met < need.total) return "Still locked. Meet the requirement first.";
  if (wallet.gems < offer.gems) return `You need ${offer.gems - wallet.gems} more gems.`;
  if (wallet.rupees === null) return "Your rupees cannot be counted here.";
  if (wallet.rupees < offer.rupees) return `You need ${offer.rupees - wallet.rupees} more rupees.`;
  return null;
}
// The Hall's dream trials lend Link a separate wallet. Never count or touch that one.
export const dreamWallet = (map: string | null): boolean =>
  map === null || map === "BossRushIntervalRoom" || (map.endsWith("Stage") && map !== "GanonStage");
