// Temporary buff for Maledictus until I can figure out the best way to fully integrate his
// mechanics into the modpack.

import type { $LivingEntity } from "@package/net/minecraft/world/entity";

import type { $Maledictus_Entity } from "@package/com/github/L_Ender/cataclysm/entity/InternalAnimationMonster/IABossMonsters/Maledictus";

import { AttributeHelpers } from "./attribute_helpers";

(() => {
    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    EntityEvents.spawned('cataclysm:maledictus', (event) => {
        // Known valid downcast
        const maledictus = event.getEntity() as unknown as $Maledictus_Entity;
        const persistentData = maledictus.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        const armorAttribute = maledictus.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(10);
        }

        // Known valid upcast; not marked as valid by ProbeJS
        AttributeHelpers.setProtection(maledictus as unknown as $LivingEntity, 20);

        const spellResistAttribute = maledictus.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(AttributeHelpers.damageReductionToSpellResistanceAttribute(-1.0));
        }

        const protShredAttribute = maledictus.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            // This would have been 1.0, but Apothic Attributes caps this value to 0.9.
            protShredAttribute.setBaseValue(0.9);
        }

        const protPierceAttribute = maledictus.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            // This should guarantee that Maledictus hits through all Protection enchantments
            // levels, even if it only goes up to 40 total with the modpack.
            protPierceAttribute.setBaseValue(34);
        }
    });
})();
