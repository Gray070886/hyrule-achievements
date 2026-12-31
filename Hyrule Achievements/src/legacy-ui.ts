import { has, type Action, type GamePause, type PauseMenuButton, type Subscription } from "longshot";
import { flags, pauseMenu, state, pause as pauseGame, paused as pauseChanged, update } from "longshot/game";
import { has as permissionHas, changed as permissionChanged } from "longshot/permissions";
import { action, pad } from "longshot/input";
import log from "longshot/log";
import { global, save } from "longshot/storage";
import { effectiveTheme, editTheme, readTheme, themeDocument, FIELDS, GROUPS, groupFields, THEME_KEY, STUDIO_ENABLED, STUDIO_SHORTCUT, type Theme, type ThemeId, type Overrides } from "./legacy-theme.ts";
import { after, every } from "longshot/time";
import { Box, Text, Icon, Image, Pressable, Scroll, Window, ButtonPrompt, Fragment, h, mount, memo, useState,
  type Color, type IconName, type Mounted, type StyleDef, type UiNode } from "longshot/ui";
import { legacySnapshot, type LegacyCategory, type LegacyEntry, type LegacySnapshot } from "./legacy-model.ts";
import { LEGACY_CATALOG } from "./legacy-catalog.ts";
import { requestAchievementReset } from "./achievement-reset.ts";
import { event as modEvent, emit, running } from "longshot/mods";
import { get as setting } from "longshot/settings";
import { addBill, dreamWallet, gemValue, makeWallet, OFFERS, openBill, payBill, type Purchases, PURCHASES, readPurchases, refusal, saveKey, type Wallet, writePurchases } from "./legacy-economy.ts";
import { Shop, displaced, gem, newShop, readCosmetic, COSMETICS, type ShopAction, type ShopState } from "./legacy-shop.ts";
import { makeLegacyAudio } from "./legacy-audio.ts";
import { chordHeld, readChord, type Chord } from "./menu-button.ts";

// Modular owner-approved Batch 01 artwork; no fabricated game tabs.
const INK = "#f6f2dc";
const GOLD = "#ac8c52";
const DARK = "#211910";
const PANEL = "#39291b";
const FOCUS = "#eef3ff";
const COLUMNS = 4;
// Native image textures are bounded by live decoded bytes and unique files.
// Scroll retains off-screen children: only paint one preceding and two following
// rows around the selected row. All cells and focus targets remain mounted.
const ART_ROWS_BEFORE = 1;
const ART_ROWS_AFTER = 2;
// Each Scroll child includes the glow's breathing room, even when scrolled exactly
// to that row. Reserve a separate right gutter for the native overlay scrollbar.
const ROW_EDGE = 20;
const SCROLL_GUTTER = 40;
const TOAST_SECONDS = 10;
const TOAST_EXIT_SECONDS = 0.28;
const toastMotion: StyleDef = {
  enter: { duration: 0.35, easing: "ease-out", opacity: 0, translate: { y: -36 } },
  exit: { duration: TOAST_EXIT_SECONDS, easing: "ease-in", opacity: 0, translate: { y: -24 } },
};
// The menu opens hidden for a moment, so its pictures are in place before the
// first visible frame. A window that goes stays painted while the next one arrives.
const LEAVE: StyleDef = { exit: { delay: 0.02, duration: 0.07, easing: "ease-in", opacity: 0 } };
const ENTER_OPEN: StyleDef = { enter: { delay: 0.12, duration: 0.2, easing: "ease-out", opacity: 0, scale: 0.985 } };
const ENTER_BACK: StyleDef = { enter: { duration: 0.1, easing: "ease-out", opacity: 0 } };
// The runtime gives no focus or clicks to controls that are fully transparent, so the
// returning page starts just above zero and Back never leaves the menu deaf.
const PAGE_BACK: StyleDef = { enter: { delay: 0.12, duration: 0.16, easing: "ease-out", opacity: 0.02 } };
const PAGE_TURN: StyleDef = { enter: { delay: 0.05, duration: 0.15, easing: "ease-out", opacity: 0 } };
const PICTURE_IN: StyleDef = { enter: { delay: 0.05, duration: 0.14, easing: "ease-out", opacity: 0 } };
// After nested Back the overview's own pictures wait for the closing window's:
// one mod may hold 16 MiB of decoded images, and both screens together exceed it.
const BACK_PICTURES_SECONDS = 0.1;
type Entrance = "open" | "back" | "still";
let picturesHeld = false;
const holdPictures = <T>(hold: boolean, build: () => T): T => {
  const before = picturesHeld;
  picturesHeld = hold;
  try { return build(); } finally { picturesHeld = before; }
};
// Longshot's own freeze ended at the title screen after 90 seconds. Renew it well before.
const PAUSE_RENEW_TICKS = 600; // of the 0.05 s watcher: 30 seconds
const SHORTCUT = "legacy_menu", OPEN_BUTTON = "legacy_open";
const TITLE = "The Hero's Legacy";
const symbols: Record<LegacyCategory["id"], IconName> = {
  story: "star", equipment: "sword", exploration: "map-pin", collectibles: "rupee", challenges: "shield",
};
const categoryIllustrations: Record<LegacyCategory["id"], string> = {
  story: "category_story_b03", equipment: "category_equipment_b03", exploration: "category_exploration_b03",
  collectibles: "category_collectibles_b03", challenges: "category_challenges_b03",
};
const focus = { borderColor: FOCUS, boxShadow: { color: "#b1caff", blur: 12, spread: 2 } } as const;
const button: StyleDef = { flexDirection: "column", background: PANEL, border: 3, borderColor: "#786044", padding: 12,
  alignItems: "center", justifyContent: "center", hover: { background: "#564229" }, focus,
  disabled: { opacity: 0.45 } };
const title: StyleDef = { fontSize: 46, fontWeight: "bold", textAlign: "center" };
const text = (value: string, style: StyleDef = {}): UiNode => h(Text, { style }, value);
const line = (theme: Theme): UiNode => h(Box, { style: { position: "relative", size: { width: "100%", height: theme.trimHeight }, flexShrink: 0 } },
  skin("trim_b01", { inset: 0 }));
const icon = (name: IconName, size: number, tint: Color): UiNode => h(Icon, { name, tint, style: { size } });
// Images ship in separately verified PNG packages. Inert absolute
// layers must not alter flex/grid layout, focus, scrolling or hit testing.
// Flat colors remain behind them; missing/corrupt PNG behavior is not yet qualified.
// Native 1375 rejected inset.left during live Studio style commits. Keep the
// existing decorative nodes if their inputs are unchanged, and recreate the
// inert wrapper when its geometry changes rather than patching nested insets.
// Interactive controls are not remounted by this mechanism.
type SkinProps = { name: string; geometry: string; fit: "fill" | "contain" | "cover"; paint: string };
const SkinLayer = memo(function SkinLayer({ name, geometry, fit, paint }: SkinProps): UiNode {
  return h(Box, { key: geometry, inert: true, style: { position: "absolute", ...JSON.parse(geometry) as StyleDef } },
    h(Image, { src: `assets/legacy/skin/${name}.png`, fit, style: { size: { width: "100%", height: "100%" }, ...JSON.parse(paint) as StyleDef } }));
}, (a, b) => a.name === b.name && a.geometry === b.geometry && a.fit === b.fit && a.paint === b.paint);
const skin = (name: string, style: StyleDef, fit: "fill" | "contain" | "cover" = "fill", paint: StyleDef = {}): UiNode =>
  picturesHeld ? null : h(SkinLayer, { key: `${name}:${JSON.stringify(style)}`, name, geometry: JSON.stringify(style), fit, paint: JSON.stringify(paint) });

// A frame with an open middle ships as four strips: only the rails cost image memory.
// Neighbours share `lap` rows of pixels, so rounding never opens a seam. Where a soft
// shadow crosses, the strips fade into each other there and add up to the original.
type Rails = { name: string; width: number; height: number; edge: number; lap: number };
const RailLayer = memo(function RailLayer({ geometry, rails, opacity }: { geometry: string; rails: string; opacity: number }): UiNode {
  const { name, width, height, edge, lap } = JSON.parse(rails) as Rails;
  const x = percent(1 - edge / width), y = percent(1 - edge / height), side = percent((edge - lap) / height);
  const strip = (part: string, inset: StyleDef["inset"]) => h(Box, { key: part, inert: true, style: { position: "absolute", minSize: 0, inset } },
    h(Image, { src: `assets/legacy/skin/${name}_${part}_b01.png`, fit: "fill", style: { size: { width: "100%", height: "100%" }, opacity } }));
  return h(Box, { key: geometry, inert: true, style: { position: "absolute", minSize: 0, ...JSON.parse(geometry) as StyleDef } },
    strip("left", { left: 0, right: x, top: side, bottom: side }), strip("right", { left: x, right: 0, top: side, bottom: side }),
    strip("top", { left: 0, right: 0, top: 0, bottom: y }), strip("bottom", { left: 0, right: 0, top: y, bottom: 0 }));
}, (a, b) => a.geometry === b.geometry && a.rails === b.rails && a.opacity === b.opacity);
const percent = (part: number) => `${Math.round(part * 100000) / 1000}%` as const;
const railFrame = (rails: Rails, style: StyleDef, opacity: number): UiNode => h(RailLayer,
  { key: `${rails.name}:${JSON.stringify(style)}`, geometry: JSON.stringify(style), rails: JSON.stringify(rails), opacity: opacity / 100 });
const OUTER_RAIL: Rails = { name: "outer_rail", width: 1360, height: 765, edge: 34, lap: 2 };
const PREVIEW_RAIL: Rails = { name: "shop_preview", width: 1400, height: 845, edge: 84, lap: 8 };
export const previewFrame = (style: StyleDef, opacity: number): UiNode => railFrame(PREVIEW_RAIL, style, opacity);

