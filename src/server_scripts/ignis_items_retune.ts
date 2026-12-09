(() => {
    const $DamageTypeTags = Java.loadClass('net.minecraft.tags.DamageTypeTags');
    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance');
    const $Tags$DamageTypes = Java.loadClass('net.neoforged.neoforge.common.Tags$DamageTypes');

    ServerEvents.recipes((event) => {
        event.remove({ output: 'cataclysm:blazing_grips' });
        event.remove({ output: 'cataclysm:bulwark_of_the_flame' });
        event.remove({ output: 'cataclysm:the_incinerator' });
    });

    const INCINERATOR_BLAZING_BRAND_CHANCE = 0.20;
    const INCINERATOR_BLAZING_BRAND_DURATION = 200;

    EntityEvents.afterHurt((event) => {
        const damageSource = event.getSource();

        // Only trigger on melee hits
        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (damageSource.is($DamageTypeTags.IS_PROJECTILE)) {
            return;
        }
        // @ts-expect-error ProbeJS does not mark $TagKey<?> as assignable to $TagKey_<?>
        if (damageSource.is($Tags$DamageTypes.IS_MAGIC)) {
            return;
        }

        const immediate = damageSource.getImmediate();
        const attacker = damageSource.getActual();
        if (!immediate || !attacker || !attacker.isLiving()) {
            // No attacker was registered. No reason to apply Blazing Brand to the victim.
            return;
        }

        // The entity which dealt the damage is not the same which sent the attack (i.e. the attack
        // came from some sort of projectile).
        // @ts-expect-error ProbeJS does not mark $UUID as extending $Object
        if (!immediate.getUuid().equals(attacker.getUuid())) {
            return;
        }

        const attackerMainHandItem = attacker.getEquipment('mainhand');
        if (attackerMainHandItem.getId() != 'cataclysm:the_incinerator') {
            return;
        }

        const randomRoll = Math.random();
        if (randomRoll > INCINERATOR_BLAZING_BRAND_CHANCE) {
            return;
        }

        const victim = event.getEntity();
        const currentBlazingBrandEffect = victim.getEffect('cataclysm:blazing_brand');
        const newBlazingBrandEffect = new $MobEffectInstance(
            'cataclysm:blazing_brand',
            INCINERATOR_BLAZING_BRAND_DURATION,
            currentBlazingBrandEffect ? Math.min(currentBlazingBrandEffect.getAmplifier() + 1, 4) : 0
        );

        victim.addEffect(newBlazingBrandEffect);
    })
})();