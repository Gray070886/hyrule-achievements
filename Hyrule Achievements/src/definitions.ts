import { MINIBOSS_GROUPS } from "./miniboss-routes.ts";
import { FAIRY_COVER, FAIRY_ENTRY, FAIRY_MAPS } from "./grotto.ts";
import { HEART_DUNGEONS } from "./heart-container.ts";

export const FIRST_TOKEN_ID = "collect_first_gold_skulltula_token";
export const TOKEN_FLAG = "PouchData.Item_Token_Gold.StockNum";
const MAX_TOKEN_STEP = 3;
export const MAX_LIFE = "PlayerStatus.MaxLife";
export const HEART_PIECE_STOCK = "PouchData.Obj_Heart_Piece.StockNum";
export const CONTAINER_STATE = "heart-container-placement";
// Each saved slot is a container, not its current contents. Pair validity and
// stock rather than counting grant events, which include refills and fallback grants.
export const BOTTLE_VALIDITY = ["A", "B", "C", "D", "E"].map(letter =>
  `PlayerStatus.AssignableItem.BottleInfo.Bottle${letter}.IsValid`);
export const BOTTLE_STOCK = ["A", "B", "C", "D", "E"].map(letter => `PouchData.Bottle${letter}.StockNum`);

// Two source markers occur before or alongside a real Bottle handover.
export const BOTTLE_HANDOVERS = [
  { id: "bottle_potion_shop", map: "Market_Child", flag: "Npc_Hylia_020_Shop_Item_Bottle_Present", prior: 0, target: 1 },
  { id: "bottle_poe", map: "Market_Adult", flag: "GhostShop_CouponNum", prior: 400, target: 500 },
] as const;
export const BOTTLE_MEMBERS = ["cucco_rescue", "bottle_ruto", "bottle_talon", ...BOTTLE_HANDOVERS.map(source => source.id)];

const ownership = {
  learn_zeldas_lullaby: "IsGet.Item_Melody_ZeldaLullaby",
  learn_sarias_song: "IsGet.Item_Melody_SariaSong",
  cucco_rescue: "MiniGame_CatchCucco_IsCompleted",
  obtain_kokiri_sword: "IsGet.Weapon_Sword_Kokiri",
  obtain_deku_shield: "IsGet.Weapon_Shield_Deku",
  obtain_fairy_slingshot: "IsGet.Weapon_Range_SlingShot",
  obtain_kokiri_emerald: "IsGet.Item_Stone_Forest",
  obtain_fairy_ocarina: "IsGet.Item_Ocarina_Fairy",
  receive_zeldas_letter: "IsGet.Item_ZeldaLetter",
  obtain_gorons_bracelet: "IsGet.Armor_Child_Gauntlet_Goron",
  obtain_bomb_bag: "IsGet.Item_BombBag_Small",
  obtain_goron_ruby: "IsGet.Item_Stone_Fire",
  zora_sapphire: "IsGet.Item_Stone_Water",
  ocarina_of_time: "IsGet.Item_Ocarina_Time",
  light_medallion: "IsGet.Item_Medal_Light",
  forest_medallion: "IsGet.Item_Medal_Forest",
  fire_medallion: "IsGet.Item_Medal_Fire",
  water_medallion: "IsGet.Item_Medal_Water",
  shadow_medallion: "IsGet.Item_Medal_Shadow",
  spirit_medallion: "IsGet.Item_Medal_Spirit",
  song_epona: "IsGet.Item_Melody_EponaSong",
  song_sun: "IsGet.Item_Melody_SunSong",
  song_time: "IsGet.Item_Melody_TimeSong",
  song_storms: "IsGet.Item_Melody_StormSong",
  minuet_forest: "IsGet.Item_Melody_ForestMinuet",
  bolero_fire: "IsGet.Item_Melody_FireBolero",
  serenade_water: "IsGet.Item_Melody_WaterSerenade",
  nocturne_shadow: "IsGet.Item_Melody_ShadowNocturne",
  requiem_spirit: "IsGet.Item_Melody_SpiritRequiem",
  prelude_light: "IsGet.Item_Melody_LightPrelude",
  hylian_shield: "IsGet.Weapon_Shield_Hylian",
  boomerang: "IsGet.Item_Boomerang",
  fairy_bow: "IsGet.Weapon_Range_Bow",
  hookshot: "IsGet.Item_Hookshot",
  longshot: "IsGet.Item_Longshot",
  hammer: "IsGet.Item_Hammer",
  lens_truth: "IsGet.Armor_GlassTruth",
  mirror_shield: "IsGet.Weapon_Shield_Mirror",
  iron_boots: "IsGet.Armor_Adult_HeavyBoot",
  hover_boots: "IsGet.Armor_Adult_HoverBoot",
  goron_tunic: "IsGet.Armor_Adult_Goron",
  zora_tunic: "IsGet.Armor_Adult_Zora",
  silver_gauntlets: "IsGet.Armor_Adult_Gauntlet_Silver",
  golden_gauntlets: "IsGet.Armor_Adult_Gauntlet_Gold",
  din_fire: "IsGet.Item_DinFire",
  farore_wind: "IsGet.Item_FaroreWind",
  nayru_love: "IsGet.Item_NayruLove",
  fire_arrows: "IsGet.Item_Arrow_Fire",
  ice_arrows: "IsGet.Item_Arrow_Ice",
  light_arrows: "IsGet.Item_Arrow_Light",
  largest_bomb_bag: "IsGet.Item_BombBag_Large",
  largest_quiver: "IsGet.Item_Quiver_Large",
  largest_wallet: "IsGet.Item_Wallet_Large",
  golden_scale: "MiniGame_Fishing_GetGoldScale",
  double_magic: "IsGet.Item_FairyBless_MPDouble",
  enhanced_defense: "IsGet.Item_FairyBless_DefenseDouble",
  child_fishing: "MiniGame_Fishing_GetHeartPiece",
  bombchu_bowling: "MiniGame_BombchuBowling_ClearSecondTime",
  seed_bag_max: "IsGet.Item_BulletBag_Large",
  nut_capacity_max: "IsGet.Item_NutBag_Large",
  stick_capacity_max: "IsGet.Item_StickBag_Large",
  silver_scale: "MiniGame_Diving_Cleared",
  giants_knife: "IsGet.Weapon_Sword_Giant",
} as const;