// Frames and title plaques are built from pieces at one fixed scale. Each half or
// quarter clips a long original from its own corner, so corners and gems keep their
// true shape at every window size; only the visible length of plain rail changes.
type Piece = { name: string; width: number; height: number; clip: StyleDef; place: StyleDef };
type PiecesProps = { geometry: string; parts: string; opacity: number };
const PieceLayer = memo(function PieceLayer({ geometry, parts, opacity }: PiecesProps): UiNode {
  return h(Box, { key: `${geometry}:${parts}`, inert: true, style: { position: "absolute", minSize: 0, ...JSON.parse(geometry) as StyleDef } },
    ...(JSON.parse(parts) as Piece[]).map(part => h(Box, { key: `${part.name}:${JSON.stringify(part.clip)}`, inert: true,
      style: { position: "absolute", minSize: 0, ...part.clip } },
      h(Box, { inert: true, style: { flexShrink: 0, minSize: { width: part.width, height: part.height }, size: { width: part.width, height: part.height }, ...part.place } },
        h(Image, { src: `assets/legacy/skin/${part.name}.png`, fit: "fill", style: { size: { width: "100%", height: "100%" }, opacity } })))));
}, (a, b) => a.geometry === b.geometry && a.parts === b.parts && a.opacity === b.opacity);
const pieces = (key: string, geometry: StyleDef, parts: Piece[], opacity: number): UiNode =>
  picturesHeld ? null : h(PieceLayer, { key, geometry: JSON.stringify(geometry), parts: JSON.stringify(parts), opacity });
const corner = (name: string, width: number, height: number, x: "left" | "right", y: "top" | "bottom" | null): Piece => ({ name, width, height,
  clip: { overflow: "hidden", inset: { left: x === "left" ? 0 : "50%", right: x === "left" ? "50%" : 0,
    top: y === "bottom" ? "50%" : 0, bottom: y === "top" ? "50%" : 0 } },
  place: { position: "absolute", inset: { left: x === "left" ? 0 : "auto", right: x === "right" ? 0 : "auto",
    top: y === "bottom" ? "auto" : 0, bottom: y === "bottom" ? 0 : "auto" } } });
const centered = (name: string, width: number, height: number, alignItems: "start" | "center" | "end", justifyContent: "start" | "center" | "end"): Piece =>
  ({ name, width, height, clip: { inset: 0, overflow: "visible", flexDirection: "row", alignItems, justifyContent }, place: {} });
// Sizes are the piece textures' own pixels; both card rows share one design.
const cardFrame = (geometry: StyleDef, scale: number, opacity: number): UiNode => {
  const u = (pixels: number) => Math.round(pixels / 1.3 * scale / 100 * 10) / 10;
  return pieces("card-frame", geometry, [
    ...(["top", "bottom"] as const).flatMap(y => (["left", "right"] as const).map(x => corner("card_frame_long_b01", u(1300), u(445), x, y))),
    centered("card_gem_top_b01", u(335), u(73), "start", "center"), centered("card_gem_bottom_b01", u(335), u(73), "end", "center"),
    centered("card_gem_left_b01", u(73), u(87), "center", "start"), centered("card_gem_right_b01", u(73), u(87), "center", "end"),
  ], opacity / 100);
};
export const titlePlaque = (geometry: StyleDef, height: number, triangles: boolean, opacity: number): UiNode => {
  const u = (pixels: number) => Math.round(pixels * height / 78 * 10) / 10;
  return pieces("title-plaque", geometry, [corner("title_plaque_long_b01", u(1561), height, "left", null), corner("title_plaque_long_b01", u(1561), height, "right", null),
    triangles ? centered("title_gem_wide_b01", u(186), height, "start", "center") : centered("title_gem_b01", u(88), height, "start", "center")], opacity / 100);
};

// Category decorations have local back/front order, never a global z-index.
// Only inert artwork is reordered; card hit targets and navigation stay fixed.
const cardGeometry = (width: number, height: number, x: number, y: number): StyleDef => ({
  ...fitLayer(width, height), translate: { x, y },
});
function categoryCard(category: LegacyCategory, selected: boolean, open: () => void, theme: Theme, focused: () => void): UiNode {
  const wide = category.id === "story" || category.id === "equipment";
  const fraction = category.total > 0 ? Math.max(0, Math.min(1, category.unlocked / category.total)) : 0;
  const fillHeight = Math.min(theme.progressHeight, Math.floor(theme.progressHousingHeight * 0.42));
  const frame = cardFrame(cardGeometry(theme.cardFrameWidth, theme.cardFrameHeight, theme.cardFrameX, theme.cardFrameY), theme.cardFrameScale, theme.cardFrameOpacity);
  const plaqueArt = titlePlaque(cardGeometry(theme.cardPlaqueWidth, 100, theme.cardPlaqueX, theme.cardPlaqueY), theme.cardPlaqueHeight, true, theme.cardPlaqueOpacity);
  // A row-specific symmetric inset affects artwork only. The existing shared
  // width/offset settings still apply inside it; text and hit targets do not move.
  // Recreate the inert wrapper when padding changes, avoiding live inset patches.
  const plaquePadding = wide ? theme.cardPlaqueWidePadding : theme.cardPlaqueSmallPadding;
  const plaque = plaquePadding === 0 ? plaqueArt : h(Box, {
    key: `plaque-padding:${plaquePadding}`, inert: true,
    style: { position: "absolute", inset: { left: plaquePadding, right: plaquePadding, top: 0, bottom: 0 } },
  }, plaqueArt);
  const housing = skin(wide ? "progress_housing_b02_compat" : "progress_housing_small_b03_compat", { inset: 0 }, "fill", { opacity: theme.progressHousingOpacity / 100 });
  // Housing and channel must resolve against the same parent bounds. A flex
  // child can be sized independently by the layout engine; use absolute insets
  // for the inert channel and its fill instead. Remount only changed geometry.
  const progressPadding = wide ? theme.progressHousingWidePadding : theme.progressHousingSmallPadding;
  const channelSide = `${(100 - theme.progressChannelWidth) / 2}%` as const;
  const channelTop = (theme.progressHousingHeight - fillHeight) / 2;
  const fillRight = `${Math.round((1 - fraction) * 100000) / 1000}%` as const;
  const progressArt = [
    ...(theme.progressHousingLayer === 0 ? [housing] : []),
    h(Box, { key: `progress-fill:${channelSide}:${channelTop}`, inert: true, style: { position: "absolute", minSize: 0,
      inset: { left: channelSide, right: channelSide, top: channelTop, bottom: channelTop } } },
      ...(fraction > 0 ? [h(Box, { key: `fill:${fillRight}`, inert: true, style: { position: "absolute", minSize: 0,
        inset: { left: 0, right: fillRight, top: 0, bottom: 0 }, background: GOLD } })] : [])),
    ...(theme.progressHousingLayer === 1 ? [housing] : []),
  ];
  const progressLayers = progressPadding === 0 ? progressArt : [h(Box, {
    key: `progress-padding:${progressPadding}`, inert: true,
    style: { position: "absolute", minSize: 0, inset: { left: progressPadding, right: progressPadding, top: 0, bottom: 0 },
      alignItems: "center", justifyContent: "center" },
  }, ...progressArt)];
  const bannerGeometry = cardGeometry(theme.cardBannerWidth, theme.cardBannerHeight, theme.cardBannerX, theme.cardBannerY);
  // The illustration covers the card interior, not just the leftover flex strip.
  // Preserve that strip as an empty spacer so labels and progress stay in place.
  const artInset = theme.cardArtPadding + 3;
  const labelBacking: Color = theme.cardLabelBackingOpacity === 100 ? DARK : theme.cardLabelBackingOpacity === 0 ? "transparent"
    : `${DARK}${Math.round(theme.cardLabelBackingOpacity * 255 / 100).toString(16).padStart(2, "0")}`;
  return h(Pressable, { key: category.id, label: category.title, focusKey: `category:${category.id}`, autoFocus: selected,
    onPress: open, onFocus: focused, style: [button, { position: "relative", flexGrow: 1, flexBasis: 0, minSize: 0, padding: theme.cardArtPadding,
      borderColor: "transparent", background: "transparent", hover: { background: "transparent" },
      overflow: "hidden", justifyContent: "spaceBetween", focus }] },
    ...(theme.cardFrameLayer === 0 ? [frame] : []),
    h(Box, { key: `category-illustration:${artInset}`, inert: true, style: { position: "absolute", inset: artInset, minSize: 0, overflow: "hidden" } },
      skin(categoryIllustrations[category.id], bannerGeometry, "cover", { opacity: theme.cardBannerOpacity / 100 })),
    h(Box, { key: "category-banner", inert: true, style: { position: "relative", flexDirection: "column", flexGrow: 1, flexBasis: 0, minSize: 0, size: { width: "100%" },
      alignItems: "center", justifyContent: "center" } }),
    h(Box, { key: "category-labels", style: { flexDirection: "column", size: { width: "100%" }, padding: { left: theme.cardPadding, right: theme.cardPadding, top: 0, bottom: theme.cardPadding },
      gap: 5, background: labelBacking, flexShrink: 0, alignItems: "center" } },
      h(Box, { key: "category-title", style: { position: "relative", size: { width: "100%", height: theme.cardPlaqueHeight }, flexShrink: 0,
        alignItems: "center", justifyContent: "center", padding: { left: 28, right: 28 } } },
        ...(theme.cardPlaqueLayer === 0 ? [plaque] : []),
        h(Text, { key: "title", style: { fontSize: theme.cardTitle, fontWeight: "bold", textAlign: "center", translate: { x: theme.cardTitleX, y: theme.cardTitleY } } }, category.title),
        ...(theme.cardPlaqueLayer === 1 ? [plaque] : [])),
      text(category.subtitle, { fontSize: theme.cardSubtitle, color: "#c9b99b", textAlign: "center", translate: { x: theme.cardSubtitleX, y: theme.cardSubtitleY } }),
      text(`${category.unlocked} / ${category.total}`, { fontSize: theme.cardCount, textAlign: "center", translate: { x: theme.cardCountX, y: theme.cardCountY } }),
      h(Box, { key: "category-progress", style: { position: "relative", size: { width: `${theme.progressHousingWidth}%`, height: theme.progressHousingHeight }, flexShrink: 0,
        alignItems: "center", justifyContent: "center", translate: { x: theme.progressHousingX, y: theme.progressHousingY } } },
        ...progressLayers)),
    ...(theme.cardFrameLayer === 1 ? [frame] : []));
}

