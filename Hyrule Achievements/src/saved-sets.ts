// Achievements that are plain saved values of the game: chests, beans, places, prizes.
// One detector for all of them. A new one is a row in SAVED_SETS, not new code.
import { DAMAGELESS, THREE_HEARTS } from "./legacy-economy.ts";

// Done when any of the flags is set (child and adult can have one each), or when the flag
// has exactly the value `is` (a quest's stage) or at least `from` (an amount). With `sum` the flags are
// counters that are added up, and each new count above `from` is a fresh one.
export type Member = { flags: readonly string[]; is?: number; from?: number; sum?: true };
export type SavedSet = { id: string; members: readonly Member[]; at?: number };

// Every chest by the game's own id, as its map file and the save name it. Left out: the shop game's and the
// trials' chests, which fill again, the six traps, and the two repeat prizes of the race in the Graveyard.
export const CHESTS: Readonly<Record<string, readonly (readonly string[])[]>> = {
  GerudoValley: [
    ["15856256242099990922"], ["13612880783193811229"], ["17750686910716887133"], ["18413589940135955604", "6205043616869463865"],
    ["6463521162691873710"],
  ],
  Graveyard: [
    ["16912540161937823130"], ["9622128545943056087"], ["5534919361313859554"], ["16041366920820397198"],
  ],
  HyruleField: [
    ["9891111455604007674"], ["5755485285664292988"], ["2967378296224661060"], ["1163740567397714729"],
  ],
  LakeHylia: [
    ["17023457248274633121"], ["6900843020594897860"],
  ],
  LonLonRanch: [
    ["17445672702269453589"],
  ],
  InsideTheDekuTree: [
    ["11368028582977069031"], ["12889104996486369065"], ["13027331340815880287"], ["821372075822700622"],
    ["8579518566955184384"], ["9284193025315608699"],
  ],
  KakarikoVillage: [
    ["12902291359202819102"], ["11929552275106311978", "13080955777249750889"],
  ],
  KokiriForest: [
    ["4555665598794293658"], ["9725242744547055868"], ["10831981390482426294"], ["12786193094758345086"],
    ["16757992849254467386"], ["14818888396401495482"],
  ],
  LostWood: [
    ["17479747339356189279", "4349272251343787229"],
  ],
  DeathMountainCrater: [
    ["1158729434763801603"], ["9128916506605227251"],
  ],
  DeathMountainTrail: [
    ["9809508929088891725"],
  ],
  DodongoCavern: [
    ["8607798771661947511"], ["12253889300578348965"], ["8291119063305855945"], ["7524527082521156886"],
    ["11582649900854566065"], ["850464708089653824"], ["7764016096998075927"], ["12161709650443144121"],
    ["17531994809974271603"],
  ],
  GoronCity: [
    ["1176975953041865014"], ["3870071239709713434"], ["14647422914070455120"], ["10944569637726152230"],
    ["9159710900681116662"], ["4402942101476009858"],
  ],
  SacredForestMeadow: [
    ["7995233962349162969"], ["1764383515296652106"],
  ],
  ZoraDomain: [
    ["3130048366421939233"],
  ],
  ZoraRiver: [
    ["8838426083116998768"],
  ],
  InsideJabuJabuBelly: [
    ["3609242017501283521"], ["14933854942830098290"], ["3510516276638146208"], ["5527401621172639818"],
  ],
  ForestTemple: [
    ["9038700938965170329"], ["15117164073907033527"], ["1171460703078800858"], ["6449977980406424425"],
    ["3433400840978782007"], ["7535137041266964235"], ["14776684749746592758"], ["15920957434854338961"],
    ["3174893090599461927"], ["6948525240950728236"], ["11082303891540711688"], ["5306318520835485827"],
  ],
  FireTemple: [
    ["3688520809244472975"], ["1705064956286753527"], ["3949488292768750868"], ["5634724236470386190"],
    ["9634924691849556346"], ["10521366928524045067"], ["12567412825200613393"], ["12945617941305968586"],
    ["16785682308850448108"], ["8757492004108970488"], ["12083259659219538030"], ["16713240760352215634"],
    ["14060099092170010696"], ["862385681502746018"], ["15073195886628236505"], ["17001858340376096722"],
  ],
  GerudoFortress: [
    ["12343753510713797715"], ["16619432200060282313"],
  ],
  IceCavern: [
    ["4128092231168513176"], ["11498802739257120175"], ["13542013937093159888"], ["6859289214373847284"],
  ],
  WaterTemple: [
    ["2503861086004941173"], ["3693930347660122883"], ["11682974908842171598"], ["16490222392193949581"],
    ["18099019250896853049"], ["16384925224245172970"], ["16424266294822218796"], ["18059711820131847165"],
    ["10378828369334876242"],
  ],
  ZoraFountain: [
    ["15055117029957340138"],
  ],
  BottomOfTheWell: [
    ["631709185320708287"], ["5429815628949128345"], ["6064359710907908886"], ["8397646530660039355"],
    ["8975637636514249074"], ["10905582354954996284"], ["12988877782812797760"], ["9466613428674883506"],
    ["14911602953212243797"], ["11718708984125260282"], ["16654774376625985726"], ["874970148260328653"],
  ],
  ShadowTemple: [
    ["8858270325665149688"], ["9852624243105848451"], ["12345747231768877602"], ["1111717451118505545"],
    ["5781953901224064730"], ["10344372963276519235"], ["5681107746948738726"], ["17902550525792072472"],
    ["1733372171176975157"], ["13528903653876646082"], ["14535080241831873137"], ["9221365632831348137"],
    ["169081039115821925"], ["3718790579351798247"],
  ],
  DesertColossus: [
    ["1186167733408299582"], ["2490063409521505179"], ["10012167258643363548"],
  ],
  GerudoTrainingGround: [
    ["1883068192328530224"], ["11182647876438515984"], ["196331300747102419"], ["3750231902048775592"],
    ["4320448574091221496"], ["4372363658229299619"], ["8186301369655588602"], ["9911316961118170383"],
    ["10696620323243142689"], ["11563468890171962383"], ["2436665354602612279"], ["3717705376223508790"],
    ["4519534997122863169"], ["4709724720801091788"], ["6897789835137994741"], ["11754783663699171680"],
    ["13501407288943710656"], ["1941083939696166170"], ["10743352138513225188"], ["11683433230229591151"],
    ["4961588221597286817"], ["5329807728555596183"],
  ],
  HountedWasteland: [
    ["8825521833684392638"],
  ],
  SpiritTemple: [
    ["5309180490719879013"], ["4277978357934400600"], ["12042193296697281461"], ["1501288453962537671"],
    ["2203243501006528435"], ["5703423643219134246"], ["12909857529499414969"], ["13828480906010430010"],
    ["17407066694905911064"], ["13852283723126411131"], ["15633505270333176438"], ["16272168033146555902"],
    ["9143177002861777924"], ["14040210993541550542"],
  ],
  InsideGanonCastle: [
    ["1029712040059298120"], ["7461796063704896255"], ["14046623154429024571"], ["14404733996390762670"],
    ["18277713685010400796"], ["15320975652699461295"], ["4733634471038136588"], ["7899179288432849355"],
    ["14962432460641118089"], ["16913531450403950487"], ["17657623307936361670"], ["17092385671602176550"],
  ],
};
const chest = (ids: readonly string[]): Member => ({ flags: ids.map(id => "IsTreasureBoxOpen." + id) });
const chestsIn = (area: string): Member[] => CHESTS[area].map(chest);
export const ALL_CHESTS: readonly Member[] = Object.keys(CHESTS).flatMap(chestsIn);