const masterSword = "IsGet.Weapon_Sword_Master";
const firstAwakening = "Market_Child_Firsttime_GotoAdult";
const biggoronSword = "IsGet.Weapon_Sword_Biggoron";
const goldScale = "IsGet.Item_Scale_Gold";
const fairyMagic = "IsGet.Item_FairyBless_MP";
const equipment = [
  "obtain_kokiri_sword", "obtain_deku_shield", "obtain_fairy_slingshot",
  "obtain_gorons_bracelet", "obtain_bomb_bag", "hylian_shield",
  "boomerang", "fairy_bow", "hookshot", "longshot", "hammer", "lens_truth",
  "mirror_shield", "iron_boots", "hover_boots", "goron_tunic", "zora_tunic",
  "din_fire", "farore_wind", "nayru_love", "fire_arrows", "ice_arrows",
  "light_arrows", "largest_bomb_bag", "largest_quiver", "largest_wallet",
  "silver_gauntlets", "golden_gauntlets",
] as const;

// Saved GameData Enum values, in schema order. They are unsigned hashes, not ranks.
export const QUEST_COMPLETE = 1275749364;
const NOT_READY = 1471695344;
const READY = 398436934;
const quests = [
  ["potion_bug", "Step_Market_Item_Bottle_TutorialEvent", [4289256035]],
  ["mask_truth", "Step_SubEvent_MaskSalesman", [
    1623663363, 145738386, 3949112793, 240843480, 312303209, 2576520320, 1871805950,
    670458110, 3002369292, 194339970, 1558058783, 567736888, 1468430352, 2482683905,
    4001791015, 2778000724,
  ]],
  ["epona", "Step_Get_Epona", [
    1136209039, 3574777062, 2277739300, 3485285362, 1249400846, 2623814986,
    140318960, 3670242959,
  ]],
  ["biggoron_sword", "Step_SubEvent_GetSwordBigGoron", [
    3512186735, 2004787596, 1047284156, 3949112793, 2481051607, 240843480, 1871805950,
    339175763, 3643974428, 92206584, 670458110, 1558058783, 3964422692, 567736888,
    3617840891, 1861770511, 63269161, 4001791015, 2778000724, 3598128715, 1571736152,
    3539512789, 199661577, 37915698,
  ]],
  ["scarecrow", "Step_SubEvent_GetScarecrow", [492830128, 155006022, 1209226207, 2243775876, 1219613576]],
] as const;

