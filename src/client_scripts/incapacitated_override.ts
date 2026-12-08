import { EntityScanner } from "@common/entity_scan_helper";

(() => {
    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    NetworkEvents.dataReceived('lustratio:incap_data_override', event => {
        // console.infof("Received override message for Incapacitated: %s", event.getData().toString());

        let player = event.getPlayer();

        // @ts-expect-error ProbeJS does not mark $Player as extending $Entity
        let nearbyEntities = EntityScanner.scanAroundEntityBoundingBox(player, 3);
        
        let nearbyEntityCount = nearbyEntities.size();
        for (let i = 0; i < nearbyEntityCount; i += 1) {
            const entity = nearbyEntities.get(i);
            if (!entity || !entity.isPlayer()) {
                continue;
            }

            if (entity.isSpectator()) {
                // Creative players are not excluded because they can also revive players.
                continue;
            }

            if (!$Services.PLATFORM.getPlayerData(entity).isIncapacitated() && entity.isCrouching()) {
                // Do not override Incapacitated's message when the player is being revived.
                return;
            }
        }

        let messageType = event.getData().getString('message');

        if (messageType == 'message.lustratio.incap_override.ignis_combat') {
            player.displayClientMessage(
                // @ts-expect-error ProbeJS does not mark $MutableComponent as extending $Component
                Component.translatable(
                    'message.lustratio.incap_override.ignis_combat',
                    // @ts-expect-error ProbeJS does not mark $MutableComponent as extending $Component
                    Component.translatable(
                        'message.lustratio.incap_override.ignis_combat.seek_help'
                    ).yellow()
                ).gold(),
                true
            )
        }
    })
})();