const flag = (name: string): Member => ({ flags: [name] });
const COMPLETE = 1275749364; // The last stage of every quest.
const thoughts = [0, 1, 2, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20, 21, 22, 23, 24, 25, 26]
  .map(n => flag("HaveReadHrlField_Note" + String(n).padStart(2, "0")));
// Ingo's ranch is not here: it is gone for good once Epona is won.
export const PLACES = [
  "BottomOfTheWell", "DeathMountainCrater", "DeathMountainTrail", "DesertColossus", "DodongoCavern",
  "DreamWorld", "FireTemple", "ForestTemple", "GanonCastle", "GerudoFortress",
  "GerudoTrainingGround", "GerudoValley", "GoronCity", "Graveyard", "HountedWasteland",
  "HyruleCastle", "HyruleField", "IceCavern", "InsideGanonCastle", "InsideJabuJabuBelly",
  "InsideTheDekuTree", "KakarikoVillage", "KokiriForest", "LakeHylia", "LonLonRanch",
  "LostWood", "Market", "SacredForestMeadow", "ShadowTemple", "SpiritTemple",
  "TimeTemple", "WaterTemple", "ZoraDomain", "ZoraFountain", "ZoraRiver",
] as const;

// The game counts what Link defeats, kind by kind. Pots, floor tiles, false doors and eggs are left out.
const ENEMIES = [
  "Enemy_Amos", "Enemy_Amos_AlwaysRespawn", "Enemy_Anubis", "Enemy_BabyDodongo", "Enemy_Bari",
  "Enemy_Beamos", "Enemy_Beamos_For_High_Place", "Enemy_Biri", "Enemy_Bubble_Blue", "Enemy_Bubble_Green",
  "Enemy_Bubble_Green_Big", "Enemy_Bubble_Red", "Enemy_Bubble_White", "Enemy_DeadHand", "Enemy_Dekubaba",
  "Enemy_Dekubaba_Withered", "Enemy_Dinolfos", "Enemy_Dodongo", "Enemy_DungeonBoss_Barinade", "Enemy_DungeonBoss_BongoBongo",
  "Enemy_DungeonBoss_Dodongo", "Enemy_DungeonBoss_Dodongo_SpawnBabyDodongo", "Enemy_DungeonBoss_Ganon", "Enemy_DungeonBoss_Ganon_SecondHalfBattle", "Enemy_DungeonBoss_Ganondorf",
  "Enemy_DungeonBoss_Gohma", "Enemy_DungeonBoss_Kotake", "Enemy_DungeonBoss_Koume", "Enemy_DungeonBoss_Morpha", "Enemy_DungeonBoss_PhantomGanon",
  "Enemy_DungeonBoss_Twinrova", "Enemy_DungeonBoss_Volvagia", "Enemy_Floormaster", "Enemy_Floormaster_Truth", "Enemy_Freezard",
  "Enemy_Freezard_Fixed", "Enemy_Gibdo", "Enemy_Gohma_Larva", "Enemy_Guay", "Enemy_Guay_Boss",
  "Enemy_Guay_Fixed", "Enemy_Guay_Flock", "Enemy_IronKnuckle_Black", "Enemy_IronKnuckle_Silver", "Enemy_IronKnuckle_White",
  "Enemy_Keese", "Enemy_Keese_Fire", "Enemy_Keese_Ice", "Enemy_Keese_Truth", "Enemy_Leever",
  "Enemy_Leever_Big", "Enemy_Leever_Fixed", "Enemy_LikeLike", "Enemy_Lizalfos", "Enemy_MiddleBoss_BigOcto",
  "Enemy_MiddleBoss_DarkLink", "Enemy_MiddleBoss_FlareDancer", "Enemy_MiddleBoss_GerudoThief", "Enemy_MiddleBoss_GerudoThief_02", "Enemy_MiddleBoss_GerudoThief_03",
  "Enemy_MiddleBoss_GerudoThief_04", "Enemy_MiddleBoss_IronKnuckle_Nabooru", "Enemy_MiddleBoss_Lizalfos", "Enemy_MiddleBoss_Poe_Meg", "Enemy_Moblin",
  "Enemy_Moblin_Club", "Enemy_Octorok", "Enemy_Peahat", "Enemy_Peahat_AircraftCarrier", "Enemy_Peahat_Larva",
  "Enemy_Peahat_Larva_Independent", "Enemy_Poe", "Enemy_Poe_Amy", "Enemy_Poe_Beth", "Enemy_Poe_Big",
  "Enemy_Poe_Flat", "Enemy_Poe_Hyrule", "Enemy_Poe_Joelle", "Enemy_Poe_Sharp", "Enemy_ReDead",
  "Enemy_ReDead_AlwaysRespawn", "Enemy_ReDead_ClimaxOnly", "Enemy_Scrub_Business", "Enemy_Scrub_Business_Seed", "Enemy_Scrub_Deku",
  "Enemy_Scrub_Deku_Brothers", "Enemy_Scrub_Mad", "Enemy_Shabom", "Enemy_Shabom_AlwaysRespawn", "Enemy_Shabom_BigOctoChild",
  "Enemy_ShellBlade", "Enemy_SkullKid", "Enemy_Skulltula", "Enemy_Skulltula_Gold", "Enemy_Skulltula_Truth",
  "Enemy_Skullwalltula", "Enemy_Spike", "Enemy_Stalchild", "Enemy_Stalchild_Big", "Enemy_Stalfos",
  "Enemy_Stalfos_AlwaysRespawn", "Enemy_Stalfos_ForChild", "Enemy_Stalfos_Weak", "Enemy_Stinger", "Enemy_Stinger_UnderWater",
  "Enemy_Tailpasaran", "Enemy_Tektite_Blue", "Enemy_Tektite_Red", "Enemy_Tentacle_Blue", "Enemy_Tentacle_Green",
  "Enemy_Tentacle_Red", "Enemy_TorchSlug", "Enemy_Wallmaster", "Enemy_Wolfos", "Enemy_Wolfos_White",
];
export const SAVED_SETS: readonly SavedSet[] = [
  { id: "enemies_500", members: [{ flags: ENEMIES.map(enemy => "DefeatedEnemyNum." + enemy), from: 500, sum: true }] },
  { id: "chests_50", members: ALL_CHESTS, at: 50 },
  { id: "chests_100", members: ALL_CHESTS, at: 100 },
  { id: "chests_all", members: ALL_CHESTS },
  { id: "chests_great_deku_tree", members: chestsIn("InsideTheDekuTree") },
  { id: "chests_dodongos_cavern", members: chestsIn("DodongoCavern") },
  { id: "chests_jabu_jabu", members: chestsIn("InsideJabuJabuBelly") },
  { id: "chests_forest_temple", members: chestsIn("ForestTemple") },
  { id: "chests_fire_temple", members: chestsIn("FireTemple") },
  { id: "chests_water_temple", members: chestsIn("WaterTemple") },
  { id: "chests_shadow_temple", members: chestsIn("ShadowTemple") },
  { id: "chests_spirit_temple", members: chestsIn("SpiritTemple") },
  { id: "chests_bottom_of_the_well", members: chestsIn("BottomOfTheWell") },
  { id: "chests_ice_cavern", members: chestsIn("IceCavern") },
  { id: "chests_gerudo_training_ground", members: chestsIn("GerudoTrainingGround") },
  { id: "chests_ganons_castle", members: chestsIn("InsideGanonCastle") },
  { id: "thoughts_10", members: thoughts, at: 10 },
  { id: "thoughts_all", members: thoughts },
  { id: "beans_all", members: [
    { flags: ["IsPlantedMagicBean_SmallFarm.18350441421271687772"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.10857724324414230743"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.17500344509500247365"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.6833516270248855649"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.6092667454768667954"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.5234955674857122897", "IsPlantedMagicBean_SmallFarm.9976156629905609191"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.176409868210268833"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.17092212646454540992"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.12044463103654268862"] },
    { flags: ["IsPlantedMagicBean_SmallFarm.14429198438059673734"] },
  ] },
  { id: "big_poes_field", members: Array.from({ length: 10 }, (_, i) => flag("HyruleField_Defeat_BigPoe_" + String(i + 1).padStart(2, "0"))) },
  { id: "wallet_full", members: [{ flags: ["PlayerStatus.CurrentRupee"], from: 1000 }] },
  { id: "echo_gem", members: [flag("IsGet.Item_AgonyStone")] },
  { id: "map_visited", members: PLACES.map(place => flag("IsVisitLocation." + place)) },
  { id: "side_quests_all", members: ["Get_Epona", "Meet_GreatFairy", "SubEvent_GetMelodySun", "SubEvent_GetScarecrow",
    "SubEvent_GetStormSong", "SubEvent_GetSwordBigGoron", "SubEvent_MaskSalesman"].map(quest => ({ flags: ["Step_" + quest], is: COMPLETE })) },
  { id: "treasure_game", members: [flag("MiniGame_ChoiceTreasure_IsClear")] },
  { id: "richard_home", members: [flag("SubEvent_FindRichard_GetHeartPiece")] },
  { id: "skull_kid_duet", members: [flag("Minigame_SkullKidSession_IsGetHeartPiece")] },
  { id: "dampe_dig", members: [flag("GraveYard_DiggingHoleTour_Drop_HeartPiece")] },
  { id: "goron_pot", members: [flag("GoronLargePot_IsGetHeartPiece")] },
  { id: "frog_choir", members: ["ZeldaLullaby", "EponaSong", "SariaSong", "SunSong", "TimeSong", "StormSong"].map(song => flag("MiniGame_FrogTenors_" + song)) },
  { id: "bowling_third_prize", members: [flag("MiniGame_BombchuBowling_ClearThirdTime")] },
  { id: "archery_heart", members: [flag("MiniGame_HorsebackArchery_GotaHeart")] },
  { id: "six_trials", members: ["Forest", "Fire", "Water", "Shadow", "Spirit", "Light"].map(trial => flag("InsideGanonCastle_Dungeon_BarrierRemove_" + trial)) },
  { id: "gerudo_pass", members: [flag("IsGet.Item_Token_Gerudo")] },
  { id: "epona_leap", members: [flag("HavePlayedEvent.GerudoValley_Field_HorseJump")] },
  { id: "owl_splash", members: [flag("HavePlayedEvent.Dm_LakeHrl_0011")] },
  { id: "castle_caught", members: [flag("HyruleCastle_IsKickOut")] },
  { id: "castle_bribe", members: [flag("Npc_Hylia_Soldier_009_Child_OpenTheGate")] },
  { id: "malon_mama", members: [flag("Npc_Hylia_Malon_Adult_Singing")] },
  // Any one of the ten patches, with a bug let loose on it.
  { id: "bug_gardener", at: 1, members: [
    "DeathMountainCrater", "DeathMountainTrail", "DesertColossus", "GerudoValley", "Graveyard",
    "KokiriForest", "LakeHylia", "LostWood01", "LostWood02", "ZoraRiver02",
  ].map(soil => flag("Gimmick_MagicBeanSoil_" + soil)) },
];

