import type { Value } from "longshot";

// Stable property IDs are a development data contract, not asset filenames.
// Keep old IDs when replacing artwork. Add defaults for new elements; never
// serialize all defaults into the owner's override document.
export const THEME_KEY = "legacy.theme.overrides";
export const STUDIO_ENABLED = false; // Remove Studio controls/binding for release.
export const STUDIO_SHORTCUT = "legacy_studio";
export const GROUPS = ["Background", "Header", "Subtitle", "Outer frame", "Layout", "Categories", "Gallery", "Detail", "Footer", "Notification", "Shop button", "Delete button", "Shop panels", "Shop list", "Shop rows", "Shop glow", "Shop preview", "Shop gems", "Card frame", "Card artwork", "Card labels", "Card progress"] as const;
type Group = typeof GROUPS[number];
type Field = { group: Group; label: string; initial: number; min: number; max: number; step: number };
const f = (group: Group, label: string, initial: number, min: number, max: number, step = 1): Field => ({ group, label, initial, min, max, step });
export const FIELDS = {
  bgWidth: f("Background", "Width %", 98, 40, 180), bgHeight: f("Background", "Height %", 98, 40, 180),
  bgX: f("Background", "Horizontal offset %", 0, -40, 40), bgY: f("Background", "Vertical offset %", 0, -40, 40),
  bgOpacity: f("Background", "Artwork opacity %", 100, 0, 100, 5),
  backingOpacity: f("Background", "Solid backing opacity %", 0, 0, 100, 5),
  headerWidth: f("Header", "Artwork width %", 66, 40, 100), headerHeight: f("Header", "Row height", 140, 90, 190, 2),
  headerArtHeight: f("Header", "Artwork height %", 100, 50, 130), headerX: f("Header", "Artwork X %", 0, -15, 15), headerY: f("Header", "Artwork Y %", 0, -30, 30),
  headerFont: f("Header", "Title size", 46, 24, 68), headerTextTop: f("Header", "Title top padding", 16, 0, 70, 2),
  resetSize: f("Header", "Reset button size (px)", 100, 32, 200, 2),
  resetX: f("Header", "Reset right inset (px)", 56, 0, 320, 2),
  resetY: f("Header", "Reset top inset (px)", 48, 0, 240, 2),
  subtitleWidth: f("Subtitle", "Row width", 800, 480, 1200, 10), subtitleHeight: f("Subtitle", "Row height", 56, 40, 100, 2),
  subtitleArtWidth: f("Subtitle", "Artwork width %", 100, 65, 130), subtitleArtHeight: f("Subtitle", "Artwork height %", 100, 65, 130),
  subtitleFont: f("Subtitle", "Text size", 25, 18, 38), subtitleTextTop: f("Subtitle", "Text top padding", 6, 0, 24, 2),
  frameInset: f("Outer frame", "Inset %", 0, 0, 10), frameOpacity: f("Outer frame", "Opacity %", 100, 0, 100, 5),
  frameWidth: f("Outer frame", "Width %", 100, 50, 100), frameHeight: f("Outer frame", "Height %", 100, 50, 100),
  frameX: f("Outer frame", "Horizontal offset %", 0, -20, 20), frameY: f("Outer frame", "Vertical offset %", 0, -20, 20),
  marginX: f("Layout", "Side padding", 44, 40, 120, 4), marginTop: f("Layout", "Top padding", 32, 16, 80, 2),
  marginBottom: f("Layout", "Bottom padding", 12, 12, 60, 2), mainGap: f("Layout", "Section spacing", 8, 8, 40, 2),
  cardGap: f("Categories", "Card spacing", 10, 10, 40, 2), cardIcon: f("Categories", "Icon size", 68, 48, 144, 4),
  cardTitle: f("Categories", "Title size", 29, 20, 40), cardSubtitle: f("Categories", "Subtitle size", 19, 14, 28),
  cardCount: f("Categories", "Count size", 21, 18, 34), cardPadding: f("Categories", "Text panel padding", 22, 8, 30, 2),
  progressHeight: f("Categories", "Progress fill height", 5, 3, 16),
  cardFrameOpacity: f("Categories", "Frame opacity %", 100, 0, 100, 5),
  cardArtPadding: f("Categories", "Frame content inset", 26, 18, 48, 2),
  cardPlaqueHeight: f("Categories", "Title plaque height", 60, 38, 84, 2),
  cardPlaqueOpacity: f("Categories", "Title plaque opacity %", 100, 0, 100, 5),
  progressHousingHeight: f("Categories", "Progress housing height", 28, 14, 40, 2),
  progressHousingOpacity: f("Categories", "Progress housing opacity %", 100, 0, 100, 5),
  // Category-only visual controls. Existing IDs and group order are unchanged.
  cardFrameLayer: f("Card frame", "Frame layer (0 back / 1 front)", 1, 0, 1),
  cardFrameScale: f("Card frame", "Frame thickness %", 100, 50, 160, 5),
  cardFrameWidth: f("Card frame", "Frame width %", 100, 50, 100), cardFrameHeight: f("Card frame", "Frame height %", 100, 50, 100),
  cardFrameX: f("Card frame", "Frame X (px)", 0, -60, 60, 2), cardFrameY: f("Card frame", "Frame Y (px)", 0, -60, 60, 2),
  cardBannerWidth: f("Card artwork", "Illustration width %", 100, 50, 100), cardBannerHeight: f("Card artwork", "Illustration height %", 100, 50, 100),
  cardBannerX: f("Card artwork", "Illustration X (px)", 0, -60, 60, 2), cardBannerY: f("Card artwork", "Illustration Y (px)", 18, -60, 60, 2),
  cardBannerOpacity: f("Card artwork", "Illustration opacity %", 100, 0, 100, 5),
  cardLabelBackingOpacity: f("Card artwork", "Label backing opacity %", 60, 0, 100, 5),
  cardIconX: f("Card artwork", "Icon X (px)", 0, -60, 60, 2), cardIconY: f("Card artwork", "Icon Y (px)", 0, -60, 60, 2),
  cardPlaqueLayer: f("Card labels", "Plaque layer (0 back / 1 front)", 0, 0, 1),
  cardPlaqueWidth: f("Card labels", "Plaque width %", 100, 50, 100),
  cardPlaqueWidePadding: f("Card labels", "Top row plaque side padding (px)", 76, 0, 100, 4),
  cardPlaqueSmallPadding: f("Card labels", "Bottom row plaque side padding (px)", 0, 0, 100, 4),
  cardPlaqueX: f("Card labels", "Plaque X (px)", 0, -60, 60, 2), cardPlaqueY: f("Card labels", "Plaque Y (px)", -6, -60, 60, 2),
  cardTitleX: f("Card labels", "Title X (px)", 0, -60, 60, 2), cardTitleY: f("Card labels", "Title Y (px)", -6, -40, 40, 2),
  cardSubtitleX: f("Card labels", "Description X (px)", 0, -60, 60, 2), cardSubtitleY: f("Card labels", "Description Y (px)", 4, -40, 40, 2),
  cardCountX: f("Card labels", "Count X (px)", 0, -60, 60, 2), cardCountY: f("Card labels", "Count Y (px)", 2, -40, 40, 2),
  progressHousingLayer: f("Card progress", "Housing layer (0 back / 1 front)", 0, 0, 1),
  progressHousingWidth: f("Card progress", "Bar width %", 97, 50, 100),
  progressHousingWidePadding: f("Card progress", "Top row progress side padding (px)", 64, 0, 100, 4),
  progressHousingSmallPadding: f("Card progress", "Bottom row progress side padding (px)", 4, 0, 100, 4),
  progressHousingX: f("Card progress", "Bar X (px)", 0, -60, 60, 2), progressHousingY: f("Card progress", "Bar Y (px)", 0, -40, 40, 2),
  progressChannelWidth: f("Card progress", "Fill channel width %", 88, 60, 88),
  galleryGap: f("Gallery", "Detail gap", 28, 16, 56, 2), rowHeight: f("Gallery", "Row height", 320, 180, 320, 4),
  tileGap: f("Gallery", "Column spacing", 6, 0, 192, 2), tileIcon: f("Gallery", "Icon size", 88, 0, 2048, 4),
  tileFont: f("Gallery", "Title size", 20, 14, 256, 2), tileStatus: f("Gallery", "Status icon size", 100, 0, 2048, 4),
  // Large finite bounds protect the native renderer from invalid/unbounded geometry.
  // Negative insets are visual overhangs, not negative layout padding.
  tileInset: f("Gallery", "Frame inset (signed px)", -5, -512, 128, 2), tileOpacity: f("Gallery", "Tile backing opacity %", 0, 0, 100, 2),
  tileGlowOpacity: f("Gallery", "Selection artwork opacity %", 100, 0, 100, 5),
  tileGlowInset: f("Gallery", "Selection glow inset (signed px)", -44, -512, 128, 2),
  tileHoverInsetX: f("Gallery", "Hover / focus horizontal inset", 5, 0, 40),
  tileHoverInsetY: f("Gallery", "Hover / focus vertical inset", 5, 0, 40),
  tileArtInset: f("Gallery", "Illustration inset (signed px)", 22, -512, 128, 2),
  tileIllustrationOpacity: f("Gallery", "Illustration opacity %", 100, 0, 100, 5),
  tileIconX: f("Gallery", "Icon X (px)", 0, -1024, 1024, 4), tileIconY: f("Gallery", "Icon Y (px)", -44, -1024, 1024, 4),
  tileTitleX: f("Gallery", "Title X (px)", 0, -1024, 1024, 4), tileTitleY: f("Gallery", "Title Y (px)", 22, -1024, 1024, 4),
  tileStatusX: f("Gallery", "Status X (px)", 96, -1024, 1024, 4), tileStatusY: f("Gallery", "Status Y (px)", 81, -1024, 1024, 4),
  detailWidth: f("Detail", "Panel width", 550, 480, 740, 10), detailPadding: f("Detail", "Content padding", 66, 36, 88, 2),
  detailIcon: f("Detail", "Title top / placeholder spacing", 304, 100, 480, 4), detailTitle: f("Detail", "Title size", 38, 22, 48),
  detailDescription: f("Detail", "Description size", 19, 18, 36), detailStatus: f("Detail", "Status size", 24, 18, 34),
  detailGap: f("Detail", "Content spacing", 24, 10, 40, 2), detailOpacity: f("Detail", "Frame opacity %", 100, 0, 100, 5),
  // Independent clipped illustration; inset controls resize the mask without scaling art.
  detailArtSize: f("Detail", "Background artwork size (px)", 460, 100, 1400, 10),
  detailArtX: f("Detail", "Background artwork X (px)", 0, -400, 400, 4),
  detailArtY: f("Detail", "Background artwork Y (px)", -72, -400, 400, 4),
  detailArtInsetX: f("Detail", "Mask width inset (px)", 36, 0, 140, 4),
  detailArtInsetY: f("Detail", "Mask height inset (px)", 0, 0, 140, 4),
  detailArtOpacity: f("Detail", "Background artwork opacity %", 100, 0, 100, 5),
  detailMaskX: f("Detail", "Mask X (px)", 0, -100, 100, 4),
  detailMaskY: f("Detail", "Mask Y (px)", 0, -100, 100, 4),
  trimHeight: f("Footer", "Divider height", 8, 2, 22), footerFont: f("Footer", "Prompt text size", 24, 16, 32),
  footerIcon: f("Footer", "Prompt icon size", 32, 24, 56, 2),
  footerX: f("Footer", "Prompt group X (px)", 0, -200, 100, 2),
  footerY: f("Footer", "Prompt group Y (px)", -14, -160, 80, 2),
  toastWidth: f("Notification", "Width", 660, 480, 900, 10), toastPadding: f("Notification", "Padding", 16, 8, 80, 2),
  toastIcon: f("Notification", "Icon size", 132, 16, 200, 2), toastTitle: f("Notification", "Title size", 30, 20, 40),
  toastDescription: f("Notification", "Description size", 16, 14, 28), toastMargin: f("Notification", "Top margin", 18, 0, 400, 2),
  // Additive notification-only geometry; previous defaults and field IDs stay intact.
  toastGap: f("Notification", "Thumbnail / text spacing", 0, 0, 60, 2),
  toastTextGap: f("Notification", "Text line spacing", 0, 0, 24),
  toastFrameSize: f("Notification", "Thumbnail frame size", 154, 64, 220, 2),
  toastFrameX: f("Notification", "Thumbnail X (px)", -80, -80, 80, 2), toastFrameY: f("Notification", "Thumbnail Y (px)", -26, -80, 80, 2),
  toastIconX: f("Notification", "Icon X (px)", 0, -80, 80, 2), toastIconY: f("Notification", "Icon Y (px)", 0, -80, 80, 2),
  toastPlateInsetX: f("Notification", "Plate horizontal inset (px)", 8, -60, 40, 2),
  toastPlateInsetY: f("Notification", "Plate vertical inset (px)", 0, -60, 20, 2),
  toastPlateX: f("Notification", "Plate X (px)", 74, -80, 80, 2), toastPlateY: f("Notification", "Plate Y (px)", -24, -80, 80, 2),
  toastHeading: f("Notification", "Unlocked heading size", 19, 14, 40),
  toastHeadingX: f("Notification", "Heading X (px)", 10, -80, 80, 2), toastHeadingY: f("Notification", "Heading Y (px)", -36, -80, 80, 2),
  toastTitleX: f("Notification", "Title X (px)", -8, -80, 80, 2), toastTitleY: f("Notification", "Title Y (px)", -32, -80, 80, 2),
  toastDescriptionX: f("Notification", "Description X (px)", 0, -80, 80, 2), toastDescriptionY: f("Notification", "Description Y (px)", -28, -80, 80, 2),
  // Cosmetic Shop. Additive only: the shop never reuses another screen's settings.
  shopListWidth: f("Shop panels", "List panel width %", 36, 25, 50), shopPanelGap: f("Shop panels", "Space between panels", 28, 0, 80, 2),
  shopListOpacity: f("Shop panels", "List panel opacity %", 100, 0, 100, 5),
  shopListInsetX: f("Shop panels", "List frame width inset (px)", 0, -40, 60, 2), shopListInsetY: f("Shop panels", "List frame height inset (px)", 0, -40, 60, 2),
  shopPreviewOpacity: f("Shop panels", "Preview panel opacity %", 100, 0, 100, 5),
  shopPreviewInsetX: f("Shop panels", "Preview frame width inset (px)", 0, -40, 60, 2), shopPreviewInsetY: f("Shop panels", "Preview frame height inset (px)", 0, -40, 60, 2),
  shopListPadX: f("Shop list", "Side padding", 32, 0, 100, 2), shopListPadTop: f("Shop list", "Top padding", 26, 0, 100, 2),
  shopListPadBottom: f("Shop list", "Bottom padding", 28, 0, 100, 2), shopListGap: f("Shop list", "Heading / list spacing", 10, 0, 60, 2),
  shopHeadingFont: f("Shop list", "Heading size", 30, 16, 56), shopHeadingX: f("Shop list", "Heading X (px)", 0, -300, 300, 4),
  shopHeadingY: f("Shop list", "Heading Y (px)", 0, -60, 60, 2),
  shopCountFont: f("Shop list", "Equipped count size", 20, 14, 40), shopCountX: f("Shop list", "Equipped count X (px)", 0, -300, 300, 4),
  shopCountY: f("Shop list", "Equipped count Y (px)", 0, -60, 60, 2),
  shopRowHeight: f("Shop rows", "Row height", 92, 56, 180, 2), shopRowGap: f("Shop rows", "Space between rows", 0, 0, 60, 2),
  shopRowPadX: f("Shop rows", "Text side padding", 44, 0, 120, 2), shopRowTextGap: f("Shop rows", "Title / item spacing", 2, 0, 30),
  shopRowTitle: f("Shop rows", "Title size", 27, 14, 48), shopRowTitleX: f("Shop rows", "Title and item X (px)", 0, -200, 200, 2),
  shopRowTitleY: f("Shop rows", "Title and item Y (px)", 0, -40, 40),
  shopRowTarget: f("Shop rows", "Item text size", 18, 12, 36),
  shopRowStatus: f("Shop rows", "Equip text size", 21, 12, 40), shopRowStatusX: f("Shop rows", "Equip text X (px)", 0, -200, 200, 2),
  shopRowStatusY: f("Shop rows", "Equip text Y (px)", 0, -40, 40),
  shopRowOpacity: f("Shop rows", "Row frame opacity %", 100, 0, 100, 5),
  shopRowInsetX: f("Shop rows", "Row frame width inset (px)", 0, -40, 60), shopRowInsetY: f("Shop rows", "Row frame height inset (px)", 0, -30, 30),
  shopGlowSize: f("Shop glow", "Glow size (+ bigger / - smaller)", 6, -40, 60),
  shopGlowOpacity: f("Shop glow", "Glow opacity %", 100, 0, 100, 5),
  shopGlowInsetX: f("Shop glow", "Width inset only (- wider)", -32, -100, 60), shopGlowInsetY: f("Shop glow", "Height inset only (- taller)", -35, -100, 40),
  shopArtInsetX: f("Shop preview", "Picture side edge under frame (px)", 17, 0, 60), shopArtInsetY: f("Shop preview", "Picture top / bottom edge under frame (px)", 17, 0, 60),
  shopShadeHeight: f("Shop preview", "Text shade height %", 50, 10, 100, 5), shopShadeOpacity: f("Shop preview", "Text shade opacity %", 100, 0, 100, 5),
  shopPreviewPadBottom: f("Shop preview", "Bottom padding", 40, 0, 300, 2), shopLoreGap: f("Shop preview", "Name / description spacing", 10, 0, 60),
  shopLoreFont: f("Shop preview", "Description size", 22, 12, 44), shopLoreWidth: f("Shop preview", "Description width", 860, 300, 1200, 10),
  shopLoreX: f("Shop preview", "Description X (px)", 0, -400, 400, 4), shopLoreY: f("Shop preview", "Description Y (px)", 0, -500, 60, 2),
  shopNameGems: f("Shop preview", "Name banner triangles (0 off / 1 on)", 1, 0, 1),
  shopNameWidth: f("Shop preview", "Name banner width", 520, 300, 1100, 10), shopNameHeight: f("Shop preview", "Name banner height", 70, 40, 180, 2),
  shopNameOpacity: f("Shop preview", "Name banner opacity %", 100, 0, 100, 5),
  shopNameX: f("Shop preview", "Name banner X (px)", 0, -400, 400, 4), shopNameY: f("Shop preview", "Name banner Y (px)", 0, -600, 60, 2),
  shopNameFont: f("Shop preview", "Name text size", 28, 16, 60), shopNameTextX: f("Shop preview", "Name text X (px)", 0, -200, 200, 2),
  shopNameTextY: f("Shop preview", "Name text Y (px)", 0, -40, 40),
  shopImageSize: f("Shop preview", "Picture zoom %", 100, 100, 250, 5),
  shopImageX: f("Shop preview", "Picture X (px)", 0, -400, 400, 4), shopImageY: f("Shop preview", "Picture Y (px)", 0, -300, 300, 4),
  shopNoteFont: f("Shop preview", "Message size", 18, 12, 40), shopNoteX: f("Shop preview", "Message X (px)", 0, -400, 400, 4),
  shopNoteY: f("Shop preview", "Message Y (px)", 0, -400, 60, 2),
  shopWalletFont: f("Shop gems", "Shop purse text size", 24, 12, 48), shopWalletIcon: f("Shop gems", "Shop purse icon size", 34, 12, 80, 2),
  shopWalletX: f("Shop gems", "Shop purse X (px)", 0, -300, 300, 2), shopWalletY: f("Shop gems", "Shop purse Y (px)", 0, -100, 100, 2),
  shopPriceFont: f("Shop gems", "Row price text size", 21, 12, 40), shopPriceIcon: f("Shop gems", "Row price icon size", 26, 10, 60, 2),
  shopPriceX: f("Shop gems", "Row price X (px)", 0, -300, 200, 2), shopPriceY: f("Shop gems", "Row price Y (px)", 0, -40, 40),
  shopNeedFont: f("Shop gems", "Requirement text size", 20, 12, 40), shopNeedX: f("Shop gems", "Requirement X (px)", 0, -400, 400, 4),
  shopNeedY: f("Shop gems", "Requirement Y (px)", 0, -400, 60, 2),
  overviewGemIcon: f("Subtitle", "Gem size", 34, 0, 80, 2), overviewGemFont: f("Subtitle", "Gem number size", 25, 12, 48),
  overviewGemX: f("Subtitle", "Gem X (px)", 0, -600, 600, 2), overviewGemY: f("Subtitle", "Gem Y (px)", 0, -200, 200, 2),
  detailGemIcon: f("Detail", "Gem size", 30, 0, 100, 2), detailGemFont: f("Detail", "Gem number size", 24, 12, 48),
  detailGemX: f("Detail", "Gem X (px)", 0, -300, 300, 2), detailGemY: f("Detail", "Gem Y (px)", 0, -240, 100, 2),
  toastGemIcon: f("Notification", "Gem size", 44, 0, 100, 2), toastGemFont: f("Notification", "Gem number size", 24, 12, 48),
  toastGemX: f("Notification", "Gem X (px)", 0, -400, 200, 2), toastGemY: f("Notification", "Gem Y (px)", -24, -100, 100, 2),
  shopBtnWidth: f("Shop button", "Button width", 290, 120, 500, 2), shopBtnHeight: f("Shop button", "Button height", 200, 60, 400, 2),
  shopBtnX: f("Shop button", "Button X (px)", 46, 0, 1700, 2), shopBtnY: f("Shop button", "Button Y (px)", 34, 0, 900, 2),
  shopBtnFrameOpacity: f("Shop button", "Frame opacity %", 100, 0, 100, 5),
  shopBtnFrameInsetX: f("Shop button", "Frame width inset (px)", 0, -60, 60), shopBtnFrameInsetY: f("Shop button", "Frame height inset (px)", 0, -60, 60),
  shopBtnArtInsetX: f("Shop button", "Picture side cut (px)", 24, 0, 100), shopBtnArtInsetY: f("Shop button", "Picture top / bottom cut (px)", 22, 0, 100),
  shopBtnArtSize: f("Shop button", "Picture zoom %", 100, 100, 300, 5),
  shopBtnArtX: f("Shop button", "Picture X (px)", 0, -200, 200, 2), shopBtnArtY: f("Shop button", "Picture Y (px)", 0, -200, 200, 2),
  shopBtnArtOpacity: f("Shop button", "Picture opacity %", 100, 0, 100, 5),
  shopBtnPlaqueWidth: f("Shop button", "Title plaque width", 232, 60, 500, 2), shopBtnPlaqueHeight: f("Shop button", "Title plaque height", 42, 20, 120, 2),
  shopBtnPlaqueX: f("Shop button", "Title plaque X (px)", 0, -200, 200, 2), shopBtnPlaqueY: f("Shop button", "Title plaque Y (px)", 36, -200, 200, 2),
  shopBtnPlaqueOpacity: f("Shop button", "Title plaque opacity %", 100, 0, 100, 5),
  shopBtnFont: f("Shop button", "Title size", 20, 10, 48), shopBtnTextX: f("Shop button", "Title X (px)", 0, -100, 100), shopBtnTextY: f("Shop button", "Title Y (px)", 0, -60, 60),
  deleteFrameOpacity: f("Delete button", "Frame opacity %", 100, 0, 100, 5), deleteFrameInset: f("Delete button", "Frame inset (px)", 0, -40, 40),
  deleteIconSize: f("Delete button", "Icon size %", 60, 10, 120, 2),
  deleteIconX: f("Delete button", "Icon X (px)", 0, -60, 60), deleteIconY: f("Delete button", "Icon Y (px)", 0, -60, 60),
} satisfies Record<string, Field>;
// The older position controls keep their IDs and Header place, and are repeated here.
export const groupFields = (group: string): ThemeId[] =>
  fieldIds.filter(id => FIELDS[id].group === group || group === "Delete button" && ["resetSize", "resetX", "resetY"].includes(id));
