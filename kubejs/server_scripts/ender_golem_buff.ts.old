// With the Ender Dragon buffed as a realm gatekeeper, the Ender Golem has to be buffed to ensure
// that it remains a step up from the Ender Dragon.

import type { $LivingEntity } from "@package/net/minecraft/world/entity";

(() => {
    EntityEvents.spawned('cataclysm:ender_golem', event => {
        // @ts-expect-error Known valid downcast; casting using `as` causes issues with KubeLoader's
        //                  transpiler.
        const enderGolem = <$LivingEntity>event.entity;
        const persistentData = enderGolem.getPersistentData();

        if (persistentData.getBoolean('lustratio:entity_initialized')) {
            return;
        }

        persistentData.putBoolean('lustratio:entity_initialized', true);

        const maxHealthAttribute = enderGolem.getAttribute('minecraft:generic.max_health');
        if (maxHealthAttribute) {
            maxHealthAttribute.setBaseValue(200);
            enderGolem.setHealth(200);
        }

        const armorAttribute = enderGolem.getAttribute('minecraft:generic.armor');
        if (armorAttribute) {
            armorAttribute.setBaseValue(15);
        }

        const armorToughnessAttribute = enderGolem.getAttribute('minecraft:generic.armor_toughness');
        if (armorToughnessAttribute) {
            armorToughnessAttribute.setBaseValue(5);
        }
    });
})();
