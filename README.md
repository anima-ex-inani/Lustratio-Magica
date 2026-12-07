# Lustratio Magica

[![Minecraft 1.21.1](https://img.shields.io/badge/Minecraft-1.21.1-62b47a?style=flat&logo=minecraft&logoColor=white)](https://www.minecraft.net/)
[![NeoForge 21.1.265](https://img.shields.io/badge/NeoForge-21.1.265-D77439?style=flat)](https://neoforged.net/)
[![License: Mozilla Public License 2.0](https://img.shields.io/badge/License-Mozilla%20Public%20License%202.0-blue.svg)](LICENSE.txt)

A modpack of exploration and combat in a stagnant world. Encounter its ancient magic and revitalize
the world back to how it should have been.

Still undergoing heavy development.

## Included Mods and Resource Packs

*Note: These lists are non-exhaustive.*

<details>
<summary>Core Mods</summary>

-   Apothic Attributes
-   Apothic Enchanting
-   Artifacts
-   Back with the Bundle
-   Better Combat
-   Better Trail Ruins
-   Better Weaponry
-   Bosslike Ender Dragon
-   Combat Roll
-   Deeper and Darker
-   Explorify
-   Farmer's Delight
-   Geophilic
-   Incapacitated
-   Incendium
-   Iron's Spells 'n Spellbooks
-   KubeJS
-   L_Ender's Cataclysm
-   Lootr
-   Natural Healing Control
-   Nullscape
-   Plasmo Voice
-   Parry It!
-   Riftbound
    -   *Note: The Rift Tablet is currently uncraftable as I am still looking for a way to gate*
        *its recipe in a way that fits the modpack's vision.*
-   Sophisticated Backpacks
-   Sophisticated Storage
-   Sound Physics Remastered
-   Structory (added as a datapack through KubeJS)
-   Structory: Towers (added as a datapack through KubeJS)
-   Tax Free Levels
-   Terralith
-   Wither: Reincarnated
-   YUNG's Better Caves
-   YUNG's Better Desert Temples
-   YUNG's Better Dungeons
-   YUNG's Better Jungle Temples
-   YUNG's Better Mineshafts
-   YUNG's Better Nether Fortresses
-   YUNG's Better Strongholds
-   YUNG's Better Witch Huts
-   YUNG's Extras

</details>

<details>
<summary>Bridge Mods</summary>

-   Better Combat x Cataclysm Spellbooks Compatibility
-   Cataclysm x YUNG's Better Nether Fortresses
-   Iron's Spellbooks KubeJS
-   KubeJS Curios
-   Terraphilic

</details>

<details>
<summary>Resource Packs</summary>

*Note: All of these resource packs are considered optional.*

-   Sparkles
    -   Included as an enhancement to Incendium.
    -   **Enabling this resource pack will require Entity Texture Features and Entity Model**
        **Features.** Both are included in the modpack as an optional client-only mod.

</details>

## Rebalance Notes

This modpack's balance is focused around 3-player groups, though solo and larger groups aren't
entirely neglected. If you feel like something should be tuned differently,
[raise an issue](https://gitlab.com/anima-ex-inani/lustratio-magica/-/work_items) about it so I
can properly evaluate it.

These notes are relative to the default configurations of the core mods.

*Note: This list is non-exhaustive.*

<details>
<summary>Rebalance Notes</summary>

-   All bosses and minibosses in the modpack have been retuned to match the player's additional
    strength with Iron's Spells, Combat Roll, and Parry It!.
    -   All damage caps have been removed for Cataclysm bosses. This does not mean that you can
        start skipping phases for bosses with multiple phases.
-   Backpacks have been made much smaller. Accordingly, their crafting recipe has been cheapened and
    the Tank Upgrade now gains more capacity per removed slot.
-   Sophisticated Storage upgraded chests and barrels have been made smaller.
-   Furnace, Smoking, and Blasting upgrades operate slower than their block counterparts. They still
    operate at the same efficiency (i.e.: each unit of fuel smelts the same number of items).
-   Lootr containers give less loot per player when more players are in the server. Despite the scaled
    loot, more total loot is still available for all players beyond solo play.
-   The parry window has been increased to compensate for ping in multiplayer scenarios.
-   Enchantment levels from Apothic Enchanting have been rebalanced. Some were made completely
    unobtainable.
    -   Notable enchantments include Mending and Combat Rolls enchantments, among others.
-   You can take damage while incapacitated. Losing all your health while incapacitated kills you
    immediately.
    -   You gain Resistance IV (80% damage reduction) while incapacitated.
-   Getting revived only brings you back to 2 HP and gives Absorption II (i.e.: 8 temporary HP) for
    10 seconds.
-   Natural regeneration was brought back to its pre-1.9 levels.
-   When out of combat (i.e.: not taking or not dealing any damage for 15 seconds), you regenerate
    health rapidly without consuming hunger. This can stack with Regeneration.
-   Armor does not degrade upon taking damage. However, upon death, it will lose 20% of its
    durability.
    -   Tools and weapons still lose durability on use. Tax Free Levels is included to reduce XP
        costs with Anvil repairing.
-   Invulnerability windows are handled per player. Multiple players attacking the same entity will
    no longer have the weaker attack get absorbed.
-   Critical hits from attacking while falling are disabled.
    -   This does not prevent maces from dealing extra damage while falling.

</details>

## Building

The modpack uses a bundler to transpile all the KubeJS scripts into one bundled script. To avoid
messy diffs on both the bundled script and the source maps, they are excluded from this repository.
This section details how to create both the bundled scripts and their source maps.

### Prerequisites

-   Node.js
-   pnpm (optional, but this is what the project uses)

### Steps

1.  Install dependencies

    ```bash
    pnpm install
    ```

2.  Build the script bundles

    ```bash
    pnpm run build
    ```

The script bundles should now be in `kubejs/client_scripts/client-bundle.js`,
`kubejs/server_scripts/server-bundle.js`, and `kubejs/startup_scripts/startup-bundle.js`. The
source maps should also be available in `source_maps/client-bundle.js.map`,
`source_maps/server-bundle.js.map`, and `source_maps/startup-bundle.js.map`.

## AI Disclosure

### Modpack Code and Self Localization

[![0rwx Disclosure: AI:R for Code and Localization](https://img.shields.io/badge/0rwx-AI%3AR%20for%20Code%20and%20Localization-grey?style=flat&logoSize=auto&labelColor=13171f)](https://0rwx.com)
[![0rwx Disclosure: AI:W for Documentation](https://img.shields.io/badge/0rwx-AI%3AW%20for%20Documentation-grey?style=flat&logoSize=auto&labelColor=13171f)](https://0rwx.com)

The modpack uses AI to analyze rebalancing decisions. It does not get the final say in what changes
are included in the modpack, but it does give out feedback for such changes.

It also gets a hand in examining source code of the mods included in the modpack for KubeJS scripts.
However, it does not get to write scripts or parts of a script for the modpack.

To streamline documentation generation, class and function documentations are AI-generated, reviewed
to ensure accuracy and completeness. Comments within function definitions are human written just
like the code surrounding it.

### Build System Configuration

[![0rwx Disclosure: AI:W](https://img.shields.io/badge/0rwx-AI%3AW-grey?style=flat&logoSize=auto&labelColor=13171f)](https://0rwx.com)

The bundler configuration used by the project was generated by AI using explicit instructions
provided in my prompt. The outputted configuration was additionally reviewed to ensure that the
configuration was not just compliant to my instructions but also easy to understand for human
readers.

### Localization Overrides

[![0rwx Disclosure: AI:R for English](https://img.shields.io/badge/0rwx-AI%3AR%20for%20English-grey?style=flat&logoSize=auto&labelColor=13171f)](https://0rwx.com)
[![0rwx Disclosure: AI:X for Other Languages](https://img.shields.io/badge/0rwx-AI%3AX%20for%20Other%20Languages-grey?style=flat&logoSize=auto&labelColor=13171f)](https://0rwx.com)

To enhance the atmosphere and environmental lore for the modpack, the modpack overrides certain
localization keys for some mods. The intended overrides are written in English, as that is the
language I am fluent in. It gets a pass with AI to ensure grammatical correctness, but it does not
write localization overrides on its own.

However, to ensure that the overriden localization keys are not desynchronized in other languages,
AI translations are used for other languages that a mod with an overriden localization key uses.
I can't read those languages, so I can't verify that those translations accurately depict the
atmosphere and environmental lore that I intend to depict with the original overrides.
