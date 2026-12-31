// The feats of version 1.3.0 that need more than one saved value: last blows, crowds, counts and small accidents.
// Everything here only listens. The classes hold the rules and know nothing of the game, so they can be tested alone.
import * as actors from "longshot/actors";
import { has, NotAvailableError, UnknownNameError, type ActorDamage, type Actor, type Store, type Vec3 } from "longshot";
import { flags, songPlayed, state } from "longshot/game";
import log from "longshot/log";
import * as player from "longshot/player";
import { DINS_FIRE } from "./interactions.ts";
import { LIKE_LIKE } from "./like-like-history.ts";
import { DistinctLedger, StoredCount } from "./progress.ts";

export const FEATS = [
  "no_map_story", "gohma_stick", "volvagia_hammer", "dark_link_unfair", "bomb_three", "din_five", "stalchildren_ten",
  "guay_leader", "epona_shot", "pots_100", "steps_10000", "link_bed", "beehives_all", "shield_burn", "fairy_revival",
  "gerudo_jailbreak", "talon_dream", "link_cow", "bottle_ganondorf", "bottle_phantom",
] as const;
type Feat = typeof FEATS[number];

// --- Last blows
export type LastBlowRule = { id: Feat; map: string; file: string; victory: string; types: readonly string[] };
export const LAST_BLOWS: readonly LastBlowRule[] = [
  { id: "gohma_stick", map: "InsideTheDekuTree", file: "Enemy_DungeonBoss_Gohma",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Gohma", types: ["largeWeapon"] },
  { id: "volvagia_hammer", map: "FireTemple", file: "Enemy_DungeonBoss_Volvagia",
    victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Volvagia", types: ["hammer"] },
  { id: "dark_link_unfair", map: "WaterTemple", file: "Enemy_MiddleBoss_DarkLink",
    victory: "DefeatedEnemyNum.Enemy_MiddleBoss_DarkLink", types: ["hammer", "fire"] },
];
// The last hit that hurt the boss before the game counts him as defeated.
export class LastBlow {
  private type?: string;
  private before?: number;
  constructor(private readonly types: readonly string[]) {}
  reset(): void { this.type = undefined; this.before = undefined; }
  hit(type: string | null): void { this.type = type ?? "unknown"; }
  sample(victory: number | undefined): boolean {
    const before = this.before;
    this.before = victory;
    if (before === undefined || victory === undefined || victory <= before) return false;
    const type = this.type;
    this.type = undefined;
    return type !== undefined && this.types.includes(type);
  }
}

// --- Light balls
export type VolleyRule = { id: Feat; map: string; victory: string; balls: readonly string[] };
export const VOLLEYS: readonly VolleyRule[] = [
  { id: "bottle_ganondorf", map: "InsideGanonCastle", victory: "DefeatedEnemyNum.Enemy_DungeonBoss_Ganondorf",
    balls: ["DungeonBossGanondrof_Bullet_LightBall", "DungeonBossGanondrof_Bullet_ChargeLightBall"] },
  { id: "bottle_phantom", map: "ForestTemple", victory: "DefeatedEnemyNum.Enemy_DungeonBoss_PhantomGanon",
    balls: ["DungeonBossPhantomGanon_Bullet_LightBall"] },
];
export type Swing = "bottle" | "blade";
// Link's own voice tells what he swings: the bottle has a call of its own.
export const swingOf = (voice: string): Swing | undefined =>
  voice.startsWith("VoiceBottleSwing") ? "bottle" : voice.startsWith("VoiceAttack") ? "blade" : undefined;
// A ball that turns round close to Link was returned, by the swing just before. A ball that only flies past keeps its way.
export class Volley {
  private readonly balls = new Map<string, { at: Vec3; x: number; z: number }>();
  private swung?: { kind: Swing; frame: number };
  private before?: number;
  bottle = 0;
  blade = 0;
  reset(): void { this.balls.clear(); this.swung = undefined; this.before = undefined; this.again(); }
  /** Link fell or won: the next try counts by itself. */
  again(): void { this.bottle = 0; this.blade = 0; }
  swing(kind: Swing, frame: number): void { this.swung = { kind, frame }; }
  gone(ball: string): void { this.balls.delete(ball); }
  fly(ball: string, at: Vec3, link: Vec3, frame: number): Swing | undefined {
    const last = this.balls.get(ball);
    if (!last) { this.balls.set(ball, { at, x: 0, z: 0 }); return undefined; }
    const x = at.x - last.at.x, z = at.z - last.at.z;
    if (Math.hypot(x, z) < 0.05) return undefined;
    this.balls.set(ball, { at, x, z });
    const swung = this.swung, away = (at.x - link.x) * x + (at.z - link.z) * z > 0;
    if (!swung || frame - swung.frame > 60 || last.x * x + last.z * z >= 0 || !away
        || Math.hypot(at.x - link.x, at.z - link.z) > 6) return undefined;
    this.swung = undefined;
    this[swung.kind]++;
    return swung.kind;
  }
  sample(victory: number | undefined): boolean {
    const before = this.before;
    this.before = victory;
    if (before === undefined || victory === undefined || victory <= before) return false;
    const clean = this.bottle > 0 && this.blade === 0;
    this.again();
    return clean;
  }
}

// --- Crowds
type Hit = Pick<ActorDamage, "key" | "file" | "amount" | "life" | "sourceKind" | "sourceType" | "sourceKey" | "ownerType" | "damageType" | "frame">;
export const byLink = (hit: Pick<Hit, "sourceKind" | "ownerType">): boolean => hit.sourceKind === "player" || hit.ownerType === "Player";
export const slain = (hit: Hit): boolean => hit.file.startsWith("Enemy_") && !hit.file.includes("_Dictionary") && hit.amount > 0 && hit.life === 0;
// One blast hits everything at once. When the game cannot name the bomb any more, only its moment is left.
const BLAST = 12;
export class SameBlast {
  private readonly blasts = new Map<string, { frame: number; victims: Set<string> }>();
  reset(): void { this.blasts.clear(); }
  kill(bomb: string | null, victim: string, frame: number): number {
    for (const [key, blast] of this.blasts) if (frame - blast.frame > 600) this.blasts.delete(key);
    const key = bomb ?? "unnamed", known = this.blasts.get(key);
    const blast = known && (bomb !== null || frame - known.frame <= BLAST) ? known : { frame, victims: new Set<string>() };
    blast.victims.add(victim);
    this.blasts.set(key, blast);
    return blast.victims.size;
  }
}
// Din's Fire grows for a while. Only what falls soon after the cast belongs to it.
export class FireCast {
  private frame?: number;
  private readonly victims = new Set<string>();
  reset(): void { this.frame = undefined; this.victims.clear(); }
  cast(frame: number): void { if (this.frame === undefined || frame - this.frame > 300) { this.victims.clear(); this.frame = frame; } }
  kill(victim: string, frame: number): number {
    if (this.frame === undefined || frame < this.frame || frame - this.frame > 300) return 0;
    this.victims.add(victim);
    return this.victims.size;
  }
}
export const STALCHILDREN = ["Enemy_Stalchild", "Enemy_Stalchild_Big"] as const;
export class NightWatch {
  private count = 0;
  reset(): void { this.count = 0; }
  hour(hour: number | null | undefined): void { if (hour != null && hour >= 6 && hour < 18) this.count = 0; }
  kill(): number { return ++this.count; }
}

// --- On foot
export const STEP = 0.8;
// The way between two looks. A jump on the map is no walk, and neither is standing still.
export class Walk {
  private at?: Vec3;
  private rest = 0;
  reset(): void { this.at = undefined; }
  sample(at: Vec3 | null | undefined, onFoot: boolean): number {
    const before = this.at;
    this.at = at && onFoot ? at : undefined;
    if (!before || !this.at) return 0;
    const way = Math.hypot(this.at.x - before.x, this.at.z - before.z);
    if (way < 0.05 || way > 3) return 0;
    this.rest += way / STEP;
    const steps = Math.floor(this.rest);
    this.rest -= steps;
    return steps;
  }
}
export const inSaddle = (link: Vec3, horse: Vec3): boolean =>
  Math.hypot(link.x - horse.x, link.z - horse.z) < 2.5 && link.y - horse.y > 0.4 && link.y - horse.y < 3;

// --- Places and small accidents
// The seven hives hang at the same places in every age, a hand's breadth apart at most.
export const HIVES: readonly (readonly [string, number, number])[] = [
  ["hive1", -4.47, 70.68], ["hive2", -3.14, 69.61], ["hive3", -4.40, 66.09], ["hive4", -5.76, 69.35],
  ["hive5", -5.06, 67.04], ["hive6", -2.15, 67.58], ["hive7", -3.94, 68.41],
];
export function hiveAt(at: Vec3): string | undefined {
  let best: string | undefined, near = 0.6;
  for (const [id, x, z] of HIVES) { const far = Math.hypot(at.x - x, at.z - z); if (far < near) { near = far; best = id; } }
  return best;
}
export const POTS = ["01", "02", "03", "04", "05", "06", "07", "08"].flatMap(n => ["Obj_Pot_A_" + n, "Obj_Pot_A_" + n + "_Respawn"]);
// More than an hour goes by at once in Link's house, and no song did it.
export class BedRest {
  private hour?: number;
  private deep?: number;
  private song = -Infinity;
  reset(): void { this.hour = undefined; this.deep = undefined; }
  sung(frame: number): void { this.song = frame; }
  sample(frame: number, home: boolean, hour: number | null | undefined, deep: number | undefined): boolean {
    if (!home || hour == null) { this.reset(); return false; }
    const before = this.hour, slept = this.deep;
    this.hour = hour; this.deep = deep;
    if (slept === 0 && deep === 1) return true;
    if (before === undefined || frame - this.song < 1800) return false;
    const passed = (hour - before + 24) % 24;
    return passed > 1 && passed < 23.9;
  }
}
// Fire takes the shield Link carries, and only that. The Hall of Memories takes everything at once.
export class BurntShield {
  private before?: { shields: number; swords: number; carried: boolean };
  reset(): void { this.before = undefined; }
  sample(shields: number | undefined, swords: number | undefined, carried: boolean, playing: boolean): boolean {
    const before = this.before;
    this.before = shields === undefined || swords === undefined || !playing ? undefined : { shields, swords, carried };
    return !!before && !!this.before && before.carried && this.before.shields < before.shields && this.before.swords === before.swords;
  }
}
export class OneToZero {
  private before?: number;
  reset(): void { this.before = undefined; }
  sample(value: number | undefined): boolean {
    const before = this.before;
    this.before = value;
    return before === 1 && value === 0;
  }
}

export const DUNGEONS = ["InsideTheDekuTree", "DodongoCavern", "InsideJabuJabuBelly", "ForestTemple", "FireTemple", "WaterTemple",
  "ShadowTemple", "SpiritTemple", "BottomOfTheWell", "IceCavern", "GerudoTrainingGround", "InsideGanonCastle"] as const;
export const GUIDES = DUNGEONS.flatMap(place => [`DungeonInfo.${place}.IsGetMap`, `DungeonInfo.${place}.IsGetCompass`]);
// Every receipt must be readable and empty. An unknown one is no proof.
export const noGuides = (read: (flag: string) => number | undefined): boolean => GUIDES.every(flag => read(flag) === 0);

const FINAL_MAP = "GanonStage", FINAL_VICTORY = "FinalBattleField_DefeatGanonStart";
const HORSE = /^Animal_(Epona|Horse)/, REVIVAL = "Dm_Npc_RevivalFairy", HOME = "KokiriForest_PlayerAtLinkHouse", DEEP = "LinkBed_DeepSleep";
const SHIELD = "PouchData.Weapon_Shield_Deku.StockNum", SWORD = "PouchData.Weapon_Sword_Kokiri.StockNum", CARRIED = "PlayerStatus.EquipShield";
const COW = "Animal_Cow_LinkHouse", HALL = "EnemyMuseum", CELL = "GerudoFortress_IsInPrison";
const TALON_BED = "Npc_Hylia_Talon_Adult_Kakariko", TALON_AWAKE = "KakarikoVillage_CrowedCucco_Npc_Hylia_Talon_Adult";
const TALON_RANCH = "Npc_Hylia_Talon_Adult";
const carriedShield = (): string | null => {
  try { return flags.text(CARRIED); } catch (error) {
    if (error instanceof UnknownNameError || error instanceof NotAvailableError) return null;
    throw error;
  }
};
export const STEPS_KEY = "feats.steps", POTS_KEY = "feats.pots", HIVES_KEY = "feats.beehives";

type Host = {
  award(id: string, frame: number): void;
  known(flag: string): number | undefined;
  live(): boolean;
  /** The Mask of Truth is on. */
  mask(): boolean;
};

export class Feats {
  private readonly host: Host;
  private readonly blows = new Map<string, LastBlow>();
  private readonly blast = new SameBlast();
  private readonly cast = new FireCast();
  private readonly night = new NightWatch();
  private readonly walk = new Walk();
  private readonly bed = new BedRest();
  private readonly cell = new OneToZero();
  private readonly shield = new BurntShield();
  private readonly volleys = new Map<string, Volley>();
  private readonly balls = new Map<string, Actor>();
  private steps?: StoredCount;
  private pots?: StoredCount;
  private hives?: DistinctLedger;
  private victory?: number;
  private sword = 0;
  private fallen?: number;
  private asleep = false;
  private talking = false;

  constructor(private readonly locked: ReadonlySet<string>, store: Store, given: Host) {
    // The Hall and its trials are a dream with borrowed things.
    const host = this.host = { ...given, live: () => given.live() && state().map !== HALL };
    for (const { id, types } of LAST_BLOWS) if (this.wants(id)) this.blows.set(id, new LastBlow(types));
    // Each part stands alone: what one build cannot tell must not silence the others.
    this.part("counts", () => {
      if (this.wants("steps_10000") && has("player.state.position")) this.steps = new StoredCount(store, STEPS_KEY, 250);
      if (this.wants("pots_100") && has("actors.died")) {
        const pots = this.pots = new StoredCount(store, POTS_KEY, 1);
        for (const file of POTS) actors.died.on(({ frame }) => {
          if (!this.wants("pots_100") || !host.live()) return;
          if (pots.add(1) >= 100) host.award("pots_100", frame);
        }, { file });
      }
      if (this.wants("beehives_all") && has("actors.died") && has("actors.info")) {
        const hives = this.hives = new DistinctLedger(store, HIVES_KEY, HIVES.map(([id]) => id));
        actors.died.on(({ actor, frame }) => {
          if (!this.wants("beehives_all") || !host.live()) return;
          const at = actors.info(actor as Actor)?.position, id = at && hiveAt(at);
          if (!id) { log.info("HA beehive without a place", JSON.stringify(at ?? null)); return; }
          if (hives.record(id)) log.info("HA beehive broken", id, hives.size, "/", HIVES.length);
          if (hives.size === HIVES.length) host.award("beehives_all", frame);
        }, { file: "Obj_Kokiri_Beehive_A_01" });
      }
    });
    this.part("deaths", () => {
      if (!has("actors.died")) return;
      if (this.wants("guay_leader")) actors.died.on(({ frame }) => { if (host.live()) host.award("guay_leader", frame); }, { file: "Enemy_Guay_Boss" });
      if (this.wants("stalchildren_ten")) for (const file of STALCHILDREN) actors.died.on(({ frame }) => {
        if (this.wants("stalchildren_ten") && host.live() && this.night.kill() >= 10) host.award("stalchildren_ten", frame);
      }, { file });
    });
    this.part("hits", () => {
      if (!has("actors.damaged")) return;
      for (const rule of LAST_BLOWS) if (this.wants(rule.id)) actors.damaged.on(hit => {
        if (hit.amount <= 0 || !this.wants(rule.id)) return;
        this.blows.get(rule.id)?.hit(byLink(hit) || hit.damageType === "fire" ? hit.damageType : "other");
      }, { file: rule.file });
      if (this.wants("dodongo_no_sword")) actors.damaged.on(hit => {
        if (hit.amount > 0 && byLink(hit) && hit.damageType === "smallWeapon") this.sword = 1;
      }, { file: "Enemy_DungeonBoss_Dodongo" });
      if (this.wants("din_five") && has("actors.spawned")) actors.spawned.on(({ frame }) => this.cast.cast(frame), { file: DINS_FIRE });
      if (["bomb_three", "din_five", "epona_shot"].some(id => this.wants(id))) actors.damaged.on(hit => this.fell(hit));
    });
    this.part("light balls", () => {
      const open = VOLLEYS.filter(({ id }) => this.wants(id));
      if (!open.length || !["actors.spawned", "actors.removed", "actors.info", "actors.animated"].every(name => has(name as Parameters<typeof has>[0]))) return;
      for (const { id, balls } of open) {
        this.volleys.set(id, new Volley());
        for (const file of balls) {
          actors.spawned.on(({ key, actor }) => { if (this.wants(id) && host.live()) this.balls.set(key, actor); }, { file });
          actors.removed.on(({ key }) => { this.balls.delete(key); this.volleys.get(id)?.gone(key); }, { file });
        }
      }
      actors.animated.on(({ name, frame }) => {
        const kind = this.balls.size ? swingOf(name) : undefined;
        if (kind) for (const volley of this.volleys.values()) volley.swing(kind, frame);
      }, { file: "Player_Adult" });
    });
    this.part("cow", () => {
      if (this.wants("link_cow") && has("actors.animated")) actors.animated.on(({ name, frame }) => {
        if (name === "Roar_Short" && state().mode === "movie" && host.live()) host.award("link_cow", frame);
      }, { file: COW });
    });
    this.part("fairy", () => {
      // Link falls, and the fairy the game keeps for that scene comes out of the bottle.
      if (!this.wants("fairy_revival") || !has("actors.died") || !has("actors.spawned")) return;
      for (const file of ["Player_Adult", "Player_Child"]) actors.died.on(({ frame }) => { this.fallen = frame; }, { file });
      actors.spawned.on(({ frame }) => {
        const since = this.fallen === undefined ? Infinity : frame - this.fallen;
        this.fallen = undefined;
        if (since >= 0 && since <= 1800 && host.live()) host.award("fairy_revival", frame);
      }, { file: REVIVAL });
    });
    this.part("songs", () => {
      if (this.wants("link_bed") && has("game.songPlayed")) songPlayed.on(({ frame }) => this.bed.sung(frame));
    });
    this.part("Talon", () => {
      if (!this.wants("talon_dream") || !has("actors.animated")) return;
      for (const file of [TALON_BED, TALON_RANCH]) actors.animated.on(({ name, slot }) => {
        if (slot === 0) this.asleep = /sleep|sleeping|bed/i.test(name);
      }, { file });
    });
  }

  private part(name: string, start: () => void): void {
    try { start(); } catch (error) { log.warn("HA feats unavailable", name, String(error)); }
  }
  private wants(id: string): boolean { return this.locked.has(id); }
  get open(): boolean { return FEATS.some(id => this.locked.has(id)); }
  get needsMask(): boolean { return this.wants("talon_dream"); }
  /** 1 when Link's sword hit King Dodongo since the last look. */
  takeSwordHit(): number { const hit = this.sword; this.sword = 0; return hit; }

  leave(): void {
    for (const blow of this.blows.values()) blow.reset();
    for (const volley of this.volleys.values()) volley.reset();
    this.balls.clear(); this.shield.reset();
    this.blast.reset(); this.cast.reset(); this.walk.reset(); this.fallen = undefined; this.cell.reset();
    this.victory = undefined; this.sword = 0; this.asleep = false; this.talking = false;
    this.steps?.save();
  }
  newSave(): void { this.leave(); this.night.reset(); this.bed.reset(); }

  private riding(at: Vec3 | null | undefined): boolean {
    if (!at) return false;
    const around = actors.list({ near: { position: at, within: 4 } });
    const horses = around.filter(({ file }) => HORSE.test(file));
    const mounted = horses.some(({ position }) => !!position && inSaddle(at, position));
    log.info("HA arrow kill", mounted ? "from the saddle" : "on foot", horses.length
      ? horses.map(({ file, position }) => `${file} ${position ? Math.hypot(at.x - position.x, at.z - position.z).toFixed(2) + " across " + (at.y - position.y).toFixed(2) + " up" : "?"}`).join("; ")
      : "no horse; around: " + around.slice(0, 12).map(({ file }) => file).join(" "));
    return mounted;
  }

  private fell(hit: ActorDamage): void {
    if (!slain(hit) || !this.host.live()) return;
    if (hit.damageType === "bomb" && byLink(hit) && this.wants("bomb_three")
        && this.blast.kill(hit.sourceKey, hit.key, hit.frame) >= 3) this.host.award("bomb_three", hit.frame);
    if ((hit.damageType === "fire" || hit.sourceType === DINS_FIRE) && this.wants("din_five")
        && this.cast.kill(hit.key, hit.frame) >= 5) this.host.award("din_five", hit.frame);
    if (hit.damageType === "arrow" && byLink(hit) && this.wants("epona_shot") && !hit.file.startsWith("Enemy_Poe_Big")
        && has("actors.list") && this.riding(player.state()?.position)) this.host.award("epona_shot", hit.frame);
  }

  sample(frame: number, map: string): void {
    const { host } = this, game = state();
    if (!host.live()) return;
    if (map === FINAL_MAP && this.wants("no_map_story")) {
      const now = host.known(FINAL_VICTORY), before = this.victory;
      this.victory = now;
      if (before === 0 && now === 1) {
        const clean = noGuides(flag => host.known(flag));
        log.info("HA final victory without a map or compass", clean);
        if (clean) host.award("no_map_story", frame);
      }
    }
    for (const rule of LAST_BLOWS) if (rule.map === map && this.wants(rule.id)
        && this.blows.get(rule.id)?.sample(host.known(rule.victory))) host.award(rule.id, frame);
    for (const { id, map: place } of VOLLEYS) if (place === map && this.wants(id)) this.volley(id, frame);
    if (game.mode !== "play" && game.mode !== "movie") return;
    if (frame % 10) return;
    if (this.steps && this.wants("steps_10000")) {
      const me = game.mode === "play" && has("player.actor") ? player.actor() : null;
      const steps = this.walk.sample(me?.position, me?.onGround === true);
      if (steps && this.steps.add(steps) >= 10000) { this.steps.save(); host.award("steps_10000", frame); }
    }
    if (this.wants("stalchildren_ten")) this.night.hour(game.timeOfDay);
    if (this.wants("link_bed") && this.bed.sample(frame, map.startsWith("KokiriForest") && host.known(HOME) === 1, game.timeOfDay, host.known(DEEP)))
      host.award("link_bed", frame);
    if (map.startsWith("GerudoFortress") && this.wants("gerudo_jailbreak") && this.cell.sample(host.known(CELL)) && game.mode === "play")
      host.award("gerudo_jailbreak", frame);
    if (this.wants("shield_burn") && has("game.flags.text")) {
      const carried = carriedShield() === "Weapon_Shield_Deku";
      if (this.shield.sample(host.known(SHIELD), host.known(SWORD), carried, game.mode === "play")) {
        const eaten = !has("actors.list") || actors.list({ file: LIKE_LIKE }).length > 0;
        log.info("HA Deku Shield lost", eaten ? "near a Like Like" : "to fire");
        if (!eaten) host.award("shield_burn", frame);
      }
    }
    if (this.wants("talon_dream")) this.talon(frame, map, game.mode === "movie");
  }

  private volley(id: Feat, frame: number): void {
    const volley = this.volleys.get(id);
    if (!volley) return;
    if (volley.sample(this.host.known(VOLLEYS.find(rule => rule.id === id)!.victory))) { this.host.award(id, frame); return; }
    if (this.host.known("PlayerStatus.Life") === 0) { volley.again(); return; }
    const me = this.balls.size && frame % 2 === 0 ? player.state()?.position : undefined;
    if (me) for (const [key, actor] of this.balls) {
      const at = actors.info(actor)?.position, kind = at && volley.fly(key, at, me, frame);
      if (kind) log.info("HA light ball returned by the", kind, "bottle", volley.bottle, "blade", volley.blade);
    }
  }

  private talon(frame: number, map: string, movie: boolean): void {
    const begins = movie && !this.talking;
    this.talking = movie;
    if (!begins || !this.host.mask() || !has("actors.list")) return;
    const file = map.startsWith("KakarikoVillage_Adult") ? TALON_BED : map === "HyruleField_Adult" ? TALON_RANCH : undefined;
    const me = player.state()?.position;
    if (!file || !me) return;
    const near = actors.list({ file }).some(({ position }) => !!position && Math.hypot(position.x - me.x, position.z - me.z) < 3);
    if (!near) return;
    const sleeping = file === TALON_BED ? this.host.known(TALON_AWAKE) === 0 : this.asleep;
    log.info("HA Talon spoken to with the Mask of Truth", file, "asleep", sleeping);
    if (sleeping) this.host.award("talon_dream", frame);
  }
}
