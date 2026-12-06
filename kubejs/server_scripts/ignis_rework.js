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
    const $LivingChangeTargetEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';
    const MULTIPLAYER_SCALING_FACTOR = 'lustratio:multiplayer_scaling_factor';
    const LAST_KNOWN_SHIELD_DURABILITY = 'lustratio:shield_durability.last_known'
    const EXTRA_SHIELD_DURABILITY = 'lustratio:shield_durability.extra';
    const LAST_KNOWN_PHASE = 'lustratio:last_known_phase';
    const INCAP_DATA_OVERRIDE_CHANNEL = 'lustratio:incap_data_override';

    const DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED = 'lustratio:ignis_duel.time_allowed';
    const DUEL_SYSTEM_TARGET_SWITCH_COOLDOWN = 100;
    const DUEL_SYSTEM_TARGET_SWITCH_PROXIMITY = 10.0
    const DUEL_SYSTEM_CURRENT_TARGET = 'lustratio:ignis_duel.current_target';
    const DUEL_SYSTEM_THIRD_PARTY_DAMAGE_MULTIPLIER = 0.15;

    const IGNIS_PROXIMITY_DIAMETER = 64 * 2;

    const SOUL_FIRE_BUFF_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'soul_fire_buff');
    const BERSERK_BUFF_RESOURCE_NAME = $ResourceLocation.fromNamespaceAndPath('lustratio', 'berserk');

    const IGNIS_DEFEATED_ONCE = 'lustratio:ignis_defeated_once';
    const IGNIS_DEFEATED_NETHER_BUFF = $ResourceLocation.fromNamespaceAndPath('lustratio', 'invigorating_flames');

    /**
     * Set the Protection level of the provided entity
     * 
     * @param {$LivingEntity} entity 
     * @param {number} level 
     */
    function setProtection(entity, level) {
        // @ts-expect-error Item with attached NBT data is a valid $ItemStack_
        let dummyBoots = Item.of(`minecraft:leather_boots[unbreakable={},attribute_modifiers=[],enchantments={levels:{"minecraft:protection":${level},"minecraft:vanishing_curse":1}}]`);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setItemSlot($EquipmentSlot.FEET, dummyBoots);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setDropChance($EquipmentSlot.FEET, 0.0);
    }

    EntityEvents.spawned('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        let ignis = event.getEntity();
        let persistentData = ignis.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        let spawnPosition = ignis.position();
        // @ts-expect-error ProbeJS does not mark $Vec3 as assignable to $Vec3_
        let playerScanBox = AABB.ofSize(spawnPosition, IGNIS_PROXIMITY_DIAMETER, IGNIS_PROXIMITY_DIAMETER, IGNIS_PROXIMITY_DIAMETER);

        let level = event.getLevel();
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        let entitiesNearby = level.getEntitiesWithin(playerScanBox);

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

        let scalingFactor = Math.max(0, playerCount - 1);
        persistentData.putInt(MULTIPLAYER_SCALING_FACTOR, scalingFactor);
        persistentData.putInt(EXTRA_SHIELD_DURABILITY, Math.floor(scalingFactor / 2));
        persistentData.putInt(LAST_KNOWN_SHIELD_DURABILITY, ignis.getShieldDurability());
        persistentData.putInt(LAST_KNOWN_PHASE, ignis.getBossPhase());

        let armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15);
        }

        let armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(10);
        }

        let fireMagicResist = ignis.getAttribute('irons_spellbooks:fire_magic_resist');
        if (fireMagicResist) {
            // -66% damage taken from fire spells; affected by Iron's Spells' softcap formula which
            // is why it isn't 75%.
            fireMagicResist.setBaseValue(1.75);
        }

        let protPierceAttribute = ignis.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            protPierceAttribute.setBaseValue(Math.min(1 * scalingFactor, 8));
        }

        let protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            protShredAttribute.setBaseValue(0.2);
        }

        // @ts-expect-error Known valid upcast
        setProtection(ignis, 10 + Math.min(scalingFactor, 5));
    });

    /**
     * @param {$Entity} target
     * @param {number} proximityDistance
     * 
     * @returns {$Player | null}
     */
    function locateNonIncappedPlayerNearTarget(target, proximityDistance) {
        let scanBox = target.getBoundingBox().inflate(proximityDistance);
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        let nearbyPlayers = target.getLevel().getEntitiesWithin(scanBox).filterPlayers();

        /** @type {Array<$Player>} */
        let nonIncappedPlayers = [];
        nearbyPlayers.forEach(entity => {
            /** @type {$Player} */
            // @ts-expect-error Known valid downcast
            const player = entity;

            if (player.isCreative() || player.isSpectator()) {
                return;
            }

            // @ts-expect-error ProbeJS does not mark $UUID as extending $Object
            if (player.getUuid().equals(target.getUuid())) {
                return;
            }

            if (!$Services.PLATFORM.getPlayerData(player).isIncapacitated()) {
                nonIncappedPlayers.push(player);
            }
        });

        return nonIncappedPlayers.length > 0 ? nonIncappedPlayers[0] : null;
    }

    NativeEvents.onEvent($EntityTickEvent$Pre, event => {
        let entity = event.getEntity();
        let level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }
        if (entity.getType() != 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        let ignis = entity;
        let persistentData = ignis.getPersistentData();

        let armorAttribute = ignis.getAttribute('minecraft:generic.armor');
        let armorToughnessAttribute = ignis.getAttribute('minecraft:generic.armor_toughness');
        let armorShred = ignis.getAttribute('apothic_attributes:armor_shred');
        let protShredAttribute = ignis.getAttribute('apothic_attributes:prot_shred');

        let currentPhase = ignis.getBossPhase();
        let lastKnownPhase = persistentData.getInt(LAST_KNOWN_PHASE);
        let scalingFactor = persistentData.getInt(MULTIPLAYER_SCALING_FACTOR);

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

        let currentTarget = ignis.getTarget();
        if (!currentTarget) {
            return;
        }

        if (currentTarget.isPlayer()) {
            if ($Services.PLATFORM.getPlayerData(currentTarget).isIncapacitated()) {
                // If his current target is incapacitated, switch targets to whoever is reviving his target.
                let reviverScanBox = currentTarget.getBoundingBox().inflate(3);
                // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
                let nearbyEntities = level.getEntitiesWithin(reviverScanBox);

                /** @type {Array<$Player>} */
                let validTargets = [];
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

        let currentTargetUuid = currentTarget.getUuid();

        if (persistentData.hasUUID(DUEL_SYSTEM_CURRENT_TARGET)) {
            let knownTargetUuid = persistentData.getUUID(DUEL_SYSTEM_CURRENT_TARGET);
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
        let maxHealth = ignis.getMaxHealth();
        let currentPhase = ignis.getBossPhase();

        let upperHealthCap = currentPhase >= 2 ? maxHealth / 3
            : currentPhase >= 1 ? maxHealth * 2 / 3
                : maxHealth;

        // Lowered by 0.001 to stop potential floating-point rounding errors from stopping Ignis's
        // actual phase transitions. 
        let lowerHealthCap = currentPhase >= 2 ? 0
            : currentPhase >= 1 ? maxHealth / 3 - 0.001
                : maxHealth * 2 / 3 - 0.001;

        return { upperHealthCap, lowerHealthCap };
    }

    let REACHED_PHASE2_TRANSITION = 'lustratio:reached_phase2_transition';
    let REACHED_PHASE3_TRANSITION = 'lustratio:reached_phase3_transition';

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
        let persistentData = ignis.getPersistentData();
        let currentHealth = ignis.getHealth();
        let maxHealth = ignis.getMaxHealth();
        let phase2TransitionThreshold = maxHealth * 2 / 3 - 0.001;
        let phase3TransitionThreshold = maxHealth / 3 - 0.001;

        // Additional delta to ensure that "approximately equal" is also covered.
        if (currentHealth <= phase2TransitionThreshold + 0.001) {
            persistentData.putBoolean(REACHED_PHASE2_TRANSITION, true);
        }

        if (currentHealth <= phase3TransitionThreshold + 0.001) {
            persistentData.putBoolean(REACHED_PHASE3_TRANSITION, true);
        }

        let currentPhase = ignis.getBossPhase();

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
        let entity = event.getEntity();
        let level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }
        if (entity.getType() !== 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        let ignis = entity;
        let persistentData = ignis.getPersistentData();
        let lastKnownShieldDurability = persistentData.getInt(LAST_KNOWN_SHIELD_DURABILITY);
        let currentShieldDurability = ignis.getShieldDurability();
        let scalingFactor = persistentData.getInt(MULTIPLAYER_SCALING_FACTOR);

        if (lastKnownShieldDurability < currentShieldDurability) {
            let extraShieldDurability = persistentData.getInt(EXTRA_SHIELD_DURABILITY);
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

        if (ignis.isAlive() && ignis.getTarget()) {
            // Stop players from dying while incapacitated while other players can fight Ignis.
            let playerScanBox = ignis.getBoundingBox().inflate(IGNIS_PROXIMITY_DIAMETER / 2, 32, IGNIS_PROXIMITY_DIAMETER / 2);
            // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
            let nearbyPlayers = level.getEntitiesWithin(playerScanBox).filterPlayers();

            let allPlayersNearbyIncapped = true;

            nearbyPlayers.forEach(entity => {
                /** @type {$Player} */
                // @ts-expect-error Known valid downcast
                let player = entity;
                let incapData = $Services.PLATFORM.getPlayerData(player)

                if (player.isCreative() || player.isSpectator()) {
                    return;
                }

                if (!incapData.isIncapacitated()) {
                    allPlayersNearbyIncapped = false;
                }
            });
            
            let incapTime = scalingFactor > 0 ? 150 : 300;
            nearbyPlayers.forEach(entity => {
                /** @type {$Player} */
                // @ts-expect-error Known valid downcast
                let player = entity;
                let incapData = $Services.PLATFORM.getPlayerData(player)

                if (player.isCreative() || player.isSpectator()) {
                    return;
                }

                if (incapData.isIncapacitated()) {
                    if (allPlayersNearbyIncapped) {
                        if (incapData.getTicksUntilDeath() > incapTime) {
                            incapData.setTicksUntilDeath(incapTime);
                            $Services.PLATFORM.writePlayerData(player, incapData);
                        }
                    }
                    else {
                        if (ignis.getServer().getOverworld().getTime() % 10 === 0) {
                            player.sendData(INCAP_DATA_OVERRIDE_CHANNEL, {message: "message.lustratio.incap_override.ignis_combat"})
                        }
                        incapData.setTicksUntilDeath(1200);
                        $Services.PLATFORM.writePlayerData(player, incapData);
                    }
                }
            })
        }
    });

    NativeEvents.onEvent($LivingHealEvent, event => {
        let entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() !== 'cataclysm:ignis') {
            return;
        }

        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        let ignis = entity;

        let currentPhase = ignis.getBossPhase();
        let { upperHealthCap } = getIgnisHealthCaps(ignis);

        let persistentData = ignis.getPersistentData();
        if ((currentPhase < 1 && persistentData.getBoolean(REACHED_PHASE2_TRANSITION)) || (currentPhase < 2 && persistentData.getBoolean(REACHED_PHASE3_TRANSITION))) {
            event.setCanceled(true);
            return;
        }

        let maxHeal = Math.max(0, upperHealthCap - ignis.getHealth());
        event.setAmount(Math.min(event.getAmount(), maxHeal));
    });

    NativeEvents.onEvent($LivingChangeTargetEvent, event => {
        let entity = event.getEntity();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (entity.getType() != 'cataclysm:ignis') {
            return;
        }

        let newTarget = event.getOriginalAboutToBeSetTarget();
        if (!newTarget || !newTarget.isPlayer()) {
            return;
        }

        let newTargetIncapData = $Services.PLATFORM.getPlayerData(newTarget);
        if (!newTargetIncapData.isIncapacitated()) {
            return;
        }

        // @ts-expect-error ProbeJS does not mark $LivingEntity as extending $Entity
        let replacementTarget = locateNonIncappedPlayerNearTarget(newTarget, 16);
        if (replacementTarget) {
            // @ts-expect-error ProbeJS does not mark $Player as extending $LivingEntity
            event.setNewAboutToBeSetTarget(replacementTarget);
        }
    })

    EntityEvents.beforeHurt('cataclysm:ignis', event => {
        /** @type {$Ignis_Entity} */
        // @ts-expect-error Known valid downcast
        let ignis = event.getEntity();
        let damageSource = event.getSource();

        let scaledDamage = event.getDamage();

        let ignisTarget = ignis.getTarget();
        let attacker = damageSource.getActual();

        // Reduce the damage that Ignis takes from entities that aren't his target.
        // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
        if (!(ignisTarget == null || (attacker && ignisTarget.getUuid().equals(attacker.getUuid())))) {
            scaledDamage *= DUEL_SYSTEM_THIRD_PARTY_DAMAGE_MULTIPLIER;
        }

        event.setDamage(scaledDamage);
    })

    EntityEvents.beforeHurt('minecraft:player', event => {
        let damageSource = event.getSource();

        // Do not reduce damage from arena hazards
        // @ts-expect-error ProbeJS does not mark $ResourceKey<?> as assignable to $ResourceKey_<?>
        if (damageSource.is($Tags$DamageTypes.IS_ENVIRONMENT)) {
            return;
        }

        /** @type {$Player} */
        // @ts-expect-error Known valid downcast
        let player = event.getEntity();

        let attacker = damageSource.getActual();

        let playerPosition = player.position();
        let scanBox = AABB.ofSize(
            // @ts-expect-error ProbeJS does not mark $Vec3 as assignable to $Vec3_
            playerPosition,
            IGNIS_PROXIMITY_DIAMETER,
            IGNIS_PROXIMITY_DIAMETER,
            IGNIS_PROXIMITY_DIAMETER
        );

        let level = event.getLevel();
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        let entitiesNearby = level.getEntitiesWithin(scanBox);

        let targetedByIgnis = false;
        let attackedByTargetingIgnis = false;

        let playerUuid = player.getUuid();
        let attackerUuid = attacker ? attacker.getUuid() : null;

        entitiesNearby.forEach(entity => {
            if (entity.getType() != 'cataclysm:ignis') {
                return;
            }

            /** @type {$Ignis_Entity} */
            // @ts-expect-error Known valid downcast
            let ignis = entity;

            let target = ignis.getTarget();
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
        let ignis = event.getEntity();
        let persistentData = ignis.getPersistentData();
        let server = event.getServer();

        let damageSource = event.getSource();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (damageSource.is($DamageTypeTags.BYPASSES_INVULNERABILITY)) {
            // Prevent this from stopping /kill
            return;
        }

        let { upperHealthCap, lowerHealthCap } = getIgnisHealthCaps(ignis);
        let currentHealth = ignis.getHealth();
        updatePhaseTransitionHealthLock(ignis);
        ignis.setHealth(Math.max(lowerHealthCap, Math.min(currentHealth, upperHealthCap)));

        let attacker = damageSource.getActual();
        if (!attacker || !attacker.isLiving()) {
            return;
        }
        let currentTarget = ignis.getTarget();
        if (!currentTarget) {
            // Let Cataclysm handle how to switch targets when Ignis takes damage without a target.
            return;
        }

        let currentTime = server.getOverworld().getTime();
        let forcedSwitchTimeAllowed = persistentData.getLong(DUEL_SYSTEM_TARGET_SWITCH_TIME_ALLOWED);

        let attackerUuid = attacker.getUuid();

        let currentTargetUuid = currentTarget.getUuid();

        // @ts-expect-error ProbeJS does not properly mark $UUID as extending $Object
        if (attackerUuid.equals(currentTargetUuid)) {
            return;
        }

        // @ts-expect-error ProbeJS does not properly mark $LivingEntity as extending $Entity
        let targetDist = ignis.distanceToEntity(currentTarget);
        let attackerDist = ignis.distanceToEntity(attacker);

        // Allow a new attacker to take Ignis's aggro away from a downed target
        if (currentTarget.isPlayer()) {
            let targetIncapData = $Services.PLATFORM.getPlayerData(currentTarget);
            if (targetIncapData.isIncapacitated()) {
                let attackerIncapData = attacker.isPlayer() ? $Services.PLATFORM.getPlayerData(attacker) : null;
                let attackerIsIncapped = attackerIncapData ? attackerIncapData.isIncapacitated() : false;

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
    });

    EntityEvents.death('cataclysm:ignis', event => {
        const serverPersistentData = event.getServer().getPersistentData();
        serverPersistentData.putBoolean(IGNIS_DEFEATED_ONCE, true);
    })

    NativeEvents.onEvent($EntityTickEvent$Pre, event => {
        let entity = event.getEntity();
        if (!entity.isLiving()) {
            return;
        }

        let server = entity.getServer();

        if (!server || server.getTickCount() % 10 != 0) {
            // This can tick while the server isn't fully initialized, making `entity.getServer()`
            // return null.

            // Since we're ticking on every entity for this one, throttle this handler to prevent it
            // from tanking performance too much.
            return;
        }

        let serverPersistentData = server.getPersistentData();
        if (!serverPersistentData.getBoolean(IGNIS_DEFEATED_ONCE)) {
            return;
        }

        let armorPierceAttribute = entity.getAttribute('apothic_attributes:armor_pierce');
        let protPierceAttribute = entity.getAttribute('apothic_attributes:prot_pierce');
        /** @type {boolean} */
        // @ts-expect-error ProbeJS does not mark $ResourceLocation as extending $Object
        let entityInNether = entity.getLevel().getDimension().equals($ResourceLocation.fromNamespaceAndPath('minecraft', 'the_nether'));
        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
        let armorPierceHasIgnisBuff = armorPierceAttribute ? armorPierceAttribute.hasModifier(IGNIS_DEFEATED_NETHER_BUFF) : false;
        // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
        let protPierceHasIgnisBuff = protPierceAttribute ? protPierceAttribute.hasModifier(IGNIS_DEFEATED_NETHER_BUFF) : false;

        if (armorPierceAttribute) {
            if (armorPierceHasIgnisBuff && !entityInNether) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                armorPierceAttribute['removeModifier(net.minecraft.resources.ResourceLocation)'](IGNIS_DEFEATED_NETHER_BUFF);
            }
            else if (!armorPierceHasIgnisBuff && entityInNether) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                armorPierceAttribute.addTransientModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    IGNIS_DEFEATED_NETHER_BUFF,
                    5,
                    $AttributeModifier$Operation.ADD_VALUE
                ))
            }
        }
        if (protPierceAttribute) {
            if (protPierceHasIgnisBuff && !entityInNether) {
                // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                protPierceAttribute['removeModifier(net.minecraft.resources.ResourceLocation)'](IGNIS_DEFEATED_NETHER_BUFF);
            }
            else if (!protPierceHasIgnisBuff && entityInNether) {
                // @ts-expect-error ProbeJS does not mark $AttributeModifier as assignable to $AttributeModifier_
                protPierceAttribute.addTransientModifier(new $AttributeModifier(
                    // @ts-expect-error ProbeJS does not mark $ResourceLocation as assignable to $ResourceLocation_
                    IGNIS_DEFEATED_NETHER_BUFF,
                    5,
                    $AttributeModifier$Operation.ADD_VALUE
                ))
            }
        }
    })
})();