// The shop button is built like a small category card: picture, frame, title plaque.
// The 3 px border of the shared button style is added back to keep the art edge to edge.
const SHOP_BUTTON_ART = "shop_button_art_b01";
function shopButtonLayers(theme: Theme): UiNode[] {
  const b = 3, x = theme.shopBtnArtInsetX - b, y = theme.shopBtnArtInsetY - b;
  const zoom = (theme.shopBtnArtSize - 100) / 200;
  const w = Math.round((theme.shopBtnWidth - 2 * theme.shopBtnArtInsetX) * zoom), v = Math.round((theme.shopBtnHeight - 2 * theme.shopBtnArtInsetY) * zoom);
  return [
    h(Box, { key: `shop-button-art:${x}:${y}`, inert: true, style: { position: "absolute", minSize: 0, overflow: "hidden", background: DARK,
      inset: { left: x, right: x, top: y, bottom: y } } },
      skin(SHOP_BUTTON_ART, { inset: { left: -w, right: -w, top: -v, bottom: -v }, translate: { x: theme.shopBtnArtX, y: theme.shopBtnArtY } },
        "cover", { opacity: theme.shopBtnArtOpacity / 100 })),
    ...(theme.shopBtnFrameOpacity > 0 ? [skin("shop_button_frame_b01", { inset: { left: theme.shopBtnFrameInsetX - b, right: theme.shopBtnFrameInsetX - b,
      top: theme.shopBtnFrameInsetY - b, bottom: theme.shopBtnFrameInsetY - b } }, "fill", { opacity: theme.shopBtnFrameOpacity / 100 })] : []),
    h(Box, { key: `shop-button-title:${theme.shopBtnPlaqueWidth}:${theme.shopBtnPlaqueHeight}:${theme.shopBtnPlaqueX}:${theme.shopBtnPlaqueY}`, inert: true,
      style: { position: "relative", size: { width: theme.shopBtnPlaqueWidth, height: theme.shopBtnPlaqueHeight }, flexShrink: 0,
        alignItems: "center", justifyContent: "center", translate: { x: theme.shopBtnPlaqueX, y: theme.shopBtnPlaqueY } } },
      ...(theme.shopBtnPlaqueOpacity > 0 ? [titlePlaque({ inset: 0 }, theme.shopBtnPlaqueHeight, false, theme.shopBtnPlaqueOpacity)] : []),
      text("Cosmetic Shop", { fontSize: theme.shopBtnFont, fontWeight: "bold", textAlign: "center", flexShrink: 0, translate: { x: theme.shopBtnTextX, y: theme.shopBtnTextY } })),
  ];
}

function entryIcon(entry: LegacyEntry, category: LegacyCategory, size: number): UiNode {
  return icon(entry.concealed ? "lock" : symbols[category.id], size, entry.unlocked ? "#e6c780" : "#88847c");
}

// The finalized artwork package supplies one image pair for every catalog ID.
// Resolve by achievement ID, not icon_key (shared by several Bottle entries).
// Pictures still to be painted: their IDs go here and show the category's symbol until then.
export const AWAITING_ART: ReadonlySet<string> = new Set<string>();
const illustratedAwards = new Set(LEGACY_CATALOG.map(row => row.id).filter(id => !AWAITING_ART.has(id)));
export function legacyArtworkName(entry: Pick<LegacyEntry, "id" | "concealed" | "unlocked">): string | null {
  if (entry.concealed) return "achievement_secret_b04";
  return illustratedAwards.has(entry.id) ? `achievement_${entry.id}${entry.unlocked ? "" : "_gray"}` : null;
}
const galleryImage = (name: string, size: number, opacity: number): UiNode => h(Box, { key: `${name}:${size}`, inert: true,
  style: { size, flexShrink: 0, alignItems: "center", justifyContent: "center" } },
  h(Image, { src: `assets/legacy/skin/${name}.png`, fit: "contain", style: { size: { width: "100%", height: "100%" }, opacity } }));
const toastEntryArt = (entry: LegacyEntry, category: LegacyCategory, size: number): UiNode => {
  const art = legacyArtworkName(entry);
  // Use the same resource-bounded 192px artwork as the gallery cards.
  return art ? galleryImage(`${art}_tile`, size, 1) : entryIcon(entry, category, size);
};
const galleryStatus = (entry: LegacyEntry, size: number): UiNode =>
  h(Box, { key: `tile-status-size:${size}`, inert: true, style: { size, minSize: size, flexShrink: 0, overflow: "visible" } },
    h(Image, { src: `assets/legacy/skin/${entry.unlocked ? "achievement_unlocked_b04" : "achievement_locked_b04"}.png`,
      fit: "contain", style: { size: { width: "100%", height: "100%" } } }));

// Keep each gallery ornament out of the grid's sizing and hit-testing. Recreate
// changed geometry instead of issuing nested native inset/translate patches.
const tileOverlay = (name: string, x: number, y: number, child: UiNode): UiNode => h(Box, {
  key: `${name}:${x}:${y}`, inert: true, style: { position: "absolute", inset: 0, minSize: 0,
    overflow: "visible", alignItems: "center", justifyContent: "center", translate: { x, y } },
}, child);
// Mask dimensions and center are independent of artwork scale/translation.
// Keep the rectangle inside the frame's outer chamfer even at extreme settings.
const detailArtwork = (name: string, theme: Theme): UiNode => {
  const minX = Math.ceil(theme.detailWidth * 0.05), minY = 46;
  const x = Math.max(minX, theme.detailArtInsetX), y = Math.max(minY, theme.detailArtInsetY);
  const dx = Math.max(minX - x, Math.min(x - minX, theme.detailMaskX));
  const dy = Math.max(minY - y, Math.min(y - minY, theme.detailMaskY));
  const inset = { left: x + dx, right: x - dx, top: y + dy, bottom: y - dy };
  return h(Box, {
    key: `detail-art-clip:${x}:${y}:${dx}:${dy}`, inert: true,
    style: { position: "absolute", minSize: 0, overflow: "hidden", inset },
  }, h(Box, { key: `detail-art:${dx}:${dy}:${theme.detailArtX}:${theme.detailArtY}`, inert: true,
    style: { position: "absolute", inset: { left: -dx, right: dx, top: -dy, bottom: dy }, minSize: 0,
      overflow: "visible", alignItems: "center", justifyContent: "center", translate: { x: theme.detailArtX, y: theme.detailArtY } } },
    h(Box, { key: `detail-art-size:${name}:${theme.detailArtSize}`, inert: true,
      style: { size: theme.detailArtSize, minSize: theme.detailArtSize, flexShrink: 0 } },
      h(Image, { src: `assets/legacy/skin/${name}.png`, fit: "contain",
        style: { size: { width: "100%", height: "100%" }, opacity: theme.detailArtOpacity / 100, ...PICTURE_IN } }))));
};
// Fixed title band and divider; only the description wraps in the remaining
// region. Text has no native shadow property on 1375: paint a dark offset copy.
const detailContent = (entry: LegacyEntry, theme: Theme): UiNode => {
  const top = theme.detailPadding + theme.detailIcon + theme.detailGap;
  const titleStyle: StyleDef = { ...title, fontSize: theme.detailTitle, lineHeight: 1.2, size: { width: "100%" }, flexShrink: 0 };
  return h(Box, { key: `detail-copy:${top}:${theme.detailPadding}`, style: { position: "absolute", minSize: 0,
    inset: { left: theme.detailPadding, right: theme.detailPadding, top, bottom: theme.detailPadding },
    flexDirection: "column", gap: theme.detailGap, overflow: "hidden" } },
    h(Box, { key: "detail-title-band", style: { position: "relative", size: { width: "100%", height: Math.ceil(theme.detailTitle * 2.4) },
      flexShrink: 0, minSize: 0, overflow: "hidden", alignItems: "stretch", justifyContent: "start" } },
      h(Box, { inert: true, style: { position: "absolute", inset: 0, flexDirection: "column", alignItems: "stretch",
        translate: { x: 2, y: 3 } } }, h(Text, { maxLines: 2, style: { ...titleStyle, color: "#100b07" } }, entry.name)),
      h(Text, { maxLines: 2, style: titleStyle }, entry.name)),
    line(theme),
    h(Box, { key: "detail-description-region", style: { flexGrow: 1, flexBasis: 0, minSize: 0, overflow: "hidden", alignItems: "center" } },
      h(Text, { style: { fontSize: theme.detailDescription, textAlign: "center", lineHeight: 1.2, size: { width: "100%" } } }, entry.description)),
    // The gem value shares the status line, so the description keeps its room.
    h(Box, { key: "detail-status", style: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, flexShrink: 0 } },
      text(entry.unlocked ? "Unlocked" : "Locked", { fontSize: theme.detailStatus, color: entry.unlocked ? "#d6bb79" : "#a7a094",
        textAlign: "center", flexShrink: 0 }),
      ...(theme.detailGemIcon > 0 ? [h(Box, { key: `detail-gems:${theme.detailGemX}:${theme.detailGemY}`,
        style: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 0, translate: { x: theme.detailGemX, y: theme.detailGemY } } },
        gem(theme.detailGemIcon), text(String(gemValue(entry.id)), { fontSize: theme.detailGemFont, flexShrink: 0, color: entry.unlocked ? INK : "#a7a094" }))] : [])));
};
const tileIconLayer = (entry: LegacyEntry, category: LegacyCategory, size: number): UiNode => h(Box, {
  key: `tile-icon-size:${size}`, inert: true, style: { size, minSize: size, flexShrink: 0, overflow: "visible",
    alignItems: "center", justifyContent: "center" },
}, entryIcon(entry, category, size));
const noTileEdge = { borderColor: "transparent", boxShadow: null } as const;

type SelectionMemory = Partial<Record<LegacyCategory["id"], number>>;
type Destination = LegacyCategory["id"] | "shop";
type Navigation = { categoryId: Destination | null; lastCategory: Destination };
const initialNavigation = (): Navigation => ({ categoryId: null, lastCategory: "story" });

