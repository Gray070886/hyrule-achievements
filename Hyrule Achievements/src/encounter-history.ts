import { MINIBOSS_GROUPS, type ActorEncounterStart } from "./miniboss-routes.ts";
// Shared full-encounter history, driven by authored start and terminal receipts.
// "lens" and "sword" ask for a `foul`: 1 on the update where it was used.
export type Restriction = "recovery" | "tunic" | "lens" | "sword";
export type EncounterRule = { id: string; map: string; start?: string; actorStart?: ActorEncounterStart; victory: string; finishing?: string;
  falling?: true; restriction?: Restriction; victoryBool?: true };

export const ENCOUNTER_RULES: readonly EncounterRule[] = [
  { id: "gohma_no_damage", map: "InsideTheDekuTree", start: "Gohma_IsLightingForBattle",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Gohma" },
  { id: "dodongo_no_damage", map: "DodongoCavern", start: "Enemy_DungeonBoss_Dodongo_BossAppear",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Dodongo", finishing: "DodongoCavern_BossGroundChange" },
  { id: "barinade_no_damage", map: "InsideJabuJabuBelly", start: "Barrinade_ChageEnvPallet",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Barinade" },
  { id: "phantom_no_damage", map: "ForestTemple", start: "ForestTemple_SageOfForest_BossAppearance",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_PhantomGanon" },
  { id: "volvagia_no_damage", map: "FireTemple", start: "Enemy_DungeonBoss_Volvagia_BossAppear",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Volvagia", finishing: "FireTemple_BossGroundChange" },
  { id: "volvagia_no_goron_tunic", map: "FireTemple", start: "Enemy_DungeonBoss_Volvagia_BossAppear",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Volvagia", finishing: "FireTemple_BossGroundChange", restriction: "tunic" },
  { id: "dark_link_no_damage", map: "WaterTemple", start: "WaterTemple_DarkLink_InBattle",
    victory: "DefeatedEnemyNum.Enemy_MiddleBoss_DarkLink" },
  { id: "morpha_no_damage", map: "WaterTemple", start: "WaterTemple_Room23_LightSwitch",
    falling: true, victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Morpha" },
  { id: "bongo_no_damage", map: "ShadowTemple", start: "ShadowTemple_Level_StartBossBattle",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_BongoBongo" },
  { id: "bongo_no_lens", map: "ShadowTemple", start: "ShadowTemple_Level_StartBossBattle",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_BongoBongo", restriction: "lens" },
  { id: "dodongo_no_sword", map: "DodongoCavern", start: "Enemy_DungeonBoss_Dodongo_BossAppear",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Dodongo", finishing: "DodongoCavern_BossGroundChange", restriction: "sword" },
  { id: "twinrova_no_damage", map: "SpiritTemple", start: "SageOfSpirit_BossIn",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Twinrova" },
  { id: "ganondorf_no_damage", map: "InsideGanonCastle", start: "InsideGanonCastle_IsBossAppearDemo",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Ganondorf" },
  { id: "iron_knuckle_no_damage", map: "SpiritTemple", start: "Enemy_MiddleBoss_IronKnuckle_Nabooru_BossAppear",
    victory: "Enemy_MiddleBoss_IronKnuckle_Nabooru_BossDefeat", victoryBool: true },
  { id: "ganon_no_damage", map: "GanonStage", start: "FinalBattleField_BeforeGanonAppear",
    falling: true, victory: "FinalBattleField_DefeatGanonStart", victoryBool: true },
  { id: "ganon_no_healing", map: "GanonStage", start: "FinalBattleField_BeforeGanonAppear",
    falling: true, victory: "FinalBattleField_DefeatGanonStart", victoryBool: true, restriction: "recovery" },
  ...MINIBOSS_GROUPS.flatMap(group => group.routes.flatMap((route): EncounterRule[] => (route.start || route.actorStart) ? [{
    id: group.clean, map: route.map, start: route.start, actorStart: route.actorStart, victory: route.victory, victoryBool: route.victoryBool,
  }] : [])),
] as const;

// The public registry reports the first updated frame, not necessarily creation.
// Match the trace-qualified intro/appearance, not every registry reappearance.
export function matchesActorStart(rule: ActorEncounterStart, file: string, mode: string,
  info: {life: number | null; maxLife: number | null; behaviour?: string | null; position?: {x:number;y:number;z:number} | null} | null): boolean {
  if (file !== rule.file || (mode !== rule.mode && !(rule.allowPaused && mode === "paused")) || !info || info.life === null || info.life <= 0
      || info.life !== info.maxLife) return false;
  const points = rule.points ?? (rule.point ? [rule.point] : []);
  // An exposed contradictory phase never qualifies. When the optional
  // behaviour field is absent, require a trace-qualified authored position.
  if (rule.behaviour && info.behaviour !== rule.behaviour
      && (info.behaviour != null || points.length === 0)) return false;
  if (!points.length) return true;
  const p = info.position;
  return !!p && points.some(point => Math.hypot(p.x-point[0], p.y-point[1], p.z-point[2]) <= (rule.radius ?? 0));
}

export type EncounterSample = { start: number; victory: number; life: number; finishing?: number; armor?: string; foul?: number };

export class EncounterHistory {
  constructor(private readonly restriction: "damage" | Restriction = "damage") {}

  private violated(before: EncounterSample, after: EncounterSample): boolean {
    if (after.life === 0) return true;
    if (this.restriction === "tunic") return after.armor === "Armor_Adult_Goron";
    if (this.restriction === "lens" || this.restriction === "sword") return after.foul === 1;
    return this.restriction === "damage" ? after.life < before.life : after.life > before.life;
  }
  private previous?: EncounterSample;
  private clean = false;
  private pending = false;

  reset(): void {
    this.previous = undefined;
    this.clean = false;
    this.pending = false;
  }

  // Called on consecutive updates; lifecycle boundaries reset the instance.
  sample(value: EncounterSample | undefined): boolean {
    if (!value || ![0, 1].includes(value.start) || ![0, 1].includes(value.victory)
        || (value.finishing !== undefined && ![0, 1].includes(value.finishing))
        || !Number.isInteger(value.life) || value.life < 0
        || ((this.restriction === "lens" || this.restriction === "sword") && ![0, 1].includes(value.foul ?? -1))
        || (this.restriction === "tunic" && !(this.pending && value.victory === 1)
          && !["Armor_Adult_Normal", "Armor_Adult_Goron", "Armor_Adult_Zora"].includes(value.armor ?? ""))) {
      this.reset();
      return false;
    }
    const before = this.previous;
    this.previous = value;
    const confirmed = this.pending && value.victory === 1;
    this.pending = false;
    if (confirmed) return true;
    if (!before) return false;

    if (before.start === 0 && value.start === 1 && before.victory === 0 && value.victory === 0) {
      this.clean = before.life > 0 && !this.violated(before, value);
    }
    if (this.violated(before, value)) this.clean = false;
    if (before.victory === 0 && value.victory === 1) {
      this.pending = this.clean;
      this.clean = false;
    } else if ((value.start === 0 && value.finishing !== 1) || value.victory !== 0) {
      this.clean = false;
    }
    return false;
  }
}
