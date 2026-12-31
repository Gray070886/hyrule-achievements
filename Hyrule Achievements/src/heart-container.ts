import { has } from "longshot";
import { read } from "longshot/content";
import { flags } from "longshot/game";
import log from "longshot/log";

export const HEART_DUNGEONS = new Set([
  "InsideTheDekuTree", "DodongoCavern", "InsideJabuJabuBelly", "ForestTemple",
  "FireTemple", "WaterTemple", "ShadowTemple", "SpiritTemple",
]);

const CONTAINER = "Obj_Heart_Container";
type Placement = { id: string; actor: string; layer: string; file: string };

export function containerId(map: string, rows: readonly Placement[] | null): string | undefined {
  if (!rows || rows.length !== 1) return undefined;
  const [row] = rows;
  if (row.actor === CONTAINER && row.layer === "static"
      && row.file === `Banc/${map}/${map}_Static.bcett.byml.zs`
      && /^[a-f0-9]{16}$/.test(row.id)) return row.id;
}

export function containerReader(): ((map: string) => number | undefined) | undefined {
  if (!has("content.read.placements") || !has("game.flags.placement")) return undefined;
  const requested = new Set<string>();
  const ids = new Map<string, string>();
  const refused = new Set<string>();

  async function resolve(map: string): Promise<void> {
    try {
      const id = containerId(map, await read.placements(map, { actor: CONTAINER }));
      if (id) {
        ids.set(map, id);
        log.info("HA Heart Container placement ready", map, id);
      } else log.warn("HA Heart Container placement unavailable", map);
    } catch (error) {
      log.warn("HA Heart Container placement lookup failed", map, String(error));
    }
  }

  return (map) => {
    if (refused.has(map)) return undefined;
    const id = ids.get(map);
    if (id) {
      try {
        const taken = flags.placement(id);
        return taken === null ? undefined : Number(taken);
      } catch (error) {
        refused.add(map);
        log.warn("HA Heart Container placement read refused", map, String(error));
        return undefined;
      }
    }
    if (!requested.has(map)) {
      requested.add(map);
      void resolve(map);
    }
    return undefined;
  };
}
