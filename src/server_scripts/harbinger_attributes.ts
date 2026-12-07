import type { $The_Harbinger_Entity } from '@package/com/github/L_Ender/cataclysm/entity/AnimationMonster/BossMonsters';

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const HARBINGER_CURRENTLY_POWERED = 'lustratio:harbinger_currently_powered';
    const HARBINGER_EMPOWERED_ARMOR = ResourceLocation.fromNamespaceAndPath('lustratio', 'harbinger_empowered_armor');

    EntityEvents.spawned('cataclysm:the_harbinger', event => {
        // @ts-expect-error Known valid downcast
        const harbinger = event.getEntity() as $The_Harbinger_Entity;
        const persistentData = harbinger.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);
        persistentData.putBoolean(HARBINGER_CURRENTLY_POWERED, false);

        const maxHealthAttribute = harbinger.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            maxHealthAttribute.setBaseValue(350.0);
            harbinger.setHealth(harbinger.getMaxHealth());
        }

        const armorAttribute = harbinger.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15.0);
        }

        const armorToughnessAttribute = harbinger.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10.0);
        }

        const armorPierceAttribute = harbinger.getAttribute('apothic_attributes:armor_pierce');
        if (armorPierceAttribute) {
            armorPierceAttribute.setBaseValue(5.0);
        }

        const armorShredAttribute = harbinger.getAttribute('apothic_attributes:armor_shred');
        if (armorShredAttribute) {
            armorShredAttribute.setBaseValue(0.60);
        }

        // Render the Harbinger weak to spells
        const spellResistAttribute = harbinger.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(0.50);
        }
    });

    EntityEvents.beforeHurt('cataclysm:the_harbinger', event => {
        // @ts-expect-error Known valid downcast
        const harbinger = event.getEntity() as $The_Harbinger_Entity;
        const persistentData = harbinger.getPersistentData();
        const currentlyPowered = persistentData.getBoolean(HARBINGER_CURRENTLY_POWERED);
        const actuallyPowered = harbinger.isPowered();

        if (currentlyPowered == actuallyPowered) {
            return;
        }

        const armorAttribute = harbinger.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            if (actuallyPowered) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                if (!armorAttribute.hasModifier(HARBINGER_EMPOWERED_ARMOR)) {
                    // @ts-expect-error ProbeJS does not recognize $AttributeModifier as assignable to $AttributeModifier_
                    armorAttribute.addPermanentModifier(new AttributeModifier(
                        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                        HARBINGER_EMPOWERED_ARMOR,
                        5.0,
                        Operation.ADD_VALUE
                    ));
                }
            }
            else {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                armorAttribute.removeModifier(HARBINGER_EMPOWERED_ARMOR);
            }
        }

        const armorToughnessAttribute = harbinger.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            if (actuallyPowered) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                if (!armorToughnessAttribute.hasModifier(HARBINGER_EMPOWERED_ARMOR)) {
                    // @ts-expect-error ProbeJS does not recognize $AttributeModifier as assignable to $AttributeModifier_
                    armorToughnessAttribute.addPermanentModifier(new AttributeModifier(
                        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                        HARBINGER_EMPOWERED_ARMOR,
                        1.0,
                        Operation.ADD_MULTIPLIED_BASE
                    ));
                }
            }
            else {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                armorToughnessAttribute.removeModifier(HARBINGER_EMPOWERED_ARMOR);
            }
        }

        persistentData.putBoolean(HARBINGER_CURRENTLY_POWERED, actuallyPowered);
    });
})();
