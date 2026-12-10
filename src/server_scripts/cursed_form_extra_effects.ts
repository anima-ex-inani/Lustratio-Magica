import type { $Object } from "@package/java/lang";

import type { $CustomPacketPayload_ } from "@package/net/minecraft/network/protocol/common/custom";
import type { $ServerPlayer } from "@package/net/minecraft/server/level";
import type { $TagKey_ } from "@package/net/minecraft/tags";
import type { $DamageType } from "@package/net/minecraft/world/damagesource";
import type { $Player } from "@package/net/minecraft/world/entity/player";

import { EntityScanner } from "@common/entity_scan_helper";
import { CursedFormData } from './cursed_form_class';

(() => {
    const $MobEffectEvent$Added = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Added');
    const $MobEffectEvent$Remove = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Remove');
    const $LivingHealEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingHealEvent');
    const $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent');
    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');
    const $EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');

    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance');
    const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');

    const $PacketDistributor = Java.loadClass('net.neoforged.neoforge.network.PacketDistributor');
    const $Tags$DamageTypes = Java.loadClass('net.neoforged.neoforge.common.Tags$DamageTypes');
    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');
    const $SyncManaPacket = Java.loadClass('io.redspace.ironsspellbooks.network.SyncManaPacket');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const INCAP_DATA_OVERRIDE_CHANNEL = 'lustratio:incap_data_override';

    ItemEvents.rightClicked((event) => {
        const player = event.getEntity();
        if (player.hasEffect('lustratio:cursed_form')) {
            // Note: This does not cancel staffs from Iron's Spells from casting spells with item
            // use. This is intended behavior.
            event.cancel();
            return;
        }
    })

    NativeEvents.onEvent($MobEffectEvent$Added, (event) => {
        const effect = event.getEffectInstance();
        if (!effect) {
            return;
        }

        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();

        if (entity.getLevel().isClientSide()) {
            return;
        }

        const effectDescriptionId = effect.getDescriptionId();
        if (effectDescriptionId == 'effect.lustratio.cursed_form') {
            entity.setHealth(entity.getMaxHealth());
            const magicData = $MagicData.getPlayerMagicData(entity);
            if (magicData) {
                magicData.setMana(entity.getAttributeTotalValue('irons_spellbooks:max_mana'));

                if (entity.isServerPlayer()) {
                    $PacketDistributor.sendToPlayer(
                        entity,
                        new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_
                    );
                }
            }

            if (persistentData.contains(CursedFormData.DATA_NAME)) {
                const existingData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));
                existingData.reset();
                if (entity.isPlayer()) {
                    const foodData = entity.getFoodData();
                    existingData.savedHunger = foodData.getFoodLevel();
                    existingData.savedSaturation = foodData.getSaturationLevel();
                    existingData.savedExhaustion = foodData.getExhaustionLevel();
                }
            }
            else {
                const newData = new CursedFormData();
                if (entity.isPlayer()) {
                    const foodData = entity.getFoodData();
                    newData.savedHunger = foodData.getFoodLevel();
                    newData.savedSaturation = foodData.getSaturationLevel();
                    newData.savedExhaustion = foodData.getExhaustionLevel();
                }
                persistentData.put(CursedFormData.DATA_NAME, newData.getInternalTag());
            }
            return;
        }
        if (effectDescriptionId == 'effect.lustratio.broken_soul') {
            if (!entity.isPlayer()) {
                entity.kill();
                return;
            }

            const incapData = $Services.PLATFORM.getPlayerData(entity);
            if (!incapData.isIncapacitated()) {
                incapData.setIncapacitated(true);

                $Services.PLATFORM.writePlayerData(entity, incapData);

                entity.getServer().getPlayers().forEach((player) => {
                    $Services.PLATFORM.sendIncapPacket(
                        player as unknown as $ServerPlayer,
                        entity.getId(),
                        incapData.isIncapacitated(),
                        incapData.getDownsUntilDeath(),
                        incapData.getTicksUntilDeath()
                    );
                })
            }
        }
    });

    NativeEvents.onEvent($MobEffectEvent$Remove, (event) => {
        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();
        if (entity.getLevel().isClientSide()) {
            return;
        }
        if (!persistentData.contains(CursedFormData.DATA_NAME)) {
            return;
        }
        const cursedFormData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));

        const effect = event.getEffectInstance();
        if (!effect) {
            return;
        }

        if (effect.getDescriptionId() == 'effect.lustratio.cursed_form') {
            const cure = event.getCure();
            if (cure && cure.name() == 'milk') {
                event.setCanceled(true);
                return;
            }

            if (entity.isPlayer()) {
                const foodData = entity.getFoodData();
                foodData.setFoodLevel(cursedFormData.savedHunger);
                foodData.setSaturation(cursedFormData.savedSaturation);
                foodData.setExhaustion(cursedFormData.savedExhaustion);
            }

            if (cursedFormData.incapOnExit) {
                if (entity.isPlayer()) {
                    const playerIncapData = $Services.PLATFORM.getPlayerData(entity);
                    playerIncapData.setIncapacitated(true);

                    const timeOverride = cursedFormData.incapTimeOverride;
                    if (timeOverride) {
                        playerIncapData.setTicksUntilDeath(timeOverride);
                    }
                    else {
                        playerIncapData.setTicksUntilDeath(1200);
                    }

                    $Services.PLATFORM.writePlayerData(entity, playerIncapData);

                    // To ensure that the player's incapacitation state is synced with everyone, we send
                    // the updated incapacitation state packet to everyone instead of just the player
                    // who lost Cursed Form.
                    entity.getServer().getPlayers().forEach((player) => {
                        $Services.PLATFORM.sendIncapPacket(
                            player as unknown as $ServerPlayer,
                            entity.getId(),
                            playerIncapData.isIncapacitated(),
                            playerIncapData.getDownsUntilDeath(),
                            playerIncapData.getTicksUntilDeath()
                        );
                    })
                }
                else {
                    entity.damage(entity.getMaxHealth(), 'cataclysm:maledictio_magicae');
                }
            }
            return;
        }
        if (effect.getDescriptionId() == 'effect.lustratio.broken_soul') {
            const cure = event.getCure();
            if (cure && cure.name() == 'milk') {
                event.setCanceled(true);
                return;
            }

            if (entity.isPlayer()) {
                const incapData = $Services.PLATFORM.getPlayerData(entity);
                if (!incapData.isIncapacitated()) {
                    return;
                }

                if (entity.hasEffect('lustratio:cursed_form') || !cursedFormData.incapOnExit) {
                    incapData.setIncapacitated(false);
                    $Services.PLATFORM.writePlayerData(entity, incapData);
                    entity.getServer().getPlayers().forEach((player) => {
                        $Services.PLATFORM.sendIncapPacket(
                            player as unknown as $ServerPlayer,
                            entity.getId(),
                            incapData.isIncapacitated(),
                            incapData.getDownsUntilDeath(),
                            incapData.getTicksUntilDeath()
                        );
                    })
                }
            }
        }
    });

    NativeEvents.onEvent($LivingIncomingDamageEvent, (event) => {
        const damageSource = event.getSource();
        if (damageSource.is($DamageTypeTags.BYPASSES_INVULNERABILITY as unknown as $TagKey_<$DamageType>)) {
            return;
        }

        const target = event.getEntity();
        const attacker = damageSource.getActual();
        if (!attacker) {
            return;
        }

        const attackerPersistentData = attacker.getPersistentData();
        if (!attacker.isLiving() || !attacker.hasEffect('lustratio:cursed_form')) {
            return;
        }
        if (attacker.getType() == 'cataclysm:maledictus' && !target.hasEffect('lustratio:cursed_form')) {
            // Maledictus has no way to damage entities otherwise.
            return;
        }

        const attackerCursedFormData = new CursedFormData(attackerPersistentData.getCompound(CursedFormData.DATA_NAME));

        if ((damageSource.getImmediate().getUuid() as unknown as $Object).equals((attacker.getUuid() as unknown as $Object))) {
            const originalDamageAmount = event.getOriginalAmount();
            const manaSteal = originalDamageAmount * attackerCursedFormData.manaStealMultiplier;

            const attackerMagicData = $MagicData.getPlayerMagicData(attacker);
            if (attackerMagicData) {
                attackerMagicData.addMana(manaSteal);
                if (attacker.isServerPlayer()) {
                    $PacketDistributor.sendToPlayer(
                        attacker,
                        new $SyncManaPacket(attackerMagicData) as unknown as $CustomPacketPayload_
                    );
                }
            }

            if (target.getType() != 'cataclysm:maledictus') {
                // Avoid damage against Maledictus from double dipping into his mana HP.

                const targetMagicData = $MagicData.getPlayerMagicData(target);
                if (targetMagicData) {
                    targetMagicData.addMana(-manaSteal);
                    if (target.isServerPlayer()) {
                        $PacketDistributor.sendToPlayer(
                            target,
                            new $SyncManaPacket(targetMagicData) as unknown as $CustomPacketPayload_
                        );
                    }
                }
            }

            event.setAmount(0);

            return;
        }

        if (!damageSource.is($Tags$DamageTypes.IS_MAGIC as unknown as $TagKey_<$DamageType>)) {
            // This also covers Iron's Spells' damage types.
            event.setCanceled(true);
        }
    })

    NativeEvents.onEvent($LivingIncomingDamageEvent, (event) => {
        const damageSource = event.getSource();
        if (damageSource.is($DamageTypeTags.BYPASSES_INVULNERABILITY as unknown as $TagKey_<$DamageType>)) {
            return;
        }

        const target = event.getEntity();
        if (target.getLevel().isClientSide()) {
            return;
        }
        if (!target.hasEffect('lustratio:cursed_form')) {
            return;
        }

        const cursedFormData = new CursedFormData(
            target.getPersistentData().getCompound(CursedFormData.DATA_NAME)
        );
        event.setAmount(0);

        const magicData = $MagicData.getPlayerMagicData(target);
        if (magicData) {
            const targetBroken = target.hasEffect('lustratio:broken_soul');
            const manaDrainMultiplier = targetBroken ? -1.0 : -2.0;

            magicData.addMana(event.getOriginalAmount() * manaDrainMultiplier);

            const newMana = magicData.getMana();
            if (newMana < 0) {
                if (!targetBroken) {
                    target.addEffect(new $MobEffectInstance(
                        'lustratio:broken_soul',
                        -1,
                        0,
                        true,
                        true,
                        true
                    ));
                }

                cursedFormData.manaDebt = Math.min(
                    target.getAttributeTotalValue('irons_spellbooks:max_mana'),
                    cursedFormData.manaDebt - newMana
                );
                magicData.setMana(0);
            }

            if (target.isServerPlayer()) {
                $PacketDistributor.sendToPlayer(
                    target,
                    new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_
                );
            }
        }
    });

    NativeEvents.onEvent($LivingHealEvent, (event) => {
        const entity = event.getEntity();
        if (!entity.hasEffect('lustratio:cursed_form') && !entity.hasEffect('lustratio:broken_soul')) {
            return;
        }

        const magicData = $MagicData.getPlayerMagicData(entity);
        if (magicData) {
            magicData.addMana(event.getAmount() * 5.0);
            if (entity.isServerPlayer()) {
                $PacketDistributor.sendToPlayer(
                    entity,
                    new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_
                );
            }
        }

        event.setAmount(0);
    });

    NativeEvents.onEvent($EntityTickEvent$Pre, (event) => {
        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();
        if (!entity.isLiving()) {
            return;
        }

        const level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }

        if (entity.hasEffect('lustratio:cursed_form')) {
            const nearbyEntities = EntityScanner.scanAroundEntityPosition(entity, 64);
            const nearbyEntityCount = nearbyEntities.size();
            let removeEffect = true;
            for (let i = 0; i < nearbyEntityCount; i += 1) {
                const nearbyEntity = nearbyEntities.get(i);
                if (nearbyEntity.getType() == 'cataclysm:maledictus') {
                    removeEffect = false;
                    break;
                }
            }

            if (removeEffect) {
                entity.removeEffect('lustratio:cursed_form');
            }
        }
        if (entity.hasEffect('lustratio:broken_soul')) {
            const magicData = $MagicData.getPlayerMagicData(entity);
            if (!magicData) {
                return;
            }

            const cursedFormData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));
            const currentMana = magicData.getMana();
            const manaDebt = cursedFormData.manaDebt;

            if (currentMana < manaDebt) {
                cursedFormData.manaDebt -= currentMana;
                magicData.setMana(0);
            }
            else {
                cursedFormData.manaDebt = 0;
                magicData.addMana(-manaDebt);
                entity.removeEffect('lustratio:broken_soul');
            }

            if (entity.isServerPlayer()) {
                const incapData = $Services.PLATFORM.getPlayerData(entity as unknown as $Player);
                if (incapData.isIncapacitated()) {
                    incapData.setTicksUntilDeath(1200);
                    $Services.PLATFORM.writePlayerData(entity as unknown as $Player, incapData);
                    if (entity.getServer().getOverworld().getTime() % 10 == 0) {
                        entity.sendData(INCAP_DATA_OVERRIDE_CHANNEL, { message: 'message.lustratio.incap_override.broken_soul' })
                    }
                }

                $PacketDistributor.sendToPlayer(entity, new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_);
            }
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Post, (event) => {
        const entity = event.getEntity();
        if (!entity.isLiving()) {
            return;
        }

        const level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }

        if (entity.hasEffect('lustratio:cursed_form')) {
            if (entity.isPlayer()) {
                const foodData = entity.getFoodData();
                foodData.setFoodLevel(20);
                foodData.setSaturation(20);
                foodData.setExhaustion(0);
            }            
        }
    })
})();
