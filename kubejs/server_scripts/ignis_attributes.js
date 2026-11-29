// @ts-check

(() => {
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');
    const AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');
    const EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot');
    const DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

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

        const maxHealthAttribute = ignis.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            if (playerCount > 0) {
                let baseMaxHealth = ignis.getAttributeBaseValue('minecraft:generic.max_health');
                let newMaxHealth = baseMaxHealth * Math.min(1 + 0.15 * scalingFactor, 2.0);
                // Multiplayer negates Ignis's directional shield. The flat bonus health is compensation for it.
                maxHealthAttribute.setBaseValue(newMaxHealth);
            }

            ignis.setHealth(ignis.getMaxHealth());
        }

        const armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15);
        }

        const armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(20);
        }

        const spellResistAttribute = ignis.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            // This translates to 20% Spell Vulnerability
            spellResistAttribute.setBaseValue(0.8);
        }

        const fireMagicResist = ignis.getAttribute('irons_spellbooks:fire_magic_resist');
        if (fireMagicResist) {
            // This translates to 50% Fire Magic Resistance.
            // This stacks on top of the earlier Spell Vulnerability for a total of 20% damage reduction.
            fireMagicResist.setBaseValue(1.5);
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
     * Ensure that Ignis doesn't heal or take damage beyond his phase transitions.
     * 
     * Due to additional defense modifiers being added after every phase, allowing Ignis to heal
     * beyond his phase transitions makes the later phases much harder than intended if he manages
     * to heal back to full health. Additionally, we need to prevent players from dealing more
     * damage before a phase starts to ensure that the next phase doesn't run easier than intended.
     * 
     * @param {$Ignis_Entity} ignis 
     */
    function ensureIgnisHealthCapPerPhase(ignis) {
        const currentHealth = ignis.getHealth();
        const maxHealth = ignis.getMaxHealth();
        const currentPhase = ignis.getBossPhase();

        const upperHealthCap = currentPhase >= 2 ? maxHealth / 3
                             : currentPhase >= 1 ? maxHealth * 2 / 3
                             : maxHealth;
        const lowerHealthCap = currentPhase >= 2 ? 0
                             : currentPhase >= 1 ? maxHealth / 3
                             : maxHealth * 2 / 3;

        // Prevent this from stopping /kill
        if (currentHealth > 0) {
            ignis.setHealth(Math.max(lowerHealthCap, Math.min(currentHealth, upperHealthCap)));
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
        if (currentHealth * 3 > maxHealth) {
            // This counts up instead of down...
            ignis.setShieldDurability(0);
        }
    }

    ServerEvents.tick((event) => {
        event.getServer().getEntities().forEach((entity) => {
            if (entity.getType() !== 'cataclysm:ignis') {
                return;
            }

            /** @type {$Ignis_Entity} */
            // @ts-expect-error Known valid downcast
            const ignis = entity;

            applyPhaseModifiers(ignis);
            // This is here primarily to ensure that the health bar visuals are synced with their
            // intended behavior.
            ensureIgnisHealthCapPerPhase(ignis);
            renderIgnisShieldUnbreakable(ignis);
        })
    })

    // While this is already enforced per tick, this is here specifically to prevent extremely high damage from
    // one-shotting Ignis.
    EntityEvents.afterHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (event.getSource().is(DamageTypeTags.BYPASSES_INVULNERABILITY)) {
            return;
        }

        const currentHealth = ignis.getHealth();
        const maxHealth = ignis.getMaxHealth();
        const currentPhase = ignis.getBossPhase();

        const upperHealthCap = currentPhase >= 2 ? maxHealth / 3
                             : currentPhase >= 1 ? maxHealth * 2 / 3
                             : maxHealth;
        const lowerHealthCap = currentPhase >= 2 ? 0
                             : currentPhase >= 1 ? maxHealth / 3
                             : maxHealth * 2 / 3;

        ignis.setHealth(Math.max(lowerHealthCap, Math.min(currentHealth, upperHealthCap)));
    })
})();