// @ts-check

(() => {
    const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier');
    const $AttributeModifier$Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation');
    const $EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot');
    const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');
    const $Tags$DamageTypes = Java.loadClass('net.neoforged.neoforge.common.Tags$DamageTypes');
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation');

    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');
    const $EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');
    const $LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const MULTIPLAYER_SCALING_FACTOR = 'lustratio:multiplayer_scaling_factor';
    const LAST_KNOWN_SHIELD_DURABILITY = 'lustratio:shield_durability.last_known'
    const EXTRA_SHIELD_DURABILITY = 'lustratio:shield_durability.extra';
    const LAST_KNOWN_PHASE = 'lustratio:last_known_phase';

    const DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED = 'lustratio:ignis_duel.time_allowed';
    const DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN = 100;
    const DUEL_SYSTEM_TARGET_SWITCH_PROXIMITY = 10.0
    const DUEL_SYSTEM_CURRENT_TARGET = 'lustratio:ignis_duel.current_target';
    const DUEL_SYSTEM_THIRD_PARTY_DAMAGE_MULTIPLIER = 0.15;

    const IGNIS_PROXIMITY_DIAMETER = 64 * 2;

    const SOUL_FIRE_BUFF_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'soul_fire_buff');
    const BERSERK_BUFF_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'berserk');

    /**
     * Set the Protection level of the provided entity
     * 
     * @param {$LivingEntity} entity 
     * @param {number} level 
     */
    function setProtection(entity, level) {
        // @ts-expect-error Item with attached NBT data is a valid $ItemStack_
        const dummyBoots = Item.of(`minecraft:leather_boots[unbreakable={},attribute_modifiers=[],enchantments={levels:{"minecraft:protection":${level},"minecraft:vanishing_curse":1}}]`);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setItemSlot($EquipmentSlot.FEET, dummyBoots);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setDropChance($EquipmentSlot.FEET, 0.0);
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

            if (entity.isCreative() || entity.isSpectator()) {
                return;
            }

            playerCount += 1;
        });

        const scalingFactor = Math.max(0, playerCount - 1);
        persistentData.putInt(MULTIPLAYER_SCALING_FACTOR, scalingFactor);
        persistentData.putInt(EXTRA_SHIELD_DURABILITY, Math.floor(scalingFactor / 2));
        persistentData.putInt(LAST_KNOWN_SHIELD_DURABILITY, ignis.getShieldDurability());
        persistentData.putInt(LAST_KNOWN_PHASE, ignis.getBossPhase());

        const armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15);
        }

        const armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10);
        }

        const fireMagicResist = ignis.getAttribute('irons_spellbooks:fire_magic_resist');
        if (fireMagicResist) {
            // -66% damage taken from fire spells; affected by Iron's Spells' softcap formula which
            // is why it isn't 75%.
            fireMagicResist.setBaseValue(1.75);
        }

        const protPierceAttribute = ignis.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            protPierceAttribute.setBaseValue(Math.min(1 * scalingFactor, 8));
        }

        const protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            protShredAttribute.setBaseValue(0.2);
        }

        // @ts-expect-error Known valid upcast
        setProtection(ignis, 10 + Math.min(scalingFactor, 5));
    });

    NativeEvents.onEvent($EntityTickEvent$Pre, event => {
        const entity = event.getEntity();
        const level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }
        if (entity.getType() != 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = entity;
        const persistentData = ignis.getPersistentData();

        const armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        const armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        const armorShred = ignis.getAttribute('apothic_attributes:armor_shred');
        const protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');

        const currentPhase = ignis.getBossPhase();
        const lastKnownPhase = persistentData.getInt(LAST_KNOWN_PHASE);
        const scalingFactor = persistentData.getInt(MULTIPLAYER_SCALING_FACTOR);

        if (lastKnownPhase != currentPhase) {
            switch (currentPhase) {
                case 0:
                    // @ts-expect-error Known valid upcast
                    setProtection(ignis, 10 + Math.min(scalingFactor, 5));
                    break;
                case 1:
                    // @ts-expect-error Known valid upcast
                    setProtection(ignis, 15 + Math.min(scalingFactor, 5));
                    break;
                case 2:
                    // @ts-expect-error Known valid upcast
                    setProtection(ignis, 15 + Math.min(scalingFactor * 2, 10));
                    break;
            }
            persistentData.putInt(LAST_KNOWN_PHASE, currentPhase);
        }

        if (currentPhase >= 1) {
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (armorShred && !armorShred.hasModifier(SOUL_FIRE_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorShred.addPermanentModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    SOUL_FIRE_BUFF_RESOURCE_NAME,
                    0.2,
                    $AttributeModifier$Operation.ADD_VALUE
                ))
            }

            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (protShredAttribute && !protShredAttribute.hasModifier(SOUL_FIRE_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                protShredAttribute.addPermanentModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    SOUL_FIRE_BUFF_RESOURCE_NAME,
                    0.15,
                    $AttributeModifier$Operation.ADD_VALUE
                ));
            }
        }

        if (currentPhase >= 2) {
            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (armorAttribute && !armorAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorAttribute.addPermanentModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    -5,
                    $AttributeModifier$Operation.ADD_VALUE
                ));
            }

            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (armorToughnessAttribute && !armorToughnessAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorToughnessAttribute.addPermanentModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.5,
                    $AttributeModifier$Operation.ADD_MULTIPLIED_BASE
                ));
            }

            // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
            if (protShredAttribute && !protShredAttribute.hasModifier(BERSERK_BUFF_RESOURCE_NAME)) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                protShredAttribute.addPermanentModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    BERSERK_BUFF_RESOURCE_NAME,
                    0.15,
                    $AttributeModifier$Operation.ADD_VALUE
                ));
            }
        }

        const currentTarget = ignis.getTarget();
        if (!currentTarget) {
            return;
        }

        if (currentTarget.isPlayer()) {
            if ($Services.PLATFORM.getPlayerData(currentTarget).isIncapacitated()) {
                // If his current target is incapacitated, switch targets to whoever is reviving his target.
                const reviverScanBox = currentTarget.getBoundingBox().inflate(3);
                // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
                const nearbyEntities = level.getEntitiesWithin(reviverScanBox);

                /** @type {Array<$Player>} */
                const validTargets = [];
                nearbyEntities
                    .filterPlayers()
                    .forEach(player => {
                        // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
                        if (player.getUuid().equals(currentTarget.getUuid())) {
                            return;
                        }

                        if (!player.isCrouching()) {
                            return;
                        }

                        // @ts-expect-error Known valid downcast
                        validTargets.push(player);
                    });

                if (validTargets.length > 0) {
                    // @ts-expect-error ProbeJS does not properly mark $Player as extending $LivingEntity
                    ignis.setTarget(validTargets[0]);
                    // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
                    persistentData.putUUID(DUEL_SYSTEM_CURRENT_TARGET, validTargets[0].getUuid());
                    persistentData.putLong(
                        DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED,
                        // Longer forced switch cooldown because why are you reviving someone in front of him?
                        entity.getServer().getOverworld().getTime() + (DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN * 2)
                    );

                    return;
                }
            }
        }

        const currentTargetUuid = currentTarget.getUuid();

        if (persistentData.hasUUID(DUEL_SYSTEM_CURRENT_TARGET)) {
            const knownTargetUuid = persistentData.getUUID(DUEL_SYSTEM_CURRENT_TARGET);
            // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
            if (currentTargetUuid.equals(knownTargetUuid)) {
                return;
            }
        }

        // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
        persistentData.putUUID(DUEL_SYSTEM_CURRENT_TARGET, currentTargetUuid);
        persistentData.putLong(
            DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED,
            entity.getServer().getOverworld().getTime() + DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN
        );
    });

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

    NativeEvents.onEvent($EntityTickEvent$Post, event => {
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
        const persistentData = ignis.getPersistentData();
        const lastKnownShieldDurability = persistentData.getInt(LAST_KNOWN_SHIELD_DURABILITY);
        const currentShieldDurability = ignis.getShieldDurability();

        if (lastKnownShieldDurability < currentShieldDurability) {
            const extraShieldDurability = persistentData.getInt(EXTRA_SHIELD_DURABILITY);
            if (extraShieldDurability > 0) {
                ignis.setShieldDurability(lastKnownShieldDurability);
                persistentData.putInt(EXTRA_SHIELD_DURABILITY, extraShieldDurability - 1);
            }
            else {
                persistentData.putInt(LAST_KNOWN_SHIELD_DURABILITY, currentShieldDurability);
                if (currentShieldDurability < 2) {
                    // Because there's no reliable way to intercept the increment from 2 to 3 while stopping the shield
                    // break animation, we only give extra shield durability to the previous ones.
                    persistentData.putInt(EXTRA_SHIELD_DURABILITY, Math.floor(persistentData.getInt(MULTIPLAYER_SCALING_FACTOR) / 2));
                }
            }
        }
        else if (lastKnownShieldDurability > currentShieldDurability) {
            persistentData.putInt(LAST_KNOWN_SHIELD_DURABILITY, currentShieldDurability);
            persistentData.putInt(EXTRA_SHIELD_DURABILITY, Math.floor(persistentData.getInt(MULTIPLAYER_SCALING_FACTOR) / 2));
        }
    });

    NativeEvents.onEvent($LivingHealEvent, event => {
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

        const maxHeal = Math.max(0, upperHealthCap - ignis.getHealth());
        event.setAmount(Math.min(event.getAmount(), maxHeal));
    });

    EntityEvents.beforeHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();
        const damageSource = event.getSource();

        let scaledDamage = event.getDamage();

        const ignisTarget = ignis.getTarget();
        const attacker = damageSource.getActual();

        // Reduce the damage that Ignis takes from entities that aren't his target.
        // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
        if (!(ignisTarget == null || (attacker && ignisTarget.getUuid().equals(attacker.getUuid())))) {
            scaledDamage *= DUEL_SYSTEM_THIRD_PARTY_DAMAGE_MULTIPLIER;
        }

        event.setDamage(scaledDamage);
    })

    EntityEvents.beforeHurt('minecraft:player', event => {
        const damageSource = event.getSource();

        // Do not reduce damage from arena hazards
        // @ts-expect-error ProbeJS does not mark $ResourceKey<?> as assignable to $ResourceKey_<?>
        if (damageSource.is($Tags$DamageTypes.IS_ENVIRONMENT)) {
            return;
        }

        /** @type {$Player} */
        // @ts-expect-error Known valid downcast
        const player = event.getEntity();

        const attacker = damageSource.getActual();

        const playerPosition = player.position();
        const scanBox = AABB.ofSize(
            // @ts-expect-error ProbeJS does not mark $Vec3 as assignable to $Vec3_
            playerPosition,
            IGNIS_PROXIMITY_DIAMETER,
            IGNIS_PROXIMITY_DIAMETER,
            IGNIS_PROXIMITY_DIAMETER
        );

        const level = event.getLevel();
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        const entitiesNearby = level.getEntitiesWithin(scanBox);

        let targetedByIgnis = false;
        let attackedByTargetingIgnis = false;

        const playerUuid = player.getUuid();
        const attackerUuid = attacker ? attacker.getUuid() : null;

        entitiesNearby.forEach(entity => {
            if (entity.getType() != 'cataclysm:ignis') {
                return;
            }

            /** @type {$Ignis_Entity} */
            // @ts-expect-error Known valid downcast
            const ignis = entity;

            const target = ignis.getTarget();
            // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
            if (target && target.getUuid().equals(playerUuid)) {
                targetedByIgnis = true;
                // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
                if (attackerUuid && attackerUuid.equals(ignis.getUuid())) {
                    attackedByTargetingIgnis = true;
                }
            }
        });

        if (targetedByIgnis && !attackedByTargetingIgnis) {
            event.setDamage(event.getDamage() * DUEL_SYSTEM_THIRD_PARTY_DAMAGE_MULTIPLIER);
        }
    });

    EntityEvents.afterHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        const ignis = event.getEntity();
        const persistentData = ignis.getPersistentData();
        const server = event.getServer();

        const damageSource = event.getSource();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (damageSource.is($DamageTypeTags.BYPASSES_INVULNERABILITY)) {
            // Prevent this from stopping /kill
            return;
        }

        const { upperHealthCap, lowerHealthCap } = getIgnisHealthCaps(ignis);
        const currentHealth = ignis.getHealth();
        updatePhaseTransitionHealthLock(ignis);
        ignis.setHealth(Math.max(lowerHealthCap, Math.min(currentHealth, upperHealthCap)));

        const attacker = damageSource.getActual();
        if (!attacker || !attacker.isLiving()) {
            return;
        }
        const currentTarget = ignis.getTarget();
        if (!currentTarget) {
            // Let Cataclysm handle how to switch targets when Ignis takes damage without a target.
            return;
        }

        const currentTime = server.getOverworld().getTime();
        const forcedSwitchTimeAllowed = persistentData.getLong(DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED);

        const attackerUuid = attacker.getUuid();

        const currentTargetUuid = currentTarget.getUuid();

        // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
        if (attackerUuid.equals(currentTargetUuid)) {
            return;
        }

        // @ts-expect-error ProbeJS does not properly mark $LivingEntity as extending $Entity
        const targetDist = ignis.distanceToEntity(currentTarget);
        const attackerDist = ignis.distanceToEntity(attacker);

        // Allow a new attacker to take Ignis's aggro away from a downed target
        if (currentTarget.isPlayer()) {
            const targetIncapData = $Services.PLATFORM.getPlayerData(currentTarget);
            if (targetIncapData.isIncapacitated()) {
                const attackerIncapData = attacker.isPlayer() ? $Services.PLATFORM.getPlayerData(attacker) : null;
                const attackerIsIncapped = attackerIncapData ? attackerIncapData.isIncapacitated() : false;

                if (!attackerIsIncapped && attackerDist <= DUEL_SYSTEM_TARGET_SWITCH_PROXIMITY) {
                    ignis.setTarget(attacker);
                    // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
                    persistentData.putUUID(DUEL_SYSTEM_CURRENT_TARGET, attackerUuid);
                    persistentData.putLong(
                        DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED,
                        currentTime + DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN
                    );
                    return;
                }
            }
        }

        if (forcedSwitchTimeAllowed > currentTime) {
            return;
        }

        if ((targetDist <= DUEL_SYSTEM_TARGET_SWITCH_PROXIMITY && attackerDist >= targetDist - 2.0)) {
            return;
        }

        ignis.setTarget(attacker);
        // @ts-expect-error ProbeJS does not mark $UUID as assignable to $UUID_
        persistentData.putUUID(DUEL_SYSTEM_CURRENT_TARGET, attackerUuid);
        persistentData.putLong(
            DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED,
            currentTime + DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN
        );
    })
})();