export type ThemeId = keyof typeof FIELDS;
export type Theme = Record<ThemeId, number>;
export type Overrides = Record<string, Value>;
export const fieldIds = Object.keys(FIELDS) as ThemeId[];
const object = (v: Value): v is { readonly [key: string]: Value } => !!v && typeof v === "object" && !Array.isArray(v);
export function readTheme(value: Value): Overrides {
  if (value === null) return {};
  if (!object(value) || value.schema !== 1 || !object(value.overrides)) throw new Error("Unsupported Legacy theme document; not overwritten");
  // Unknown properties survive a save in this version (forward/additive compatibility).
  return { ...value.overrides };
}
export function effectiveTheme(overrides: Overrides): Theme {
  return Object.fromEntries(fieldIds.map(id => {
    const field = FIELDS[id], v = overrides[id];
    return [id, typeof v === "number" && Number.isFinite(v) ? Math.max(field.min, Math.min(field.max, Math.round(v))) : field.initial];
  })) as Theme;
}
export function editTheme(overrides: Overrides, id: ThemeId, value: number | null): Overrides {
  const next = { ...overrides };
  if (value === null) delete next[id];
  else if (Number.isFinite(value)) next[id] = Math.max(FIELDS[id].min, Math.min(FIELDS[id].max, Math.round(value)));
  return next;
}
export const themeDocument = (overrides: Overrides): Value => ({ schema: 1, overrides });
