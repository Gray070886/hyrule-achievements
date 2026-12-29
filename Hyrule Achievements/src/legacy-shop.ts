import type { Theme } from "./legacy-theme.ts";
import { OFFERS, offerNeed, refusal, type Wallet } from "./legacy-economy.ts";
import { Box, Icon, Image, Pressable, Scroll, Text, h, useState, type Color, type StyleDef, type UiNode } from "longshot/ui";

// One row per cosmetic. Each owns its storage key and companion event, so new
// items never touch another item's saved choice. Selection stays local.
// Rows that share a group cannot be worn together: equipping one removes the other.
export type Cosmetic = { id: string; title: string; target: string; lore: string; key: string; finish: string; event: string; group?: string };
export const COSMETICS: readonly Cosmetic[] = [
  { id: "glow", title: "Sword glow", target: "Master Sword",
    lore: "The blade of evil's bane, wreathed in sacred blue light. The old sages say it burns brightest when darkness draws near.",
    key: "legacy.cosmetic.blade", finish: "glow", event: "bladeFinish" },
  { id: "gold-sword", title: "Golden sword", target: "Master Sword",
    lore: "Bathed in the golden light of the Sacred Realm. A blade worthy of the one who bears the Triforce of Courage.",
    key: "legacy.cosmetic.sword", finish: "gold", event: "swordFinish", group: "sword" },
  { id: "dark-sword", title: "Dark sword", target: "Master Sword",
    lore: "Drained of all color by the still waters of the Water Temple. It remembers the shadow that once wielded it.",
    key: "legacy.cosmetic.sword-dark", finish: "dark", event: "darkSwordFinish", group: "sword" },
  { id: "gold-shield", title: "Golden shield", target: "Hylian Shield",
    lore: "The crest of Hyrule, cast in royal gold. Only the most loyal knights of the Royal Family were ever granted its like.",
    key: "legacy.cosmetic.shield", finish: "gold", event: "shieldFinish", group: "shield" },
  { id: "dark-shield", title: "Dark shield", target: "Hylian Shield",
    lore: "A Hylian Shield long lost in the mists of the Shadow Temple. The crimson bird still keeps its silent watch.",
    key: "legacy.cosmetic.shield-dark", finish: "dark", event: "darkShieldFinish", group: "shield" },
  { id: "gold-tunic", title: "Golden tunic", target: "Kokiri Tunic",
    lore: "Woven from threads of gold, some say by the Great Fairies themselves. It shimmers with every step you take.",
    key: "legacy.cosmetic.tunic", finish: "gold", event: "tunicFinish", group: "outfit" },
  { id: "sheikah-tunic", title: "Sheikah Tunic", target: "Kokiri Tunic",
    lore: "Dyed in the deep violet of dusk over Kakariko. The Sheikah wore such cloth to guard the Royal Family from the shadows.",
    key: "legacy.cosmetic.tunic-sheikah", finish: "sheikah", event: "sheikahFinish", group: "outfit" },
  { id: "gerudo-tunic", title: "Gerudo Tunic", target: "Kokiri Tunic",
    lore: "Colored by desert sand and the setting sun. A rare mark of respect from the proud thieves of Gerudo Valley.",
    key: "legacy.cosmetic.tunic-gerudo", finish: "gerudo", event: "gerudoFinish", group: "outfit" },
  { id: "dark-link", title: "Dark Link", target: "All tunics",
    lore: "Your own reflection, risen from the depths of the Water Temple. Red eyes, no voice, and it knows your every move.",
    key: "legacy.cosmetic.look", finish: "dark", event: "lookFinish", group: "outfit" },
];
// Other equipped rows that must come off when this one goes on.
export function displaced(index: number, equipped: readonly boolean[]): number[] {
  const group = COSMETICS[index].group;
  return group === undefined ? [] : COSMETICS.flatMap((row, i) => i !== index && row.group === group && equipped[i] ? [i] : []);
}
// Null means unfamiliar data: keep it and disable writing for that item only.
export function readCosmetic(value: unknown, finish: string): boolean | null {
  if (value === null || value === undefined) return false;
  if (typeof value !== "object" || Array.isArray(value) || !("version" in value) || value.version !== 1
      || !("finish" in value) || value.finish !== finish || Object.keys(value).length !== 2) return null;
  return true;
}
export type ShopAction = "focus" | "equip";
// `asked`: the row whose price was confirmed once. A second press buys it.
export type ShopState = { selected: number; equipped: readonly boolean[]; note?: string; asked?: number };
export const newShop = (): ShopState => ({ selected: 0, equipped: COSMETICS.map(() => false) });

