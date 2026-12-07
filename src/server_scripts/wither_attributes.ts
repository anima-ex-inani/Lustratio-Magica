import type { $LivingEntity } from '@package/net/minecraft/world/entity';
import type { $WitherBoss } from '@package/net/minecraft/world/entity/boss/wither';

(() => {
    const EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot');

    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    /**
     * Set the Protection level of the given entity.
     */
    function setProtection(entity: $LivingEntity, level: number) {
        // @ts-expect-error Item with attached NBT data is a valid $ItemStack_
        const dummyBoots = Item.of(`minecraft:leather_boots[unbreakable={},attribute_modifiers=[],enchantments={levels:{"minecraft:protection":${level},"minecraft:vanishing_curse":1}}]`);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setItemSlot(EquipmentSlot.FEET, dummyBoots);
        // @ts-expect-error ProbeJS does not mark $EquipmentSlot as assignable to $EquipmentSlot_
        entity.setDropChance(EquipmentSlot.FEET, 0.0);
    }

    EntityEvents.spawned('minecraft:wither', (event) => {
        // @ts-expect-error Known valid downcast
        const wither = event.getEntity() as $WitherBoss;
        const persistentData = wither.getPersistentData();

        if (persistentData.getBoolean(ENTITY_INITIALIZED)) {
            return;
        }

        persistentData.putBoolean(ENTITY_INITIALIZED, true);

        const armorAttribute = wither.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(0.0);
        }

        const spellResistAttribute = wither.getAttribute('irons_spellbooks:spell_resist');
        if (spellResistAttribute) {
            spellResistAttribute.setBaseValue(1.5);
        }

        const protShredAttribute = wither.getAttribute('apothic_attributes:prot_shred');
        if (protShredAttribute) {
            protShredAttribute.setBaseValue(0.6);
        }

        // @ts-expect-error Known valid upcast
        setProtection(wither, 10)
    });

    EntityEvents.beforeHurt('minecraft:wither', (event) => {
        // @ts-expect-error Known valid downcast
        const wither = event.getEntity() as $WitherBoss;

        if (wither.isPowered()) {
            // @ts-expect-error Known valid upcast
            setProtection(wither, 15);
        }
        else {
            // @ts-expect-error Known valid upcast
            setProtection(wither, 10);
        }
    });
})();