// Unknown native state cannot authorize turning off an existing glow.
export function desiredGlow(native: boolean | null, cosmetic: boolean): number | null {
  return native === true || cosmetic ? 1 : native === false ? 0 : null;
}
export type Surface = { normal: string; golden: string; dark: string };
export const SHIELD: Surface = { normal: ":ShieldVisible", golden: ":GoldVisible", dark: ":ShieldDark" };
export const SWORD: Surface = { normal: ":SwordSteel", golden: ":SwordGold", dark: ":SwordDark" };
// Exactly one finish shows. The shop never sends both, but dark would win.
export function surfaceTargets(surface: Surface, gold: boolean, dark: boolean): [string, boolean][] {
  return [[surface.dark, dark], [surface.golden, gold && !dark], [surface.normal, !gold && !dark]];
}
// The game hides the built-in Kokiri tunic under the Goron and Zora tunics. Follow it: show neither surface then.
export function kokiriWorn(armor: string | null): boolean | null {
  return armor === null ? null : !/Goron|Zora/.test(armor);
}
// Iron and Hover Boots cover the boots only while worn. The D-pad can name a pair that is not on.
export function bootsBare(name: string | null, active: number | null): boolean | null {
  if (name === null || active === null) return null;
  return !(active !== 0 && /Boot/.test(name));
}
export function handsBare(name: string | null): boolean | null {
  return name === null ? null : !/Adult_Gauntlet/.test(name);
}
// In the Hall of Memories Link's own things stay behind, yet the game still names the tunic, boots and gauntlets he
// wore before. Only a trial (count above 0) gives him things to wear there, and it empties the stock of all others.
// Whatever cannot be read leaves the name as it is.
export function reallyWorn(name: string | null, read: (flag: string) => number | null): string | null {
  if (!name || !/Goron|Zora|Boot|Gauntlet/.test(name)) return name;
  if (read("Sequence_IsDisablePouchSyncEquipment") === 1 && read("DreamWorld_BossRushBossCount") === 0) return "";
  return read(`PouchData.${name}.StockNum`) === 0 ? "" : name;
}
// The Kokiri tunic in every colour. Each has a switch for adult Link, one for the equipment screen and one for young Link.
export const TUNICS = ["Green", "Gold", "Sheikah", "Gerudo"] as const;
export type Tunic = typeof TUNICS[number];
export type Link = { tunic: Tunic; dark: boolean; outfit: boolean | null; boots: boolean | null; gloves: boolean | null };
// What each switch should be. A part covered by other equipment shows neither version, exactly like the game.
// Unknown equipment leaves that group's switches alone.
// Young Link has one tunic, so the choice alone decides. Masks may hide parts of him, so his other parts belong
// to the game: YoungPlain only brings them back for a moment after the dark look comes off.
export function youngTargets(tunic: Tunic, dark: boolean, restoring: boolean): [string, boolean][] {
  return [[":YoungDark", dark], [":YoungPlain", restoring && !dark],
    ...TUNICS.map((name): [string, boolean] => [":Young" + name, !dark && name === tunic])];
}
export function linkTargets({ tunic, dark, outfit, boots, gloves }: Link): [string, boolean][] {
  // Dark Link looks the same over every tunic, so his clothes ignore which one is worn.
  // The Menu switches hold the choice alone: nothing can be written while the equipment screen is open,
  // so the Link shown there checks the worn tunic himself.
  const targets: [string, boolean][] = [[":DarkBody", dark], [":DarkOutfit", dark], [":BodyPlain", !dark], [":GauntletPlain", !dark],
    ...TUNICS.map((name): [string, boolean] => [":Menu" + name, !dark && name === tunic])];
  if (dark || outfit !== null) targets.push(...TUNICS.map((name): [string, boolean] => [":Tunic" + name, !dark && name === tunic && outfit === true]),
    [":OutfitPlain", !dark && outfit === true]);
  if (boots !== null) targets.push([":DarkBoots", boots && dark], [":BootsPlain", boots && !dark]);
  // Gauntlets cannot be taken off, so Dark Link hides them and shows his own dark gloves instead.
  targets.push([":DarkGloves", dark]);
  if (dark || gloves !== null) targets.push([":GlovesPlain", !dark && gloves === true]);
  return targets;
}
// Only real changes, with everything appearing before anything disappears.
export function linkWrites(targets: readonly [string, boolean][], read: (name: string) => number): [string, number][] {
  const changes = targets.map(([name, on]): [string, number] => [name, on ? 1 : 0]).filter(([name, value]) => read(name) !== value);
  return [...changes.filter(([, value]) => value === 1), ...changes.filter(([, value]) => value === 0)];
}

/** What is left after the whole bill, or null when it cannot be paid in full. */
export const afterPayment = (balance: unknown, due: number): number | null =>
  typeof balance === "number" && Number.isInteger(balance) && balance >= due ? balance - due : null;
