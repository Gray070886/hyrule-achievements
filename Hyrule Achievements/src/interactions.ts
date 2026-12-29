// Small secrets that leave no saved prize: each needs its cause and its effect, close together.
import type { Vec3 } from "longshot";

export const TEKTITE_FLIP = "tektite_flip";
export const SIGN_REPAIR = "repair_sign";
export const GOSSIP_STRETCH = "gossip_stretch";
export const CUCCO_WELL = "cucco_well";
export const RAIN_SPROUT = "rain_sprout";
export const MIND_READER = "mind_reader";
export const MASK_GRAVEKEEPER = "mask_gravekeeper";
export const DAYBREAK_WEB = "daybreak_web";
export const RUTO_CARRY = "ruto_carry";
export const INTERACTIONS = [TEKTITE_FLIP, SIGN_REPAIR, GOSSIP_STRETCH, CUCCO_WELL, RAIN_SPROUT, MIND_READER, MASK_GRAVEKEEPER, DAYBREAK_WEB, RUTO_CARRY] as const;

// The Hammer's own reaction, which no other blow causes.
export const TEKTITE_OVER = "HammerStun_St";
export const TEKTITES = [
  { file: "Enemy_Tektite_Red", maps: ["DeathMountainTrail_Adult", "DeathMountainTrail_Child", "HyruleField_Adult"] },
  { file: "Enemy_Tektite_Blue", maps: [
    "HyruleField_Adult", "HyruleField_Child", "WaterTemple", "ZoraFountain_Adult",
    "ZoraRiver_Child"] },
] as const;

// The only sign whose state the game keeps: it stands at Kakariko's mountain gate.
export const SIGN_BROKEN = "Kakariko_Sighboard_Break_01";
export class SignRepair {
  private song?: number;
  private broken?: boolean;
  reset(): void { this.song = undefined; this.broken = undefined; }
  play(song: string, frame: number): void { this.song = song === "zeldasLullaby" ? frame : undefined; }
  sample(frame: number, value: number | undefined): boolean {
    const was = this.broken;
    this.broken = value === undefined ? undefined : value === 1;
    return was === true && value === 0 && this.song !== undefined && frame >= this.song && frame - this.song <= 1800;
  }
}

// Din's Fire spreads, and right after it the stone reacts.
export const DINS_FIRE = "ExpandFireField";
export class FireReaction {
  private fire?: number;
  reset(): void { this.fire = undefined; }
  burn(frame: number): void { this.fire = frame; }
  spin(frame: number): boolean { return this.fire !== undefined && frame >= this.fire && frame - this.fire <= 90; }
}

const WELL = { x: -25.02, z: 44.21 }, MOUTH = 3, BELOW = 97;
export const inWell = (at: Vec3): boolean => Math.hypot(at.x - WELL.x, at.z - WELL.z) <= MOUTH && at.y < BELOW;
export class WellThrow<Bird> {
  private bird?: { actor: Bird; frame: number };
  get active(): boolean { return this.bird !== undefined; }
  reset(): void { this.bird = undefined; }
  thrown(actor: Bird, file: string, map: string, frame: number): void {
    if (file.startsWith("Animal_Cucco") && map.startsWith("KakarikoVillage")) this.bird = { actor, frame };
  }
  sample(frame: number, where: (actor: Bird) => Vec3 | null | undefined): boolean {
    if (!this.bird) return false;
    const at = where(this.bird.actor);
    if (!at || frame - this.bird.frame > 600) { this.bird = undefined; return false; }
    if (!inWell(at)) return false;
    this.bird = undefined;
    return true;
  }
}

// The sprout dances once the Song of Storms has been played beside it.
export const SPROUT = "Obj_Plant_MagicBeanBud_A_01";
export class SproutRain {
  private storm?: number;
  reset(): void { this.storm = undefined; }
  play(song: string, frame: number): void { this.storm = song === "songOfStorms" ? frame : undefined; }
  dance(name: string, frame: number): boolean { return name === "Demo" && this.storm !== undefined && frame >= this.storm && frame - this.storm <= 900; }
}

// Only thoughts laid bare by the Mask of Truth are spoken as a monologue, by people and Gossip Stones alike.
export const MASK_TRUTH = "Armor_Child_Mask_Truth";
export const THOUGHT = "TalkMonolog";
export const DAMPE = "Npc_Hylia_Dampe_001";
export const DAMPE_READY = "GraveYard_Hylia_Dampe_001_WorkPlace_Arrival";
export const DAMPE_TOUR = "GraveYard_DiggingHoleTour_Start";
export const isMask = (armor: string): boolean => armor.startsWith("Armor_Child_Mask_");
// Before his digging tour begins, Dampe first speaks of the mask on Link's face.
export const dampeSpeaks = (name: string, mask: string, ready: number | undefined, tour: number | undefined): boolean =>
  (name === "Talk" || name === THOUGHT) && isMask(mask) && ready === 1 && tour !== 1;

// Gold Skulltulas of the night keep to their webs by day. The Sun's Song brings the dusk, and one comes out.
export const SKULLTULA = "Enemy_Skulltula_Gold";
export class WebSong {
  private song?: number;
  reset(): void { this.song = undefined; }
  play(song: string, frame: number): void { this.song = song === "sunsSong" ? frame : undefined; }
  appears(name: string, frame: number, metres: number): boolean {
    return name === "Appear_Night" && metres <= 15 && this.song !== undefined && frame >= this.song && frame - this.song <= 900;
  }
}

// Ruto in Link's arms: the room must change before she leaves them.
export const RUTO = "Npc_Zora_Ruto_Child_001";
export const JABU = "InsideJabuJabuBelly";
export const ROOM = "DungeonRoom";
export class RutoCarry {
  private held = false;
  private room?: number;
  get active(): boolean { return this.held; }
  reset(): void { this.held = false; this.room = undefined; }
  lift(): void { this.held = true; this.room = undefined; }
  sample(map: string, room: number | undefined): boolean {
    if (!this.held) return false;
    if (map !== JABU) { this.reset(); return false; }
    if (room === undefined) return false;
    if (this.room === undefined) this.room = room;
    return room !== this.room;
  }
}
