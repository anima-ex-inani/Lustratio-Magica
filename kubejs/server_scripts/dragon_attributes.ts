// With Iron's Spells, Cataclysm, and Apothic Enchanting, the vanilla Ender Dragon fight becomes trivial compared to
// other bosses in the modpack. This, along with Bosslike Ender Dragon, should keep it on par with the rest of the
// boss roster.

import type { $EnderDragon } from "@package/net/minecraft/world/entity/boss/enderdragon";

(() => {
    EntityEvents.spawned('minecraft:ender_dragon', event => {
        // @ts-expect-error Known valid downcast; casting using `as` causes issues with KubeLoader's
        //                  transpiler.
        const dragon = <$EnderDragon>event.entity;

        if (dragon.persistentData.getBoolean('kubejs_attributes_set')) {
            return;
        }
        dragon.persistentData.putBoolean('kubejs_attributes_set' , true);

        // Set the dragon's max HP to 250
        const healthAttribute = dragon.getAttribute('minecraft:generic.max_health');
        if (healthAttribute) {
            healthAttribute.setBaseValue(250);

            // Make sure that the dragon's current health matches its new max health
            dragon.setHealth(dragon.getMaxHealth());
        }

        const armorAttribute = dragon.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15);
        }

        const armorToughnessAttribute = dragon.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10);
        }

        // Iron's Spells do not bypass armor. Since dedicated mage builds tend to be squishier than bruiser/tank builds,
        // letting them deal more damage is a tradeoff for their reduced survivability.
        const spellResistAttribute = dragon.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(0.75);
        }

        // The goal with this Ender Dragon fight is to have Protection enchantments matter much more than standard
        // armor. As such, the dragon's attacks receive armor penetration.
        const armorPierceAttribute = dragon.getAttribute('apothic_attributes:armor_pierce');
        if (armorPierceAttribute) {
            armorPierceAttribute.setBaseValue(5);
        }

        const armorShredAttribute = dragon.getAttribute('apothic_attributes:armor_shred');
        if (armorShredAttribute) {
            armorShredAttribute.setBaseValue(0.50);
        }

        // It's a gatekeeper, so some level of Protection penetration is given to keep its damage somewhat
        // threatening still.
        const protPierceAttribute = dragon.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            protPierceAttribute.setBaseValue(5);
        }
    });
})();
