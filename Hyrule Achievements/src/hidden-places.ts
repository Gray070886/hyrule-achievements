// Places and people that the game keeps no list of: each is known by where it stands.
import type { Vec3 } from "longshot";

export const GROTTOS_ALL = "grottos_all";
export const GOSSIP_ALL = "gossip_all";
export const GROTTO_LEDGER = "collection_v1:grottos";
export const GOSSIP_LEDGER = "collection_v1:gossip_stones";
export const IN_GROTTO = "HidingHole_IsInPlayer";

type Spots = Readonly<Record<string, readonly (readonly [number, number, number])[]>>;
// Where each hole opens. Link falls straight down. The four holes of the Graveyard are graves.
const HOLES: Spots = {
  DeathMountainCrater: [[-50.8, 117.3, -0.2], [-17.4, 125, 52.6]],
  DeathMountainTrail: [[-13.4, 140.2, -6.8], [-1.6, 120.2, -26.1]],
  DesertColossus: [[-115.5, 94, -26.7]],
  GerudoFortress: [[33.2, 112.6, -67.8]],
  GerudoValley: [[-45.3, 101.1, -29], [11.5, 90.5, 36.5]],
  GoronCity: [[-42.2, 112.7, 29.3]],
  HyruleCastle: [[35.9, 117.3, -106.2]],
  HyruleField: [
    [-258.3, 140.9, 137.9], [-204.7, 137.6, 455.5], [-156.1, 144.2, 338.4], [-98, 146.5, 17.1],
    [-36.4, 150.7, 290.7], [-13.2, 149.7, 169.5], [39.9, 144.7, 342.3], [39.9, 148.3, 26.6],
    [163.3, 155.7, 27.4], [179.8, 156.6, 190.5],
  ],
  KakarikoVillage: [[-26.8, 100, 12.4], [-20, 102, 66]],
  KokiriForest: [[-51.9, 121.6, -62.8]],
  LostWood: [[3.8, 99.3, -47.5], [20.4, 100, -75.6], [27.8, 100, -28.3]],
  SacredForestMeadow: [[-4.2, 100, 1.9], [-1.6, 100, 51.2], [1.3, 114.4, -85.5]],
  ZoraDomain: [[17, 100.2, -18.3]],
  ZoraRiver: [[-78.1, 99.1, -16.8], [-15.7, 115.2, 14.8], [5.2, 114.2, -16.3]],
};
const STONES: Spots = {
  DeathMountainCrater: [[-21.9, 67.2, 62.5], [43.6, 132.3, 37.3]],
  DeathMountainTrail: [[-24.8, 63.9, -17.5], [6.7, 198.5, -122.3]],
  DesertColossus: [[-167.7, 95.7, 61]],
  DodongoCavern: [[24.8, 99.5, -36.5]],
  GerudoValley: [[-17.8, 48.7, -59.4]],
  GoronCity: [[-48.8, 113.7, -3.8], [32, 115.7, 9]],
  Graveyard: [[68.9, 108.5, -2.3]],
  HyruleCastle: [[-26.3, 119.6, -97], [21.4, 112.2, -35.5], [46.3, 96.7, -98.8]],
  HyruleField: [
    [-330.6, 131.2, 501.6], [-269.6, 120.2, 143.3], [-235.2, 131.3, 579.1], [-192.2, 131.4, 522.6],
    [51.7, 126, 339.7], [172.7, 137.8, 182.1],
  ],
  KakarikoVillage: [[-35.9, 79.3, 13.9], [-8, 83.2, 65]],
  KokiriForest: [[-118.4, 114.5, -16.3], [-49.2, 121.3, -58.9], [89.2, 114.6, -41.8], [91.1, 115.2, -54.4]],
  LostWood: [[-35.6, 95.2, 71.6]],
  Market: [[39.3, 103.2, -5.3], [39.4, 103, -9.6], [39.4, 103.1, -11.7], [39.4, 103.1, -7.3]],
  SacredForestMeadow: [[-16.6, 114.4, -85.4], [-16.3, 104.6, 18.7], [4.1, 104.5, 41], [11, 95.6, -78.9]],
  ZoraDomain: [[55.5, 114.5, 3.8]],
  ZoraFountain: [[21.5, 101.9, -53.1], [64.6, 102.8, 35.4]],
  ZoraRiver: [[-77.8, 82, -32.6], [-14.2, 74.5, 23.9], [12.4, 115.3, -32.1], [117.9, 112.1, -33.7]],
};
const ids = (spots: Spots): readonly string[] => Object.entries(spots).flatMap(([region, at]) => at.map(([x, y, z]) => `${region}:${x}:${y}:${z}`));
export const GROTTOS = ids(HOLES);
export const GOSSIP_STONES = ids(STONES);
function nearest(spots: Spots, map: string, distance: (spot: readonly [number, number, number]) => number, limit: number): string | undefined {
  const region = Object.keys(spots).find(name => map === name || map.startsWith(name + "_"));
  if (!region) return undefined;
  let best: string | undefined, least = limit;
  for (const spot of spots[region]) {
    const away = distance(spot);
    if (away <= least) { least = away; best = `${region}:${spot[0]}:${spot[1]}:${spot[2]}`; }
  }
  return best;
}
export const stoneAt = (map: string, at: Vec3): string | undefined =>
  nearest(STONES, map, ([x, y, z]) => Math.hypot(at.x - x, at.y - y, at.z - z), 1.2);
export const holeAt = (map: string, at: Vec3): string | undefined =>
  nearest(HOLES, map, ([x, , z]) => Math.hypot(at.x - x, at.z - z), 3);

// The game raises its flag while Link falls. A save made inside a grotto is no visit.
export class GrottoVisit {
  private inside?: boolean;
  reset(): void { this.inside = undefined; }
  sample(value: number | undefined, map: string, at: Vec3 | undefined): string | undefined {
    const was = this.inside;
    this.inside = value === undefined ? undefined : value === 1;
    return was === false && this.inside && at ? holeAt(map, at) : undefined;
  }
}