export type Rule =
  | { id: string; kind: "edge"; flag: string; map?: string; perUpdate?: true; positive?: string; falling?: true; priorAbsent?: readonly string[]; absent?: string }
  | { id: string; kind: "quest"; flag: string; stages: readonly number[]; goal?: number; maxLife?: number; perUpdate?: true }
  | { id: string; kind: "threshold"; flag: string; at: number; maxStep?: number }
  | { id: string; kind: "increment"; flag: string; map: string }
  | { id: string; kind: "timed-result"; flag: string; receipt: string; clock: readonly [string, string, string]; under: number; map: string }
  | { id: string; kind: "collection"; flags: readonly string[]; placements?: true | readonly string[]; map?: string; firstBottle?: true; members?: readonly string[] }
  | { id: string; kind: "boss"; flag: string; map: string; maxLife?: number }
  | { id: string; kind: "container"; flags: readonly string[] }
  | { id: string; kind: "aggregate"; flags: readonly [total: string, registered: string, remaining: string]; at: number; map: string };

// Event37 commits final story victory after the death signal. Sample each update
// to confirm before any ending-related observation gap. The rematch bypasses it.
const ganonVictory: Extract<Rule, { kind: "quest" }> = {
  id: "defeat_ganon", kind: "quest", flag: "Step_Defeat_Ganon", perUpdate: true,
  stages: [
    NOT_READY, READY, 3949112793, 240843480, 1871805950, 670458110, 1558058783,
    567736888, 4001791015, 2778000724, 1571736152, QUEST_COMPLETE,
  ],
};

const storyBosses = [
  ["defeat_queen_gohma", "Gohma", "InsideTheDekuTree"],
  ["defeat_king_dodongo", "Dodongo", "DodongoCavern", "dodongo_three_hearts"],
  ["defeat_barinade", "Barinade", "InsideJabuJabuBelly", "barinade_three_hearts"],
  ["defeat_phantom_ganon", "PhantomGanon", "ForestTemple", "phantom_three_hearts"],
  ["defeat_volvagia", "Volvagia", "FireTemple", "volvagia_three_hearts"],
  ["defeat_morpha", "Morpha", "WaterTemple", "morpha_three_hearts"],
  ["defeat_bongo_bongo", "BongoBongo", "ShadowTemple", "bongo_three_hearts"],
  ["defeat_twinrova", "Twinrova", "SpiritTemple", "twinrova_three_hearts"],
  ["defeat_ganondorf", "Ganondorf", "InsideGanonCastle", "ganondorf_three_hearts"],
] as const;

// Static and dynamic banks with normal Business Scrub sellers. Dream rest-stop
// vendors use a separate flow and are outside this detector.
const scrubMaps = [
  "BottomOfTheWell", "DeathMountainCrater_Child", "DodongoCavern", "HyruleField_Adult",
  "HyruleField_Child", "InsideJabuJabuBelly", "KokiriForest_Adult", "KokiriForest_Child",
  "LostWood_Adult", "LostWood_Child", "ShadowTemple",
];
export const SCRUB_SUCCESS = "ScrubBusiness_BuySuccess";
export const SCRUB_PRICE = "SimpleShop_Price";

export const HALL_TRIALS = [
  { id: "trial_stones", kind: "edge", flag: "Npc_Dream_BossRush_Cleared_01", map: "BarinadeStage" },
  { id: "trial_sages", kind: "edge", flag: "Npc_Dream_BossRush_Cleared_02", map: "TwinrovaStage" },
  { id: "trial_time", kind: "edge", flag: "Npc_Dream_BossRush_Cleared", map: "GanonStage" },
] as const satisfies readonly Rule[];

