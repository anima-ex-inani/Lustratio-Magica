(() => {
    NetworkEvents.dataReceived('lustratio:mastery_alerts', (event) => {
        const data = event.getData();
        const alertType = data.getString('type');
        const player = event.getPlayer();

        switch (alertType) {
            case 'ignis_no_third_party_failure':
                player.displayClientMessage(
                    // @ts-expect-error ProbeJS does not mark $Component (extended by $MutableComponent) as assignable to $Component_
                    Component.translatableWithFallback(
                        'alert.lustratio.mastery.ignis_no_third_party.failure',
                        "The flames of the arena wane slightly. Its rules have been disrespected."
                    ).red().bold(),
                    false
                )
                break;
            case 'ignis_low_damage_failure':
                const multiplayer = data.getBoolean('multiplayer');

                if (multiplayer) {
                    player.displayClientMessage(
                    // @ts-expect-error ProbeJS does not mark $Component (extended by $MutableComponent) as assignable to $Component_
                        Component.translatableWithFallback(
                            'alert.lustratio.mastery.ignis_low_damage_taken.failure.multiplayer',
                            "Traces of your party's souls burn in Ignis's blade. It expects better from all of you."
                        ).red().bold(),
                        false
                    )
                }
                else {
                    player.displayClientMessage(
                        // @ts-expect-error ProbeJS does not mark $Component (extended by $MutableComponent) as assignable to $Component_
                        Component.translatableWithFallback(
                            'alert.lustratio.mastery.ignis_low_damage_taken.failure',
                            "Traces of your soul burn in Ignis's blade. It expects better from you."
                        ).red().bold(),
                        false
                    );
                }
                break;
        }
    })
})();
