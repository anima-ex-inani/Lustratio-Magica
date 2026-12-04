// @ts-check

(() => {
    const $Services = Java.loadClass('com.cartoonishvillain.incapacitated.platform.Services');

    NetworkEvents.dataReceived('lustratio:incap_data_override', event => {
        // console.infof("Received override message for Incapacitated: %s", event.getData().toString());

        let player = event.getPlayer();
        let level = player.getLevel();
        let reviverScanBox = player.getBoundingBox().inflate(3);

        let isBeingRevived = false;
        // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
        let nearbyPlayers = level.getEntitiesWithin(reviverScanBox).filterPlayers();
        nearbyPlayers.forEach(entity => {
            // @ts-expect-error Known valid downcast
            if (!$Services.PLATFORM.getPlayerData(entity).isIncapacitated() && entity.isCrouching()) {
                isBeingRevived = true;
            }
        });

        if (isBeingRevived) {
            // Do not override Incapacitated's message when the player is being revived.
            return;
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
                    ).red()
                ).yellow(),
                true
            )
        }
        
    })
})();