// Permanent collections require both the current saved ownership checklist
// and the corresponding global individual awards. Both use the same IDs.
const PERMANENT_COLLECTIONS = [
  { id: "all_songs", members: ["learn_zeldas_lullaby", "learn_sarias_song", "song_epona",
    "song_sun", "song_time", "song_storms", "minuet_forest", "bolero_fire",
    "serenade_water", "nocturne_shadow", "requiem_spirit", "prelude_light"] },
  { id: "three_stones", members: ["obtain_kokiri_emerald", "obtain_goron_ruby", "zora_sapphire"] },
  { id: "six_medallions", members: ["light_medallion", "forest_medallion", "fire_medallion",
    "water_medallion", "shadow_medallion", "spirit_medallion"] },
] as const satisfies readonly { id: string; members: readonly (keyof typeof ownership)[] }[];

// Hall achievement results are exclusively the existing Trials.
export const HALL_RESULTS = HALL_TRIALS;

const remoteScarecrowSites = [
  "LAKE_HYLIA_01", "LAKE_HYLIA_02", "LAKE_HYLIA_03", "ZORA_FOUNTAIN_01", "SACRED_FOREST_MEADOW_01",
  "DEATH_MOUNTAIN_CRATER_01", "DEATH_MOUNTAIN_CRATER_02", "GERUDO_FORTRESS_01", "DODONGO_CAVERN_01",
  "FOREST_TEMPLE_01", "FIRE_TEMPLE_01", "WATER_TEMPLE_01", "SHADOW_TEMPLE_01", "SHADOW_TEMPLE_02",
  "GERUDO_TRAINING_GROUND_01", "SPIRIT_TEMPLE_01",
];

