// Authored campaign miniboss receipts from HA-0177 static mapping.
// A route without a qualified start supports victory/capacity only.
// Native actor starts are scoped to the authored bank and fresh appearance phase.
export type ActorEncounterStart = { file: string; mode: "play" | "movie"; allowPaused?: true; behaviour?: string;
  point?: readonly [number, number, number]; points?: readonly (readonly [number, number, number])[]; radius?: number };
export type MinibossRoute = { map: string; victory: string; start?: string; actorStart?: ActorEncounterStart; victoryBool?: true };
export type MinibossGroup = { normal: string; threeHearts: string; clean: string; existingNormal?: true; routes: readonly MinibossRoute[] };
export const MINIBOSS_GROUPS: readonly MinibossGroup[] = [
  { normal: "defeat_dark_link", threeHearts: "dark_link_three_hearts", clean: "dark_link_no_damage", routes: [
    { map: "WaterTemple", victory: "DefeatedEnemyNum.Enemy_MiddleBoss_DarkLink" },
  ] },
  { normal: "defeat_iron_knuckle", threeHearts: "iron_knuckle_three_hearts", clean: "iron_knuckle_no_damage", routes: [
    { map: "SpiritTemple", victory: "Enemy_MiddleBoss_IronKnuckle_Nabooru_BossDefeat", victoryBool: true },
    { map: "SpiritTemple", victory: "SpiritTemple_Room12_Unlocked", start: "SpiritTemple_Room12_FightBegain", victoryBool: true },
    { map: "SpiritTemple", victory: "SpiritTemple_Room25_Unlocked", start: "SpiritTemple_Room25_FightBegain", victoryBool: true },
    { map: "InsideGanonCastle", victory: "InsideGanonCastle_Dungeon_Room24_Cleared", victoryBool: true },
  ] },
  { normal: "dead_hand", threeHearts: "dead_hand_three_hearts", clean: "dead_hand_no_damage", existingNormal: true, routes: [
    { map: "BottomOfTheWell", victory: "BottomOfTheWell_Level_Room_06_Boss_Defeat", start: "BottomOfTheWell_Level_Room_06_Boss_Appear", victoryBool: true },
    { map: "ShadowTemple", victory: "ShadowTemple_Level_Room_B1F_D_Defeat_DeadHand", victoryBool: true },
  ] },
  { normal: "fire_dancer_core", threeHearts: "flare_dancer_three_hearts", clean: "flare_dancer_no_damage", existingNormal: true, routes: [
    { map: "FireTemple", victory: "FireTemple_Room03_FlareDancerisDead", victoryBool: true },
    { map: "FireTemple", victory: "FireTemple_Room24_FlareDancerisDead", victoryBool: true,
      actorStart: {file: "Enemy_MiddleBoss_FlareDancer_FireBody", mode: "movie", point: [-71.94,149.98,2.42], radius: 2} },
  ] },
  { normal: "defeat_big_octo", threeHearts: "big_octo_three_hearts", clean: "big_octo_no_damage", routes: [
    { map: "InsideJabuJabuBelly", victory: "Get_StoneOfWater_BigOctoDefeat", start: "Get_StoneOfWater_BigOctoAppear", victoryBool: true },
  ] },
  { normal: "defeat_stalfos", threeHearts: "stalfos_three_hearts", clean: "stalfos_no_damage", routes: [
    { map: "ForestTemple", victory: "Gimmick_DefeatEnemy_Open_ForestTemple_01", victoryBool: true },
    { map: "InsideGanonCastle", victory: "InsideGanonCastle_Dungeon_Room22_Cleared", victoryBool: true,
      actorStart: {file: "Enemy_Stalfos", mode: "play", allowPaused: true, behaviour: "Appear",
        points: [[3.43,142.95,-21.42],[-3.07,142.95,-21.31]], radius: 2} },
  ] },
  { normal: "defeat_lizalfos", threeHearts: "lizalfos_three_hearts", clean: "lizalfos_no_damage", routes: [
    { map: "DodongoCavern", victory: "Gimmick_DefeatEnemy_Open_DodongoCave_01", start: "DodongoCavern_AppearLizalfos_1F", victoryBool: true },
    { map: "DodongoCavern", victory: "Gimmick_DefeatEnemy_Open_DodongoCave_02", victoryBool: true },
  ] },
  { normal: "defeat_dinolfos", threeHearts: "dinolfos_three_hearts", clean: "dinolfos_no_damage", routes: [
    { map: "InsideGanonCastle", victory: "InsideGanonCastle_Dungeon_Room20_Cleared", victoryBool: true,
      actorStart: {file: "Enemy_Dinolfos", mode: "play", allowPaused: true, behaviour: "Appear",
        points: [[4.66,136.25,-27.70],[4.60,136.25,-21.49]], radius: 2} },
  ] },
  { normal: "defeat_wolfos", threeHearts: "wolfos_three_hearts", clean: "wolfos_no_damage", routes: [
    { map: "SacredForestMeadow_Child", victory: "SacredForestMeadow_Field_WolfosDefeat_01", victoryBool: true },
    { map: "SpiritTemple", victory: "SpiritTemple_Level_Room_15_DefeatEnemy", start: "SpiritTemple_Level_Room_15_AppearEnemy", victoryBool: true },
    { map: "InsideGanonCastle", victory: "InsideGanonCastle_Dungeon_Room02_DefeatEnemy", victoryBool: true },
  ] },
  { normal: "defeat_white_wolfos", threeHearts: "white_wolfos_three_hearts", clean: "white_wolfos_no_damage", routes: [
    { map: "IceCavern", victory: "IceCavern_Room04_Unlocked", start: "IceCavern_Room04_WhiteWolfos_Appear", victoryBool: true },
  ] },
  { normal: "defeat_gerudo_thief", threeHearts: "gerudo_thief_three_hearts", clean: "gerudo_thief_no_damage", routes: [
    { map: "GerudoFortress_Adult", victory: "GerudoFortress_DestroyGerudoThief_Npc_Hylia_013_Adult", start: "GerudoFortress_AppearGerudoThief_Npc_Hylia_013_Adult", victoryBool: true },
    { map: "GerudoFortress_Adult", victory: "GerudoFortress_DestroyGerudoThief_Npc_Hylia_014_Adult", start: "GerudoFortress_AppearGerudoThief_Npc_Hylia_014_Adult", victoryBool: true },
    { map: "GerudoFortress_Adult", victory: "GerudoFortress_DestroyGerudoThief_Npc_Hylia_015_Adult", start: "GerudoFortress_AppearGerudoThief_Npc_Hylia_015_Adult", victoryBool: true },
    { map: "GerudoFortress_Adult", victory: "GerudoFortress_DestroyGerudoThief_Npc_Hylia_016_Adult", start: "GerudoFortress_AppearGerudoThief_Npc_Hylia_016_Adult", victoryBool: true },
  ] },
  { normal: "defeat_meg", threeHearts: "meg_three_hearts", clean: "meg_no_damage", routes: [
    { map: "ForestTemple", victory: "ForestTemple_DefeatMeg", start: "ForestTemple_MegBattleStart", victoryBool: true },
  ] },
];
