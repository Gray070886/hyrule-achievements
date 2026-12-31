import type { Store } from "longshot";

// Keep version 1 per ID. Existing records remain valid beside newly added keys.
export function readUnlock(store: Pick<Store, "get">, id: string): boolean {
  const record = store.get(id);
  if (record === null) return false;
  if (typeof record === "object" && !Array.isArray(record)
      && "version" in record && record.version === 1
      && "unlocked" in record && record.unlocked === true) return true;
  throw new Error("Unrecognized unlock record for " + id + ". Existing progress was preserved.");
}

export function queueUnlock(store: Pick<Store, "set">, id: string): void {
  store.set(id, { version: 1, unlocked: true });
}

// Reusable global distinct-collection persistence. No write for a duplicate;
// save the identity before evaluating any dependent achievement threshold.
export class DistinctLedger {
  private readonly ids = new Set<string>();
  private readonly allowed: Set<string>;
  constructor(private readonly store: Pick<Store, "get" | "set">, private readonly key: string, allowed: readonly string[]) {
    this.allowed = new Set(allowed);
    const value = store.get(key);
    if (value === null) return;
    if (typeof value !== "object" || Array.isArray(value) || !("version" in value) || value.version !== 1
        || !("ids" in value) || !Array.isArray(value.ids)
        || !value.ids.every(id => typeof id === "string" && this.allowed.has(id))) {
      throw new Error("Unrecognized collection record for " + key + ". Existing progress was preserved.");
    }
    for (const id of value.ids) this.ids.add(id as string);
  }
  get size(): number { return this.ids.size; }
  has(id: string): boolean { return this.ids.has(id); }
  record(id: string): boolean {
    if (!this.allowed.has(id) || this.ids.has(id)) return false;
    this.store.set(this.key,{version:1,ids:[...this.ids,id].sort()});
    this.ids.add(id);
    return true;
  }
}

// A number that only grows. It is written every `every` units, so a long walk is not a write a second.
export class StoredCount {
  private count = 0;
  private written = 0;
  constructor(private readonly store: Pick<Store, "get" | "set">, private readonly key: string, private readonly every: number) {
    const value = store.get(key);
    if (value === null) return;
    if (typeof value !== "object" || Array.isArray(value) || !("version" in value) || value.version !== 1
        || !("count" in value) || typeof value.count !== "number" || !Number.isInteger(value.count) || value.count < 0) {
      throw new Error("Unrecognized count for " + key + ". Existing progress was preserved.");
    }
    this.count = this.written = value.count;
  }
  get value(): number { return this.count; }
  add(units: number): number {
    this.count += units;
    if (this.count - this.written >= this.every) this.save();
    return this.count;
  }
  save(): void {
    if (this.count === this.written) return;
    this.store.set(this.key, { version: 1, count: this.count });
    this.written = this.count;
  }
}
