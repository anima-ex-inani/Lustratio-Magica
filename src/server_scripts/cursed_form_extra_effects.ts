import type { $CompoundTag } from "@package/net/minecraft/nbt";
import type { $CustomPacketPayload_ } from "@package/net/minecraft/network/protocol/common/custom";
import type { $ServerPlayer } from "@package/net/minecraft/server/level";
import type { $TagKey_ } from "@package/net/minecraft/tags";
import type { $DamageType } from "@package/net/minecraft/world/damagesource";
import type { $Player } from "@package/net/minecraft/world/entity/player";

import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $CompoundTag = Java.loadClass('net.minecraft.nbt.CompoundTag');

    const $MobEffectEvent$Added = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Added');
    const $MobEffectEvent$Remove = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Remove');
    const $LivingIncomingDamageEvent = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent');
    const $EntityTickEvent$Pre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre');

    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance');

    const $PacketDistributor = Java.loadClass('net.neoforged.neoforge.network.PacketDistributor');
    const $Tags$DamageTypes = Java.loadClass('net.neoforged.neoforge.common.Tags$DamageTypes');
    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');
    const $SyncManaPacket = Java.loadClass('io.redspace.ironsspellbooks.network.SyncManaPacket');

    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    const INCAP_DATA_OVERRIDE_CHANNEL = 'lustratio:incap_data_override';

    class CursedFormData {
        static DATA_NAME = 'lustratio:cursed_form_data';
        private static INCAP_ON_EXIT_DATA_NAME = 'incap_on_exit';
        private static INCAP_TIME_OVERRIDE_DATA_NAME = 'incap_time_override';
        private static MANA_DEBT_DATA_NAME = 'mana_debt';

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
            if (value !== null) {
                this.internalTag.putInt(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME, value);
            }
            else {
                this.internalTag.remove(CursedFormData.INCAP_TIME_OVERRIDE_DATA_NAME);
            }
        }

        get manaDebt(): number {
            return this.internalTag.getFloat(CursedFormData.MANA_DEBT_DATA_NAME);
        }
        set manaDebt(value: number) {
            this.internalTag.putFloat(CursedFormData.MANA_DEBT_DATA_NAME, value);
        }

        reset() {
            this.incapOnExit = true;
            this.incapTimeOverride = null;
            this.manaDebt = 0;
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
            if (persistentData.contains(CursedFormData.DATA_NAME)) {
                const existingData = new CursedFormData(persistentData.getCompound(CursedFormData.DATA_NAME));
                existingData.reset();
            }
            else {
                const newData = new CursedFormData();
                persistentData.put(CursedFormData.DATA_NAME, newData.getInternalTag());
            }
            return;
        }
        if (effectDescriptionId == 'effect.lustratio.broken_soul') {
            if (!entity.isPlayer()) {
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
            if (entity.isPlayer()) {
                const incapData = $Services.PLATFORM.getPlayerData(entity);
                if (!incapData.isIncapacitated()) {
                    return;
                }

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
    });

    NativeEvents.onEvent($LivingIncomingDamageEvent, (event) => {
        const damageSource = event.getSource();
        const attacker = damageSource.getActual();

        if (!attacker) {
            return;
        }
        if (!attacker.isLiving() || !attacker.hasEffect('lustratio:cursed_form')) {
            return;
        }
        if (damageSource.is($Tags$DamageTypes.IS_MAGIC as unknown as $TagKey_<$DamageType>)) {
            // This also covers Iron's Spells' damage types.
            return;
        }

        event.setCanceled(true);
    })

    NativeEvents.onEvent($LivingIncomingDamageEvent, (event) => {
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
            const manaDrainMultiplier = targetBroken ? -1.0 : -1.5;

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
                $PacketDistributor.sendToPlayer(target, new $SyncManaPacket(magicData) as unknown as $CustomPacketPayload_);
            }
        }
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
})();
