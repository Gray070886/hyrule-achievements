import { flags, state, update } from "longshot/game";
import { emit, event, running } from "longshot/mods";
import { set as setPlayer } from "longshot/player";
import { json } from "longshot/files";
import log from "longshot/log";
import { afterPayment, bootsBare, desiredGlow, handsBare, kokiriWorn, linkTargets, linkWrites, reallyWorn, surfaceTargets, youngTargets, SHIELD, SWORD, type Tunic } from "./finish.ts";

const owner = "gray/hyrule-achievements";
let cosmetic = false, requested = false, warned = false, wait = 0;
event(owner + ":bladeFinish").on(value => {
  if (typeof value === "boolean") {
    cosmetic = value;
    requested = true;
    wait = 0;
    tellLooks();  // The shop may have started after the first message.
  }
});
// The mod comes with an empty list; Install Cosmetics fills it when it has made the looks.
// Until then there is nothing to show, and the shop must not sell.
let looks: boolean | undefined;
const tellLooks = () => { if (looks !== undefined) emit("looksReady", looks); };
json("cosmetics.json")
  .then(list => typeof list === "object" && list !== null && !Array.isArray(list) && "looks" in list && typeof list.looks === "number" && list.looks > 0, () => false)
  .then(found => { looks = found; tellLooks(); })
  .catch(error => log.warn("HA looks unknown", String(error)));
const surfaces = [
  { ...SHIELD, event: "shieldFinish", darkEvent: "darkShieldFinish", gold: false, black: false, warned: false },
  { ...SWORD, event: "swordFinish", darkEvent: "darkSwordFinish", gold: false, black: false, warned: false },
];
for (const surface of surfaces) {
  event(owner + ":" + surface.event).on(value => {
    if (typeof value === "boolean") surface.gold = value;
  });
  event(owner + ":" + surface.darkEvent).on(value => {
    if (typeof value === "boolean") surface.black = value;
  });
}
const link = { Gold: false, Sheikah: false, Gerudo: false, dark: false, warned: false, restore: 0 };
for (const [name, tunic] of [["tunicFinish", "Gold"], ["sheikahFinish", "Sheikah"], ["gerudoFinish", "Gerudo"]] as const) {
  event(owner + ":" + name).on(value => { if (typeof value === "boolean") link[tunic] = value; });
}
event(owner + ":lookFinish").on(value => { if (typeof value === "boolean") link.dark = value; });
update.on(() => {
  const game = state();
  if (game.loading || game.mode !== "play" || !game.map) return;
  try {
    if (!running(owner)) {
      requested = false;
      cosmetic = false;
      for (const surface of surfaces) surface.gold = surface.black = false;
      link.Gold = link.Sheikah = link.Gerudo = link.dark = false;
    } else if (!requested && wait === 0) {
      emit("bladeReady", true);
      tellLooks();
      wait = 60;
    }
    if (wait > 0) wait--;
    const desired = desiredGlow(flags.evaluate("MasterSwordShine"), cosmetic);
    if (desired === null || flags.get(":Shine") === desired) return;
    if (!flags.set(":Shine", desired)) return;
  } catch (error) {
    if (!warned) log.warn("HA blade switch unavailable", String(error));
    warned = true;
  }
});
// The shop's rupees. A bill is taken once, in play, and answered with its own number;
// the same number again only gets the same answer.
let bill: { id: number; amount: number } | undefined, settled = 0, billWarned = false;
event(owner + ":rupeeBill").on(value => {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("id" in value) || !("amount" in value)) return;
  const { id, amount } = value;
  if (typeof id !== "number" || typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) return;
  if (id === settled) emit("rupeePaid", id);
  else bill = { id, amount };
});
update.on(() => {
  const game = state();
  if (!bill || game.loading || game.mode !== "play" || !game.map) return;
  const due = bill;
  bill = undefined;
  try {
    // Too few rupees, or a balance that cannot be read: nothing is taken and nothing is called paid.
    // The shop keeps the bill open and asks again.
    const left = afterPayment(flags.get("PlayerStatus.CurrentRupee"), due.amount);
    if (left === null || !setPlayer({ rupees: left })) return;
    settled = due.id;
    emit("rupeePaid", due.id);
  } catch (error) {
    if (!billWarned) log.warn("HA shop rupees unavailable", String(error));
    billWarned = true;
  }
});
// Separate from the glow, and from each other: no finish can block another.
update.on(() => {
  const game = state();
  if (game.loading || game.mode !== "play" || !game.map) return;
  for (const surface of surfaces) {
    try {
      for (const [name, value] of linkWrites(surfaceTargets(surface, surface.gold, surface.black), name => flags.get(name) ?? -1)) {
        if (!flags.set(name, value)) break;
      }
    } catch (error) {
      if (!surface.warned) log.warn("HA surface switch unavailable", surface.event, String(error));
      surface.warned = true;
    }
  }
});
// One unreadable value only pauses its own group.
function worn<T>(read: () => T): T | null {
  try { return read(); } catch { return null; }
}
const wears = (slot: string) => reallyWorn(worn(() => flags.text("PlayerStatus." + slot)), flag => worn(() => flags.get(flag)));
// Link himself: a tunic colour or Dark Link, following the tunics, boots and gauntlets he wears.
update.on(() => {
  const game = state();
  if (game.loading || game.mode !== "play" || !game.map) return;
  try {
    const tunic: Tunic = link.Gold ? "Gold" : link.Sheikah ? "Sheikah" : link.Gerudo ? "Gerudo" : "Green";
    // About a second is plenty for young Link to show his own parts again.
    if (link.dark) link.restore = 0;
    else if (flags.get(":YoungDark") === 1) link.restore = 60;
    else if (link.restore > 0) link.restore--;
    const targets = linkTargets({ tunic, dark: link.dark,
      outfit: kokiriWorn(wears("EquipArmor")),
      boots: bootsBare(wears("EquipBoot"), worn(() => flags.get("PlayerStatus.IsActiveBoot"))),
      gloves: handsBare(wears("EquipHandArmor")) });
    for (const [name, value] of linkWrites([...targets, ...youngTargets(tunic, link.dark, link.restore > 0)], name => flags.get(name) ?? -1)) {
      if (!flags.set(name, value)) break;
    }
  } catch (error) {
    if (!link.warned) log.warn("HA surface switch unavailable", "link", String(error));
    link.warned = true;
  }
});
