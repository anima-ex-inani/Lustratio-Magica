import type{ $CompoundTag } from "@package/net/minecraft/nbt";
import type { $CustomPacketPayload_ } from "@package/net/minecraft/network/protocol/common/custom";
import type { $ServerPlayer } from "@package/net/minecraft/server/level";

import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');

    const $MobEffectEvent$Added = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Added');
    const $MobEffectEvent$Remove = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Remove');
    const $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent');
    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');

    const $PacketDistributor = Java.loadClass('net.neoforged.neoforge.network.PacketDistributor');
    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');
    const $SyncManaPacket = Java.loadClass('io.redspace.ironsspellbooks.network.SyncManaPacket');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    class CursedFormData {
        static DATA_NAME = 'lustratio:cursed_form_data';
        private static INCAP_ON_EXIT_DATA_NAME = 'incap_on_exit';
        private static INCAP_TIME_OVERRIDE_DATA_NAME = 'incap_time_override';

        private internalTag: $CompoundTag;

        get incapOnExit(): boolean {
            return this.internalTag.getBoolean(CursedFormData.INCAP_ON_EXIT_DATA_NAME);
        }
        set incapOnExit(value: boolean) {
            this.internalTag.putBoolean(CursedFormData.INCAP_ON_EXIT_DATA_NAME, value);
        }

        get incapTimeOverride(): number | null {
            if (!this.internalTag.contains(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME)) {
                return null;
            }

            return this.internalTag.getInt(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME);
        }
        set incapTimeOverride(value: number | null) {
            if (value) {
                this.internalTag.putInt(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME, value);
            }
            else {
                this.internalTag.remove(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME);
            }
        }

        reset() {
            this.incapOnExit = true;
            this.incapTimeOverride = null;
        }

        getInternalTag(): $CompoundTag {
            return this.internalTag;
        }

        constructor();

        constructor(tagToWrap: $CompoundTag);

        constructor(tagToWrap?: $CompoundTag) {
            if (tagToWrap) {
                this.internalTag = tagToWrap;
            }
            else {
                this.internalTag = new $CompoundTag();
                this.reset();
            }
        }
    }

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

        if (persistentData.contains(CursedFormData.DATA_NAME)) {
            const existingData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));
            existingData.reset();
        }
        else {
            const newData = new CursedFormData();
            persistentData.put(CursedFormData.DATA_NAME, newData.getInternalTag());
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

        const effect = event.getEffectInstance();
        if (effect && effect.getDescriptionId() != 'effect.lustratio.cursed_form') {
            return;
        }

        const cure = event.getCure();
        if (cure && cure.name() == 'milk') {
            event.setCanceled(true);
            return;
        }

        const cursedFormData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));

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
