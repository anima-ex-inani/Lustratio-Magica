// TODO: Implement the loss condition of the fight.

import type { $ResourceKey_ } from "@package/net/minecraft/resources";
import type { $DamageType } from "@package/net/minecraft/world/damagesource";
import type { $Entity, $LivingEntity } from "@package/net/minecraft/world/entity";
import type { $Player } from "@package/net/minecraft/world/entity/player";
import type { $Level } from "@package/net/minecraft/world/level";

import type { $Maledictus_Entity } from "@package/com/github/L_Ender/cataclysm/entity/InternalAnimationMonster/IABossMonsters/Maledictus";

import { AttributeHelpers } from "./attribute_helpers";
import { EntityScanner } from "@common/entity_scan_helper";
import { CursedFormData } from "./cursed_form_class";
import { $BlockPos_ } from "@package/net/minecraft/core";

(() => {
    const $LivingChangeTargetEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent')
    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');
    const $EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');

    const $Direction = Java.loadClass('net.minecraft.core.Direction');
    const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');
    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance');

    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');

    const $ModBlocks = Java.loadClass('com.github.L_Ender.cataclysm.init.ModBlocks');
    const $Cursed_Tombstone_Block = Java.loadClass('com.github.L_Ender.cataclysm.blocks.Cursed_Tombstone_Block');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    const MALEDICTUS_PROXIMITY_RADIUS = 48;

    const NO_VALID_TARGET_TIMER_DATA_NAME = 'lustratio:no_valid_target_timer';
    const NO_VALID_TARGET_TIMER_MAX_VALUE = 100;

    EntityEvents.spawned('cataclysm:maledictus', (event) => {
        // Known valid downcast
        const maledictus = event.getEntity() as unknown as $Maledictus_Entity;
        const persistentData = maledictus.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);
        persistentData.putInt(NO_VALID_TARGET_TIMER_DATA_NAME, NO_VALID_TARGET_TIMER_MAX_VALUE);

        const maxHealthAttribute = maledictus.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            maxHealthAttribute.setBaseValue(250);
            maledictus.setHealth(maledictus.getMaxHealth());
        }

        const armorAttribute = maledictus.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(5);
        }

        const maxManaAttribute = maledictus.getAttribute('irons_spellbooks:max_mana');
        if (maxManaAttribute && maledictus.addEffect(new $MobEffectInstance('lustratio:cursed_form', -1, 0, true, true, true), null)) {
            maxManaAttribute.setBaseValue(5000);
            const magicData = $MagicData.getPlayerMagicData(maledictus as unknown as $LivingEntity);
            magicData.setMana(maledictus.getAttributeTotalValue('irons_spellbooks:max_mana'));
        }
        else {
            AttributeHelpers.setProtection(maledictus as unknown as $LivingEntity, 40);
        }


        const protShredAttribute = maledictus.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            // This would have been 1.0, but Apothic Attributes caps this value to 0.9.
            protShredAttribute.setBaseValue(0.9);
        }

        const protPierceAttribute = maledictus.getAttribute('apothic_attributes:prot_pierce');
        if (protPierceAttribute) {
            // This should guarantee that Maledictus hits through all Protection enchantments
            // levels, even though it only goes up to 40 total with the modpack.
            protPierceAttribute.setBaseValue(34);
        }

        const armorShredAttribute = maledictus.getAttribute('apothic_attributes:armor_shred');
        if (armorShredAttribute) {
            armorShredAttribute.setBaseValue(1.0);
        }
    });

    EntityEvents.beforeHurt((event) => {
        const damageSource = event.getSource();
        if (damageSource.is($DamageTypeTags.BYPASSES_INVULNERABILITY as unknown as $ResourceKey_<$DamageType>)) {
            return;
        }

        const target = event.getEntity();
        if (target.getType() == 'cataclysm:maledictus') {
            return;
        }
        if (target.getHealth() >= event.getDamage()) {
            return;
        }

        const nearbyEntities = EntityScanner.scanAroundEntityPosition(
            target as unknown as $Entity,
            MALEDICTUS_PROXIMITY_RADIUS
        );
        const nearbyEntityCount = nearbyEntities.size();

        let hasActiveMaledictusNearby = false;
        for (let i = 0; i < nearbyEntityCount; i += 1) {
            const entity = nearbyEntities.get(i);
            if (entity.getType() != 'cataclysm:maledictus') {
                continue;
            }

            const maledictus = entity as unknown as $Maledictus_Entity;
            if (maledictus.getTarget()) {
                hasActiveMaledictusNearby = true;
                break;
            }
        }

        if (!hasActiveMaledictusNearby) {
            return;
        }

        event.setDamage(0);
        target.addEffect(new $MobEffectInstance(
            'lustratio:cursed_form',
            -1,
            0,
            true,
            true,
            true
        ));
    });

    EntityEvents.death('cataclysm:maledictus', (event) => {
        const maledictus = event.getEntity() as unknown as $Maledictus_Entity;

        const nearbyEntities = EntityScanner.scanAroundEntityPosition(
            maledictus as unknown as $Entity,
            MALEDICTUS_PROXIMITY_RADIUS
        );
        nearbyEntities.forEach((entity) => {
            const entityPersistentData = entity.getPersistentData();
            if (entityPersistentData.contains(CursedFormData.DATA_NAME)) {
                const cursedFormData = new CursedFormData(entityPersistentData.getCompound(CursedFormData.DATA_NAME));
                cursedFormData.incapOnExit = false;
            }
        });
    });

    NativeEvents.onEvent($LivingChangeTargetEvent, (event) => {
        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();

        if (!entity.isLiving() || entity.getType() != 'cataclysm:maledictus') {
            return;
        }
        if (entity.getLevel().isClientSide()) {
            return;
        }

        const newTarget = event.getOriginalAboutToBeSetTarget();
        if (newTarget) {
            if (newTarget.hasEffect('lustratio:broken_soul')) {
                event.setCanceled(true);
            }
            else {
                persistentData.putInt(NO_VALID_TARGET_TIMER_DATA_NAME, NO_VALID_TARGET_TIMER_MAX_VALUE);
            }
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Pre, (event) => {
        const entity = event.getEntity();
        if (!entity.isLiving() || entity.getType() != 'cataclysm:maledictus') {
            return;
        }
        if (entity.getLevel().isClientSide()) {
            return;
        }

        const maledictus = entity as unknown as $Maledictus_Entity;
        const persistentData = maledictus.getPersistentData();

        const target = maledictus.getTarget();
        if (!target) {
            const timerValue = persistentData.getInt(NO_VALID_TARGET_TIMER_DATA_NAME);
            persistentData.putInt(NO_VALID_TARGET_TIMER_DATA_NAME, timerValue - 1);
        }
        else if (target.hasEffect('lustratio:broken_soul')) {
            const nearbyPlayers = EntityScanner.scanAroundEntityPosition(entity, MALEDICTUS_PROXIMITY_RADIUS).filterPlayers();
            const nearbyPlayerCount = nearbyPlayers.size();
            let newTarget = null;

            for (let i = 0; i < nearbyPlayerCount; i++) {
                const nearbyPlayer = nearbyPlayers.get(i) as unknown as $Player;
                if (nearbyPlayer.hasEffect('lustratio:broken_soul')) {
                    continue;
                }

                newTarget = nearbyPlayer as unknown as $LivingEntity;
            }

            if (!newTarget) {
                const timerValue = persistentData.getInt(NO_VALID_TARGET_TIMER_DATA_NAME);
                persistentData.putInt(NO_VALID_TARGET_TIMER_DATA_NAME, timerValue - 1);
            }
            else {
                persistentData.putInt(NO_VALID_TARGET_TIMER_DATA_NAME, NO_VALID_TARGET_TIMER_MAX_VALUE);
                maledictus.setTarget(newTarget);
            }
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Post, (event) => {
        const entity = event.getEntity();
        const level = entity.getLevel();
        if (!entity.isLiving() || entity.getType() != 'cataclysm:maledictus') {
            return;
        }
        if (level.isClientSide()) {
            return;
        }

        if (!entity.hasEffect('lustratio:cursed_form')) {
            return;
        }

        const maledictus = entity as unknown as $Maledictus_Entity;
        const maledictusPersistentData = entity.getPersistentData();

        const magicData = $MagicData.getPlayerMagicData(entity);
        if (magicData) {
            if (entity.getHealth() > 0) {
                const currentMana = magicData.getMana();
                const maxMana = entity.getAttributeTotalValue('irons_spellbooks:max_mana');
                const manaPercent = currentMana / maxMana;
                entity.setHealth(entity.getMaxHealth() * manaPercent);
            }
            else {
                magicData.setMana(0);
            }
        }

        const timerValue = maledictusPersistentData.getInt(NO_VALID_TARGET_TIMER_DATA_NAME);
        if (timerValue == 0) {
            const nearbyEntities = EntityScanner.scanAroundEntityPosition(entity, MALEDICTUS_PROXIMITY_RADIUS);
            nearbyEntities.forEach((nearbyEntity) => {
                if (!nearbyEntity.isLiving()) {
                    return;
                }

                const nearbyPersistentData = nearbyEntity.getPersistentData();
                if (!nearbyPersistentData.contains(CursedFormData.DATA_NAME)) {
                    return;
                }

                const nearbyEntityCursedFormData = new CursedFormData(nearbyPersistentData.getCompound(CursedFormData.DATA_NAME));
                nearbyEntityCursedFormData.incapOnExit = true;
                nearbyEntityCursedFormData.incapTimeOverride = 200;
            });

            const cursedTombstoneLocation = maledictus.getHomePos();
            const cursedTombstoneDirection = maledictus.getTombstoneDirection();

            if (cursedTombstoneDirection && cursedTombstoneLocation) {
                const server = maledictus.getServer();
                // @ts-expect-error
                const targetLevel = server['getLevel(net.minecraft.resources.ResourceKey)'](cursedTombstoneLocation.dimension()) as $Level;
                if (targetLevel) {
                    const targetPosition = cursedTombstoneLocation.pos();
                    const tombstoneBlockState = $ModBlocks.CURSED_TOMBSTONE.get().defaultBlockState();

                    if (cursedTombstoneDirection == $Direction.UP || cursedTombstoneDirection == $Direction.DOWN) {
                        targetLevel.setBlockAndUpdate(
                            targetPosition as unknown as $BlockPos_,
                            // @ts-expect-error
                            tombstoneBlockState.setValue(
                                // @ts-expect-error
                                $Cursed_Tombstone_Block.FACING,
                                $Direction.NORTH
                            )
                        );
                    }
                    else {
                        targetLevel.setBlockAndUpdate(
                            targetPosition as unknown as $BlockPos_,
                            // @ts-expect-error
                            tombstoneBlockState.setValue(
                                // @ts-expect-error
                                $Cursed_Tombstone_Block.FACING,
                                cursedTombstoneDirection
                            )
                        );
                    }
                }
            }

            entity.discard();
            // TODO: Add despawn visuals
        }
    });
})();
