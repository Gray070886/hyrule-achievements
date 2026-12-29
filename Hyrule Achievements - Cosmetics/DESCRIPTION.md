# Hyrule Achievements - Cosmetics

The looks you can buy in the Cosmetic Shop of **Hyrule Achievements**: sword glow, golden and dark sword, golden and dark shield, golden, Sheikah and Gerudo tunic, and Dark Link.

You buy and wear the looks in the shop of Hyrule Achievements. Without that mod, Link looks as he always does. The files below are still replaced, though, whether the shop is there or not.

## What it changes
**Models** (patches: only the changes are in this mod, your own copy of the game supplies the rest)
- Adult and young Link, the Master Sword, its sheath and the Hylian Shield get extra surfaces, which stay hidden until you wear a look.

**Behaviour files** (AI graphs, whole files). They get one extra part, which shows or hides those surfaces:
- `Player_Adult`, `Player_Child` and `Player_Base`: `AI/Player.scheduler.root.ainb`
- `PouchPlayer_Adult` and `PouchPlayer_Child`, Link on the equipment screen: `AI/PouchPlayer.root.ainb`
- `Weapon_Sword_Master`: `AI/Weapon_Sword_Master.root.ainb`. The question whether the blade glows now goes to this mod. It passes on the game's own answer, unless you wear the sword glow.
- `Weapon_Shield_Hylian`: `AI/Weapon_Shield_Hylian.root.ainb`

**Equipment screen settings** (whole file)
- `PouchPlayer_Adult`: `EquipmentUserParam`, so that the screen does not switch Link's ordinary boots back on over a look.

**Small actor packs** (patches). They let Link's look follow what he wears:
- Goron and Zora Tunic, Silver and Golden Gauntlets, and the two sword sheaths `Weapon_Sheath_070` and `Weapon_Sheath_DarkLinkSword`

**New textures.** They are recoloured versions of the game's own textures. They belong to the game and are not covered by this mod's licence.

## Other mods
A mod that changes any of these files can clash with this one, even if it leaves the models alone. One of the two then loses its changes.

## Rupees
The shop takes the full price from Link's rupees while you play, or nothing. If he has too few at that moment, the bill stays open until he can pay all of it.
