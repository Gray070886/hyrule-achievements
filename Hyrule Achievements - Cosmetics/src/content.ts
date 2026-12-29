import { flag } from "longshot/content";
const name = flag({ id: "Shine", kind: "bool", default: false });
if (name !== "M24b524f0.Shine") throw new Error("Master Sword switch name mismatch");
// Read by the optional sword, shield and tunic surfaces. The normal surface shows by default.
if (flag({ id: "GoldVisible", kind: "bool", default: false }) !== "M24b524f0.GoldVisible") throw new Error("Gold switch name mismatch");
if (flag({ id: "ShieldVisible", kind: "bool", default: true }) !== "M24b524f0.ShieldVisible") throw new Error("Shield switch name mismatch");
if (flag({ id: "SwordGold", kind: "bool", default: false }) !== "M24b524f0.SwordGold") throw new Error("Gold sword switch name mismatch");
if (flag({ id: "SwordSteel", kind: "bool", default: true }) !== "M24b524f0.SwordSteel") throw new Error("Sword switch name mismatch");
if (flag({ id: "TunicGold", kind: "bool", default: false }) !== "M24b524f0.TunicGold") throw new Error("Gold tunic switch name mismatch");
if (flag({ id: "TunicGreen", kind: "bool", default: true }) !== "M24b524f0.TunicGreen") throw new Error("Tunic switch name mismatch");
// Dark Link. Each plain switch covers one group of parts that the game hides together.
for (const [id, shown] of [["OutfitPlain", true], ["BootsPlain", true], ["GlovesPlain", true], ["BodyPlain", true], ["GauntletPlain", true], ["MenuGreen", true], ["MenuGold", false], ["YoungGreen", true], ["YoungGold", false],
  ["TunicSheikah", false], ["TunicGerudo", false], ["MenuSheikah", false], ["MenuGerudo", false], ["YoungSheikah", false], ["YoungGerudo", false],
  ["YoungDark", false], ["YoungPlain", false], ["SwordDark", false], ["ShieldDark", false],
  ["DarkOutfit", false], ["DarkBoots", false], ["DarkGloves", false], ["DarkBody", false]] as const) {
  if (flag({ id, kind: "bool", default: shown }) !== "M24b524f0." + id) throw new Error("Dark Link switch name mismatch: " + id);
}
