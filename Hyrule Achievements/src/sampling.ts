import { inputs, type Rule, scoped, TOKEN_FLAG } from "./definitions.ts";

const ORDINARY_BATCH_SIZE = 12;

export function rotatingBatches(rules: readonly Rule[]): Rule[][] {
  // Collections that share a flag stay together. Each flag belongs to exactly
  // one rotating batch, and every collection sees all its inputs in one update.
  const groups: Set<string>[] = [];
  for (const rule of rules) {
    if (rule.kind !== "collection" || scoped(rule)) continue;
    const group = new Set(rule.flags);
    for (let i = groups.length - 1; i >= 0; --i) {
      if (![...groups[i]].some((flag) => group.has(flag))) continue;
      for (const flag of groups[i]) group.add(flag);
      groups.splice(i, 1);
    }
    groups.push(group);
  }

  const grouped = new Set(groups.flatMap((group) => [...group]));
  for (const rule of rules) {
    const flag = inputs(rule)[0];
    if (scoped(rule) || flag === TOKEN_FLAG || grouped.has(flag)) continue;
    groups.push(new Set([flag]));
    grouped.add(flag);
  }

  const batches: Set<string>[] = [];
  for (const group of groups) {
    const room = batches.find((batch) => batch.size + group.size <= ORDINARY_BATCH_SIZE);
    if (!room) batches.push(group);
    else for (const flag of group) room.add(flag);
  }
  return batches.map((batch) => rules.filter((rule) => !scoped(rule) && batch.has(inputs(rule)[0])));
}
