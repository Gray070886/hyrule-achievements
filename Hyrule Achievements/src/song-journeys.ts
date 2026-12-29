// Songs as the player really plays them: through the microphone, and as a way to travel.
import type { Song, Vec3 } from "longshot";

export const SONG_MICROPHONE = "song_microphone";
export const SONGS_MICROPHONE = "songs_microphone_all";
export const WARPS_ALL = "warps_all";
export const NAYRU_SHELTER = "nayru_shelter";
export const JOURNEY_AWARDS = [SONG_MICROPHONE, SONGS_MICROPHONE, WARPS_ALL, NAYRU_SHELTER] as const;
// What was done in earlier sessions, for the awards that take several songs.
export const MICROPHONE_LEDGER = "collection_v1:microphone_songs";
export const WARP_LEDGER = "collection_v1:warp_songs";

// The twelve songs of the game. The Scarecrow's tune is the player's own.
export const SONGS: readonly Song[] = ["zeldasLullaby", "eponasSong", "sariasSong", "sunsSong", "songOfTime", "songOfStorms",
  "minuetOfForest", "boleroOfFire", "serenadeOfWater", "nocturneOfShadow", "requiemOfSpirit", "preludeOfLight"];
// The stone each warp song leads to, where the game placed it.
const WARPS: Readonly<Partial<Record<Song, { map: string } & Vec3>>> = {
  minuetOfForest: { map: "SacredForestMeadow", x: -6.95, y: 114.44, z: -95.99 },
  boleroOfFire: { map: "DeathMountainCrater", x: 0.42, y: 111.42, z: -8.72 },
  serenadeOfWater: { map: "HyruleField", x: -202.29, y: 131.28, z: 509.83 },
  nocturneOfShadow: { map: "Graveyard", x: 64.65, y: 108.52, z: 2.49 },
  requiemOfSpirit: { map: "DesertColossus", x: -125.96, y: 93.91, z: 10.47 },
  preludeOfLight: { map: "Market", x: 84.75, y: 103.79, z: -34 },
};
export const WARP_SONGS = Object.keys(WARPS) as readonly Song[];
const NEAR = 12, LEAP = 20, PATIENCE = 3600, SETTLE = 300;
const far = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// A journey: the song, then a new map or a leap no hero can make, then Link in play beside the song's stone.
// A warp that is turned down, or a later walk to the same place, is none.
export class WarpJourney {
  private trip?: { song: Song; frame: number; moved: boolean; last?: Vec3; landed?: number };
  get active(): boolean { return this.trip !== undefined; }
  reset(): void { this.trip = undefined; }
  play(song: Song, frame: number): void { this.trip = WARPS[song] ? { song, frame, moved: false } : undefined; }
  loading(): void { if (this.trip) this.trip.moved = true; }
  sample(frame: number, map: string, mode: string, position: Vec3 | undefined): Song | undefined {
    const trip = this.trip;
    if (!trip || !position) return undefined;
    if (frame - trip.frame > PATIENCE || frame < trip.frame) { this.trip = undefined; return undefined; }
    if (trip.last && far(trip.last, position) > LEAP) trip.moved = true;
    trip.last = { x: position.x, y: position.y, z: position.z };
    if (!trip.moved || mode !== "play") return undefined;
    // The place can settle a little after play goes on.
    trip.landed ??= frame;
    const stone = WARPS[trip.song]!;
    const there = (map === stone.map || map.startsWith(stone.map + "_")) && far(position, stone) <= NEAR;
    if (there || frame - trip.landed > SETTLE) this.trip = undefined;
    return there ? trip.song : undefined;
  }
}
