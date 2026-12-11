import type { $Object } from "@package/java/lang";

import type { $Component_ } from "@package/net/minecraft/network/chat";
import type { $Entity } from "@package/net/minecraft/world/entity";

import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $Minecraft = Java.loadClass('net.minecraft.client.Minecraft');
    const $CameraType = Java.loadClass('net.minecraft.client.CameraType');

    const $MobEffectEvent$Added = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Added');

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
    });

    NativeEvents.onEvent($MobEffectEvent$Added, (event) => {
        const entity = event.getEntity();
        if (!(entity.getUuid() as unknown as $Object).equals(Client.player.getUuid() as unknown as $Object)) {
            return;
        }

        if (event.getEffectInstance().getDescriptionId() != 'effect.lustratio.cursed_form') {
            return;
        }

        // This matches Iron's Spells' Volt Strike impact effect. This sound effect sounds similar
        // to a bell rather than a lightning strike.
        Client.player.playSound('minecraft:item.trident.thunder', 4.0, 0.8)

        Client.player.displayClientMessage(
            Component.translatableWithFallback(
                'message.lustratio.cursed_soul.applied',
                "Your body feels weak, yet you feel compelled to continue."
            ).aqua() as unknown as $Component_,
            true
        );
    })
})();
