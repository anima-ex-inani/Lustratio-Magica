// TODO: Implement the loss condition of the fight.

import type { $CustomPacketPayload_ } from "@package/net/minecraft/network/protocol/common/custom";
import type { $ResourceKey_ } from "@package/net/minecraft/resources";
import type { $DamageType } from "@package/net/minecraft/world/damagesource";
import type { $Entity, $LivingEntity } from "@package/net/minecraft/world/entity";

import type { $Maledictus_Entity } from "@package/com/github/L_Ender/cataclysm/entity/InternalAnimationMonster/IABossMonsters/Maledictus";

import { AttributeHelpers } from "./attribute_helpers";
import { EntityScanner } from "@common/entity_scan_helper";
import { CursedFormData } from "./cursed_form_class";

(() => {
    const $EntityTickEvent$Post = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post');

    const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');
    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance');

    const $MagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    const MALEDICTUS_PROXIMITY_RADIUS = 64;

    EntityEvents.spawned('cataclysm:maledictus', (event) => {
        // Known valid downcast
        const maledictus = event.getEntity() as unknown as $Maledictus_Entity;
        const persistentData = maledictus.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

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

    NativeEvents.onEvent($EntityTickEvent$Post, (event) => {
        const entity = event.getEntity();
        if (!entity.isLiving() || entity.getType() != 'cataclysm:maledictus') {
            return;
        }
        if (entity.getLevel().isClientSide()) {
            return;
        }

        if (!entity.hasEffect('lustratio:cursed_form')) {
            return;
        }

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
    });
})();