type Studio = { visible: boolean; left: boolean; message: string; dirty: boolean; writable: boolean;
  change: (id: ThemeId, value: number | null) => void; save: () => void; discard: () => void; exportTheme: () => void;
  toggle: () => void; move: () => void; overview: () => void; gallery: () => void; shop: () => void; shopping: boolean; };
// 1375's commit rejected the second background edit: width 99%, X +1
// gives right -0.5%. Nonnegative percentages are already runner-qualified.
// Use documented signed virtual-pixel lengths for overhangs instead of
// negative percentage strings. Reference spans are the virtual design sizes;
// the renderer's actual window/content margins may differ slightly.
const insetLength = (n: number, span: number): number | `${number}%` =>
  n < 0 ? Math.round(n * span / 100) : `${Math.round(n * 1000) / 1000}%`;
const fitLayer = (width: number, height: number, x = 0, y = 0, spanX = 1920, spanY = 1080): StyleDef => ({ inset: {
  left: insetLength((100 - width) / 2 + x, spanX), right: insetLength((100 - width) / 2 - x, spanX),
  top: insetLength((100 - height) / 2 + y, spanY), bottom: insetLength((100 - height) / 2 - y, spanY) } });
function studioButton(label: string, key: string, onPress: () => void, disabled = false): UiNode {
  return h(Pressable, { label, focusKey: `studio:${key}`, onPress, disabled,
    style: [button, { padding: 7, flexShrink: 0 }] }, text(label, { fontSize: 20 }));
}
const inShop = (group: string) => group.startsWith("Shop ") && group !== "Shop button";
function StudioPanel({ theme, studio, snapshot }: { theme: Theme; studio: Studio; snapshot: LegacySnapshot }): UiNode {
  const [group, setGroup] = useState(0);
  const fields = groupFields(GROUPS[group]);
  // Show the screen a group belongs to, so an edit is never made blind.
  const go = (next: number) => {
    const name = GROUPS[next];
    setGroup(next);
    if (inShop(name)) studio.shop();
    else if (name === "Shop button" || name === "Delete button" || studio.shopping && (name === "Categories" || name.startsWith("Card "))) studio.overview();
  };
  // This is a development-only, inert sample in the window, not a HUD root.
  // It cannot enqueue, award, persist progress, or reveal a concealed entry.
  const category = snapshot.categories.find(c => c.id === "equipment");
  const sample = category?.entries.find(e => e.id === "obtain_kokiri_sword" && !e.concealed);
  const preview = GROUPS[group] === "Notification" && category && sample
    ? [h(Box, { key: `notification-preview:${fields.map(id => theme[id]).join(":")}`, inert: true,
        style: { position: "absolute", inset: { left: 0, right: 0, top: theme.toastMargin },
          flexDirection: "column", alignItems: "center", overflow: "visible" } },
        h(LegacyToast, { entry: { ...sample, unlocked: true }, category, theme }))] : [];
  // Keep preview behind the inspector and out of the existing menu's flow.
  // Recreate only the inert preview when notification geometry changes; never
  // remount the inspector/scroll or issue nested live inset patches for it.
  return h(Fragment, null, ...preview,
    h(Box, { key: studio.left ? "inspector-left" : "inspector-right", style: { position: "absolute", inset: { top: 64, bottom: 72, left: studio.left ? 36 : "auto", right: studio.left ? "auto" : 36 },
    size: { width: 520 }, background: "#211910", border: 3, borderColor: GOLD, padding: 16, gap: 10, flexDirection: "column" } },
    text("Legacy Studio · development", { fontSize: 28, fontWeight: "bold" }),
    h(Box, { style: { flexDirection: "row", gap: 8 } }, studioButton("Menu", "overview", studio.overview), studioButton("Gallery", "gallery", studio.gallery),
      studioButton("Shop", "shop", () => { if (inShop(GROUPS[group])) studio.shop(); else go(GROUPS.indexOf("Shop panels")); }),
      studioButton("Move", "move", studio.move), studioButton("Hide", "hide", studio.toggle),
      studioButton("Toast", "notification", () => setGroup(GROUPS.indexOf("Notification")))),
    h(Box, { style: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "spaceBetween" } },
      studioButton("<", "group-prev", () => go((group + GROUPS.length - 1) % GROUPS.length)),
      text(GROUPS[group], { fontSize: 24 }), studioButton(">", "group-next", () => go((group + 1) % GROUPS.length))),
    h(Scroll, { axis: "block", key: group, style: { flexGrow: 1, minSize: 0, flexDirection: "column", gap: 8 } },
      ...fields.map(id => h(Box, { key: id, style: { flexDirection: "column", gap: 3, flexShrink: 0 } },
        text(FIELDS[id].label, { fontSize: 20, color: "#c9b99b" }),
        h(Box, { style: { flexDirection: "row", alignItems: "center", justifyContent: "spaceBetween", gap: 6 } },
          studioButton("−", `${id}:minus`, () => studio.change(id, theme[id] - FIELDS[id].step), !studio.writable || theme[id] <= FIELDS[id].min),
          text(String(theme[id]), { fontSize: 24 }),
          studioButton("+", `${id}:plus`, () => studio.change(id, theme[id] + FIELDS[id].step), !studio.writable || theme[id] >= FIELDS[id].max),
          studioButton("Reset", `${id}:reset`, () => studio.change(id, null), !studio.writable))))),
    text(studio.message || (studio.dirty ? "Unsaved changes" : "Saved theme / defaults"), { fontSize: 18, color: "#e6c780" }),
    h(Box, { style: { flexDirection: "row", gap: 8 } }, studioButton("Save", "save", studio.save, !studio.writable || !studio.dirty),
      studioButton("Discard", "discard", studio.discard, !studio.dirty), studioButton("Export log", "export", studio.exportTheme))));
}
type ResetStatus = "idle" | "confirm" | "pending" | "failed";
type ResetControls = { status: ResetStatus; ask: () => void; cancel: () => void; confirm: () => void };

