// @ts-check

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    const PROXIMITY_DIAMETER = 76 * 2;

    const PLAYER_SCALING_RESOURCE_NAME = ResourceLocation.fromNamespaceAndPath('lustratio', 'player_scaling');

    EntityEvents.spawned('cataclysm:netherite_monstrosity', event => {
        /** @type {$Netherite_Monstrosity_Entity} */
        // @ts-expect-error Known valid downcast
        const monstrosity = event.getEntity();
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

    EntityEvents.beforeHurt('cataclysm:netherite_monstrosity', event => {
        /** @type {$Netherite_Monstrosity_Entity} */
        // @ts-expect-error Known valid downcast
        const monstrosity = event.getEntity();

        const maxHealthAttribute = monstrosity.getAttribute('minecraft:generic.max_health');
        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
        if (maxHealthAttribute && !maxHealthAttribute.hasModifier(PLAYER_SCALING_RESOURCE_NAME)) {
            const monstrosityPosition = monstrosity.position();
            // @ts-expect-error ProbeJS does not mark $Vec3 as assignable to $Vec3_
            const scanBox = AABB.ofSize(monstrosityPosition, PROXIMITY_DIAMETER, PROXIMITY_DIAMETER, PROXIMITY_DIAMETER);
            // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
            const nearbyEntities = event.getLevel().getEntitiesWithin(scanBox);

            let nearbyPlayers = 0;
            nearbyEntities.forEach((entity) => {
                if (!entity.isServerPlayer()) {
                    return;
                }

                if (entity.isCreative() || entity.isSpectator()) {
                    return;
                }

                nearbyPlayers += 1;
            })

            const scalingFactor = Math.max(0, nearbyPlayers - 1);

            // While this is expected to only run while the Netherite Monstrosity is at full health,
            // this should ensure that its health bar does not jump when the modifier gets applied.
            const healthPercentage = monstrosity.getHealth() / monstrosity.getMaxHealth();

            // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
            maxHealthAttribute.addOrReplacePermanentModifier(new AttributeModifier(
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                PLAYER_SCALING_RESOURCE_NAME,
                // Even if this resolves to no change, this still adds the modifier which prevents this entire
                // section from running again in solo play.
                0.25 * scalingFactor,
                AttributeModifier$Operation.ADD_MULTIPLIED_BASE
            ));

            monstrosity.setHealth(healthPercentage * monstrosity.getMaxHealth());
        }
    })
})();