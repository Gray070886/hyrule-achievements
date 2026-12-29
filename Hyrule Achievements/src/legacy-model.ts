import { LEGACY_CATALOG } from "./legacy-catalog.ts";

export const CATEGORIES = [
  { id: "story", title: "The Hero's Journey", subtitle: "The deeds that shape destiny" },
  { id: "equipment", title: "The Hero's Arsenal", subtitle: "Tools of a legendary hero" },
  { id: "exploration", title: "Beyond the Horizon", subtitle: "Discover the wonders of Hyrule" },
  { id: "collectibles", title: "Treasures of Hyrule", subtitle: "Relics, riches and rare rewards" },
  { id: "challenges", title: "Trials of Courage", subtitle: "Prove your skill and resolve" },
] as const;
export type CategoryId = typeof CATEGORIES[number]["id"];
export interface CatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: CategoryId;
  readonly visibility: "visible" | "secret";
  readonly icon_key: string;
}
export interface LegacyEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly unlocked: boolean;
  readonly concealed: boolean;
  readonly iconKey: string | null;
}
export interface LegacyCategory {
  readonly id: CategoryId;
  readonly title: string;
  readonly subtitle: string;
  readonly entries: readonly LegacyEntry[];
  readonly unlocked: number;
  readonly total: number;
}
export interface LegacySnapshot {
  readonly categories: readonly LegacyCategory[];
  readonly unlocked: number;
  readonly total: number;
}

// `locked` is the existing engine's hydrated and successfully updated set.
// This model never reads inventory, writes storage or decides award eligibility.
export function legacySnapshot(implemented: ReadonlySet<string>, locked: ReadonlySet<string>,
    catalog: readonly CatalogEntry[] = LEGACY_CATALOG): LegacySnapshot {
  const known = new Set(catalog.map(row => row.id));
  if (known.size !== catalog.length || [...implemented].some(id => !known.has(id))) {
    throw new Error("Legacy catalog and registered achievements disagree");
  }
  const categories = CATEGORIES.map(category => {
    const entries = catalog.filter(row => row.category === category.id && implemented.has(row.id)).map(row => {
      const unlocked = !locked.has(row.id);
      const concealed = !unlocked && row.visibility === "secret";
      return { id: row.id, unlocked, concealed,
        name: concealed ? "Secret Achievement" : row.name,
        description: concealed ? "Discover the hidden deed to reveal this achievement." : row.description,
        iconKey: concealed ? null : row.icon_key };
    });
    return { ...category, entries, total: entries.length, unlocked: entries.filter(row => row.unlocked).length };
  });
  const total = categories.reduce((sum, row) => sum + row.total, 0);
  if (total !== implemented.size) throw new Error("Legacy category coverage disagrees with registry");
  return { categories, total, unlocked: categories.reduce((sum, row) => sum + row.unlocked, 0) };
}