function LegacyScreen({ shop, changeShop, snapshot, navigation, selectionMemory, open, closed, shortcut, theme, studio, reset, focused, entrance, held, wallet }: { snapshot: LegacySnapshot;
    shop: ShopState; changeShop: (next: ShopState, action: ShopAction) => void;
    navigation: Navigation; selectionMemory: SelectionMemory; open: (id: Destination) => void; closed: () => void; shortcut: boolean; theme: Theme; studio?: Studio;
    reset: ResetControls; focused: (key: string) => void; entrance: Entrance; held: boolean; wallet: Wallet }): UiNode {
  const { categoryId, lastCategory } = navigation;
  // Motions are chosen once, as the window or a page first shows, and never patched after.
  const [motion] = useState(() => ({ page: "", turn: {} as StyleDef,
    root: entrance === "still" ? {} : { ...LEAVE, ...(entrance === "back" ? ENTER_BACK : ENTER_OPEN) } as StyleDef }));
  const page = categoryId ?? (reset.status === "confirm" ? "reset" : "overview");
  if (motion.page !== page) {
    motion.turn = entrance === "still" ? {} : motion.page !== "" ? PAGE_TURN : held ? PAGE_BACK : {};
    motion.page = page;
  }
  const turn = motion.turn;
  const shopping = categoryId === "shop";
  const trash = Math.max(8, Math.round(theme.resetSize * theme.deleteIconSize / 100));
  // Remember each category's selection within this menu session, not across full openings.
  const [positions, setPositions] = useState<SelectionMemory>(() => ({ ...selectionMemory }));
  const category = snapshot.categories.find(row => row.id === categoryId);
  const index = category ? Math.min(positions[category.id] ?? 0, Math.max(0, category.total - 1)) : 0;
  const select = (i: number) => {
    if (category && i !== index) {
      selectionMemory[category.id] = i;
      setPositions(old => old[category.id] === i ? old : { ...old, [category.id]: i });
    }
  };
  const chosen = category?.entries[index];
  const chosenArt = chosen ? legacyArtworkName(chosen) : null;
  const overview = () => h(Box, { key: "page:overview", style: { flexDirection: "column", flexGrow: 1, minSize: 0, gap: theme.cardGap, ...turn } },
    ...[snapshot.categories.slice(0, 2), snapshot.categories.slice(2)].map((row, i) =>
      h(Box, { key: i, style: { flexDirection: "row", flexGrow: 1, flexBasis: 0, minSize: 0, gap: theme.cardGap } },
        ...row.map(c => categoryCard(c, lastCategory === c.id, () => open(c.id), theme, () => focused(`category:${c.id}`))))));
  // Confirmation replaces the overview only while open: no background controls
  // can be activated. Cancel is the initial focus, never the destructive action.
  const resetConfirmation = () => h(Box, { key: "page:reset", style: { ...turn, flexGrow: 1, minSize: 0, alignItems: "center", justifyContent: "center" } },
    h(Box, { style: { size: { width: 740 }, padding: 32, gap: 20, background: DARK, border: 3, borderColor: GOLD, flexDirection: "column", alignItems: "center" } },
      text("Reset all achievements?", { ...title, fontSize: 36 }),
      text("All achievement progress, gems and shop purchases will be permanently reset when you restart the game. Game saves and interface settings will remain unchanged.",
        { textAlign: "center", fontSize: 24 }),
      h(Box, { style: { flexDirection: "row", gap: 24 } },
        h(Pressable, { label: "Cancel", focusKey: "reset:cancel", autoFocus: true, onPress: reset.cancel, style: button },
          text("Cancel", { fontSize: 24 })),
        h(Pressable, { label: "Confirm Reset", focusKey: "reset:confirm", onPress: reset.confirm,
          style: [button, { background: "#59312a", borderColor: "#b67a67" }] }, text("Confirm Reset", { fontSize: 24 })))));
  const gallery = (c: LegacyCategory) => h(Box, { key: `page:${c.id}`, style: { flexGrow: 1, minSize: 0, flexDirection: "row", gap: theme.galleryGap, ...turn } },
    h(Box, { style: { flexDirection: "column", flexGrow: 1, flexBasis: 0, minSize: 0, gap: 18 } },
      // Native focus already keeps the focused Pressable in view. Do not
      // request a second selected-row scroll (which can jump to the row start).
      h(Scroll, { key: c.id, axis: "block",
        style: { flexGrow: 1, minSize: 0, flexDirection: "column", gap: 0 } },
        ...Array.from({ length: Math.ceil(c.total / COLUMNS) }, (_, row) =>
          h(Box, { key: row, style: { display: "grid", gridTemplateColumns: COLUMNS, size: { width: "100%", height: theme.rowHeight },
            padding: { left: ROW_EDGE, right: SCROLL_GUTTER, top: ROW_EDGE, bottom: ROW_EDGE },
            flexShrink: 0, gap: theme.tileGap, overflow: "visible" } },
            ...c.entries.slice(row * COLUMNS, (row + 1) * COLUMNS).map((entry, offset) => {
              const i = row * COLUMNS + offset;
              const selected = i === index;
              // Restore HA-0166's native pointer/focus behavior. The built-in edge
              // follows the Pressable bounds; it has no independent inset API.
              // Optional padding shrinks the hit target, not the artwork or grid.
              const backing: Color = `#18140e${Math.round(theme.tileOpacity * 255 / 100).toString(16).padStart(2, "0")}`;
              const x = theme.tileHoverInsetX, y = theme.tileHoverInsetY;
              const inset = x !== 0 || y !== 0;
              const sourceArt = legacyArtworkName(entry);
              const selectedRow = Math.floor(index / COLUMNS);
              const showArt = row >= selectedRow - ART_ROWS_BEFORE && row <= selectedRow + ART_ROWS_AFTER;
              // Gallery uses compact thumbnails; the selected detail keeps the full original art.
              const art = showArt ? sourceArt : null;
              const layers = [
                ...(art ? [skin(`${art}_tile`, { inset: theme.tileArtInset }, "cover", { opacity: theme.tileIllustrationOpacity / 100, ...PICTURE_IN })] : []),
                skin("achievement_frame_b04", { inset: theme.tileInset }),
                ...(!art && theme.tileIcon > 0 ? [tileOverlay("tile-icon", theme.tileIconX, theme.tileIconY,
                  tileIconLayer(entry, c, theme.tileIcon))] : []),
                tileOverlay("tile-title", theme.tileTitleX, theme.tileTitleY,
                  h(Box, { style: { size: { width: "84%" }, flexShrink: 0, alignItems: "center", justifyContent: "center",
                    background: art ? "#18140eb3" : "transparent", padding: { top: 2, bottom: 2 } } },
                    text(entry.name, { fontSize: theme.tileFont, textAlign: "center", color: entry.unlocked ? INK : "#c1b9a8" }))),
                ...(theme.tileStatus > 0 ? [tileOverlay("tile-status", theme.tileStatusX, theme.tileStatusY,
                  galleryStatus(entry, theme.tileStatus))] : []),
                ...(selected && theme.tileGlowOpacity > 0 ? [skin("achievement_selection_b04", { inset: theme.tileGlowInset }, "fill", { opacity: theme.tileGlowOpacity / 100 })] : []),
              ];
              const control = h(Pressable, { key: entry.id, label: entry.name, focusKey: `award:${entry.id}`, selected,
                autoFocus: selected, onFocus: () => { focused(`award:${entry.id}`); select(i); }, onPress: () => select(i),
                style: { position: "relative", minSize: 0, padding: 0, border: 0, background: inset ? "transparent" : backing,
                  ...(inset ? { flexGrow: 1, flexBasis: 0, alignSelf: "stretch" as const } : {}),
                  overflow: "visible", ...noTileEdge,
                  hover: noTileEdge, press: noTileEdge, selected: noTileEdge, focus: noTileEdge } },
                ...(inset ? [h(Box, { key: `tile-visual:${x}:${y}`, inert: true,
                  style: { position: "absolute", minSize: 0, overflow: "visible", background: backing,
                    inset: { left: -x, right: -x, top: -y, bottom: -y } } }, ...layers)] : layers));
              // At zero, keep the exact previously qualified tree. Remount the
              // padded cell only on inset edits, not on navigation or selection;
              // avoid the native runtime's unsupported nested style patches.
              return inset ? h(Box, { key: `${entry.id}:hit:${x}:${y}`, style: { position: "relative", minSize: 0,
                flexDirection: "column", overflow: "visible", padding: { left: x, right: x, top: y, bottom: y } } }, control) : control;
            })))),
      text(`${index + 1} / ${c.total}`, { fontSize: 24, textAlign: "center", color: "#c9b99b" })),
    h(Box, { style: { position: "relative", flexDirection: "column", size: { width: theme.detailWidth }, background: "transparent", border: 2, borderColor: "transparent", padding: theme.detailPadding,
      minSize: 0, alignItems: "center", justifyContent: "start", gap: theme.detailGap } },
      // Keeps the selection glow's picture loaded while it moves from tile to tile, so it
      // never shows the runtime's dark loading box. One pixel, covered by the panel.
      h(Image, { key: "glow-keeper", src: "assets/legacy/skin/achievement_selection_b04.png", fit: "fill",
        style: { position: "absolute", inset: { left: 60, top: 60 }, size: 1 } }),
      skin(chosenArt ? "detail_panel_b01_interior" : "detail_panel_b01", { inset: 0 }, "fill", { opacity: theme.detailOpacity / 100 }),
      ...(chosenArt ? [detailArtwork(chosenArt, theme), skin("detail_panel_b01_foreground", { inset: 0 }, "fill", { opacity: theme.detailOpacity / 100 })] : []),
      ...(chosen ? [...(!chosenArt ? [entryIcon(chosen, c, Math.min(theme.detailIcon, 300))] : []), detailContent(chosen, theme)] : [text("No achievements available")])));
  return h(Window, { title: TITLE, fullscreen: true, titleBar: false, popOut: false, resizable: false, passInput: false,
    ...(shortcut ? { closeOn: studio ? STUDIO_SHORTCUT : SHORTCUT } : {}), onClose: closed },
    h(Box, { style: { position: "relative", flexDirection: "column", size: { width: "100%", height: "100%" }, background: "transparent", font: "game", color: INK,
      padding: { left: theme.marginX, right: theme.marginX, top: theme.marginTop, bottom: theme.marginBottom }, gap: theme.mainGap, ...motion.root } },
      // The screenshot's exposed #211910 rectangle was the root fill, not PNG alpha.
      // Optional inert backing is separate from the art, frame, text and controls.
      ...(theme.backingOpacity > 0 ? [h(Box, { key: "solid-backing", inert: true, style: {
        position: "absolute", inset: 0, background: DARK, opacity: theme.backingOpacity / 100 } })] : []),
      skin("bg_main_compat", fitLayer(theme.bgWidth, theme.bgHeight, theme.bgX, theme.bgY), "fill", { opacity: theme.bgOpacity / 100 }),
      railFrame(OUTER_RAIL, fitLayer(theme.frameWidth * (100 - 2 * theme.frameInset) / 100,
        theme.frameHeight * (100 - 2 * theme.frameInset) / 100, theme.frameX, theme.frameY), theme.frameOpacity),
      // Text remains live and separate from the two standalone header textures.
      h(Box, { style: { flexDirection: "column", size: { width: "100%", height: theme.headerHeight + theme.subtitleHeight }, flexShrink: 0, alignItems: "center" } },
        h(Box, { style: { position: "relative", size: { width: "100%", height: theme.headerHeight }, flexShrink: 0,
          alignItems: "center", justifyContent: "center", padding: { top: theme.headerTextTop } } },
          skin("header_b01", fitLayer(theme.headerWidth, theme.headerArtHeight, theme.headerX, theme.headerY, 1920 - 2 * theme.marginX, theme.headerHeight)),
          text(TITLE, { ...title, fontSize: theme.headerFont, color: "#392411" })),
        h(Box, { style: { position: "relative", size: { width: theme.subtitleWidth, height: theme.subtitleHeight }, flexShrink: 0,
          alignItems: "center", justifyContent: "center", padding: { top: theme.subtitleTextTop } } },
          skin("subtitle_b01", fitLayer(theme.subtitleArtWidth, theme.subtitleArtHeight, 0, 0, theme.subtitleWidth, theme.subtitleHeight)),
          ...(categoryId === null && theme.overviewGemIcon > 0 ? [h(Box, { key: `overview-gems:${theme.overviewGemX}:${theme.overviewGemY}`,
            style: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 0, padding: { right: 24 }, translate: { x: theme.overviewGemX, y: theme.overviewGemY } } },
            gem(theme.overviewGemIcon), text(String(wallet.gems), { fontSize: theme.overviewGemFont }))] : []),
          text(shopping ? "Cosmetic Shop" : category ? `${category.title}  ·  ${category.unlocked} / ${category.total}` : `${snapshot.unlocked} / ${snapshot.total} achievements unlocked`, { fontSize: theme.subtitleFont }))),
      shopping ? h(Shop, { shop, wallet, change: changeShop, focused, theme, skin, titlePlaque, previewFrame, turn, pictureIn: studio ? {} : PICTURE_IN, studio: !!studio }) :
      category ? gallery(category) : reset.status === "confirm" ? resetConfirmation() : holdPictures(held, overview), line(theme),
      // Move both prompts together without changing the footer's layout footprint.
      h(Box, { key: "footer-prompts", style: { flexDirection: "row", alignItems: "center", gap: 18, justifyContent: "end",
        translate: { x: theme.footerX, y: theme.footerY } } },
        h(ButtonPrompt, { action: "confirm", style: { size: { height: theme.footerIcon }, minSize: { width: theme.footerIcon }, flexShrink: 0 } }), text("Select", { fontSize: theme.footerFont }),
        // A hint, not a focus target. Native Esc / controller Back closes the
        // window; onClose returns to the overview when inside a category.
        h(Box, { style: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8 } },
          h(ButtonPrompt, { action: "back", style: { size: { height: theme.footerIcon }, minSize: { width: theme.footerIcon }, flexShrink: 0 } }), text(shopping || category || reset.status === "confirm" ? "Back" : "Close", { fontSize: theme.footerFont }))),
      ...(categoryId === null && reset.status !== "confirm" ? [
        h(Box, { key: `shop-position:${theme.shopBtnX}:${theme.shopBtnY}`, inert: !!studio, style: { ...turn, position: "absolute", inset: { left: theme.shopBtnX, top: theme.shopBtnY } } },
          h(Pressable, { label: "Cosmetic Shop", focusKey: "category:shop", autoFocus: lastCategory === "shop" && !studio,
            onFocus: () => focused("category:shop"), onPress: () => open("shop"),
            style: [button, { position: "relative", size: { width: theme.shopBtnWidth, height: theme.shopBtnHeight }, padding: 0, flexShrink: 0,
              borderColor: "transparent", background: "transparent", hover: { background: "transparent" }, overflow: "visible", focus }] },
            ...holdPictures(held, () => shopButtonLayers(theme))))
      ] : []),
      ...(categoryId === null && reset.status !== "confirm" ? [h(Box, { key: `reset-position:${theme.resetX}:${theme.resetY}:${theme.resetSize}`, inert: !!studio,
        style: { ...turn, position: "absolute", inset: { right: theme.resetX, top: theme.resetY }, flexDirection: "row", alignItems: "center", gap: 12 } },
        ...(reset.status === "pending" && !studio ? [text("Restart game to apply reset", { fontSize: 20, color: "#e6c780" })]
          : reset.status === "failed" && !studio ? [text("Reset request failed. Try again.", { fontSize: 20, color: "#e6a497" })] : []),
        h(Pressable, { label: "Reset All Achievements", help: "Reset achievement progress on next restart", focusKey: "reset:all",
          disabled: reset.status === "pending" && !studio, onPress: reset.ask, onFocus: () => focused("reset:all"),
          style: [button, { position: "relative", padding: 0, size: theme.resetSize, alignItems: "center", justifyContent: "center", flexShrink: 0,
            borderColor: "transparent", background: "transparent", hover: { background: "transparent" }, overflow: "visible", focus }] },
          ...(theme.deleteFrameOpacity > 0 && !held ? [skin("delete_button_frame_b01", { inset: theme.deleteFrameInset - 3 }, "fill", { opacity: theme.deleteFrameOpacity / 100 })] : []),
          h(Box, { key: `delete-icon:${trash}:${theme.deleteIconX}:${theme.deleteIconY}`, inert: true,
            style: { size: trash, flexShrink: 0, translate: { x: theme.deleteIconX, y: theme.deleteIconY } } }, h(Image, { src: "assets/legacy/skin/delete_button_icon_b01.png", fit: "contain", style: { size: { width: "100%", height: "100%" } } }))))] : []),
      ...(studio ? [h(Box, { key: "studio-toggle", style: { position: "absolute", inset: { left: 80, bottom: 24 } } },
        studioButton(studio.visible ? "Hide Studio" : "Show Studio", "toggle", studio.toggle)),
        ...(studio.visible ? [h(StudioPanel, { key: "studio-panel", theme, studio, snapshot })] : [])] : [])));
}

