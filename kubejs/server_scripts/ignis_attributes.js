// @ts-check

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');
    const EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot');
    const DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');
    const EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');
    const EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');
    const LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const MULTIPLAYER_SCALING_FACTOR = 'lustratio:multiplayer_scaling_factor';

    const IGNIS_PROXIMITY_DIAMETER = 64 * 2;

    const BLUE_FLAME_BUFF_RESOURCE_NAME = ResourceLocation.fromNamespaceAndPath('lustratio', 'blue_flame_buff');
    const BERSERK_BUFF_RESOURCE_NAME = ResourceLocation.fromNamespaceAndPath('lustratio', 'berserk');

    /**
     * 
     * @param {$Ignis_Entity} ignis 
     * @param {number} level
     */
    function setIgnisProtection(ignis, level) {
        // @ts-expect-error Item with attached NBT data is a valid $ItemStack_
        const dummyBoots = Item.of(`minecraft:leather_boots[unbreakable={},attribute_modifiers=[],enchantments={levels:{"minecraft:protection":${level},"minecraft:vanishing_curse":1}}]`);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        ignis.setItemSlot(EquipmentSlot.FEET, dummyBoots);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        ignis.setDropChance(EquipmentSlot.FEET, 0.0);
    }

    EntityEvents.spawned('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();
        const persistentData = ignis.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        const spawnPosition = ignis.position();
        // @ts-expect-error ProbeJS does not mark $Vec3 as assignable to $Vec3_
        const playerScanBox = AABB.ofSize(spawnPosition, IGNIS_PROXIMITY_DIAMETER, IGNIS_PROXIMITY_DIAMETER, IGNIS_PROXIMITY_DIAMETER);

        const level = event.getLevel();
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        const entitiesNearby = level.getEntitiesWithin(playerScanBox);

        let playerCount = 0;
        entitiesNearby.forEach((entity) => {
            if (!entity.isServerPlayer()) {
                return;
            }

            if (entity.isSpectator() || entity.isCreative()) {
                return;
            }

            playerCount += 1;
        });

        const scalingFactor = Math.max(0, playerCount - 1);
        persistentData.putInt(MULTIPLAYER_SCALING_FACTOR, scalingFactor);

        const maxHealthAttribute = ignis.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            if (scalingFactor > 0) {
                let baseMaxHealth = ignis.getAttributeBaseValue('minecraft:generic.max_health');
                let newMaxHealth = baseMaxHealth * Math.min(1 + 0.15 * scalingFactor, 2.0);
                // Multiplayer negates Ignis's directional shield. The flat bonus health is compensation for it.
                maxHealthAttribute.setBaseValue(newMaxHealth);
            }

            ignis.setHealth(ignis.getMaxHealth());
        }

        const armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(10);
        }

        const armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10);
        }

        const spellResistAttribute = ignis.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(0.8);
        }

        const fireMagicResist = ignis.getAttribute('irons_spellbooks:fire_magic_resist');
        if (fireMagicResist) {
            fireMagicResist.setBaseValue(1.5);
        }

        const protPierceAttribute = ignis.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            protPierceAttribute.setBaseValue(Math.min(2 * scalingFactor, 10));
        }

        const protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            protShredAttribute.setBaseValue(0.2);
        }

        setIgnisProtection(ignis, 15)
    });

    /**
     *
     * @param {$Ignis_Entity} ignis 
     */
    function applyPhaseModifiers(ignis) {
        const currentPhase = ignis.getBossPhase();

        // Cataclysm's boss reset seems to also remove all attribute modifiers from the entity. As such,
        // we can't rely on persistent data to guarantee that the modifier is applied.
        if (currentPhase >= 1) {
            const spellResist = ignis.getAttribute('irons_spellbooks:spell_resist');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (spellResist && !spellResist.hasModifier(BLUE_FLAME_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                spellResist.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BLUE_FLAME_BUFF_RESOURCE_NAME,
                    0.2,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }

            const protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (protShredAttribute && !protShredAttribute.hasModifier(BLUE_FLAME_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                protShredAttribute.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BLUE_FLAME_BUFF_RESOURCE_NAME,
                    0.15,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }
        }

        if (currentPhase >= 2) {
            const armorAttribute = ignis.getAttribute('minecraft:generic.armor');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (armorAttribute && !armorAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorAttribute.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    -5,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }

            const armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (armorToughnessAttribute && !armorToughnessAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorToughnessAttribute.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.5,
                    AttributeModifier$Operation.ADD_MULTIPLIED_BASE
                ));
            }

            // With Ignis's shield now broken, we want to shift the main damage dealing method from spells to melee.
            // This is a substantial increase because Iron's Spells does not bypass armor. Hence, the earlier change
            // makes him also more vulnerable to spells. By giving this a substantial increase, we ensure that Ignis
            // takes less Spell damage than before.
            const spellResist = ignis.getAttribute('irons_spellbooks:spell_resist');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (spellResist && !spellResist.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                spellResist.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.75,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }

            const fireMagicResist = ignis.getAttribute('irons_spellbooks:fire_magic_resist');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (fireMagicResist && !fireMagicResist.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                fireMagicResist.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.25,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }

            const protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (protShredAttribute && !protShredAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                protShredAttribute.addOrReplacePermanentModifier(new AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.15,
                    AttributeModifier$Operation.ADD_VALUE
                ));
            }
        }
    }

    /**
     * Calculate the health interval for Ignis's current phase.
     * @param {$Ignis_Entity} ignis
     */
    function getIgnisHealthCaps(ignis) {
        const maxHealth = ignis.getMaxHealth();
        const currentPhase = ignis.getBossPhase();

        const upperHealthCap = currentPhase >= 2 ? maxHealth / 3
                             : currentPhase >= 1 ? maxHealth * 2 / 3
                             : maxHealth;
        
        // Lowered by 0.001 to stop potential floating-point rounding errors from stopping Ignis's
        // actual phase transitions. 
        const lowerHealthCap = currentPhase >= 2 ? 0
                             : currentPhase >= 1 ? maxHealth / 3 - 0.001
                             : maxHealth * 2 / 3 - 0.001;

        return { upperHealthCap, lowerHealthCap };
    }

    const REACHED_PHASE2_TRANSITION = 'lustratio:reached_phase2_transition';
    const REACHED_PHASE3_TRANSITION = 'lustratio:reached_phase3_transition';

    /**
     * Prevent Ignis from healing out of the phase transition threshold when he reaches it.
     * 
     * Because Ignis can drop down to the phase transition threshold while he is attacking, the
     * clamping performed per hit basically guarantees that if he lands another hit during that
     * attack, he will heal out of the phase transition threshold. This explicitly prevents that
     * from happening.
     * 
     * @param {$Ignis_Entity} ignis 
     */
    function updatePhaseTransitionHealthLock(ignis) {
        const persistentData = ignis.getPersistentData();
        const currentHealth = ignis.getHealth();
        const maxHealth = ignis.getMaxHealth();
        const phase2TransitionThreshold = maxHealth * 2 / 3 - 0.001;
        const phase3TransitionThreshold = maxHealth / 3 - 0.001;

        // Additional delta to ensure that "approximately equal" is also covered.
        if (currentHealth <= phase2TransitionThreshold + 0.001) {
            persistentData.putBoolean(REACHED_PHASE2_TRANSITION, true);
        }

        if (currentHealth <= phase3TransitionThreshold + 0.001) {
            persistentData.putBoolean(REACHED_PHASE3_TRANSITION, true);
        }

        const currentPhase = ignis.getBossPhase();

        if (persistentData.getBoolean(REACHED_PHASE2_TRANSITION) && currentPhase < 1) {
            ignis.setHealth(phase2TransitionThreshold - 0.001);
        }
        else if (currentPhase >= 1) {
            persistentData.putBoolean(REACHED_PHASE2_TRANSITION, false);
        }

        if (persistentData.getBoolean(REACHED_PHASE3_TRANSITION) && currentPhase < 2) {
            ignis.setHealth(phase3TransitionThreshold - 0.001);
        }
        else if (currentPhase >= 2) {
            persistentData.putBoolean(REACHED_PHASE3_TRANSITION, false);
        }
    }

    /**
     * Prevent Ignis's shield from ever taking damage.
     * 
     * Ignis's shield destruction mechanic was made so players can eventually fight melee without
     * having to chip him down with bows. With Parry It! and Combat Roll, players can deal melee
     * damage during the wind-up animation without making the incoming attack a guaranteed hit.
     * 
     * @param {$Ignis_Entity} ignis 
     */
    function renderIgnisShieldUnbreakable(ignis) {
        const currentHealth = ignis.getHealth();
        const maxHealth = ignis.getMaxHealth();
        if (currentHealth > ((maxHealth / 3) + 0.01)) {
            // This counts up instead of down...
            ignis.setShieldDurability(0);
        }
    }

    NativeEvents.onEvent(EntityTickEvent$Pre, event => {
        const entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() !== 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = entity;

        applyPhaseModifiers(ignis);
    })

    NativeEvents.onEvent(EntityTickEvent$Post, event => {
        const entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() !== 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = entity;

        if (ignis.persistentData.getInt(MULTIPLAYER_SCALING_FACTOR) > 0) {
            renderIgnisShieldUnbreakable(ignis);
        }
    })

    NativeEvents.onEvent(LivingHealEvent, event => {
        const entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() !== 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = entity;

        const currentPhase = ignis.getBossPhase();
        const { upperHealthCap } = getIgnisHealthCaps(ignis);

        const persistentData = ignis.getPersistentData();
        if ((currentPhase < 1 && persistentData.getBoolean(REACHED_PHASE2_TRANSITION)) || (currentPhase < 2 && persistentData.getBoolean(REACHED_PHASE3_TRANSITION))) {
            event.setCanceled(true);
            return;
        }

        // More players means more opportunities for Ignis to land hits on less skilled players,
        // especially on Phase 3. To prevent the fight from being a massive heal-fest for Ignis, his
        // healing on hit is scaled down when more players are present.
        const maxHeal = Math.max(0, upperHealthCap - ignis.getHealth());
        const scalingFactor = persistentData.getInt(MULTIPLAYER_SCALING_FACTOR);
        const healingAmount = event.getAmount() / Math.min(1 + 0.075 * scalingFactor, 1.75);
        event.setAmount(Math.min(healingAmount, maxHeal));
    });

    EntityEvents.beforeHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (event.getSource().is(DamageTypeTags.IS_PROJECTILE)) {
            // Match the damage that Ignis takes between regular projectiles and spells.
            switch (ignis.getBossPhase()) {
                case 0:
                    event.setDamage(event.getDamage() * 1.2);
                    break;
                case 2:
                    event.setDamage(event.getDamage() * 0.33);
                    break;

            }
        }
    })

    EntityEvents.afterHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (event.getSource().is(DamageTypeTags.BYPASSES_INVULNERABILITY)) {
            // Prevent this from stopping /kill
            return;
        }

        const { upperHealthCap, lowerHealthCap } = getIgnisHealthCaps(ignis);
        const currentHealth = ignis.getHealth();
        updatePhaseTransitionHealthLock(ignis); 
        ignis.setHealth(Math.max(lowerHealthCap, Math.min(currentHealth, upperHealthCap)));
    })
})();