export const RULES: readonly Rule[] = [
  { id: "pond_hat", kind: "edge", flag: "Npc_Hylia_Fishman_TakeOffHat" },
  ...remoteScarecrowSites.map((site): Rule => ({
    id: "scarecrow_high_place", kind: "edge", flag: "Appear_SCARECROW_" + site,
  })),
  ...HALL_RESULTS,
  // Native stopped clock, repeat clear counter and first-race chest receipt.
  { id: "dampe_fast", kind: "timed-result", map: "Graveyard_Adult",
    flag: "MiniGame_DampeRace_ClearCount", receipt: "MiniGame_DampeRace_IsAppearTreasureBox",
    clock: ["MiniGame_TimerMinute", "MiniGame_TimerSecond", "MiniGame_TimerMilliSecond"], under: 60 },
  // The ensemble result writer adds one only on the native success branch.
  { id: "frog_flawless", kind: "increment", map: "ZoraRiver_Child",
    flag: "MiniGame_FrogTenors_InsectRepellent_Clearnumber" },
  // The guide refreshes the native distinct-entry counts; the saved remainder
  // is briefly overwritten with the total, so do not award on that write.
  { id: "hall_collection", kind: "aggregate", map: "EnemyMuseum", at: 84,
    flags: ["DreamWorld_TotalEnemyNum", "DreamWorld_DefeatedEnemyNum", "DreamWorld_UnopendEnemyNum"] },
  ...storyBosses.flatMap(([id, actor, map, challenge]): Rule[] => {
    const victory = { id, kind: "boss", map, flag: "DefeatedEnemyNum.Enemy_DungeonBoss_" + actor } as const;
    return challenge ? [victory, { ...victory, id: challenge, maxLife: 12 }] : [victory];
  }),
  // Authored campaign miniboss outcomes share the ordinary boss victory/capacity engine.
  ...MINIBOSS_GROUPS.flatMap(group => group.routes.flatMap((route): Rule[] => {
    const victory = { id: group.normal, kind: "boss", map: route.map, flag: route.victory } as const;
    const capacity = { ...victory, id: group.threeHearts, maxLife: 12 };
    return group.existingNormal ? [capacity] : [victory, capacity];
  })),
  ganonVictory,
  { ...ganonVictory, id: "ganon_three_hearts", maxLife: 12 },
  { id: "collect_first_heart_container", kind: "container", flags: [CONTAINER_STATE, MAX_LIFE, HEART_PIECE_STOCK] },
  { id: FIRST_TOKEN_ID, kind: "edge", flag: TOKEN_FLAG },
  ...[10, 25, 50, 75, 100].map((at): Rule => ({
    id: "tokens_" + at, kind: "threshold", flag: TOKEN_FLAG, at, maxStep: MAX_TOKEN_STEP,
  })),
  { id: "big_poes", kind: "threshold", flag: "GhostShop_CouponNum", at: 500 },
  { id: "max_hearts", kind: "threshold", flag: MAX_LIFE, at: 80 },
  // The normal Hall arrival flow writes this saved receipt before its autosave.
  { id: "hall_first_visit", kind: "edge", flag: "HavePlayedEvent.Npc_Dream_FirstTalk", map: "EnemyMuseum" },
  // First information-screen receipts from the native dictionary family.
  ...Array.from({ length: 10 }, (_, i): Rule => ({
    id: "hall_statue_read", kind: "edge", map: "EnemyMuseum",
    flag: `HavePlayedEvent.DreamBossStage_Dictionary_Common_0${i}`,
  })),
  // Story-room receipts, independent of the shared rematch enemy counter.
  { id: "dead_hand", kind: "edge", flag: "BottomOfTheWell_Level_Room_06_Boss_Defeat", map: "BottomOfTheWell" },
  { id: "dead_hand", kind: "edge", flag: "ShadowTemple_Level_Room_B1F_D_Defeat_DeadHand", map: "ShadowTemple" },
  {
    id: "four_poe_sisters", kind: "collection", map: "ForestTemple",
    flags: ["ForestTemple_DefeatJoe", "ForestTemple_DefeatBeth", "ForestTemple_DefeatAmy", "ForestTemple_DefeatMeg"],
  },
  // The exact entrance cutscenes complete before writing these saved receipts.
  ...["Graveyard_Child", "Graveyard_Adult"].map((map): Rule => ({
    id: "grave_song_door", kind: "edge", flag: "GraveYard_RoyalFamilyTomb_Open", map,
  })),
  { id: "fish_for_jabu", kind: "edge", flag: "GaveFishToJabJab", map: "ZoraFountain_Child" },
  { id: "carpet_mystery", kind: "edge", flag: "Npc_Hylia_044_Buy", map: "HountedWasteland_Adult" },
  // Exclusive result writers commit these persistent receipts after the qualifying action.
  { id: "running_man_finish", kind: "edge", flag: "Subevent_RunningRace_HaveFinished" },
  { id: "gossip_mask_truth", kind: "edge", flag: "HaveTalked_MaskTruth_GossipStone" },
  { id: "mask_forest_stage", kind: "edge", flag: "LostWood_ScrubForestStage_SkullMaskEventLaunched" },
  { id: "mask_forest_stage", kind: "edge", flag: "LostWood_ScrubForestStage_TrueMaskEventLaunched" },
  {
    id: "mask_collection", kind: "collection",
    flags: ["Keaton", "Skull", "Spooky", "Bunny", "Truth", "Goron", "Zora", "Gerudo"]
      .map((mask) => "IsGet.Armor_Child_Mask_" + mask),
  },
  { id: "gossip_song_magic", kind: "edge", flag: "GossipStone_FairySpiritEventCheck", falling: true },
  // Ice Cavern room logic writes these only on applied Blue Fire or melt completion.
  ...[
    "IceCavern_Room00_RedIce_Melted",
    "IceCavern_Room01_RedIce_Melted_01", "IceCavern_Room01_RedIce_Melted_02",
    "IceCavern_Room03_RedIce_Melted_02",
    "IceCavern_Room05_RedIce_Melted_01", "IceCavern_Room05_RedIce_Melted_02",
    "IceCavern_Room07_RedIce_Melted_01", "IceCavern_Room07_RedIce_Melted_02",
  ].map((flag): Rule => ({ id: "blue_fire_thaw", kind: "edge", flag, map: "IceCavern" })),
  // Native same-map grotto descent sets this flag; a later entry is equally valid.
  { id: "grotto_first", kind: "edge", flag: "HidingHole_IsInPlayer", perUpdate: true },
  ...FAIRY_MAPS.flatMap((map): Rule[] => [
    { id: "grotto_discovery", kind: "edge", flag: FAIRY_COVER, map },
    { id: "grotto_fairies", kind: "edge", flag: FAIRY_ENTRY, map },
  ]),
  // This receipt is committed at the end of the unique owl rooftop arrival scene.
  { id: "roof_owl_return", kind: "edge", flag: "HavePlayedEvent.Dm_DeathMtTrail_0035", map: "KakarikoVillage_Child" },
  ...FAIRY_MAPS.map((map): Rule => ({
    id: "sinking_lure", kind: "edge", flag: "IsGet.Weapon_SinkingLure", map,
  })),
  { id: "master_sword", kind: "collection", flags: [masterSword, firstAwakening] },
  // Individually written after each matching Gerudo Fortress rescue scene.
  {
    id: "carpenters", kind: "collection", flags: [
      "GerudoFortress_Saved_Npc_Hylia_013_Adult",
      "GerudoFortress_Saved_Npc_Hylia_014_Adult",
      "GerudoFortress_Saved_Npc_Hylia_015_Adult",
      "GerudoFortress_Saved_Npc_Hylia_016_Adult",
    ],
  },
  ...quests.map(([id, flag, stages]): Rule => ({
    id, kind: "quest", flag, stages: [NOT_READY, READY, ...stages, QUEST_COMPLETE],
  })),
  // The Skull Kid sale is the only authored writer of Step04.
  { id: "mask_skull_kid", kind: "quest", flag: "Step_SubEvent_MaskSalesman",
    stages: [1871805950, 670458110], goal: 670458110 },
  ...Object.entries(ownership).map(([id, flag]): Rule => ({ id, kind: "edge", flag })),
  // Either reward can qualify independently, including when the other was already owned.
  { id: "shooting_gallery", kind: "edge", flag: "MiniGame_HitTarget_HrlCity_Get_BulletBag" },
  { id: "shooting_gallery", kind: "edge", flag: "MiniGame_HitTarget_Kakariko_Get_Quiver" },
  // Each receipt is written only after its own paid Business Scrub grant.
  { id: "business_scrub", kind: "edge", flag: "Lostwood_Enemy_Scrub_Business_DekuNutsPouch_01" },
  { id: "business_scrub", kind: "edge", flag: "LostWood_Enemy_Scrub_Business_DekuStickPouch_01" },
  { id: "business_scrub", kind: "edge", flag: "HyruleField_Enemy_Scrub_Business_HeartPiece_01" },
  ...scrubMaps.map((map): Rule => ({
    id: "business_scrub", kind: "edge", flag: SCRUB_SUCCESS, map, positive: SCRUB_PRICE,
  })),
  ...PERMANENT_COLLECTIONS.map(({ id, members }): Rule => ({
    id, kind: "collection", flags: members.map(member => ownership[member]), members,
  })),
  {
    id: "all_fairy_gifts", kind: "collection", flags: [
      fairyMagic, ownership.din_fire, ownership.farore_wind,
      ownership.double_magic, ownership.nayru_love, ownership.enhanced_defense,
    ],
  },
  {
    id: "all_equipment", kind: "collection",
    flags: [...equipment.map((id) => ownership[id]), masterSword, biggoronSword, goldScale],
  },
  {
    id: "first_bottle", kind: "edge", flag: "IsGet.Item_Bottle_Letter", map: "HyruleField_Child",
    priorAbsent: ["IsGet.Item_Bottle", "IsGet.Item_Bottle_Milk"],
  },
  // Distinct source receipts, independent of whether this is the first Bottle.
  // Talon's only literal clear writer follows his first milk-Bottle handover.
  { id: "bottle_ruto", kind: "edge", flag: "IsGet.Item_Bottle_Letter", map: "HyruleField_Child" },
  { id: "bottle_talon", kind: "edge", flag: "IsClear_Minigame_FindOutCucco", map: "HyruleField_Child" },
  // Same campaign slot inputs as all_bottles; keep the original Letter route.
  { id: "first_bottle", kind: "collection", firstBottle: true, flags: [...BOTTLE_VALIDITY, ...BOTTLE_STOCK] },
  { id: "all_bottles", kind: "collection", flags: [...BOTTLE_VALIDITY, ...BOTTLE_STOCK], members: BOTTLE_MEMBERS },
];

