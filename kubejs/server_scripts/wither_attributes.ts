import type { $WitherBoss } from "@package/net/minecraft/world/entity/boss/wither";

(() => {
    const ENTITY_INITIALIZED = 'lustratio:entity_initialized';

    const CombatRules = Java.loadClass('net.minecraft.world.damagesource.CombatRules');
    const DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');

    EntityEvents.spawned('minecraft:wither', (event) => {
        // @ts-expect-error Known valid downcast
        const wither = <$WitherBoss>event.getEntity();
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
    });

    EntityEvents.beforeHurt('minecraft:wither', (event) => {
        // @ts-expect-error Known valid downcast
        const wither = <$WitherBoss>event.getEntity();
        const attacker = event.getSource().getActual();

        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (event.getSource().is(DamageTypeTags.BYPASSES_ENCHANTMENTS)) {
            return;
        }

        const baseProtectionLevel = wither.isPowered() ? 15 : 10;
        let actualProtectionLevel = baseProtectionLevel;

        if (attacker && attacker.isLiving()) {
            const attackerProtShred = attacker.getAttribute('apothic_attributes:prot_shred');
            if (attackerProtShred) {
                actualProtectionLevel = actualProtectionLevel * (1 - attackerProtShred.getValue());
            }

            const attackerProtPierce = attacker.getAttribute('apothic_attributes:prot_pierce');
            if (attackerProtPierce) {
                actualProtectionLevel = actualProtectionLevel - attackerProtPierce.getValue();
            }

            actualProtectionLevel = Math.max(0, Math.min(actualProtectionLevel, baseProtectionLevel));
        }

        const mitigatedDamage = CombatRules.getDamageAfterMagicAbsorb(event.getDamage(), actualProtectionLevel);
        event.setDamage(mitigatedDamage);
    });
})();