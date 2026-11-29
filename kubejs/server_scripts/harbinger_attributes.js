// @ts-check
/** @import { $The_Harbinger_Entity } from "@package/com/github/L_Ender/cataclysm/entity/AnimationMonster/BossMonsters" */
/** @import { $Holder_ } from "@package/net/minecraft/core" */
/** @import { $Attribute } from "@package/net/minecraft/world/entity/ai/attributes" */
/** @import { $AttributeModifier } from "@package/net/minecraft/world/entity/ai/attributes" */

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const HARBINGER_CURRENTLY_POWERED = 'lustratio:harbinger_currently_powered';
    const HARBINGER_EMPOWERED_ARMOR = ResourceLocation.fromNamespaceAndPath('lustratio', 'harbinger_empowered_armor');

    // On Phase 2, apply the following attribute modifiers:
    // - +5 base Armor
    // - +100% base Armor Toughness
    /** @type {{attribute: $Holder_<$Attribute>, modifier: $AttributeModifier}[]} */
    const PHASE_2_MODIFIERS = [
        {
            attribute: 'minecraft:generic.armor',
            modifier: new AttributeModifier(
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                HARBINGER_EMPOWERED_ARMOR,
                5.0,
                Operation.ADD_VALUE
            )
        },
        {
            attribute: 'minecraft:generic.armor_toughness',
            modifier: new AttributeModifier(
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                HARBINGER_EMPOWERED_ARMOR,
                1.0,
                Operation.ADD_MULTIPLIED_BASE
            )
        }
    ];

    EntityEvents.spawned('cataclysm:the_harbinger', event => {
        /** @type {$The_Harbinger_Entity} */
        // @ts-expect-error Known valid downcast
        const harbinger = event.getEntity();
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

        // Added to compensate against armor also reducing Iron's Spells damage.
        const spellResistAttribute = harbinger.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(0.8);
        }
    });

    EntityEvents.beforeHurt('cataclysm:the_harbinger', event => {
        /** @type {$The_Harbinger_Entity} */
        // @ts-expect-error Known valid downcast
        const harbinger = event.getEntity();
        const persistentData = harbinger.getPersistentData();
        const currentlyPowered = persistentData.getBoolean(HARBINGER_CURRENTLY_POWERED);
        const actuallyPowered = harbinger.isPowered();

        if (currentlyPowered == actuallyPowered) {
            return;
        }

        for (const modifiers of PHASE_2_MODIFIERS) {
            const attribute = harbinger.getAttribute(modifiers.attribute);
            if (!attribute) {
                continue;
            }

            // Applying/removing the phase 2 modifiers inside beforeHurt ensures that it
            // is applied to the incoming attack without doing per-tick checks.
            // This does result in a momentary visual desync with Jade when the Harbinger enters Phase 2,
            // but this is a tradeoff for performance.
            if (actuallyPowered) {
                // @ts-expect-error ProbeJS does not recognize $AttributeModifier as assignable to $AttributeModifier_
                attribute.addOrReplacePermanentModifier(modifiers.modifier);
            }
            else {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                attribute.removeModifier(modifiers.modifier.id());
            }
        }

        persistentData.putBoolean(HARBINGER_CURRENTLY_POWERED, actuallyPowered);
    });
})();