export function inputs(rule: Rule): readonly string[] {
  if (rule.kind === "timed-result") return [rule.flag, rule.receipt, ...rule.clock];
  if (rule.kind === "edge") {
    return [rule.flag, ...(rule.positive ? [rule.positive] : []), ...(rule.priorAbsent ?? []), ...(rule.absent ? [rule.absent] : [])];
  }
  if ((rule.kind === "boss" || rule.kind === "quest") && rule.maxLife !== undefined) return [rule.flag, MAX_LIFE];
  return "flags" in rule ? rule.flags : [rule.flag];
}

export function scoped(rule: Rule): boolean {
  // Sample the capacity threshold with bosses and containers so the shared
  // MaxLife input is read once, including when no dungeon rule applies.
  return "map" in rule || rule.kind === "container" || ((rule.kind === "quest" || rule.kind === "edge") && rule.perUpdate === true)
    || (rule.kind === "threshold" && rule.flag === MAX_LIFE);
}

export function applies(rule: Rule, map: string): boolean {
  // Campaign batches already exclude Dream arenas and the latched Dream Ganon.
  // Museum entry/exit can also exchange or restore a temporary pouch.
  if ((rule.id === "all_bottles" || rule.id === "first_bottle") && map === "EnemyMuseum") return false;
  if ("map" in rule && rule.map !== undefined) return map === rule.map;
  if (rule.kind === "container") return HEART_DUNGEONS.has(map);
  return true;
}