// The native scroll bar floats over the Scroll's right edge and has no off switch.
// Let the Scroll reach past a clipped window and give the rows that space back.
const SCROLL_OVERHANG = 40;
const flat = { borderColor: "transparent", boxShadow: null } as const;
const shade = (color: string) => color as Color;
export type Skin = (name: string, style: StyleDef, fit?: "fill" | "contain" | "cover", paint?: StyleDef) => UiNode;
export const gem = (size: number): UiNode => h(Image, { src: "assets/legacy/skin/gem_b01.png", fit: "contain", style: { size, flexShrink: 0 } });
type Props = { shop: ShopState; wallet: Wallet; theme: Theme; skin: Skin; studio: boolean;
  titlePlaque: (geometry: StyleDef, height: number, triangles: boolean, opacity: number) => UiNode;
  previewFrame: (geometry: StyleDef, opacity: number) => UiNode; turn: StyleDef; pictureIn: StyleDef;
  change: (next: ShopState, action: ShopAction) => void; focused: (key: string) => void };
export function Shop({ shop, wallet, theme, skin, titlePlaque, previewFrame, turn, pictureIn, studio, change, focused }: Props): UiNode {
  const item = COSMETICS[shop.selected];
  const label = (value: string, fontSize: number, color = "#f6f2dc", x = 0, y = 0, style: StyleDef = {}) =>
    h(Text, { style: { fontSize, color: shade(color), textAlign: "center", flexShrink: 0, translate: { x, y }, ...style } }, value);
  const around = (x: number, y: number): StyleDef => ({ inset: { left: x, right: x, top: y, bottom: y } });
  const layer = (name: string, x: number, y: number, opacity: number) =>
    opacity > 0 ? [skin(name, around(x, y), "fill", { opacity: opacity / 100 })] : [];
  const worn = shop.equipped.filter(Boolean).length;
  // The picture before stays underneath until the new one has loaded, so moving
  // through the list never flashes an empty frame. At most two are kept.
  const [pictures] = useState(() => ({ shown: [] as string[] }));
  if (pictures.shown[pictures.shown.length - 1] !== item.id) pictures.shown = [...pictures.shown.filter(id => id !== item.id), item.id].slice(-2);
  // The runtime refuses negative percentages, so zoom grows the picture in pixels.
  // "cover" keeps its proportions whatever the panel measures.
  const zoom = (theme.shopImageSize - 100) / 200;
  const spill = around(zoom ? -Math.round(1200 * zoom) : 0, zoom ? -Math.round(700 * zoom) : 0);
  // A Studio edit rebuilds the shop instead of patching nested native insets.
  const layout = Object.entries(theme).filter(([id]) => id.startsWith("shop")).map(([, value]) => value).join(":");
  const amount = (kind: "gem" | "rupee", value: string, size: number, fontSize: number, color: string) =>
    h(Box, { style: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 0 } },
      kind === "gem" ? gem(size) : h(Icon, { name: "rupee", tint: shade("#6fcf7f"), style: { size, flexShrink: 0 } }), label(value, fontSize, color));
  const price = (cosmetic: Cosmetic) => {
    const offer = OFFERS[cosmetic.id], need = offerNeed(cosmetic.id, wallet.unlocked);
    const tint = (enough: boolean) => enough && need.met === need.total ? "#f6f2dc" : "#9a907c";
    return h(Box, { style: { flexDirection: "row", alignItems: "center", gap: 14, flexShrink: 0, translate: { x: theme.shopPriceX, y: theme.shopPriceY } } },
      ...(need.met < need.total ? [h(Icon, { name: "lock", tint: shade("#c9b99b"), style: { size: theme.shopPriceIcon, flexShrink: 0 } })] : []),
      h(Box, { style: { flexDirection: "column", alignItems: "start", gap: 2, flexShrink: 0 } },
        amount("gem", String(offer.gems), theme.shopPriceIcon, theme.shopPriceFont, tint(wallet.gems >= offer.gems)),
        amount("rupee", String(offer.rupees), theme.shopPriceIcon, theme.shopPriceFont, tint((wallet.rupees ?? 0) >= offer.rupees))));
  };
  const owned = (id: string) => wallet.owned.includes(id);
  const need = offerNeed(item.id, wallet.unlocked);
  const row = (cosmetic: Cosmetic, i: number) => {
    const key = "shop:" + cosmetic.id;
    const selected = i === shop.selected, equipped = shop.equipped[i];
    // Each scrolled child carries its own breathing room, so the glow is not cut.
    return h(Box, { key, style: { flexDirection: "column", alignItems: "stretch", flexShrink: 0, overflow: "visible",
      padding: { left: theme.shopListPadX, right: theme.shopListPadX + SCROLL_OVERHANG,
        top: i === 0 ? 14 : theme.shopRowGap / 2, bottom: i === COSMETICS.length - 1 ? 14 : theme.shopRowGap / 2 } } },
      h(Pressable, { label: cosmetic.title, focusKey: key, selected, autoFocus: selected && !studio,
        style: { position: "relative", size: { width: "100%", height: theme.shopRowHeight }, minSize: 0, flexShrink: 0,
          flexDirection: "row", alignItems: "center", justifyContent: "spaceBetween", gap: 16,
          padding: { left: theme.shopRowPadX, right: theme.shopRowPadX, top: 0, bottom: 0 },
          border: 0, background: "transparent", overflow: "visible", ...flat, hover: flat, press: flat, selected: flat, focus: flat },
        onFocus: () => {
          focused(key);
          if (!selected) change({ ...shop, selected: i }, "focus");
        },
        onPress: () => change({ ...shop, selected: i }, "equip") },
        ...layer("shop_row_b01", theme.shopRowInsetX, theme.shopRowInsetY, theme.shopRowOpacity),
        // Always mounted: a glow that loads on each move shows a dark box for a frame.
        ...(theme.shopGlowOpacity > 0 ? [skin("shop_row_glow_b01", around(theme.shopGlowInsetX - theme.shopGlowSize, theme.shopGlowInsetY - theme.shopGlowSize),
          "fill", { opacity: selected ? theme.shopGlowOpacity / 100 : 0 })] : []),
        h(Box, { style: { flexDirection: "column", alignItems: "start", gap: theme.shopRowTextGap,
          translate: { x: theme.shopRowTitleX, y: theme.shopRowTitleY } } },
          label(cosmetic.title, theme.shopRowTitle), label(cosmetic.target, theme.shopRowTarget, "#c9b99b")),
        !owned(cosmetic.id) ? price(cosmetic) : label(equipped ? "Equipped" : "Equip", theme.shopRowStatus, equipped ? "#e6c780" : "#c9b99b", theme.shopRowStatusX, theme.shopRowStatusY)));
  };
  return h(Box, { key: `shop:${layout}`, style: { flexGrow: 1, minSize: 0, flexDirection: "row", gap: theme.shopPanelGap, overflow: "visible", ...turn } },
    h(Box, { style: { position: "relative", flexDirection: "column", alignItems: "stretch", flexBasis: `${theme.shopListWidth}%`, flexShrink: 0, minSize: 0,
      gap: theme.shopListGap, padding: { left: 0, right: 0, top: theme.shopListPadTop, bottom: theme.shopListPadBottom } } },
      ...layer("shop_list_b01", theme.shopListInsetX, theme.shopListInsetY, theme.shopListOpacity),
      label("Cosmetics", theme.shopHeadingFont, "#e6c780", theme.shopHeadingX, theme.shopHeadingY),
      h(Box, { style: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 36, flexShrink: 0,
        translate: { x: theme.shopWalletX, y: theme.shopWalletY } } },
        amount("gem", String(wallet.gems), theme.shopWalletIcon, theme.shopWalletFont, "#f6f2dc"),
        amount("rupee", wallet.rupees === null ? "-" : String(wallet.rupees), theme.shopWalletIcon, theme.shopWalletFont, "#f6f2dc")),
      h(Box, { style: { position: "relative", flexGrow: 1, flexBasis: 0, minSize: 0, overflow: "hidden" } },
        h(Box, { style: { position: "absolute", minSize: 0, flexDirection: "column",
          inset: { left: 0, right: -SCROLL_OVERHANG, top: 0, bottom: 0 } } },
          h(Scroll, { axis: "block", style: { flexDirection: "column", flexGrow: 1, minSize: 0 } }, ...COSMETICS.map(row)))),
      label(`Equipped  ·  ${worn}`, theme.shopCountFont, "#c9b99b", theme.shopCountX, theme.shopCountY)),
    h(Box, { style: { position: "relative", flexDirection: "column", alignItems: "center", flexGrow: 1, flexBasis: 0, minSize: 0,
      justifyContent: "end", gap: theme.shopLoreGap, padding: { left: 24, right: 24, top: 24, bottom: theme.shopPreviewPadBottom } } },
      // Picture, shade and frame fill the panel; the rails cover the picture's edge.
      h(Box, { inert: true, style: { position: "absolute", minSize: 0, overflow: "hidden", background: "#0e0804", ...around(theme.shopArtInsetX, theme.shopArtInsetY) } },
        ...pictures.shown.map(id => h(Box, { key: id, inert: true, style: { position: "absolute", inset: 0, minSize: 0 } },
          skin(`shop_art_${id.replace("-", "_")}_b01`, { ...spill, translate: { x: theme.shopImageX, y: theme.shopImageY } }, "cover", pictureIn))),
        ...(theme.shopShadeOpacity > 0 ? [skin("shop_preview_shade_b01", { inset: { left: 0, right: 0, top: `${100 - theme.shopShadeHeight}%`, bottom: 0 } },
          "fill", { opacity: theme.shopShadeOpacity / 100 })] : [])),
      ...(theme.shopPreviewOpacity > 0 ? [previewFrame(around(theme.shopPreviewInsetX, theme.shopPreviewInsetY), theme.shopPreviewOpacity)] : []),
      h(Box, { style: { position: "relative", size: { width: theme.shopNameWidth, height: theme.shopNameHeight }, flexShrink: 0,
        alignItems: "center", justifyContent: "center", translate: { x: theme.shopNameX, y: theme.shopNameY } } },
        ...(theme.shopNameOpacity > 0 ? [titlePlaque({ inset: 0 }, theme.shopNameHeight, theme.shopNameGems === 1, theme.shopNameOpacity)] : []),
        label(item.title, theme.shopNameFont, "#f6f2dc", theme.shopNameTextX, theme.shopNameTextY, { fontWeight: "bold" })),
      label(item.lore, theme.shopLoreFont, "#eadfc6", theme.shopLoreX, theme.shopLoreY, { size: { width: theme.shopLoreWidth }, lineHeight: 1.3 }),
      ...(!owned(item.id) ? [label(need.total === 1 ? need.label : `${need.label}  ·  ${need.met} / ${need.total}`, theme.shopNeedFont,
        need.met === need.total ? "#8fd694" : "#e6a497", theme.shopNeedX, theme.shopNeedY)] : []),
      // Only real messages, such as a choice that could not be saved.
      ...(shop.note ? [label(shop.note, theme.shopNoteFont, "#e6c780", theme.shopNoteX, theme.shopNoteY)] : [])));
}
