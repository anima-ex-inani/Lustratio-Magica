import type { $Netherite_Monstrosity_Entity } from '@package/com/github/L_Ender/cataclysm/entity/InternalAnimationMonster/IABossMonsters/NewNetherite_Monstrosity';

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');

    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre')

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    const SCALING_FACTOR_DATA_NAME = 'lustratio:scaling_factor';
    const PLAYER_SCALING_RESOURCE_NAME = ResourceLocation.fromNamespaceAndPath('lustratio', 'player_scaling');

    EntityEvents.spawned('cataclysm:netherite_monstrosity', event => {
        // @ts-expect-error Known valid downcast
        const monstrosity = event.getEntity() as $Netherite_Monstrosity_Entity;
        const persistentData = monstrosity.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        const maxHealthAttribute = monstrosity.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            maxHealthAttribute.setBaseValue(300);
            monstrosity.setHealth(monstrosity.getMaxHealth());
        }

        const armorAttribute = monstrosity.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(20.0);
        }

        const armorToughnessAttribute = monstrosity.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(30.0);
        }

        const fireMagicResistAttribute = monstrosity.getAttribute('irons_spellbooks:fire_magic_resist');
        if (fireMagicResistAttribute) {
            fireMagicResistAttribute.setBaseValue(1.25);
        }

        const armorShredAttribute = monstrosity.getAttribute('apothic_attributes:armor_shred');
        if (armorShredAttribute) {
            armorShredAttribute.setBaseValue(0.25);
        }

        const protPierceAttribute = monstrosity.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            protPierceAttribute.setBaseValue(8);
        }

        const moveSpeedAttribute = monstrosity.getAttribute('minecraft:generic.movement_speed');
        if (moveSpeedAttribute) {
            moveSpeedAttribute.setBaseValue(0.28);
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Pre, event => {
        const entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() != 'cataclysm:netherite_monstrosity') {
            return;
        }

        // @ts-expect-error Known valid downcast
        const monstrosity = entity as $Netherite_Monstrosity_Entity;
        if (!monstrosity.getIsAwaken()) {
            return;
        }

        const persistentData = monstrosity.getPersistentData();
        let scalingFactor = 0;
        if (!persistentData.contains(SCALING_FACTOR_DATA_NAME)) {
            // This is populated by Cataclysm when the Netherite Monstrosity awakens. This resolves to a 64-block-radius
            // player scan around the Netherite Monstrosity when it awakens.
            const playerCount = monstrosity.getLife();
            scalingFactor = Math.max(0, playerCount - 1);
            persistentData.putInt(SCALING_FACTOR_DATA_NAME, scalingFactor);
        }
        else {
            scalingFactor = persistentData.getInt(SCALING_FACTOR_DATA_NAME);
        }

        const maxHealthAttribute = monstrosity.getAttribute('minecraft:generic.max_health');
        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
        if (maxHealthAttribute && !maxHealthAttribute.hasModifier(PLAYER_SCALING_RESOURCE_NAME)) {
            // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
            maxHealthAttribute.addTransientModifier(new AttributeModifier(
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                PLAYER_SCALING_RESOURCE_NAME,
                0.25 * scalingFactor,
                AttributeModifier$Operation.ADD_MULTIPLIED_BASE
            ));
        }
    });
})();