type Values = ReadonlyMap<string, number>;

function complete(flags: readonly string[], values: Values): boolean {
  return flags.every((flag) => values.get(flag) === 1);
}

// Paired fields describe owned containers, not the liquid/item inside them.
// Undefined or non-binary input is not a known empty pouch. The same pair
// must still be present at confirmation. A partially published pair may
// become complete on the next observation.
export function bottleSlots(values: Values): readonly number[] | undefined {
  if (![...BOTTLE_VALIDITY, ...BOTTLE_STOCK].every(flag => {
    const value = values.get(flag);
    return value === 0 || value === 1;
  })) return undefined;
  return BOTTLE_VALIDITY.flatMap((flag, index) =>
    values.get(flag) === 1 && values.get(BOTTLE_STOCK[index]) === 1 ? [index] : []);
}

export function collectionReady(rule: Rule, values: Values, locked: ReadonlySet<string>): boolean {
  return rule.kind === "collection" && rule.members !== undefined
    && complete(rule.flags, values) && rule.members.every(id => !locked.has(id));
}

function victoryCapacityMatches(rule: Extract<Rule, { kind: "boss" | "quest" }>, values: Values): boolean {
  return rule.maxLife === undefined || values.get(MAX_LIFE) === rule.maxLife;
}

// A native collection aggregate may start at 0/0 until refreshed. The saved
// remainder is a prior-incomplete guard, not the completion signal.
function aggregateCounts(rule: Extract<Rule, { kind: "aggregate" }>, values: Values): [number, number, number] | undefined {
  const [total, registered, remaining] = rule.flags.map((flag) => values.get(flag));
  if (total === undefined || registered === undefined || remaining === undefined
      || ![total, registered, remaining].every((n) => Number.isInteger(n) && n >= 0 && n <= rule.at)
      || (total !== 0 && total !== rule.at) || registered > total) return undefined;
  return [total, registered, remaining];
}

type TimedResultRule = Extract<Rule, { kind: "timed-result" }>;

function timedResult(rule: TimedResultRule, values: Values): { count: number; receipt: number; elapsed: number } | undefined {
  const count = values.get(rule.flag);
  const receipt = values.get(rule.receipt);
  const [minute, second, fraction] = rule.clock.map((flag) => values.get(flag));
  if (count === undefined || !Number.isInteger(count) || count < 0 || (receipt !== 0 && receipt !== 1)
      || minute === undefined || second === undefined || fraction === undefined
      || ![minute, second, fraction].every((n) => Number.isInteger(n) && n >= 0)
      || second > 59 || fraction > 99) return undefined;
  return { count, receipt, elapsed: (minute * 60 + second) * 100 + fraction };
}

// A loaded stopped time is not an observed attempt. A fresh zero clock arms
// the native result; invalid samples or normal lifecycle boundaries disarm it.
export function timedResultArmed(rule: TimedResultRule, armed: boolean, values: Values): boolean {
  const result = timedResult(rule, values);
  return result !== undefined && (armed || result.elapsed === 0);
}

