import { EntityScanner } from "@common/entity_scan_helper";
import type { $Holder } from "@package/net/minecraft/core";
import type { $CustomPacketPayload_ } from "@package/net/minecraft/network/protocol/common/custom";
import type { $ServerPlayer } from "@package/net/minecraft/server/level";
import type { $MobEffect } from "@package/net/minecraft/world/effect";

(() => {
    const $MobEffectEvent$Added = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Added');
    const $MobEffectEvent$Remove = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Remove');
    const $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent');
    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');

    const $PacketDistributor = Java.loadClass('net.neoforged.neoforge.network.PacketDistributor');
    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');
    const $SyncManaPacket = Java.loadClass('io.redspace.ironsspellbooks.network.SyncManaPacket');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const CURSED_FORM_INCAP_ON_EXIT = 'lustratio:cursed_form.incap_on_exit';
    const CURSED_FORM_EXIT_INCAP_TIME_OVERRIDE_DATA_NAME = 'lustratio:cursed_form.incap_time_override';

    NativeEvents.onEvent($MobEffectEvent$Added, (event) => {
        const effect = event.getEffectInstance();
        if (effect && effect.getDescriptionId() != 'effect.lustratio.cursed_form') {
            return;
        }

        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();

        if (entity.getLevel().isClientSide()) {
            return;
        }

        persistentData.putBoolean(CURSED_FORM_INCAP_ON_EXIT, true);
        persistentData.remove(CURSED_FORM_EXIT_INCAP_TIME_OVERRIDE_DATA_NAME);
    });

    NativeEvents.onEvent($MobEffectEvent$Remove, (event) => {
        const entity = event.getEntity();
        const persistentData = entity.getPersistentData();
        if (entity.getLevel().isClientSide()) {
            return;
        }

        const effect = event.getEffectInstance();
        if (effect && effect.getDescriptionId() != 'effect.lustratio.cursed_form') {
            return;
        }

        const cure = event.getCure();
        if (cure && cure.name() == 'milk') {
            event.setCanceled(true);
            return;
        }

        if (persistentData.getBoolean(CURSED_FORM_INCAP_ON_EXIT)) {
            if (entity.isPlayer()) {
                const playerIncapData = $Services.PLATFORM.getPlayerData(entity);
                playerIncapData.setIncapacitated(true);

                if (persistentData.contains(CURSED_FORM_EXIT_INCAP_TIME_OVERRIDE_DATA_NAME)) {
                    const timeOverride = persistentData.getInt(CURSED_FORM_EXIT_INCAP_TIME_OVERRIDE_DATA_NAME);
                    playerIncapData.setTicksUntilDeath(timeOverride);
                }
                else {
                    playerIncapData.setTicksUntilDeath(1200);
                }

                $Services.PLATFORM.writePlayerData(entity, playerIncapData);

                // To ensure that the player's incapacitation state is synced with everyone, we send
                // the updated incapacitation state packet to everyone instead of just the player
                // who lost Cursed Form.
                entity.getServer().getPlayers().forEach((entity) => {
                    const player = entity as unknown as $ServerPlayer;
                    $Services.PLATFORM.sendIncapPacket(
                        player,
                        entity.getId(),
                        true,
                        playerIncapData.getDownsUntilDeath(),
                        playerIncapData.getTicksUntilDeath()
                    );
                })
            }
            else {
                entity.damage(entity.getMaxHealth(), 'cataclysm:maledictio_magicae');
            }
        }
    });

    NativeEvents.onEvent($LivingIncomingDamageEvent, (event) => {
        const target = event.getEntity();
        if (target.getLevel().isClientSide()) {
            return;
        }
        if (!target.hasEffect('lustratio:cursed_form')) {
            return;
        }

        event.setAmount(0);

        const magicData = $MagicData.getPlayerMagicData(target);
        if (magicData) {
            magicData.addMana(event.getOriginalAmount() * -1.5);
            if (target.isServerPlayer()) {
                $PacketDistributor.sendToPlayer(target, new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_);
            }
        }
    });

    NativeEvents.onEvent($EntityTickEvent$Pre, (event) => {
        const entity = event.getEntity();
        if (!entity.isLiving() || !entity.hasEffect('lustratio:cursed_form')) {
            return;
        }

        const level = entity.getLevel();
        if (level.isClientSide()) {
            return;
        }

        const nearbyEntities = EntityScanner.scanAroundEntityPosition(entity, 64);
        const nearbyEntityCount = nearbyEntities.size();
        for (let i = 0; i < nearbyEntityCount; i += 1) {
            const nearbyEntity = nearbyEntities.get(i);
            if (nearbyEntity.getType() == 'cataclysm:maledictus') {
                return;
            }
        }

        entity.removeEffect('lustratio:cursed_form');
    });
})();