// Earned through other achievements alone. The last one needs everything but itself.
export const MASTERY_LEGACY = "mastery_legacy";
export const MASTERY = ["mastery_untouched", "mastery_courage", MASTERY_LEGACY] as const;
export function masteryReady(id: typeof MASTERY[number], implemented: Iterable<string>, locked: ReadonlySet<string>): boolean {
  if (id !== MASTERY_LEGACY) return (id === "mastery_untouched" ? DAMAGELESS : THREE_HEARTS).every(need => !locked.has(need));
  for (const other of implemented) if (other !== id && locked.has(other)) return false;
  return true;
}

const PER_UPDATE = 16, SUM_EVERY = 30;
type Read = (flag: string) => number | undefined;
const total = (member: Member, read: Read): number | undefined => {
  let sum: number | undefined;
  for (const name of member.flags) { const value = read(name); if (value !== undefined) sum = (sum ?? 0) + value; }
  return sum;
};
const done = (member: Member, read: Read): boolean | undefined => {
  if (member.sum) { const sum = total(member, read); return sum === undefined ? undefined : sum >= (member.from ?? 1); }
  let known = false;
  for (const name of member.flags) {
    const value = read(name);
    if (value === undefined) continue;
    known = true;
    if (member.is !== undefined ? value === member.is : value >= (member.from ?? 1)) return true;
  }
  return known ? false : undefined;
};
// An award needs one member that was seen undone and then done in this save, and stays done at the next look.
// The rest may have been done earlier in the save. What a save already holds when it is loaded awards nothing.
export class SavedSets {
  private readonly members: { member: Member; sets: SavedSet[]; before?: boolean; fresh: boolean; total?: number }[] = [];
  private cursor = 0;
  private rest = 0;
  constructor(private readonly locked: ReadonlySet<string>, sets: readonly SavedSet[] = SAVED_SETS) {
    const byKey = new Map<string, { member: Member; sets: SavedSet[]; fresh: boolean }>();
    for (const set of sets) if (locked.has(set.id)) for (const member of set.members) {
      const key = member.flags.join() + ":" + (member.is ?? "") + ":" + (member.from ?? "");
      const known = byKey.get(key);
      if (known) known.sets.push(set);
      else byKey.set(key, { member, sets: [set], fresh: false });
    }
    this.members.push(...byKey.values());
  }
  // Another save. Maps may change freely: these values belong to the save.
  reset(): void { for (const entry of this.members) { entry.before = undefined; entry.fresh = false; entry.total = undefined; } }
  step(source: Read): string[] {
    // Awards share members, so each flag is read once a step.
    const values = new Map<string, number | undefined>();
    const read: Read = flag => { if (!values.has(flag)) values.set(flag, source(flag)); return values.get(flag); };
    const earned: string[] = [];
    const confirmed = new Set<object>();
    for (const entry of this.members) {
      if (!entry.fresh) continue;
      entry.fresh = false;
      confirmed.add(entry);
      entry.before = done(entry.member, read);
      if (!entry.before) continue;
      for (const set of entry.sets) {
        if (!this.locked.has(set.id) || earned.includes(set.id)) continue;
        const need = set.at ?? set.members.length;
        let count = 0;
        for (const member of set.members) if (done(member, read)) count++;
        if (count >= need) earned.push(set.id);
      }
    }
    if (this.rest > 0) this.rest--;
    for (let looked = 0, tried = 0; looked < PER_UPDATE && tried < this.members.length; tried++) {
      const entry = this.members[this.cursor];
      this.cursor = (this.cursor + 1) % this.members.length;
      if (confirmed.has(entry) || !entry.sets.some(set => this.locked.has(set.id))) continue;
      if (entry.member.sum && this.rest > 0) continue;
      looked++;
      if (entry.member.sum) {
        // Many counters: they are the only ones looked at in this step.
        looked = PER_UPDATE;
        this.rest = SUM_EVERY;
        const now = total(entry.member, read);
        if (entry.total !== undefined && now !== undefined && now > entry.total && now >= (entry.member.from ?? 1)) entry.fresh = true;
        entry.total = now;
        continue;
      }
      const now = done(entry.member, read);
      if (entry.before === false && now) entry.fresh = true;
      entry.before = now;
    }
    return earned;
  }
}