export function crosses(rule: Rule, before: Values, after: Values): boolean {
  if (rule.kind === "timed-result") {
    const prior = timedResult(rule, before);
    const current = timedResult(rule, after);
    return prior !== undefined && current !== undefined && current.elapsed > 0 && current.elapsed < rule.under * 100
      && (current.count === prior.count + 1 || (current.count === prior.count && prior.receipt === 0 && current.receipt === 1));
  }
  if (rule.kind === "aggregate") {
    const prior = aggregateCounts(rule, before);
    const current = aggregateCounts(rule, after);
    return prior !== undefined && current !== undefined && prior[1] < rule.at && prior[2] > 0
      && current[0] === rule.at && current[1] === rule.at;
  }
  if (rule.kind === "collection") {
    if (rule.members) return false;
    if (rule.firstBottle) {
      const prior = bottleSlots(before), current = bottleSlots(after);
      return prior?.length === 0 && current !== undefined && current.length > 0;
    }
    return rule.flags.every((flag) => before.has(flag))
      && !complete(rule.flags, before) && complete(rule.flags, after);
  }
  if (rule.kind === "container") {
    return before.get(CONTAINER_STATE) === 0 && containerOutcome(before, after) !== "reject";
  }
  const previous = before.get(rule.flag);
  const value = after.get(rule.flag);
  if (previous === undefined || value === undefined) return false;
  if (rule.kind === "edge") {
    const target = rule.falling ? 0 : 1;
    return previous === 1 - target && value === target
      && (rule.priorAbsent?.every((flag) => before.get(flag) === 0) ?? true)
      && (rule.positive === undefined || (after.get(rule.positive) ?? 0) > 0)
      && (rule.absent === undefined || (before.get(rule.absent) === 0 && after.get(rule.absent) === 0));
  }
  if (rule.kind === "increment") return Number.isInteger(previous) && previous >= 0
    && Number.isInteger(value) && value === previous + 1;
  if (rule.kind === "boss") return previous === 0 && value === 1 && victoryCapacityMatches(rule, after);
  if (rule.kind === "quest") {
    const goal = rule.goal ?? QUEST_COMPLETE;
    return previous !== goal && rule.stages.includes(previous) && value === goal && victoryCapacityMatches(rule, after);
  }
  return previous < rule.at && value >= rule.at
    && (rule.maxStep === undefined || value - previous <= rule.maxStep);
}

export function confirms(rule: Rule, edge: Values, after: Values): boolean {
  if (rule.kind === "timed-result") {
    const prior = timedResult(rule, edge);
    const current = timedResult(rule, after);
    return prior !== undefined && current !== undefined && current.count === prior.count
      && current.receipt >= prior.receipt && current.elapsed === prior.elapsed;
  }
  if (rule.kind === "aggregate") {
    const current = aggregateCounts(rule, after);
    return current !== undefined && current[0] === rule.at && current[1] === rule.at;
  }
  if (rule.kind === "collection") {
    if (rule.firstBottle) {
      const candidate = bottleSlots(edge), current = bottleSlots(after);
      return candidate !== undefined && current !== undefined && candidate.some(index => current.includes(index));
    }
    return complete(rule.flags, after);
  }
  if (rule.kind === "container") return containerOutcome(edge, after) === "accept";
  const value = after.get(rule.flag);
  if (rule.kind === "edge") {
    return value === (rule.falling ? 0 : 1) && (rule.positive === undefined || after.get(rule.positive) === edge.get(rule.positive))
      && (rule.absent === undefined || after.get(rule.absent) === 0);
  }
  if (rule.kind === "increment") return value !== undefined && value === edge.get(rule.flag);
  if (rule.kind === "boss") return value === 1 && victoryCapacityMatches(rule, after);
  if (rule.kind === "quest") return value === (rule.goal ?? QUEST_COMPLETE) && victoryCapacityMatches(rule, after);
  const previous = edge.get(rule.flag);
  return previous !== undefined && value !== undefined && value >= previous
    && (rule.maxStep === undefined || value - previous <= rule.maxStep);
}

export function containerOutcome(before: Values, after: Values): "wait" | "accept" | "reject" {
  const maxLife = before.get(MAX_LIFE);
  const life = after.get(MAX_LIFE);
  const pieces = before.get(HEART_PIECE_STOCK);
  if (after.get(CONTAINER_STATE) !== 1 || maxLife === undefined || life === undefined
      || pieces === undefined || after.get(HEART_PIECE_STOCK) !== pieces) return "reject";
  if (life === maxLife) return "wait";
  return life === maxLife + 4 ? "accept" : "reject";
}
