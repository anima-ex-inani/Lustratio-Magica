import type { $Object } from "@package/java/lang";

import type { $Entity } from "@package/net/minecraft/world/entity";

import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $Minecraft = Java.loadClass('net.minecraft.client.Minecraft');
    const $CameraType = Java.loadClass('net.minecraft.client.CameraType');

    ClientEvents.highlight((event) => {
        const player = event.getEntity();
        const nearbyEntities = EntityScanner.scanAroundEntityPosition(player as unknown as $Entity, 64);

        nearbyEntities.forEach((entity) => {
            if (!entity.isLiving()) {
                return;
            }

            if ((entity.getUuid() as unknown as $Object).equals(player.getUuid() as unknown as $Object)) {
                if ($Minecraft.getInstance().options.getCameraType() == $CameraType.FIRST_PERSON) {
                    // This causes rendering artifacts with trying to highlight the player's third
                    // person model while they are in first-person camera. To avoid this, we skip
                    // highlighting the local player if they are in first-person view.
                    return;
                }
            }

            if (entity.hasEffect('lustratio:cursed_form')) {
                event.addEntity(entity, 0x39D2B2)
            }
        })
    })
})();
