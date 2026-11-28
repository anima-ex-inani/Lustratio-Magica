import type { RegistryTypes } from "@special/types";

(() => {
    // TODO: Move this into a config file
    const ENCHANTMENTS_TO_DISABLE: RegistryTypes.Enchantment[] = [
        'apothic_enchanting:miners_fervor',
        'combat_roll:multi_roll',
        'combat_roll:acrobat',
        'combat_roll:longfooted',
        'minecraft:mending',
        'apothic_enchanting:life_mending'
    ]

    ServerEvents.tags('enchantment', event => {
        for (const enchantment of ENCHANTMENTS_TO_DISABLE) {
            event.remove('minecraft:in_enchanting_table', enchantment);
            event.remove('minecraft:tradeable', enchantment);
            event.remove('minecraft:on_random_loot', enchantment);
            event.remove('minecraft:on_mob_spawn_equipment', enchantment);
            event.remove('minecraft:on_traded_equipment', enchantment);
            event.remove('minecraft:treasure', enchantment);
        }
    });
})();