function LegacyToast({ entry, category, theme, animated = false }: { entry: LegacyEntry; category: LegacyCategory; theme: Theme; animated?: boolean }): UiNode {
  // One renderer for accepted awards and the Studio sample. Keep content-driven
  // height; signed plate insets and painted offsets are independent of text flow.
  const offset = (x: number, y: number): StyleDef => x || y ? { translate: { x, y } } : {};
  const symbol = toastEntryArt(entry, category, theme.toastIcon);
  const plate: StyleDef = theme.toastPlateInsetX || theme.toastPlateInsetY || theme.toastPlateX || theme.toastPlateY
    ? { inset: { left: theme.toastPlateInsetX, right: theme.toastPlateInsetX, top: theme.toastPlateInsetY, bottom: theme.toastPlateInsetY },
        ...offset(theme.toastPlateX, theme.toastPlateY) } : { inset: 0 };
  return h(Box, { style: { position: "relative", flexDirection: "row", size: { width: theme.toastWidth }, padding: theme.toastPadding, gap: theme.toastGap,
    alignItems: "center", background: "transparent", border: 2, borderColor: "transparent", font: "game", color: INK,
    ...(animated ? toastMotion : {}) } },
    skin("notification_plate_b05", plate),
    h(Box, { style: { position: "relative", size: theme.toastFrameSize, background: "transparent", alignItems: "center", justifyContent: "center", border: 2, borderColor: "transparent",
      ...offset(theme.toastFrameX, theme.toastFrameY) } },
      theme.toastIconX || theme.toastIconY ? h(Box, { inert: true, style: { ...offset(theme.toastIconX, theme.toastIconY), alignItems: "center", justifyContent: "center" } }, symbol) : symbol,
      skin("notification_thumbnail_frame_b05", { inset: 0 }, "contain")),
    h(Box, { style: { flexDirection: "column", flexGrow: 1, flexBasis: 0, minSize: 0, gap: theme.toastTextGap } },
      text("Achievement Unlocked", { fontSize: theme.toastHeading, color: "#d6bb79", ...offset(theme.toastHeadingX, theme.toastHeadingY) }),
      text(entry.name, { fontSize: theme.toastTitle, fontWeight: "bold", ...offset(theme.toastTitleX, theme.toastTitleY) }),
      text(entry.description, { fontSize: theme.toastDescription, color: "#c9b99b", ...offset(theme.toastDescriptionX, theme.toastDescriptionY) })),
    ...(theme.toastGemIcon > 0 ? [h(Box, { key: "toast-gems", style: { flexDirection: "column", alignItems: "center", gap: 2, flexShrink: 0, position: "relative",
      ...offset(theme.toastGemX, theme.toastGemY) } }, gem(theme.toastGemIcon), text(`+${gemValue(entry.id)}`, { fontSize: theme.toastGemFont, color: "#8fd694" }))] : []));
}

