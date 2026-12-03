// With the Ender Dragon buffed as a realm gatekeeper, the Ender Guardian has to be buffed to ensure
// that it remains a step up from the Ender Dragon.
//
// Goal of this buff is to put it on par with Ignis.

import type { $LivingEntity } from "@package/net/minecraft/world/entity";

(() => {
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const PHASE_2_STARTED = 'lustratio:phase_2_started';
    const PHASE_2_DEBUFF_NAME = ResourceLocation.parse("lustratio:ender_guardian_phase_2_debuff");

    EntityEvents.spawned('cataclysm:ender_guardian', event => {
        // @ts-expect-error Known valid downcast; casting using `as` causes issues with KubeLoader's
        //                  transpiler.
        const enderGuardian = <$LivingEntity>event.entity;

        const persistentData = enderGuardian.getPersistentData();
        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        const armorToughnessAttribute = enderGuardian.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10);
        }

        const armorShredAttribute = enderGuardian.getAttribute('apothic_attributes:armor_shred');
        if (armorShredAttribute) {
            armorShredAttribute.setBaseValue(0.3);
        }

        const spellResistAttribute = enderGuardian.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(1.2);
        }
    });

    EntityEvents.afterHurt('cataclysm:ender_guardian', event => {
        const enderGuardian = event.entity;

        const persistentData = enderGuardian.getPersistentData();
        if (persistentData.getBoolean(PHASE_2_STARTED)) {
            return;
        }

        // The Ender Guardian enters Phase 2 only after its health drops to below 50%.
        const maxHealth = enderGuardian.getMaxHealth();
        const currentHealth = enderGuardian.getHealth();
        if (currentHealth * 2 > maxHealth) {
            return;
        }

        persistentData.putBoolean(PHASE_2_STARTED, true);

        // Drops the Armor Toughness of the Ender Guardian to 2, provided no other modifiers give it
        // armor toughness.
        const armorToughnessAttribute = enderGuardian.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            let toughnessReductionModifier = new AttributeModifier(
                // @ts-expect-error ProbeJS does not accept $ResourceLocation as a valid $ResourceLocation_
                PHASE_2_DEBUFF_NAME,
                -0.8,
                Operation.ADD_MULTIPLIED_BASE   
            );

            // @ts-expect-error ProbeJS does not accept $AttributeModifier as a valid $AttributeModifier_
            armorToughnessAttribute.addPermanentModifier(toughnessReductionModifier);
        }

        // This will drop the Ender Guardian to 40% Spell Vulnerability, provided no other modifiers
        // affect its Spell Resistance.
        const spellResistAttribute = enderGuardian.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            let spellResistReductionModifier = new AttributeModifier(
                // @ts-expect-error ProbeJS does not accept $ResourceLocation as a valid $ResourceLocation_
                PHASE_2_DEBUFF_NAME,
                -0.5,
                Operation.ADD_MULTIPLIED_BASE
            );

            // @ts-expect-error ProbeJS does not accept $AttributeModifier as a valid $AttributeModifier_
            spellResistAttribute.addPermanentModifier(spellResistReductionModifier);
        }
    });
})();