// Optional UI adapter. Open on pause-menu press or paused shortcut. Refresh visible
// collection and queue a HUD notice on an accepted award. Studio writes only its isolated theme key.
export function installLegacy(implemented: ReadonlySet<string>, locked: ReadonlySet<string>): (id: string) => void {
  const cue = makeLegacyAudio();
  let lastMenuFocus: string | undefined;
  let window: Mounted | undefined;
  let navigation = initialNavigation();
  let shop = newShop();
  const bladeMod = "gray/hyrule-achievements-cosmetics";
  const cosmeticWritable = COSMETICS.map(() => false);
  shop.equipped = COSMETICS.map((item, i) => {
    try {
      const equipped = readCosmetic(global.get(item.key), item.finish);
      cosmeticWritable[i] = equipped !== null;
      return equipped ?? false;
    } catch { return false; /* Keep unknown or unavailable data untouched. */ }
  });
  // Purchases, and the rupees Link carries as last seen in play.
  let purchases: Purchases = { owned: [], owed: 0 }, sells = true;
  try { purchases = readPurchases(global.get(PURCHASES)); }
  catch (error) { sells = false; log.warn("HA shop purchases unavailable", String(error)); }
  // A look worn before the shop had prices has to be bought like any other.
  shop.equipped = shop.equipped.map((worn, i) => worn && purchases.owned.includes(COSMETICS[i].id));
  let purse: number | null = null;
  const countPurse = () => { try { purse = dreamWallet(state().map) ? null : flags.get("PlayerStatus.CurrentRupee"); } catch { purse = null; } };
  const saveNow = (): string => { try { return saveKey(save.slot()); } catch { return saveKey(null); } };
  const wallet = (): Wallet => makeWallet(new Set([...implemented].filter(id => !locked.has(id))),
    { owned: purchases.owned, owed: openBill(purchases, saveNow()) }, purse);
  // Nothing is sold that cannot be seen: the cosmetics mod says whether its looks were made.
  let looks: boolean | null = null;
  const looksMissing = (): string | null => {
    let active = false;
    try { active = running(bladeMod); } catch { /* Companion optional. */ }
    if (!active) return "The Cosmetics mod is not active in Longshot.";
    return looks ? null : looks === false ? "Open Install Cosmetics in the mod folder first." : "The cosmetics are not ready yet. Try again soon.";
  };
  const buy = (i: number) => {
    const item = COSMETICS[i], offer = OFFERS[item.id];
    countPurse();
    const refused = !sells ? "Saved purchases unavailable. Data preserved." : looksMissing() ?? refusal(item.id, wallet());
    if (refused || shop.asked !== i) {
      shop = { ...shop, asked: refused ? undefined : i, note: refused ?? `Press again to buy for ${offer.gems} gems and ${offer.rupees} rupees.` };
      return false;
    }
    const next = addBill({ ...purchases, owned: [...purchases.owned, item.id] }, saveNow(), offer.rupees);
    try { writePurchases(global, next); }
    catch { shop = { ...shop, asked: undefined, note: "Could not save. Nothing was bought." }; return false; }
    purchases = next;
    shop = { ...shop, asked: undefined, note: "It is yours! Press again to wear it." };
    // An unpaid look may have been worn before. Start this one off the hook.
    try { if (cosmeticWritable[i] && global.get(item.key) !== null) global.set(item.key, null); } catch { /* Worn state only. */ }
    log.info("HA shop bought", item.id, offer.gems, offer.rupees);
    return true;
  };
  const shopNote = (selected: number) => {
    if (!purchases.owned.includes(COSMETICS[selected].id)) return undefined;
    if (!cosmeticWritable[selected]) return "Saved setting unavailable. Data preserved.";
    try { if (running(bladeMod)) return undefined; } catch { /* Companion optional. */ }
    return "Preview only. Cosmetic companion inactive.";
  };
  const sendCosmetics = () => {
    try { if (running(bladeMod)) COSMETICS.forEach((item, i) => emit(item.event, shop.equipped[i])); }
    catch { shop.note = "Choice saved. Companion unavailable."; }
  };
  let selectionMemory: SelectionMemory = {};
  let saved: Overrides = {}, draft: Overrides = {}, writable = true, studioMode = false, inspector = true, left = false, message = "";
  try { if (STUDIO_ENABLED) { saved = readTheme(global.get(THEME_KEY)); draft = { ...saved }; } }
  catch (error) { writable = false; message = "Theme read failed; saving disabled"; log.warn("HA theme read failed", String(error)); }
  const theme = () => effectiveTheme(draft);
  const dirty = () => JSON.stringify(saved) !== JSON.stringify(draft);
  let resetStatus: ResetStatus = "idle";
  let generation = 0;
  let menuMap: string | null = null;
  let openedAt = 0;
  let returning: Subscription | undefined;
  // The player chose to keep Hyrule moving: the L3 menu then holds no pause at all.
  let live = false;
  let directPause: GamePause | undefined;
  let pauseTicks = 0;
  let entrance: Entrance = "open", held = false, settling: Subscription | undefined;
  let toast: Mounted | undefined;
  let toastTimer: Subscription | undefined;
  const notices: string[] = [];
  // Keep native handles and subscriptions reachable for the mod lifetime.
  const registrations: { blade?: Subscription; looks?: Subscription; button?: PauseMenuButton; buttonPress?: Subscription; key?: Action; keyPress?: Subscription; openKey?: Action; openPress?: Subscription; studioKey?: Action; studioPress?: Subscription; backWatch?: Subscription; purse?: Subscription; paid?: Subscription; directPress?: Subscription; pauseChange?: Subscription; permissionChange?: Subscription } = {};
  const safe = (operation: string, perform: () => void) => {
    try { perform(); } catch (error) { log.warn("HA Legacy UI unavailable", operation, String(error)); }
  };
  safe("blade companion", () => {
    registrations.blade = modEvent(bladeMod + ":bladeReady").on(ready => { if (ready === true) sendCosmetics(); });
    registrations.looks = modEvent(bladeMod + ":looksReady").on(made => { if (typeof made === "boolean") looks = made; });
    sendCosmetics();
  });
  // Rupees are taken by the companion, which already may change the game's values, and
  // only in play. The same bill keeps its number until it is answered, so none is paid twice.
  safe("rupee bill", () => {
    let bill: { id: number; amount: number } | undefined, billOf = "", frames = 0;
    registrations.paid = modEvent(bladeMod + ":rupeePaid").on(id => safe("rupee receipt", () => {
      if (!bill || id !== bill.id) return;
      const next = payBill(purchases, billOf, bill.amount);
      if (purse !== null) purse = Math.max(0, purse - bill.amount);
      bill = undefined;
      purchases = next;
      writePurchases(global, next);
      log.info("HA shop rupees paid", id);
    }));
    registrations.purse = update.on(() => safe("rupee bill", () => {
      const game = state();
      if (game.mode !== "play" || game.loading || directPause || dreamWallet(game.map) || ++frames % 30 !== 0) return;
      if (live && window?.isOpen) countPurse();
      const now = saveNow(), due = openBill(purchases, now);
      if (bill && billOf !== now) bill = undefined;
      if (due <= 0 || !running(bladeMod)) return;
      if (!bill) { bill = { id: Date.now(), amount: due }; billOf = now; }
      emit("rupeeBill", bill);
    }));
  });
  const paused = () => { const game = state(); return game.mode === "paused" && game.map !== null && !game.loading; };
  // This lease is ours alone. Do not resume another mod's pause or the normal
  // inventory pause. The runtime releases our handles automatically on mod stop.
  const releaseDirectPause = () => {
    const lease = directPause;
    directPause = undefined;
    pauseTicks = 0;
    live = false;
    if (lease) safe("direct pause release", () => lease.release());
  };
  // Take a new freeze first and hand the old one back after it: no hold gets old, and the world never moves in between.
  const renewDirectPause = () => {
    const lease = directPause;
    if (!lease) return;
    pauseTicks = 0;
    safe("direct pause renewal", () => {
      directPause = pauseGame();
      lease.release();
      log.info("HA Legacy pause renewed", "seconds open", Math.round((Date.now() - openedAt) / 1000));
    });
  };
  const settle = () => { settling?.off(); settling = undefined; held = false; };
  const menuPaused = () => {
    const current = state();
    return current.map !== null && !current.loading && (current.mode === "paused"
      || (current.mode === "play" && live)
      || (current.mode === "play" && directPause !== undefined && permissionHas("camera.write")));
  };
  const dismiss = (reason: string) => {
    generation++;
    returning?.off();
    returning = undefined;
    settle();
    navigation = initialNavigation();
    selectionMemory = {};
    lastMenuFocus = undefined;
    if (resetStatus === "confirm") resetStatus = "idle";
    try { if (window?.isMounted) window.unmount(); }
    finally { window = undefined; releaseDirectPause(); }
    log.info("HA Legacy dismissed", reason, "seconds open", Math.round((Date.now() - openedAt) / 1000));
  };
  const render = () => window?.update(element(generation));
  const closed = (session: number) => safe("renderer back", () => {
    if (session !== generation || returning) return;
    // Diagnostic only: tells a player's Back from a window the host closed itself.
    log.info("HA Legacy close received", navigation.categoryId ?? "overview", "mode", state().mode, "own pause", !!directPause,
      "seconds open", Math.round((Date.now() - openedAt) / 1000));
    if (!studioMode) cue("back");
    lastMenuFocus = navigation.categoryId ? `category:${navigation.lastCategory}` : undefined;
    if (navigation.categoryId === null && resetStatus !== "confirm") { releaseDirectPause(); return; }
    log.info("HA Legacy nested Back", navigation.categoryId ?? "reset", "mode", state().mode, "session", session);
    if (resetStatus === "confirm") resetStatus = "idle";
    // Native Back closes first. Mount the overview directly; opening a retained
    // root before its render commits can briefly expose the stale gallery.
    const origin = menuMap;
    navigation = { ...navigation, categoryId: null };
    let retries = 0;
    const recover = () => {
      returning = undefined;
      safe("return to overview", () => {
        const current = state();
        if (session !== generation || current.map !== origin || current.loading || current.mode === "title" || current.mode === "movie") {
          log.info("HA Legacy Back return skipped", "mode", current.mode, "session", session);
          releaseDirectPause();
          return;
        }
        // Native menus can momentarily report play during a focus transition.
        // Never paint over live gameplay; wait briefly for the paused state.
        if (!menuPaused()) {
          if (++retries <= 6) returning = after(0.05, recover);
          else { releaseDirectPause(); log.info("HA Legacy Back return expired", session); }
          return;
        }
        // Invalidate old close callbacks before dropping the closed gallery.
        generation++;
        if (window?.isMounted) window.unmount();
        settle();
        if (!studioMode) {
          entrance = "back"; held = true;
          const arrived = generation;
          settling = after(BACK_PICTURES_SECONDS, () => { if (arrived !== generation) return; settle(); safe("overview pictures", render); });
        }
        try { window = mount(element(generation), { surface: "window", open: true, focus: true }); }
        catch (error) { releaseDirectPause(); throw error; }
        log.info("HA Legacy Back overview reopened", "replacement", generation);
      });
    };
    returning = after(0, recover);
  });
  // A visible window must not survive leaving the paused campaign. A missing
  // nested onClose still recovers, but an overview close never reopens.
  safe("Back recovery registration", () => {
    if (has("time.every")) registrations.backWatch = every(0.05, () => safe("Back recovery", () => {
      if (directPause && ++pauseTicks >= PAUSE_RENEW_TICKS) renewDirectPause();
      if (!returning && window?.isMounted && window.isOpen) {
        const current = state();
        if (!menuPaused() || current.map !== menuMap || (directPause && !permissionHas("camera.write"))) {
          dismiss(`leaving pause ${current.mode}`);
          return;
        }
      }
      // A native overview close without onClose must not strand our pause.
      if (!returning && (directPause || live) && navigation.categoryId === null && resetStatus !== "confirm"
          && (!window?.isMounted || !window.isOpen)) releaseDirectPause();
      if (!returning && window && (navigation.categoryId !== null || resetStatus === "confirm")
          && (!window.isMounted || !window.isOpen)) {
        log.info("HA Legacy Back recovered missing close callback", generation);
        closed(generation);
      }
    }));
  });
  const studioProps = (): Studio => ({ visible: inspector, left, message, dirty: dirty(), writable,
    change: (id, value) => safe("theme edit", () => { if (!writable) return; draft = editTheme(draft, id, value); message = ""; render(); }),
    save: () => safe("theme save", () => {
      if (!writable) return;
      try { global.set(THEME_KEY, themeDocument(draft)); saved = { ...draft }; message = "Saved (disk write queued)"; }
      catch (error) { message = "Save failed; edits remain unsaved"; log.warn("HA theme save failed", String(error)); }
      render();
    }),
    discard: () => safe("theme discard", () => { draft = { ...saved }; message = "Restored saved values"; render(); }),
    exportTheme: () => safe("theme export", () => { log.info("HA LEGACY THEME", JSON.stringify(themeDocument(draft))); message = "Configuration written to log"; render(); }),
    toggle: () => { inspector = !inspector; render(); }, move: () => { left = !left; render(); },
    overview: () => { navigation = { ...navigation, categoryId: null }; render(); },
    gallery: () => { navigation = { ...navigation, categoryId: navigation.lastCategory }; render(); },
    shopping: navigation.categoryId === "shop",
    shop: () => { shop = { ...shop, note: undefined }; navigation = { ...navigation, categoryId: "shop" }; render(); },
  });
  const element = (session: number) => h(LegacyScreen, { snapshot: legacySnapshot(implemented, locked), navigation, selectionMemory, theme: theme(), entrance, held, wallet: wallet(),
    shop, changeShop: (next, action) => safe("shop preview", () => {
      if (session !== generation || returning || navigation.categoryId !== "shop" || !menuPaused()) return;
      const i = next.selected;
      if (action === "equip" && !studioMode && !purchases.owned.includes(COSMETICS[i].id)) {
        shop = { ...next, equipped: shop.equipped, asked: shop.asked };
        cue(buy(i) ? "unlock" : "confirm");
        render();
        return;
      }
      shop = { ...next, equipped: shop.equipped, note: shopNote(i), asked: undefined };
      if (action === "equip") {
        // Studio only edits the look of the screen, never what Link wears.
        if (studioMode) { shop.note = "Studio: cosmetics are not changed here."; render(); return; }
        if (!cosmeticWritable[i]) { render(); return; }
        const item = COSMETICS[i], equipped = !shop.equipped[i];
        const off = equipped ? displaced(i, shop.equipped) : [];
        try {
          for (const j of off) global.set(COSMETICS[j].key, null);
          global.set(item.key, equipped ? { version: 1, finish: item.finish } : null);
        } catch {
          shop.note = "Could not save. Previous choice kept.";
          render();
          return;
        }
        shop.equipped = shop.equipped.map((value, j) => j === i ? equipped : value && !off.includes(j));
        sendCosmetics();
      }
      if (action !== "focus") cue("confirm");
      render();
    }),
    ...(studioMode ? { studio: studioProps() } : {}),
    focused: key => {
      if (!studioMode && lastMenuFocus !== undefined && lastMenuFocus !== key) cue("move");
      lastMenuFocus = key;
    },
    reset: {
      status: resetStatus,
      ask: () => safe("reset confirmation", () => {
        if (studioMode || navigation.categoryId !== null || resetStatus === "pending") return;
        resetStatus = "confirm"; render();
      }),
      cancel: () => safe("reset cancel", () => {
        if (resetStatus === "confirm") { resetStatus = "idle"; render(); }
      }),
      confirm: () => safe("reset request", () => {
        if (studioMode || navigation.categoryId !== null || resetStatus !== "confirm" || !menuPaused()) return;
        try {
          requestAchievementReset(global);
          resetStatus = "pending";
          log.info("HA achievement reset requested for next mod startup");
        } catch (error) {
          resetStatus = "failed";
          log.warn("HA achievement reset request failed", String(error));
        }
        render();
      }),
    },
    shortcut: studioMode ? !!registrations.studioPress : !!registrations.keyPress, closed: () => closed(session),
    open: id => safe("category", () => {
      if (!studioMode) cue("confirm");
      // Initial automatic focus on the new page is silent.
      lastMenuFocus = undefined;
      if (id === "shop") {
        if (studioMode || session !== generation || returning || navigation.categoryId !== null || resetStatus === "confirm") return;
        shop = { ...shop, note: shopNote(shop.selected), asked: undefined };
      }
      navigation = { categoryId: id, lastCategory: id };
      render();
    }) });
  const open = (source: "System" | "shortcut" | "studio" | "direct") => safe("open", () => {
    if (returning || window?.isMounted && window.isOpen) return;
    // A fresh root drops stale focus, scroll offsets and category selection.
    generation++;
    menuMap = state().map;
    countPurse();
    openedAt = Date.now();
    studioMode = source === "studio"; inspector = true; left = false;
    navigation = initialNavigation();
    selectionMemory = {};
    lastMenuFocus = `category:${navigation.lastCategory}`;
    if (resetStatus === "confirm") resetStatus = "idle";
    settle();
    entrance = studioMode ? "still" : "open";
    if (window?.isMounted) window.unmount();
    window = mount(element(generation), { surface: "window", open: true, focus: true });
    if (source === "System" || source === "direct") cue("confirm");
    log.info("HA Legacy open completed", source);
  });
  const openDirect = () => safe("direct shortcut", () => {
    if (returning || directPause || window?.isMounted && window.isOpen) return;
    const current = state();
    // Startup consent includes camera.write. Never issue another request from L3.
    if (current.mode !== "play" || current.loading || !current.map) return;
    if (setting("legacy_freeze") === false) { live = true; open("direct"); if (!window?.isMounted || !window.isOpen) live = false; return; }
    if (!has("game.pause") || !permissionHas("camera.write")) return;
    // A photo-mode style world freeze, not the game's inventory pause.
    directPause = pauseGame();
    try { open("direct"); }
    finally { if (!window?.isMounted || !window.isOpen) releaseDirectPause(); }
  });
  const refocus = () => safe("direct refocus", () => {
    if (studioMode || returning || !window?.isMounted || !window.isOpen || !menuPaused()
        || state().map !== menuMap) return;
    // Preserve the active overview category on a fresh native root. Gallery
    // selection lives in selectionMemory; reset confirmation always focuses Cancel.
    if (navigation.categoryId === null && resetStatus !== "confirm") {
      const category = legacySnapshot(implemented, locked).categories.find(c => lastMenuFocus === `category:${c.id}`);
      if (lastMenuFocus === "category:shop") navigation = { ...navigation, lastCategory: "shop" };
      else if (category) navigation = { ...navigation, lastCategory: category.id };
    }
    // Only an explicit L3 press may reclaim focus. Never repeatedly steal it
    // from the host. Invalidate the old root's close callback before unmounting.
    generation++;
    try {
      window.unmount();
      settle();
      entrance = "back";
      window = mount(element(generation), { surface: "window", open: true, focus: true });
    } catch (error) {
      dismiss("refocus failed");
      throw error;
    }
    log.info("HA Legacy L3 refocused", navigation.categoryId ?? "overview", generation);
  });
  const showNext = () => safe("notification", () => {
    if (toastTimer || !notices.length) return;
    const id = notices.shift()!;
    const snapshot = legacySnapshot(implemented, locked);
    const category = snapshot.categories.find(c => c.entries.some(e => e.id === id));
    const entry = category?.entries.find(e => e.id === id);
    if (!category || !entry?.unlocked) return;
    // Only accepted new awards reach the queue. HUD roots never capture input.
    toast = mount(h(LegacyToast, { entry, category, theme: theme(), animated: true }), { surface: "hud", region: "top", id: "legacy_unlock",
      title: "Achievement unlocked", margin: theme().toastMargin, hideWithGame: false, for: TOAST_SECONDS });
    try {
      // Let the native exit finish before mounting the next notice.
      toastTimer = after(TOAST_SECONDS + TOAST_EXIT_SECONDS + 0.15, () => {
        toastTimer = undefined;
        safe("notification cleanup", () => { if (toast?.isMounted) toast.unmount(); });
        toast = undefined;
        showNext();
      });
      log.info("HA Legacy notification shown", id);
      cue("unlock");
    } catch (error) {
      if (toast.isMounted) toast.unmount();
      toast = undefined;
      throw error;
    }
  });
  safe("pause button registration", () => {
    if (!has("game.pauseMenu.addButton")) return;
    const button = pauseMenu.addButton({ label: TITLE });
    try {
      registrations.buttonPress = button.pressed.on(() => open("System"));
      registrations.button = button;
      log.info("HA Legacy System button registered");
    } catch (error) {
      button.release();
      throw error;
    }
  });
  // The controller button the player chose for the menu, read from its setting whenever it is needed. Null: none.
  let chord: Chord = readChord("ls"), chordText: unknown = "ls", openKeyName: unknown = null;
  const readButton = () => {
    try {
      const value: unknown = setting(OPEN_BUTTON);
      if (typeof value !== "object" || value === null) return;
      const text: unknown = "pad" in value ? value.pad : null;
      openKeyName = "key" in value ? value.key : null;
      if (text !== chordText) { chordText = text; chord = readChord(text); }
    } catch { /* The last known button stays. */ }
  };
  // A key, in play or in the game's own pause.
  const pressed = () => {
    if (paused()) open("shortcut");
    else openDirect();
  };
  safe("shortcut registration", () => {
    if (!has("input.action")) return;
    const key = action(SHORTCUT);
    try {
      registrations.keyPress = key.pressed.on(() => safe("shortcut press", pressed));
      registrations.key = key;
      log.info("HA Legacy shortcut registered");
    } catch (error) {
      key.release();
      throw error;
    }
  });
  safe("menu button registration", () => {
    if (!has("input.action")) return;
    const key = action(OPEN_BUTTON);
    try {
      registrations.openPress = key.pressed.on(() => safe("menu button press", () => {
        // Controller buttons are left to the direct input below: here counts only a key, or a button the controller's state does not name.
        readButton();
        if (openKeyName === null && (chordText === null || chord !== null)) return;
        if (has("input.pad.state") && Object.values(pad.state().buttons).some(down => down)) return;
        pressed();
      }));
      registrations.openKey = key;
    } catch (error) {
      key.release();
      throw error;
    }
  });
  safe("direct shortcut registration", () => {
    if (!has("input.pad.state") || !has("game.update") || !has("game.pause") || !has("permissions.has") || !has("time.every")) return;
    // The pinned runtime does not dispatch the controller-only manifest action.
    // Read the existing input.read snapshot. The chosen button (L3) opens from live gameplay,
    // or explicitly restores focus to an existing regular Legacy window.
    let l3Armed = false;
    let wasOpen = false;
    registrations.directPress = update.on(() => safe("direct input", () => {
      const current = state();
      const isOpen = !!(window?.isMounted && window.isOpen);
      // Require a fresh release across opening/closing, including native Back.
      if (isOpen !== wasOpen) { l3Armed = false; wasOpen = isOpen; }
      if (returning || current.loading || !current.map
          || (isOpen ? studioMode || !menuPaused() || current.map !== menuMap
                     : current.mode !== "play" || !!directPause)) { l3Armed = false; return; }
      const input = pad.state();
      if (!input.connected) { l3Armed = false; return; }
      readButton();
      if (!chordHeld(chord, input)) { l3Armed = true; return; }
      if (!l3Armed) return;
      l3Armed = false;
      if (isOpen) refocus();
      else openDirect();
    }));
  });
  safe("direct pause lifecycle registration", () => {
    if (has("game.paused")) registrations.pauseChange = pauseChanged.on(event => safe("native pause", () => {
      if (directPause && event.game) dismiss("native pause opened");
    }));
    if (has("permissions.changed")) registrations.permissionChange = permissionChanged.on(event => safe("pause permission", () => {
      if (directPause && event.permission === "camera.write" && !event.granted) dismiss("pause permission revoked");
    }));
  });
  if (STUDIO_ENABLED) safe("studio shortcut registration", () => {
    if (!has("input.action")) return;
    const key = action(STUDIO_SHORTCUT);
    try {
      registrations.studioPress = key.pressed.on(() => safe("studio open", () => { if (paused()) open("studio"); }));
      registrations.studioKey = key;
    } catch (error) { key.release(); throw error; }
  });
  return id => {
    safe("refresh", () => {
      if (window?.isMounted && window.isOpen) render();
    });
    // No hydration notifications: this callback is invoked only after queueUnlock succeeds.
    notices.push(id);
    showNext();
  };
}
